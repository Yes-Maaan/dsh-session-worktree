import { randomBytes } from 'node:crypto'
import { lstat, readFile, realpath } from 'node:fs/promises'
import path from 'node:path'

export class SwitchError extends Error {}
function ensure(ok, code = 'unverified') {
  if (!ok) throw new SwitchError(code)
}

function local(value) {
  return typeof value === 'string' && path.isAbsolute(value) && !/^[\\/]{2}|[\x00-\x1f\x7f\ufffd\u202a-\u202e\u2066-\u2069]/u.test(value)
}

function same(a, b) { return path.relative(a, b) === '' }

async function directory(value) {
  ensure(local(value))
  const canonical = await realpath(value)
  ensure(local(canonical) && same(value, canonical) && !same(canonical, path.parse(canonical).root))
  const info = await lstat(canonical, { bigint: true })
  ensure(info.isDirectory())
  return { path: canonical, identity: `${info.dev}:${info.ino}:${info.birthtimeNs}` }
}

// A stale Git registration alone must never authorize moving the workspace boundary.
async function pointer(file, prefix = '') {
  const info = await lstat(file)
  ensure(info.isFile() && info.nlink === 1 && info.size <= 16384)
  const text = (await readFile(file, 'utf8')).replace(/\r?\n$/, '')
  ensure(text.startsWith(prefix) && !/[\0\r\n\ufffd]/.test(text))
  const value = text.slice(prefix.length)
  ensure(value && !/^[\\/]{2}/.test(value))
  return path.resolve(path.dirname(file), value)
}

async function prove(root, common, main) {
  const folder = await directory(root)
  const dot = path.join(folder.path, '.git')
  if (main) {
    ensure(same(dot, common.path) && (await lstat(dot)).isDirectory())
    return { ...folder, admin: common.path }
  }
  const admin = await pointer(dot, 'gitdir: ')
  ensure(same(path.dirname(admin), path.join(common.path, 'worktrees')))
  const meta = await directory(admin)
  ensure(same(await pointer(path.join(meta.path, 'gitdir')), dot))
  ensure(same(await pointer(path.join(meta.path, 'commondir')), common.path))
  return { ...folder, admin: meta.path, identity: `${folder.identity}:${meta.identity}` }
}

function entries(output) {
  ensure(output.endsWith('\0\0'))
  const records = output.slice(0, -2).split('\0\0')
  ensure(records.length <= 256, 'tooMany')
  return records.map((record, index) => {
    const [first, ...fields] = record.split('\0')
    const get = prefix => fields.find(x => x.startsWith(prefix))?.slice(prefix.length)
    const head = get('HEAD ')
    const branch = get('branch refs/heads/')
    if (fields.some(x => /^prunable(?: |$)|^bare$/.test(x))) return null
    if (!first.startsWith('worktree ') || !local(first.slice(9)) || !/^[a-f\d]{40}(?:[a-f\d]{24})?$/.test(head)) return null
    if (!branch && !fields.includes('detached')) return null
    if (branch && /[\x00-\x1f\x7f\ufffd\u202a-\u202e\u2066-\u2069]/u.test(branch)) return null
    return { path: path.normalize(first.slice(9)), branch: branch ?? '', head, main: index === 0 }
  })
}

function publicRow({ path, branch, head, current, main }) { return { path, branch, head, current, main } }

// 0.4 stores directories on a Workspace's default environment. Its registry
// permits duplicate main directories and attachSession no longer checks cwd.
export async function resolveWorkspace(registry, cwd) {
  if (typeof registry.findByMainDirectory === 'function') {
    const matches = await registry.findByMainDirectory(cwd)
    ensure(matches.length === 1, 'changed')
    return matches[0]
  }
  return registry.resolveByPath(cwd)
}

export function workspaceDirectory(registry, workspace) {
  if (workspace.defaultEnvironmentId === undefined) return workspace.path
  return registry.environments.mainDirectory(workspace.defaultEnvironmentId)
}

export function createSwitcher({ git, getCwd, move, isLocal, isLive, binding }) {
  const previews = new WeakMap()
  const check = (agent, cwd, signal) => {
    signal.throwIfAborted()
    ensure(isLive(agent), 'expired')
    ensure(isLocal(agent), 'remote')
    ensure(getCwd(agent) === cwd, 'changed')
  }

  async function discover(agent, signal) {
    const cwd = getCwd(agent)
    check(agent, cwd, signal)
    ensure(local(cwd), 'remote')
    const source = await directory(cwd)
    const info = await git(cwd, ['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir', '--absolute-git-dir'], signal, agent.id)
    const paths = info.replace(/\r?\n$/, '').split(/\r?\n/)
    ensure(paths.length === 3 && paths.every(local), 'notRepo')
    const [root, gitDir, admin] = paths
    const common = await directory(gitDir)
    const registered = entries(await git(cwd, ['worktree', 'list', '--porcelain', '-z'], signal, agent.id))
    ensure(registered[0] && same(path.join(registered[0].path, '.git'), common.path))
    const rows = []
    for (const entry of registered) {
      signal.throwIfAborted()
      if (!entry) continue
      let proof
      try { proof = await prove(entry.path, common, entry.main) } catch { continue }
      const current = same(root, proof.path)
      if (current) ensure(same(admin, proof.admin))
      rows.push({ ...entry, ...proof, current })
    }
    const current = rows.filter(x => x.current)
    ensure(current.length === 1 && new Set(rows.map(x => x.path)).size === rows.length)
    check(agent, cwd, signal)
    const fingerprint = JSON.stringify([source, common, current[0]])
    return { cwd, rows, fingerprint, omitted: registered.length - rows.length }
  }

  async function list(agent, signal) {
    const view = await discover(agent, signal)
    const choices = new Map()
    const rows = view.rows.map(item => {
      const id = randomBytes(18).toString('hex')
      choices.set(id, item)
      return { ...publicRow(item), id }
    })
    previews.set(agent.session, { choices, fingerprint: view.fingerprint, until: Date.now() + 180000 })
    return { cwd: view.cwd, rows, omitted: view.omitted, busy: agent.status !== 'idle' }
  }

  async function commit(agent, id, signal, bindOnly) {
    const preview = previews.get(agent.session)
    const item = preview?.choices.get(id)
    ensure(item && preview.until > Date.now(), 'expired')
    ensure(agent.status === 'idle', 'busy')
    signal.throwIfAborted()
    previews.delete(agent.session)
    let result
    try {
      result = agent.runMaintenance(async control => {
        const active = AbortSignal.any([control, signal])
        const view = await discover(agent, active)
        const target = view.rows.find(x => same(x.path, item.path))
        ensure(preview.fingerprint === view.fingerprint && JSON.stringify(target) === JSON.stringify(item), 'changed')
        check(agent, view.cwd, active)
        ensure(agent.status === 'idle', 'busy')
        if (bindOnly) {
          // Repair only this blank's original linked checkout. Nothing can supply
          // a directory, another Session ID or a Workspace ID via this command.
          const header = agent.session.header
          ensure(binding && target.current && !target.main && same(target.path, view.cwd))
          ensure(header?.cwd && same(header.cwd, target.path) && !['side','subagent'].includes(header.origin))
          const workspace = await binding.resolve(view.cwd)
          check(agent, view.cwd, active)
          ensure(workspace?.id && binding.eligible(agent, workspace), 'changed')
          const main = binding.directory ? binding.directory(workspace) : workspace.path
          ensure(local(main) && same(main, view.cwd), 'changed')
          await workspace.attachSession(agent.id)
          ensure(workspace.sessionIds.includes(agent.id), 'uncertain')
          return { workspaceId: workspace.id }
        }
        if (!item.current) {
          const actual = await move(agent, target.path, active)
          ensure(same(actual, target.path) && same(getCwd(agent), actual), 'uncertain')
        }
        return { ...publicRow(target), path: getCwd(agent), current: true }
      })
    } catch (error) {
      if (error instanceof SwitchError || ['AbortError', 'TimeoutError'].includes(error?.name)) throw error
      throw new SwitchError('busy')
    }
    return result
  }

  return { list, discover,
    select: (agent, id, signal) => commit(agent, id, signal, false),
    bindBlank: (agent, id, signal) => commit(agent, id, signal, true),
  }
}
