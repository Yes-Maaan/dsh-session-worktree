import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSwitcher, SwitchError, resolveWorkspace, workspaceDirectory } from './switch.js'

export const name = 'session-worktree-picker'
export const inject = ['commands', 'tools', 'sessions', 'workingDirectory', 'sandboxPolicy', 'sandbox', 'subprocess',
  'agents', 'workspaceRegistry', 'remoteAccess']

const here = path.dirname(fileURLToPath(import.meta.url))
const cap = 512 * 1024

// Only two fixed Git queries are issued. No shell, branch mutation or implicit fetch.
async function query(ctx, cwd, args, signal, sessionId) {
  const exe = await ctx.subprocess.resolveExecutable('git', undefined, signal)
  if (!path.isAbsolute(exe) || !/^git(?:\.exe)?$/i.test(path.basename(exe))) throw new SwitchError('git')
  const argv = [exe, '--no-pager', '--no-optional-locks', '--no-replace-objects',
    '-c', 'core.fsmonitor=false', '-c', 'core.quotepath=false', '-C', cwd, ...args]
  const wrapped = await ctx.sandbox.confine(argv, { mode: 'read-only', workspaceRoot: cwd, sessionId }, signal)
  if (!['full', 'partial'].includes(wrapped?.enforcement)) throw new SwitchError('sandbox')
  const task = ctx.subprocess.spawn({ argv: wrapped.argv, cwd: here, signal, graceMs: 1200,
    stdio: { stdin: 'ignore', stdout: { maxBytes: cap }, stderr: { maxBytes: 8192 } },
    env: { LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_CONFIG_COUNT: '0',
      GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
      GIT_ALLOW_PROTOCOL: '' } })
  let outcome
  try { outcome = await task.done } finally {
    task.terminate()
    if (!await task.waitForExit(AbortSignal.timeout(4000))) throw new SwitchError('timeout')
  }
  signal.throwIfAborted()
  const output = task.collected.stdout.readFrom(0)
  if (output.lossy || Buffer.byteLength(output.text) > cap) throw new SwitchError('tooMany')
  if (outcome.exitCode !== 0 || outcome.signal != null) {
    const error = task.collected.stderr?.readFrom(0).text ?? ''
    throw new SwitchError(/not a git repository/i.test(error) ? 'notRepo' : 'git')
  }
  return output.text
}

export function apply(ctx) {
  const lifetime = new AbortController()
  ctx.effect(() => () => lifetime.abort())
  const api = createSwitcher({
    git: (cwd, args, signal, sessionId) => query(ctx, cwd, args, signal, sessionId),
    getCwd: agent => ctx.workingDirectory.get(agent.session),
    isLive: agent => agent?.session?.id === agent?.id && ctx.sessions.get(agent.id) === agent.session,
    isLocal: agent => !ctx.workingDirectory.host(agent.session) &&
      ctx.sandboxPolicy.resolve({ session: agent.session }).workspaceRoot === ctx.workingDirectory.get(agent.session),
    move: (agent, target, signal) => ctx.workingDirectory.set(agent, target, signal),
    binding: {
      resolve: cwd => resolveWorkspace(ctx.workspaceRegistry, cwd),
      directory: workspace => workspaceDirectory(ctx.workspaceRegistry, workspace),
      eligible(agent, workspace) {
        const boundary = ctx.agents.turnBoundaryOf(agent.session)
        return boundary.openTurnStartSeq === null && boundary.lastTurn === 0 && agent.status === 'idle' &&
          ctx.workspaceRegistry.get(workspace.id) === workspace &&
          ctx.remoteAccess.allows({ kind: 'workspace', id: workspace.id }) &&
          !ctx.workspaceRegistry.archivedSessionIds.includes(agent.id) &&
          !ctx.workspaceRegistry.list().some(item => item.sessionIds.includes(agent.id))
      },
    },
  })
  const control = signal => AbortSignal.any([signal, lifetime.signal, AbortSignal.timeout(20000)])
  const problem = error => error instanceof SwitchError ? error.message :
    error?.name === 'TimeoutError' ? 'timeout' : 'unverified'

  // Changing a Session's write boundary is a human action. No tool accepts a path or selection.
  ctx.commands.register({
    name: 'session-worktrees', description: '会话工作树 · 在会话更多菜单中选择同仓库的已有工作树。',
    recordInput: false, input: { hint: 'list' },
    async handler({ agent, rawInput, signal }) {
      try {
        const request = rawInput.trim()
        if (!request) return { kind: 'success', text: '请打开当前会话的「⋯」菜单，选择「切换工作树」。左侧栏「视图选项」的「分组方式」中可选择「按 Git 工作树」。' }
        const match = /^(select|bind) ([a-f0-9]{36})$/.exec(request)
        if (!match && request !== 'list') throw new SwitchError('expired')
        const result = !match ? await api.list(agent, control(signal)) : match[1] === 'bind'
          ? await api.bindBlank(agent, match[2], control(signal)) : await api.select(agent, match[2], control(signal))
        return { kind: 'success', text: JSON.stringify({ sessionId: agent.id, ...result }) }
      } catch (error) { return { kind: 'error', text: problem(error) } }
    },
  })
  ctx.tools.register({
    name: 'session_worktree_list', host: 'independent',
    description: '只读核对当前会话所在仓库的本地 Git 工作树、实际工作目录和分支。仅用户能在会话菜单中手动切换，不创建工作树。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute(_, exec) {
      try {
        const { cwd, rows, omitted } = await api.discover(exec.agent, control(exec.signal))
        return JSON.stringify({ cwd, omitted, rows: rows.map(({ path, branch, head, current, main }) =>
          ({ path, branch, head, current, main })) })
      } catch (error) { return JSON.stringify({ error: problem(error) }) }
    },
  })
}
