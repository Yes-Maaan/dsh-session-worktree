// Pure display model. Never attach Sessions to virtual identifiers or write to the registry.
export function worktreeViewModel() {
  const keyOf = p => typeof p === 'string' ? (/^[a-z]:[\\/]/i.test(p)
    ? p.replaceAll('\\', '/').toLowerCase() : p).replace(/\/+$/, '') : ''
  const under = (dir, root) => !!root && (dir === root || dir.startsWith(root + '/'))
  // The environment stream can lead the Workspace row. Like DSH's own New
  // Session action, use the first resource and fall back to the wire path while
  // the environment is still loading. Never treat an extra folder as a root.
  function workspaceRows(items, environments) {
    if (!environments?.length) return items
    const main = new Map(environments.map(env => [env.environmentId, env.resources?.[0]]))
    let changed = false
    const rows = items.map(w => {
      const folder = main.get(w.defaultEnvironmentId)
      if (folder?.kind !== 'dir' || !folder.path || folder.path === w.path) return w
      changed = true
      return { ...w, path: folder.path }
    })
    return changed ? rows : items
  }

  function indexWorkspaces(items) {
    const index = new Map()
    for (const w of items) {
      const path = keyOf(w.path)
      // Several workspace environments can now share their main folder. An
      // ambiguous directory is left to DSH's individual native workspace rows.
      if (path) index.set(path, index.has(path) ? null : w)
    }
    return index
  }

  // In 0.3 the list area has one body. In 0.4 it contains separate conditional
  // search and list bodies. Preserve any siblings and replace only the tree.
  function mapTreeBody(body, isTree, replace) {
    if (!Array.isArray(body)) return isTree(body) ? replace(body) : body
    const index = body.findIndex(isTree)
    if (index === -1) return body
    const next = body.slice()
    next[index] = replace(body[index])
    return next
  }

  function cwd(list, id) {
    const row = list.byId?.[id]
    const w = row?.projectionValues?.workingDirectory ?? list.projectionsBySession?.[id]?.values?.workingDirectory
    return typeof w === 'string' ? w : w?.path ?? row?.cwd
  }
  function topLevel(list, id) {
    const item = list.byId?.[id]
    return item && item.origin !== 'subagent' && item.origin !== 'side' && !item.remote && !item.remoteMachineId &&
      !item.remoteWorkspace && !item.projectionValues?.remoteWorkspace && !list.projectionsBySession?.[id]?.values?.remoteWorkspace &&
      !item.projectionValues?.workingDirectoryHost && !list.projectionsBySession?.[id]?.values?.workingDirectoryHost
  }

  // Git panel queries resolve the original Session directory. After editing
  // the main folder, a Session from the previous folder is not a safe probe.
  function probeFor(workspace, list, archived) {
    const members = workspace.sessionIds.filter(id => !archived.has(id) && topLevel(list, id)).sort()
    const exact = members.find(id => keyOf(list.byId[id].cwd) === keyOf(workspace.path))
    if (exact || !workspace.defaultEnvironmentId) return { id: exact ?? members[0] }
    return { changed: members.some(id => !!list.byId[id].cwd) }
  }
  function rowsFromPanel(value, root) {
    if (value?.kind !== 'repo-list' || !Array.isArray(value.repos) || value.worktrees === 'failed') return []
    const main = value.repos.find(r => r.role === 'main' && !r.disabled && keyOf(r.root) === keyOf(root))
    if (!main) return []
    return value.repos.filter(r => !r.disabled && (r === main || (r.role === 'linked' &&
      (r.primaryRoot ? keyOf(r.primaryRoot) === keyOf(root) : r.anchorPath === main.path))))
      .map(r => ({ main: r === main, branch: r.branch ?? '', path: r.root, head: '' }))
  }

  // Mirror DSH's sessionVisible / currentRowSessionId rules. An inactive blank
  // is a placeholder, while the blank the user just opened must stay reachable.
  function visibleSessions(list, current, archived, filter) {
    const seen = new Set()
    while (current && !seen.has(current)) {
      const row = list.byId[current]
      if (!row || !['side', 'subagent'].includes(row.origin) || !row.parentId) break
      seen.add(current)
      current = row.parentId
    }
    const visible = new Set()
    for (const [id, row] of Object.entries(list.byId)) {
      if (!row || row.origin === 'side' || row.origin === 'subagent' || (row.blank && id !== current)) continue
      if (filter === 'show' || archived.has(id) === (filter === 'only')) visible.add(id)
    }
    return visible
  }

  // Snapshot just membership. Status ticks, title streaming and token counters belong to the
  // native browser, not the Git tree. Reusing the same array also keeps its layout effects idle.
  function membership(items, list, inventory, active, override, visible) {
    const branches = [...inventory.values()].flat()
    if (!branches.length) return ''
    const roots = branches.map(b => keyOf(b.path))
    const records = []
    for (const id of list.ids ?? Object.keys(list.byId)) {
      if (!topLevel(list, id)) continue
      const path = keyOf(id === active && override ? override : cwd(list, id))
      if (roots.some(root => under(path, root))) records.push([id, path])
    }
    const order = items.map(w => [w.workspaceId, w.defaultEnvironmentId, w.path, w.title, w.sessionIds])
    const visibility = visible && items.map(w => w.sessionIds.filter(id => visible.has(id)))
    if (visible) for (const record of records) record.push(visible.has(record[0]))
    return JSON.stringify([order, records.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0), visibility])
  }

  function groupPath(parent, path, main) {
    const base = parent.replace(/[\\/]+$/, '')
    const win = /^[a-z]:[\\/]/i.test(parent)
    const slash = win && parent.includes('\\') ? '\\' : '/'
    if (main) return base + slash + '.'
    if (under(keyOf(path), keyOf(base))) {
      const rest = path.slice(base.length)
      return base + (win ? rest.replace(/[\\/]/g, slash) : rest)
    }
    // A sibling checkout can still be addressed from the project by a valid, copyable
    // relative path. Other drives cannot be addressed this way, so retain their own root.
    const split = p => win ? p.split(/[\\/]/) : p.split('/')
    const a = split(base), b = split(path)
    const equal = (a,b) => win ? a.toLowerCase() === b.toLowerCase() : a === b
    let shared = 0
    while (shared < a.length && shared < b.length && equal(a[shared],b[shared])) shared++
    if (shared === 0) return path
    return [base, ...Array(a.length - shared).fill('..'), ...b.slice(shared)].join(slash)
  }

  function project(items, list, inventory, active, override, detached) {
    const virtual = new Map(), additions = new Map(), moved = new Set(), owners = new Map()
    const registered = indexWorkspaces(items)
    const sorted = [...registered.keys()].sort((a, b) => b.length - a.length)
    for (const ws of items) for (const id of ws.sessionIds) owners.set(id, ws)
    const rootForId = new Map()
    const candidates = new Map()
    for (const ws of items) {
      const root = keyOf(ws.path)
      const known = inventory.get(root)
      if (!registered.get(root)) continue
      if (!known?.some(r => r.main && keyOf(r.path) === root) || known.length < 2) continue
      const nodes = []
      for (const row of [...known].sort((a,b) => Number(b.main)-Number(a.main))) {
        const real = keyOf(row.path)
        if (!real || candidates.has(real) || !row.main && real === root) continue
        const existing = registered.get(real)
        if (existing === null) continue
        if (!row.main && existing && existing !== ws) {
          candidates.set(real, existing.workspaceId)
          continue
        }
        const id = 'git-tree:' + ws.workspaceId + ':' + encodeURIComponent(real)
        if (items.some(item => item.workspaceId === id)) continue
        const displayPath = groupPath(ws.path, row.path, row.main)
        const title = row.branch || (detached + ' · ' + (row.head?.slice(0,8) || row.path.split(/[\\/]/).at(-1)))
        const item = { ...ws, workspaceId: id, path: displayPath, title, sessionIds: [] }
        nodes.push(item)
        virtual.set(id, { row, parent: ws.workspaceId, item, registered: row.main ? ws.workspaceId : undefined })
        candidates.set(real, id)
      }
      additions.set(ws.workspaceId, nodes)
    }
    if (!virtual.size) return { items, virtual, rootForId }
    const destinations = [...candidates.keys()].sort((a,b) => b.length-a.length)
    const realMembers = new Map()
    // Preserve each Workspace's saved ordering. The original browser still applies its own filters and sort mode.
    const sequence = new Set([...items.flatMap(w => w.sessionIds), ...(list.ids || [])])
    for (const id of sequence) {
      if (!topLevel(list, id)) continue
      const owner = owners.get(id)
      if (owner && registered.get(keyOf(owner.path)) === null) continue
      const location = keyOf(id === active && override ? override : cwd(list, id) ?? owner?.path)
      const best = destinations.find(k => under(location, k))
      if (!best || sorted.some(k => k.length > best.length && under(location, k))) continue
      const dest = candidates.get(best)
      const group = virtual.get(dest)
      if (!group && owners.get(id)?.workspaceId === dest) continue
      moved.add(id)
      if (group) {
        group.item.sessionIds.push(id)
        rootForId.set(id, group.parent)
      } else {
        if (!realMembers.has(dest)) realMembers.set(dest, [])
        realMembers.get(dest).push(id)
      }
    }
    const visible = []
    for (const w of items) {
      const own = w.sessionIds.filter(id => !moved.has(id))
      const borrowed = realMembers.get(w.workspaceId) || []
      visible.push(own.length === w.sessionIds.length && !borrowed.length ? w : { ...w, sessionIds: [...own, ...borrowed] })
      const children = additions.get(w.workspaceId) || []
      const ranked = row => virtual.get(row.workspaceId).row.main ? 0 : row.sessionIds.length ? 1 : 2
      children.sort((a,b) => ranked(a) - ranked(b))
      visible.push(...children)
    }
    return { items: visible, virtual, rootForId }
  }

  // The native tree derives ancestry from path prefixes. Prefer the actual shared
  // parent of the linked checkouts (e.g. .local). If none exists, a dot segment
  // gives the collection a distinct key while keeping every displayed path valid.
  function groupWorktrees(view, workspaces, inventory, { label, emptyLabel, visible }) {
    const collections = new Map()
    const externalEmpty = new Map()
    const branches = new Map(view.virtual)
    const registered = indexWorkspaces(view.items)
    const positions = new Map()
    const nested = new Set()
    for (const ws of workspaces) {
      const known = inventory.get(keyOf(ws.path))
      if (!known?.length || ![...view.virtual.values()].some(g => g.parent === ws.workspaceId && g.row.main)) continue
      for (const row of known) {
        const item = !row.main && registered.get(keyOf(row.path))
        if (!item || item.workspaceId === ws.workspaceId || branches.has(item.workspaceId)) continue
        branches.set(item.workspaceId, { row, parent: ws.workspaceId, item, registered: item.workspaceId })
      }
      const linked = [...branches.values()].filter(group => group.parent === ws.workspaceId && !group.row.main)
      if (!linked.length) continue
      const key = 'git-linked:' + ws.workspaceId
      if (view.items.some(w => w.workspaceId === key)) continue
      const base = ws.path.replace(/[\\/]+$/, '')
      const slash = base.includes('\\') ? '\\' : '/'
      const rootKey = keyOf(base)
      const paths = linked.map(g => keyOf(g.row.path))
      const prefix = paths[0].slice(rootKey.length + 1).split('/')[0]
      const common = rootKey + '/' + prefix
      const shared = prefix && paths.every(p => p.startsWith(common + '/')) &&
        !workspaces.some(item => under(keyOf(item.path), common) && !paths.includes(keyOf(item.path)))
      const path = shared ? base + slash + linked[0].row.path.slice(base.length + 1, base.length + 1 + prefix.length)
        : base + slash + slash + '.'
      const folder = { ...ws, workspaceId: key, path, title: label(linked.length), sessionIds: [] }
      collections.set(key, { parent: ws.workspaceId, count: linked.length })
      const children = [], empty = []
      const emptyKey = 'git-empty:' + ws.workspaceId
      // DSH derives parents from unnormalized path prefixes. A display-only
      // dot segment adds one fold level while still resolving to the real path.
      const emptyPath = path + slash + '.'
      for (const group of linked) {
        const display = groupPath(ws.path, group.row.path, false)
        const childPath = display.startsWith(base + slash) ? path + display.slice(shared ? path.length : base.length) : display
        const tucked = !group.item.sessionIds.some(id => visible.has(id))
        const within = childPath.startsWith(path + slash)
        const item = { ...group.item, path: tucked && within ? emptyPath + childPath.slice(path.length) : childPath,
          title: group.row.branch || group.item.title }
        // A different drive cannot be addressed relative to this collection.
        // Its hover and copy path must remain truthful, so gate its visibility separately.
        if (tucked && !within) externalEmpty.set(item.workspaceId, [ws.workspaceId, key, emptyKey])
        nested.add(item.workspaceId)
        if (tucked) empty.push(item)
        else children.push(item)
        branches.set(item.workspaceId, { ...group, collection: key, item })
      }
      if (empty.length) {
        collections.set(emptyKey, { parent: ws.workspaceId, collection: key, count: empty.length })
        const includesHidden = empty.some(item => item.sessionIds.length > 0)
        children.push({ ...folder, workspaceId: emptyKey, path: emptyPath, title: emptyLabel(empty.length, includesHidden) }, ...empty)
      }
      positions.set(ws.workspaceId, [folder, ...children])
    }
    const items = []
    for (const w of view.items) {
      if (nested.has(w.workspaceId)) continue
      items.push(w)
      const group = branches.get(w.workspaceId)
      if (group?.row.main) items.push(...(positions.get(group.parent) ?? []))
    }
    return { ...view, items, virtual: branches, collections, externalEmpty }
  }

  function treeItems(scope, expansion) {
    if (!scope?.externalEmpty.size) return scope?.items
    return scope.items.filter(item => !scope.externalEmpty.get(item.workspaceId)?.some(key => expansion[key] === false))
  }

  function treeExpansion(scope, original, expanded) {
    const result = { ...original, ...expanded }
    if (!scope) return result
    for (const key of scope.collections.keys()) result[key] ??= false
    for (const [key, group] of scope.virtual) result[key] ??= group.row.main && group.item.sessionIds.length > 0
    return result
  }
  function revealGroup(old, key, group) {
    if (!group) return old
    const keys = [group.parent, group.collection, key].filter(Boolean)
    if (keys.every(id => old[id] === true)) return old
    return { ...old, ...Object.fromEntries(keys.map(id => [id, true])) }
  }

  // A directory identifies which Workspace to register. Never use it as a
  // Session creation payload: the blank composer requires actual membership.
  function creationTarget(group, workspaces, rows) {
    if (!group?.row || !Array.isArray(rows)) return null
    const parent = workspaces.find(w => w.workspaceId === group.parent)
    if (!parent || !rows.some(r => r.main && keyOf(r.path) === keyOf(parent.path))) return null
    const matches = rows.filter(r => keyOf(r.path) === keyOf(group.row.path))
    const row = matches[0]
    if (matches.length !== 1 || row.main !== group.row.main || row.branch !== group.row.branch ||
        !/^(?:[a-z]:[\\/]|\/(?!\/))/i.test(row.path) || /[\0\r\n\ufffd]/.test(row.path) ||
        row.path.split(/[\\/]/).some(part => part === '.' || part === '..')) return null
    const registered = workspaces.filter(w => keyOf(w.path) === keyOf(row.path))
    if (registered.length > 1 || (group.registered && registered[0]?.workspaceId !== group.registered)) return null
    return registered.length ? { workspaceId: registered[0].workspaceId } : { path: row.path }
  }

  // Workspaces and Sessions are delivered on separate streams. Check the same
  // ownership predicate as DSH's blank composer, including a delayed feed.
  function waitForMembership(source, id, workspaceId, path, signal, sessionSource) {
    return new Promise((resolve, reject) => {
      let stop, stopSessions, done = false
      function finish(value, error) {
        if (done) return
        done = true
        stop?.()
        stopSessions?.()
        signal.removeEventListener('abort', abort)
        if (error) reject(error)
        else resolve(value)
      }
      function abort() { finish(false, signal.reason) }
      function check() {
        if (signal.aborted) return abort()
        const state = source.getSnapshot()
        if (state.phase !== 'ready' || state.state === 'loading') return
        const expected = state.items.find(w => w.workspaceId === workspaceId)
        if (!expected || keyOf(expected.path) !== keyOf(path) || state.archivedSessionIds?.includes(id)) return finish(false)
        const owners = state.items.filter(w => w.sessionIds.includes(id))
        if (!owners.length) return
        if (owners.length !== 1 || owners[0] !== expected) return finish(false)
        if (sessionSource) {
          const list = sessionSource.getSnapshot()
          const actual = cwd(list, id)
          // A workspaceId-only creation first publishes a placeholder without
          // cwd. Wait for the real catalog entry before navigating to it.
          if (!actual) return
          if (!topLevel(list, id) || keyOf(actual) !== keyOf(path)) return finish(false)
        }
        finish(true)
      }
      signal.addEventListener('abort', abort, { once: true })
      stop = source.subscribe(check)
      if (!done && sessionSource) stopSessions = sessionSource.subscribe(check)
      if (done) { stop(); stopSessions?.() }
      else check()
    })
  }

  async function ensureWorkspace(target, expectedPath, api, signal) {
    signal.throwIfAborted()
    if (!api.allowed(target)) throw Error('createDenied')
    const workspace = target.workspaceId ? api.workspaces().find(w => w.workspaceId === target.workspaceId)
      : await api.register({ path: target.path })
    signal.throwIfAborted()
    if (!workspace?.workspaceId || keyOf(workspace.path) !== keyOf(expectedPath)) throw Error('workspaceMismatch')
    const listed = api.workspaces().filter(w => keyOf(w.path) === keyOf(expectedPath))
    if (listed.length !== 1 || listed[0].workspaceId !== workspace.workspaceId) throw Error('workspaceMismatch')
    const request = { workspaceId: workspace.workspaceId }
    if (!api.allowed(request)) throw Error('createDenied')
    return request
  }

  // Reuse only an untouched blank from this exact Workspace. A blank originally
  // created here can now have a different workingDirectory, so check both.
  function sessionRequest(request, expectedPath, api) {
    const list = api.sessions?.()
    if (!list) return request
    const snapshot = api.source.getSnapshot()
    const workspace = snapshot.items.find(w => w.workspaceId === request.workspaceId)
    const path = keyOf(expectedPath)
    if (!workspace || keyOf(workspace.path) !== path) throw Error('workspaceMismatch')
    const candidates = workspace.sessionIds.filter(id => {
      const row = list.byId[id]
      return row?.blank && !row.running && topLevel(list, id) && !snapshot.archivedSessionIds.includes(id) &&
        keyOf(row.cwd) === path && keyOf(cwd(list, id)) === path
    })
    const id = candidates.find(key => list.byId[key].retainedBy?.mainView > 0) ?? candidates[0]
    if (!id) return request
    const preset = list.projectionsBySession?.[id]?.values?.agentPreset ?? list.byId[id].projectionValues?.agentPreset
    return { ...request, sessionId: id, ...(typeof preset === 'string' && preset ? { agentPreset: preset } : {}) }
  }

  function createSessionLauncher(timeoutMs = 20000) {
    let pending = false
    return async function launch(group, api) {
      if (pending) return 'pending'
      pending = true
      const timeout = new AbortController()
      const timer = setTimeout(() => timeout.abort(new DOMException('deadline', 'TimeoutError')), timeoutMs)
      const signal = api.signal ? AbortSignal.any([api.signal, timeout.signal]) : timeout.signal
      let stage = 'verifyFailed'
      let stopWaiting
      const abort = () => signal.aborted || api.cancelled()
      async function run() {
        if (abort()) return 'cancelled'
        const rows = await api.discover(signal)
        if (abort()) return 'cancelled'
        if (!rows) return 'verifyFailed'
        const target = creationTarget(group, api.workspaces(), rows)
        if (!target) return 'staleTree'
        stage = 'workspaceFailed'
        const request = await ensureWorkspace(target, group.row.path, api, signal)
        if (abort()) return 'cancelled'
        if (!target.workspaceId) {
          // Registering can outlast a checkout change. Recheck before minting the Session.
          stage = 'verifyFailed'
          const current = await api.discover(signal)
          if (abort()) return 'cancelled'
          if (creationTarget(group, api.workspaces(), current)?.workspaceId !== request.workspaceId) return 'staleTree'
        }
        if (!api.allowed(request)) return 'createDenied'
        stage = 'createFailed'
        const id = await api.create(sessionRequest(request, group.row.path, api))
        if (abort()) return 'cancelled'
        if (!id) return 'createFailed'
        stage = 'bindingPending'
        if (!api.directory(id) && api.refreshSessions) void api.refreshSessions().catch(() => {})
        if (!await waitForMembership(api.source, id, request.workspaceId, group.row.path, signal, api.sessionSource)) return 'wrongTree'
        if (abort()) return 'cancelled'
        const directory = api.directory(id)
        if (!directory || keyOf(directory) !== keyOf(group.row.path)) return 'wrongTree'
        // DSH's successful openSession cancels the current navigation token itself.
        signal.removeEventListener('abort', stopWaiting)
        api.open(id, request.workspaceId)
        return 'opened'
      }
      try {
        const cancelled = new Promise((_,reject) => {
          stopWaiting = () => reject(signal.reason)
          if (signal.aborted) reject(signal.reason)
          else signal.addEventListener('abort', stopWaiting, { once: true })
        })
        return await Promise.race([run(), cancelled])
      } catch (err) {
        if (api.cancelled() || api.signal?.aborted) return 'cancelled'
        if (['workspaceMismatch', 'createDenied'].includes(err?.message)) return err.message
        if (err?.rpcError?.code === 'session/workspace-attach-failed') return 'bindingPending'
        if (timeout.signal.aborted && stage === 'workspaceFailed') return 'workspaceUnknown'
        if (timeout.signal.aborted && stage === 'createFailed') return 'createUnknown'
        return stage
      } finally { clearTimeout(timer); signal.removeEventListener('abort', stopWaiting); timeout.abort(); pending = false }
    }
  }
  // Virtual worktrees are never durable workspace IDs. Map ordering changes back to real
  // membership, retaining slots occupied by members of other worktrees in the project.
  function mergeOrder(source, original, reordered) {
    const selected = new Set(reordered)
    const members = new Set(source)
    const ordered = [...new Set([...original, ...source])].filter(id => members.has(id))
    const replacement = [...new Set(reordered)].filter(id => members.has(id))
    let offset = 0
    return ordered.map(id => selected.has(id) ? replacement[offset++] : id)
  }
  function mapDrag(workspaces, virtual, key, order) {
    const realKey = virtual.get(key)?.registered ?? virtual.get(key)?.parent ?? key
    if (realKey === '') return [realKey, order]
    const owner = workspaces.find(w => w.workspaceId === realKey)
    if (!owner || order.some(id => !owner.sessionIds.includes(id))) return null
    return [realKey, mergeOrder(owner.sessionIds, owner.sessionIds, order)]
  }

  const gitId = 'git-worktrees'
  const modes = ['workspace', 'workspace-tree', 'flat']
  function withGitOption(menu, enabled, label, icon, setEnabled) {
    if (!Array.isArray(menu?.items) || !Array.isArray(menu.selectedIds) ||
        typeof menu.onSelect !== 'function' || typeof menu.onClose !== 'function') return null
    const ids = menu.items.map(row => row.id)
    const start = ids.indexOf('group-by')
    const end = ids.indexOf('order-by-separator')
    if (start < 0 || end !== start + 4 || !modes.every((id,i) => ids[start+i+1] === id) || ids.includes(gitId)) return null
    const items = [...menu.items]
    items.splice(end, 0, { id: gitId, label, icon })
    return {
      items,
      selectedIds: enabled ? [gitId, ...menu.selectedIds.filter(id => !modes.includes(id))] : menu.selectedIds,
      onSelect(id) {
        if (id === gitId) {
          menu.onClose()
          setEnabled(true)
          return
        }
        if (modes.includes(id)) setEnabled(false)
        menu.onSelect(id)
      },
    }
  }
  return { keyOf, cwd, topLevel, workspaceRows, indexWorkspaces, probeFor, mapTreeBody, rowsFromPanel, project, membership, visibleSessions, mapDrag, withGitOption, groupPath,
    groupWorktrees, treeExpansion, treeItems, revealGroup, creationTarget, createSessionLauncher, waitForMembership, ensureWorkspace }
}
