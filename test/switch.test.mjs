// 使用真实 Git 临时仓库和隔离的会话状态验证切换与旧空白会话绑定，测试不会操作用户会话。
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { createSwitcher, resolveWorkspace, workspaceDirectory } from '../switch.js'

let root, repo, experimental, detached, nonGit, baseHead, captureDir
let captureSerial = 0

// 本机沙箱拒绝 execFile 的管道（spawn EPERM）。故直接 spawn 真 Git、无 shell，把 stdout/stderr
// 重定向到夹具专属临时文件；保留未 trim 的 UTF-8 stdout，非零退出拒绝，signal 原样透传。
async function git(cwd, args, signal) {
  const id = `${process.pid}-${++captureSerial}`
  const stdoutFile = path.join(captureDir, `${id}.out`)
  const stderrFile = path.join(captureDir, `${id}.err`)
  const stdoutFd = await open(stdoutFile, 'wx')
  let stderrFd
  let failure
  try {
    stderrFd = await open(stderrFile, 'wx')
    await new Promise((resolve, reject) => {
      const child = spawn('git', args, {
        cwd,
        signal,
        windowsHide: true,
        stdio: ['ignore', stdoutFd.fd, stderrFd.fd],
        env: {
          ...process.env,
          GIT_CONFIG_NOSYSTEM: '1',
          GIT_CONFIG_GLOBAL: path.join(root, '.isolated-gitconfig'),
          GIT_TERMINAL_PROMPT: '0',
          GIT_AUTHOR_NAME: 'Fixture',
          GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
          GIT_COMMITTER_NAME: 'Fixture',
          GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
        },
      })
      child.once('error', reject)
      child.once('close', (code, exitSignal) => {
        if (code === 0) return resolve()
        reject(Object.assign(new Error(`git ${args.join(' ')} exited ${code ?? exitSignal}`), { code, exitSignal }))
      })
    })
  } catch (error) {
    failure = error
  } finally {
    await Promise.allSettled([stdoutFd.close(), stderrFd?.close()])
  }
  try {
    const [stdout, stderr] = await Promise.all([
      readFile(stdoutFile, 'utf8').catch(() => ''),
      readFile(stderrFile, 'utf8').catch(() => ''),
    ])
    if (failure) {
      failure.stdout = stdout
      failure.stderr = stderr
      throw failure
    }
    return stdout
  } finally {
    await Promise.allSettled([rm(stdoutFile, { force: true }), rm(stderrFile, { force: true })])
  }
}

before(async () => {
  root = path.join(os.tmpdir(), `dsh-session-worktree-${randomUUID()}`)
  await mkdir(root) // 普通随机目录，只写系统临时区；finally/after 清理。
  try {
    captureDir = path.join(root, '.capture')
    await mkdir(captureDir)
    await git(root, ['init', '-b', 'main', 'repo'])
    repo = path.join(root, 'repo')
    await writeFile(path.join(repo, '主题.txt'), '主线初始\n', 'utf8')
    await git(repo, ['add', '--all'])
    await git(repo, ['commit', '-m', 'fixture: 初始提交'])

    experimental = path.join(root, '.local', '实验分支', '示例 目录')
    await mkdir(path.dirname(experimental), { recursive: true })
    await git(repo, ['worktree', 'add', '-b', '实验/中文主题名', experimental, 'main'])

    detached = path.join(root, 'detached')
    await git(repo, ['worktree', 'add', '--detach', detached, 'main'])

    nonGit = path.join(root, '独立目录')
    await mkdir(nonGit)

    root = await realpath(root)
    repo = await realpath(repo)
    experimental = await realpath(experimental)
    detached = await realpath(detached)
    nonGit = await realpath(nonGit)
    baseHead = (await git(repo, ['rev-parse', 'HEAD'])).trim()
  } catch (error) {
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
    root = undefined
    throw error
  }
})

after(async () => {
  if (root) await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
})

function makeAgent(name, status = 'idle') {
  return {
    id: name,
    status,
    session: { id: `session-${name}` },
    runMaintenance: task => task(new AbortController().signal),
  }
}

function abortError(signal) {
  return signal.reason ?? new Error('aborted')
}

// 可观察的异步宿主替身：cwd 按会话保存，move 在让出事件循环后原子提交。
function makeHost(initialCwds, { move: customMove, binding } = {}) {
  const cwds = new Map(Object.entries(initialCwds))
  const remote = new Set()
  const dead = new Set()
  const moves = []
  const raw = createSwitcher({
    git,
    binding,
    getCwd: agent => cwds.get(agent.id),
    move: async (agent, target, signal) => {
      moves.push({ agentId: agent.id, target })
      if (customMove) return customMove(agent, target, signal, cwds)
      if (signal?.aborted) throw abortError(signal)
      await Promise.resolve()
      if (signal?.aborted) throw abortError(signal)
      const next = path.resolve(target)
      cwds.set(agent.id, next)
      return next
    },
    isLocal: agent => !remote.has(agent.id),
    isLive: agent => !dead.has(agent.id),
  })
  const steady = new AbortController().signal // 契约要求 signal；普通调用也始终显式传入有效的 AbortSignal。
  const api = {
    list: (agent, signal = steady) => raw.list(agent, signal),
    select: (agent, id, signal = steady) => raw.select(agent, id, signal),
    bindBlank: (agent, id, signal = steady) => raw.bindBlank(agent, id, signal),
  }
  return { api, cwds, remote, dead, moves }
}

function rowAt(listing, target) {
  const row = listing.rows.find(item => item.path === target)
  assert.ok(row, `未列出 ${target}；实际为 ${listing.rows.map(item => item.path).join(', ')}`)
  return row
}

function currentPaths(listing) {
  return listing.rows.filter(row => row.current).map(row => row.path)
}

async function worktreeState(cwd) {
  return {
    branch: (await git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim(),
    head: (await git(cwd, ['rev-parse', 'HEAD'])).trim(),
    status: await git(cwd, ['status', '--porcelain=v1', '-z', '--untracked-files=all']),
    staged: await git(cwd, ['diff', '--cached', '--binary']),
    unstaged: await git(cwd, ['diff', '--binary']),
  }
}

describe('会话工作树切换（真实 Git 夹具）', { concurrency: false }, () => {
  test('0.4 旧会话绑定读取环境主目录，拒绝重复归属与目录变化，保留现有附加目录', async () => {
    const agent=makeAgent('environment-repair')
    agent.session.header={cwd:experimental}
    const workspace={id:'work',defaultEnvironmentId:'env',sessionIds:[],async attachSession(id){this.sessionIds.push(id)}}
    let matches=[workspace,{...workspace,id:'duplicate'}]
    const folders=[experimental,repo]
    const registry={findByMainDirectory:async cwd=>cwd===experimental ? matches : [],
      environments:{mainDirectory:id=>{assert.equal(id,'env');return folders[0]}}}
    const binding={resolve:cwd=>resolveWorkspace(registry,cwd),directory:w=>workspaceDirectory(registry,w),eligible:()=>true}
    const host=makeHost({[agent.id]:experimental},{binding})
    const bind=async()=>host.api.bindBlank(agent,rowAt(await host.api.list(agent),experimental).id)
    await assert.rejects(bind(),/changed/)
    matches=[workspace]
    folders[0]=detached
    await assert.rejects(bind(),/changed/)
    assert.deepEqual(workspace.sessionIds,[])
    folders[0]=experimental
    assert.deepEqual(await bind(),{workspaceId:'work'})
    assert.deepEqual(workspace.sessionIds,[agent.id])
    assert.deepEqual(folders,[experimental,repo])
    assert.equal(host.moves.length,0)
  })

  test('旧版空白会话只绑定其所在的真实检出，保留会话 ID 及工作目录', async () => {
    const agent=makeAgent('unbound')
    agent.session.header={cwd:experimental}
    const workspace={id:'experiment',path:experimental,sessionIds:[], async attachSession(id){this.sessionIds.push(id)}}
    const binding={resolve:async cwd=>cwd===experimental ? workspace : undefined, eligible:()=>!workspace.sessionIds.length}
    const host=makeHost({[agent.id]:experimental},{binding})
    const row=rowAt(await host.api.list(agent),experimental)
    assert.deepEqual(await host.api.bindBlank(agent,row.id),{workspaceId:'experiment'})
    assert.deepEqual(workspace.sessionIds,[agent.id])
    assert.equal(host.cwds.get(agent.id),experimental)
    assert.equal(host.moves.length,0)
    await assert.rejects(host.api.bindBlank(agent,row.id),/expired/)
    await assert.rejects(host.api.bindBlank(agent,rowAt(await host.api.list(agent),experimental).id),/changed/)
    assert.deepEqual(workspace.sessionIds,[agent.id])
  })

  test('修复拒绝主干、其他检出、与原始目录不一致、非空白及运行中会话',async()=>{
    const agent=makeAgent('unsafe-repair')
    agent.session.header={cwd:experimental}
    const touched=[]
    const workspace={id:'experiment',path:experimental,sessionIds:[],async attachSession(id){touched.push(id)}}
    let eligible=true
    const binding={resolve:async()=>workspace,eligible:()=>eligible}
    const host=makeHost({[agent.id]:experimental},{binding})
    const run=async target=>host.api.bindBlank(agent,rowAt(await host.api.list(agent),target).id)
    await assert.rejects(run(repo))
    await assert.rejects(run(detached))
    agent.session.header.cwd=repo
    await assert.rejects(run(experimental))
    agent.session.header.cwd=experimental
    workspace.path=detached
    await assert.rejects(run(experimental))
    workspace.path=experimental
    eligible=false
    await assert.rejects(run(experimental))
    eligible=true
    agent.status='running'
    await assert.rejects(run(experimental),/busy/)
    assert.equal(host.moves.length,0)
    assert.deepEqual(touched,[])
  })

  test('list 返回主干、中文路径实验树、分离 HEAD 及准确标志', async () => {
    const a = makeAgent('list')
    const host = makeHost({ [a.id]: repo })
    const listing = await host.api.list(a)

    assert.equal(listing.cwd, repo)
    assert.equal(listing.rows.length, 3)
    assert.equal(new Set(listing.rows.map(row => row.id)).size, 3)
    for (const row of listing.rows) assert.ok(typeof row.id === 'string' && row.id.length > 0)

    assert.deepEqual(
      { ...rowAt(listing, repo), id: undefined },
      { id: undefined, path: repo, branch: 'main', head: baseHead, current: true, main: true },
    )
    assert.deepEqual(
      { ...rowAt(listing, experimental), id: undefined },
      { id: undefined, path: experimental, branch: '实验/中文主题名', head: baseHead, current: false, main: false },
    )
    assert.deepEqual(
      { ...rowAt(listing, detached), id: undefined },
      { id: undefined, path: detached, branch: '', head: baseHead, current: false, main: false },
    )
    assert.equal(host.moves.length, 0)
  })

  test('主干→实验树→分离 HEAD→主干往返，结果与 current 同步', async () => {
    const a = makeAgent('roundtrip')
    const host = makeHost({ [a.id]: repo })
    let listing = await host.api.list(a)

    let result = await host.api.select(a, rowAt(listing, experimental).id)
    assert.equal(result.path, experimental)
    assert.equal(result.branch, '实验/中文主题名')
    assert.equal(host.cwds.get(a.id), experimental)
    listing = await host.api.list(a)
    assert.equal(listing.cwd, experimental)
    assert.deepEqual(currentPaths(listing), [experimental])
    assert.equal(rowAt(listing, repo).main, true)
    assert.equal(rowAt(listing, repo).current, false)

    result = await host.api.select(a, rowAt(listing, detached).id)
    assert.equal(result.path, detached)
    assert.equal(result.branch, '')
    assert.equal(host.cwds.get(a.id), detached)
    listing = await host.api.list(a)
    assert.equal(listing.cwd, detached)
    assert.deepEqual(currentPaths(listing), [detached])
    assert.equal(rowAt(listing, detached).branch, '')

    result = await host.api.select(a, rowAt(listing, repo).id)
    assert.equal(result.path, repo)
    assert.equal(result.branch, 'main')
    assert.equal(host.cwds.get(a.id), repo)
    listing = await host.api.list(a)
    assert.equal(listing.cwd, repo)
    assert.deepEqual(currentPaths(listing), [repo])
    assert.deepEqual(host.moves.map(call => call.target), [experimental, detached, repo])
  })

  test('工作区写入失败、超时和状态冲突按实际原因报告', async () => {
    const a = makeAgent('switch-error')
    const host = makeHost({ [a.id]: repo }, { move: async () => repo })
    const pick = async () => rowAt(await host.api.list(a), experimental).id
    await assert.rejects(host.api.select(a, await pick()), /^Error: uncertain$/)
    a.runMaintenance = () => { throw new DOMException('deadline', 'TimeoutError') }
    await assert.rejects(host.api.select(a, await pick()), { name: 'TimeoutError' })
    a.runMaintenance = () => { throw new Error('already maintaining') }
    await assert.rejects(host.api.select(a, await pick()), /^Error: busy$/)
    assert.equal(host.cwds.get(a.id),repo)
  })

  test('会话独立：切换只改调用会话的 cwd 与 current', async () => {
    const a = makeAgent('session-a')
    const b = makeAgent('session-b')
    const host = makeHost({ [a.id]: repo, [b.id]: repo })

    let listingA = await host.api.list(a)
    let listingB = await host.api.list(b)
    await host.api.select(a, rowAt(listingA, experimental).id)
    assert.equal(host.cwds.get(a.id), experimental)
    assert.equal(host.cwds.get(b.id), repo)

    listingA = await host.api.list(a)
    listingB = await host.api.list(b)
    assert.deepEqual(currentPaths(listingA), [experimental])
    assert.deepEqual(currentPaths(listingB), [repo])

    await host.api.select(b, rowAt(listingB, detached).id)
    assert.equal(host.cwds.get(a.id), experimental)
    assert.equal(host.cwds.get(b.id), detached)
    listingA = await host.api.list(a)
    listingB = await host.api.list(b)
    assert.deepEqual(currentPaths(listingA), [experimental])
    assert.deepEqual(currentPaths(listingB), [detached])
    assert.deepEqual(host.moves.map(call => [call.agentId, call.target]), [
      [a.id, experimental],
      [b.id, detached],
    ])
  })

  test('跨会话票据被拒绝，且不消耗持有者的票据', async () => {
    const owner = makeAgent('ticket-owner')
    const other = makeAgent('ticket-other')
    const host = makeHost({ [owner.id]: repo, [other.id]: repo })
    const listing = await host.api.list(owner)
    const ticket = rowAt(listing, experimental).id

    await assert.rejects(host.api.select(other, ticket))
    assert.equal(host.cwds.get(owner.id), repo)
    assert.equal(host.cwds.get(other.id), repo)
    assert.equal(host.moves.length, 0)

    const result = await host.api.select(owner, ticket)
    assert.equal(result.path, experimental)
    assert.equal(host.cwds.get(owner.id), experimental)
    assert.equal(host.cwds.get(other.id), repo)
    assert.deepEqual(host.moves.map(call => call.agentId), [owner.id])
  })

  test('往返不改任何分支、HEAD、暂存内容、未暂存修改或未跟踪文件', async () => {
    const a = makeAgent('dirty')
    const host = makeHost({ [a.id]: repo })
    const mainFile = path.join(repo, '主题.txt')
    const expFile = path.join(experimental, '主题.txt')
    const dirtyFiles = [
      mainFile,
      path.join(repo, '主线草稿.txt'),
      expFile,
      path.join(experimental, '实验草稿.txt'),
    ]

    // 主干同时含已暂存、未暂存和未跟踪内容；目标实验树也有未提交修改和草稿。
    await writeFile(mainFile, '主线暂存行\n', 'utf8')
    await git(repo, ['add', '主题.txt'])
    await writeFile(mainFile, '主线暂存行\n主线未暂存追加\n', 'utf8')
    await writeFile(path.join(repo, '主线草稿.txt'), '主线未跟踪\n', 'utf8')
    await writeFile(expFile, '实验未提交修改\n', 'utf8')
    await writeFile(path.join(experimental, '实验草稿.txt'), '实验未跟踪\n', 'utf8')

    const snapshot = async () => ({
      main: await worktreeState(repo),
      experimental: await worktreeState(experimental),
      detached: await worktreeState(detached),
      registration: await git(repo, ['worktree', 'list', '--porcelain', '-z']),
      dirtyContents: await Promise.all(dirtyFiles.map(file => readFile(file, 'utf8'))),
    })
    const beforeState = await snapshot()
    assert.ok(beforeState.main.status.includes('主题.txt') && beforeState.main.status.includes('主线草稿.txt'))
    assert.ok(beforeState.main.staged.length > 0 && beforeState.main.unstaged.length > 0)
    assert.ok(beforeState.experimental.status.includes('主题.txt') && beforeState.experimental.status.includes('实验草稿.txt'))
    assert.equal(beforeState.main.branch, 'main')
    assert.equal(beforeState.experimental.branch, '实验/中文主题名')

    let listing = await host.api.list(a)
    await host.api.select(a, rowAt(listing, experimental).id)
    assert.deepEqual(await snapshot(), beforeState)
    listing = await host.api.list(a)
    await host.api.select(a, rowAt(listing, repo).id)
    assert.deepEqual(await snapshot(), beforeState)
    assert.equal(host.cwds.get(a.id), repo)
  })

  test('远程会话拒绝 list 与 select，且不移动 cwd', async () => {
    const remote = makeAgent('remote')
    const host = makeHost({ [remote.id]: repo })
    host.remote.add(remote.id)
    await assert.rejects(host.api.list(remote))
    assert.equal(host.moves.length, 0)

    const owner = makeAgent('was-local')
    host.cwds.set(owner.id, repo)
    const listing = await host.api.list(owner)
    host.remote.add(owner.id)
    await assert.rejects(host.api.select(owner, rowAt(listing, experimental).id))
    assert.equal(host.cwds.get(owner.id), repo)
    assert.equal(host.moves.length, 0)
  })

  test('失效会话（isLive=false）拒绝 list 与 select', async () => {
    const agent = makeAgent('expired')
    const host = makeHost({ [agent.id]: repo })
    host.dead.add(agent.id)
    await assert.rejects(host.api.list(agent))

    const owner = makeAgent('becomes-dead')
    host.cwds.set(owner.id, repo)
    const listing = await host.api.list(owner)
    host.dead.add(owner.id)
    await assert.rejects(host.api.select(owner, rowAt(listing, experimental).id))
    assert.equal(host.cwds.get(owner.id), repo)
    assert.equal(host.moves.length, 0)
  })

  test('独立非 Git 目录不能列举；select 只认票据，不认任意路径', async () => {
    const outside = makeAgent('outside')
    const host = makeHost({ [outside.id]: nonGit })
    await assert.rejects(host.api.list(outside))

    const a = makeAgent('tickets-only')
    host.cwds.set(a.id, repo)
    const listing = await host.api.list(a)
    const ticket = rowAt(listing, experimental).id
    for (const arbitraryPath of [nonGit, experimental]) {
      await assert.rejects(host.api.select(a, arbitraryPath))
      assert.equal(host.cwds.get(a.id), repo)
    }
    assert.equal(host.moves.length, 0)
    const result = await host.api.select(a, ticket)
    assert.equal(result.path, experimental)
    assert.equal(host.moves.length, 1)
  })

  test('运行中：list 只读可用，select 拒绝且不调用 move', async () => {
    const a = makeAgent('running', 'running')
    const host = makeHost({ [a.id]: repo })
    const listing = await host.api.list(a)
    assert.equal(listing.cwd, repo)
    assert.equal(listing.rows.length, 3)
    assert.deepEqual(currentPaths(listing), [repo])
    assert.equal(host.moves.length, 0)

    await assert.rejects(host.api.select(a, rowAt(listing, experimental).id))
    assert.equal(host.cwds.get(a.id), repo)
    assert.equal(host.moves.length, 0)
  })

  test('拒绝已删除的注册工作树', async () => {
    const disposable = path.join(root, 'deleted-worktree')
    await git(repo, ['worktree', 'add', '--detach', disposable, baseHead])
    try {
      const a = makeAgent('deleted-target')
      const host = makeHost({ [a.id]: repo })
      const listing = await host.api.list(a)
      const ticket = rowAt(listing, disposable)
      await git(repo, ['worktree', 'remove', disposable])
      await assert.rejects(host.api.select(a, ticket.id))
      assert.equal(host.cwds.get(a.id), repo)
      assert.equal(host.moves.length, 0)
    } finally {
      // 删除成功后这里是无操作保护；若断言前失败，清理仍只触碰夹具临时目录。
      await git(repo, ['worktree', 'remove', disposable]).catch(() => {})
    }
  })

  test('过期票据拒绝分支名、HEAD、路径或身份变化', async t => {
    await t.test('分支名变化', async () => {
      const cwd = path.join(root, 'stale-branch')
      await git(repo, ['worktree', 'add', '-b', '过期/改名前', cwd, baseHead])
      try {
        const a = makeAgent('stale-branch')
        const host = makeHost({ [a.id]: repo })
        const ticket = rowAt(await host.api.list(a), cwd)
        await git(cwd, ['branch', '-m', '过期/改名后'])
        await assert.rejects(host.api.select(a, ticket.id))
        assert.equal(host.cwds.get(a.id), repo)
        assert.equal(host.moves.length, 0)
      } finally {
        await git(repo, ['worktree', 'remove', cwd])
      }
    })

    await t.test('HEAD 变化', async () => {
      const cwd = path.join(root, 'stale-head')
      await git(repo, ['worktree', 'add', '-b', '过期/前进目标', cwd, baseHead])
      try {
        const a = makeAgent('stale-head')
        const host = makeHost({ [a.id]: repo })
        const ticket = rowAt(await host.api.list(a), cwd)
        await writeFile(path.join(cwd, '推进.txt'), '新提交\n', 'utf8')
        await git(cwd, ['add', '--all'])
        await git(cwd, ['commit', '-m', '推进目标 HEAD'])
        await assert.rejects(host.api.select(a, ticket.id))
        assert.equal(host.cwds.get(a.id), repo)
        assert.equal(host.moves.length, 0)
      } finally {
        await git(repo, ['worktree', 'remove', cwd])
      }
    })

    await t.test('路径变化', async () => {
      const cwd = path.join(root, 'stale-path')
      const moved = path.join(root, 'stale-path-moved')
      await git(repo, ['worktree', 'add', '-b', '过期/移动目标', cwd, baseHead])
      try {
        const a = makeAgent('stale-path')
        const host = makeHost({ [a.id]: repo })
        const ticket = rowAt(await host.api.list(a), cwd)
        await git(repo, ['worktree', 'move', cwd, moved])
        await assert.rejects(host.api.select(a, ticket.id))
        assert.equal(host.cwds.get(a.id), repo)
        assert.equal(host.moves.length, 0)
      } finally {
        await git(repo, ['worktree', 'remove', moved]).catch(() => {})
      }
    })

    await t.test('路径、分支名、HEAD 相同但工作树身份重建', async () => {
      const cwd = path.join(root, 'stale-identity')
      const branch = '过期/身份证'
      await git(repo, ['worktree', 'add', '-b', branch, cwd, baseHead])
      try {
        const a = makeAgent('identity-owner')
        const observer = makeAgent('identity-observer')
        const host = makeHost({ [a.id]: repo, [observer.id]: repo })
        const ticket = rowAt(await host.api.list(a), cwd)
        await git(repo, ['worktree', 'remove', cwd])
        await git(repo, ['worktree', 'add', cwd, branch])

        // 用另一个会话观察重建结果，避免覆盖原会话持有的票据。
        const rebuilt = rowAt(await host.api.list(observer), cwd)
        assert.equal(rebuilt.path, ticket.path)
        assert.equal(rebuilt.branch, ticket.branch)
        assert.equal(rebuilt.head, ticket.head)
        await assert.rejects(host.api.select(a, ticket.id))
        assert.equal(host.cwds.get(a.id), repo)
        assert.equal(host.moves.length, 0)
      } finally {
        await git(repo, ['worktree', 'remove', cwd]).catch(() => {})
      }
    })
  })

  test('取消：list/select 的 signal 生效，move 进行中取消则 reject 且不提交 cwd', { timeout: 10000 }, async () => {
    const a = makeAgent('cancel')
    const host = makeHost({ [a.id]: repo })
    const alreadyAborted = new AbortController()
    alreadyAborted.abort()
    await assert.rejects(host.api.list(a, alreadyAborted.signal))
    assert.equal(host.cwds.get(a.id), repo)
    assert.equal(host.moves.length, 0)

    const listing = await host.api.list(a)
    const ticket = rowAt(listing, experimental)
    await assert.rejects(host.api.select(a, ticket.id, alreadyAborted.signal))
    assert.equal(host.cwds.get(a.id), repo)
    assert.equal(host.moves.length, 0)

    const entered = Promise.withResolvers()
    let moveSignal
    const slow = makeHost(
      { [a.id]: repo },
      {
        move: (_agent, _target, signal) => {
          moveSignal = signal
          // 宿主取消时不写入 cwds，模拟 set 在提交前被取消。
          return new Promise((_resolve, reject) => {
            const fail = () => reject(abortError(signal))
            if (signal.aborted) return fail()
            signal.addEventListener('abort', fail, { once: true })
            entered.resolve()
          })
        },
      },
    )
    const fresh = await slow.api.list(a)
    const nextTicket = rowAt(fresh, experimental)
    const controller = new AbortController()
    const pending = slow.api.select(a, nextTicket.id, controller.signal)
    await entered.promise
    controller.abort()
    await assert.rejects(pending)
    assert.equal(slow.cwds.get(a.id), repo)
    assert.equal(slow.moves.length, 1)
    assert.equal(moveSignal.aborted, true)
  })
})
