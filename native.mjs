// The supported DSH releases have no per-group slot. Limit adaptation to the existing
// view menu and final list. Registry, ordering, dialogs and search see real data.
export function mountNativeTree(ctx, React, model, { choose, icon, usePicker, activeId, send, t }) {
  const { createElement: h, cloneElement, isValidElement, useState, useMemo, useEffect, useCallback } = React
  const { keyOf, cwd, topLevel, workspaceRows, indexWorkspaces, probeFor, mapTreeBody, rowsFromPanel, project, membership, visibleSessions, mapDrag, withGitOption,
    groupWorktrees, treeExpansion, treeItems, revealGroup, createSessionLauncher, ensureWorkspace, waitForMembership } = model
  const name = 'sidebar.workspaces'
  const prefix = 'session-worktree-picker.'
  const gitSlot = prefix + 'gitTree'
  const lifetime = new AbortController()
  const launch = createSessionLauncher()
  ctx.effect(() => () => lifetime.abort())

  const environments = ctx.workspaces.environments
  const readEnvironments = () => environments?.getSnapshot()
  const watchEnvironments = notify => environments ? environments.subscribe(notify) : () => {}
  // In 0.4 the list and environment projections share the same notifier.
  const source = {
    subscribe: notify => ctx.workspaces.list.subscribe(notify),
    getSnapshot() {
      const state = ctx.workspaces.list.getSnapshot()
      const items = workspaceRows(state.items, readEnvironments())
      return items === state.items ? state : { ...state, items }
    },
  }
  const workspaceAPI = canRegister => ({
    source,
    workspaces: () => source.getSnapshot().items,
    register: input => ctx.workspaces.create(input),
    allowed: target => target.workspaceId
      ? ctx.remoteAccess.source('workspace', target.workspaceId, 'session/create').getSnapshot()
      : canRegister,
  })

  // Older versions created a cwd-only blank. Bind only on a user gesture and
  // keep its ID, draft, preset, current checkout and navigation untouched.
  function Repair({ sessionId, useSessions, useWorkspaces, useAccess, useRemoteAccess }) {
    const allowed = useAccess('commands/execute')
    const canRegister = useRemoteAccess('workspace/create')
    const list = useSessions(state => state)
    const state = useWorkspaces(snapshot => snapshot)
    const [busy, setBusy] = useState(false)
    const pending = React.useRef(null)
    useEffect(() => () => { pending.current?.abort() }, [sessionId])
    const location = cwd(list, sessionId)
    const header = list.byId[sessionId]
    if (!allowed || state.phase !== 'ready' || state.state === 'loading' || !header?.blank || !location ||
        !topLevel(list, sessionId) || keyOf(header.cwd) !== keyOf(location) || activeId(list) !== sessionId ||
        state.archivedSessionIds.includes(sessionId) || state.items.some(w => w.sessionIds.includes(sessionId))) return null
    const existing = source.getSnapshot().items.find(w => keyOf(w.path) === keyOf(location))
    // A linked checkout may be a sibling of its main checkout. Eligibility is
    // proven from Git and the Session header on click, never from a path prefix.
    if (!existing && !canRegister) return null
    async function repair() {
      if (pending.current) return
      const request = pending.current = new AbortController()
      const signal = AbortSignal.any([lifetime.signal, request.signal, AbortSignal.timeout(25000)])
      setBusy(true)
      try {
        const preview = await send(sessionId, 'list', signal)
        const row = preview.rows.find(r => r.current)
        if (preview.busy || !row || row.main || keyOf(row.path) !== keyOf(location)) throw Error('verifyFailed')
        const api = workspaceAPI(canRegister)
        const target = existing ? { workspaceId: existing.workspaceId } : { path: row.path }
        if (activeId(ctx.sessions.list.getSnapshot()) !== sessionId) return
        const { workspaceId } = await ensureWorkspace(target, row.path, api, signal)
        const bound = await send(sessionId, 'bind ' + row.id, signal)
        if (bound.workspaceId !== workspaceId || !await waitForMembership(api.source, sessionId, workspaceId, row.path, signal)) {
          throw Error('workspaceMismatch')
        }
        ctx.contextMenus.notify(t('bound'), true)
      } catch (err) {
        if (!request.signal.aborted && !lifetime.signal.aborted && activeId(ctx.sessions.list.getSnapshot()) === sessionId) {
          ctx.contextMenus.notify(t(err?.message === 'createDenied' ? 'createDenied' : 'repairFailed'), false)
        }
      } finally {
        if (!request.signal.aborted) setBusy(false)
        if (pending.current === request) pending.current = null
      }
    }
    return h('button', { type: 'button', disabled: busy, className: 'swp-bind', title: `${t('bindTree')} · ${location}`,
      onClick: repair }, busy ? t('binding') : t('bindTree'))
  }
  ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({ name: 'conversation.hero.options',
    id: prefix + 'bind', order: -10 }, Repair))

  // Read on explicit Git view entry or workspace expansion only. No command is sent
  // to an idle Session. A partial/failed panel answer never authorizes a switch.
  async function discover(workspace, sessionId, signal) {
    const rpc = ctx.get('connection')?.rpc
    if (!rpc?.call) return null
    const request = { sessionId, query: { kind: 'repo-list' } }
    const reply = await rpc.call('/api', 'dbGitPanel/query', { args: { request } },
      AbortSignal.any([signal, lifetime.signal, AbortSignal.timeout(12000)]))
    const value = reply?.ok && reply.value?.ok && reply.value.value
    if (value?.kind !== 'repo-list' || value.worktrees === 'failed' || value.worktreesTruncated) return null
    return rowsFromPanel(value, workspace.path)
  }

  // The Git-specific hooks, inventory and row connectors exist only in the fourth mode.
  function GitTree({ source, useRemoteAccess }) {
    const props = source.props
    const { list, rowState, groupExpansion, workspaceReady } = props
    const folders = React.useSyncExternalStore(watchEnvironments, readEnvironments)
    const workspaces = useMemo(() => workspaceRows(props.workspaces, folders), [props.workspaces, folders])
    const picker = usePicker()
    const user = activeId(list)
    const here = keyOf(cwd(list, user))
    const owner = workspaces.find(w => w.sessionIds.includes(user))?.workspaceId ??
      workspaces.filter(w => here === keyOf(w.path) || here.startsWith(keyOf(w.path) + '/'))
        .sort((a,b) => b.path.length - a.path.length)[0]?.workspaceId
    const canRegister = useRemoteAccess('workspace/create')
    const creating = React.useRef(null)
    const [working, setWorking] = useState(null)
    useEffect(() => () => { creating.current?.abort() }, [])
    const [expanded, setExpanded] = useState({})
    const [data, setData] = useState(() => new Map())
    const [progress, setProgress] = useState({ key: null, failed: false })
    const [retry, setRetry] = useState(0)
    const archived = new Set(rowState.archivedSessionIds)
    const byPath = useMemo(() => indexWorkspaces(workspaces), [workspaces])
    let conflict = false, changedFolder = false
    const targets = []
    if (workspaceReady) for (const w of workspaces) {
      if (!w.path || w.remote || w.remoteMachineId || w.remoteWorkspace || w.isRemote) continue
      const containsCurrent = !!here && here.startsWith(keyOf(w.path) + '/')
      if (!(expanded[w.workspaceId] ?? groupExpansion[w.workspaceId]) && w.workspaceId !== owner && !containsCurrent) continue
      if (byPath.get(keyOf(w.path)) === null) { conflict = true; continue }
      const probe = probeFor(w, list, archived)
      if (probe.changed) changedFolder = true
      if (probe.id) targets.push([w, probe.id])
    }
    const queue = JSON.stringify([retry, targets.map(([w,id]) => [w.workspaceId, w.path, id])])
    const remember = useCallback((path, rows) => {
      const root = keyOf(path)
      const clean = rows.map(({ path, main, branch, head }) => ({ path, main, branch, head }))
      setData(old => {
        if (JSON.stringify(old.get(root) ?? []) === JSON.stringify(clean)) return old
        const next = new Map(old)
        if (clean.length > 1) next.set(root, clean)
        else next.delete(root)
        return next
      })
    }, [])
    useEffect(() => {
      const controller = new AbortController()
      const signal = controller.signal
      async function refresh() {
        let failed = false
        for (const [w, id] of targets) {
          if (signal.aborted || lifetime.signal.aborted) return
          const rows = await discover(w, id, signal).catch(() => null)
          if (signal.aborted || lifetime.signal.aborted) return
          if (!rows) failed = true
          remember(w.path, rows ?? [])
        }
        if (!signal.aborted) setProgress({ key: queue, failed })
      }
      void refresh()
      return () => controller.abort()
    }, [queue, remember])
    useEffect(() => {
      const root = picker.rows.find(row => row.main)?.path
      if (root && picker.sessionId === user) remember(root, picker.rows)
    }, [picker.rows, picker.sessionId, user, remember])
    const override = picker.sessionId === user ? picker.saved?.path : undefined
    const visible = visibleSessions(list, user, archived, rowState.archivedFilter)
    const identity = membership(workspaces, list, data, user, override, visible)
    const detached = t('detached')
    const other = t('otherTrees')
    const empty = t('emptyTrees')
    const hidden = t('noVisibleTrees')
    const scope = useMemo(() => {
      if (!workspaceReady || !data.size) return null
      const view = project(workspaces, list, data, user, override, detached)
      if (!view.virtual.size) return null
      return groupWorktrees(view, workspaces, data, {
        label: count => `${other} (${count})`,
        emptyLabel: (count, filtered) => `${filtered ? hidden : empty} (${count})`, visible,
      })
    }, [workspaceReady, identity, data, detached, other, empty, hidden])
    const currentGroup = scope?.items.find(w => w.sessionIds.includes(user))?.workspaceId
    const currentParent = scope?.virtual.get(currentGroup)?.parent
    const reveal = props.revealSessionId ?? user
    const revealKey = scope?.items.find(w => w.sessionIds.includes(reveal))?.workspaceId
    const revealParent = scope?.virtual.get(revealKey)?.parent
    useEffect(() => {
      if (revealParent) setExpanded(old => revealGroup(old, revealKey, scope.virtual.get(revealKey)))
    }, [revealKey, revealParent, reveal])
    const expansion = useMemo(() => treeExpansion(scope, groupExpansion, expanded), [scope, groupExpansion, expanded])
    const displayed = useMemo(() => treeItems(scope, expansion), [scope, expansion])
    const toggle = useCallback((key, value) => {
      setExpanded(old => old[key] === value ? old : { ...old, [key]: value })
    }, [])
    async function newSession(id, group) {
      if (creating.current || !group || lifetime.signal.aborted) return
      const target = targets.find(([w]) => w.workspaceId === group.parent)
      if (!target) { ctx.contextMenus.notify(t('staleTree'), false); return }
      const request = creating.current = new AbortController()
      const signal = AbortSignal.any([request.signal, lifetime.signal, ctx.layout.beginNavigation()])
      setWorking(keyOf(group.row.path))
      const cancelled = () => signal.aborted || activeId(ctx.sessions.list.getSnapshot()) !== user
      try {
        const outcome = await launch(group, {
          ...workspaceAPI(canRegister && ctx.remoteAccess.source('workspace', group.parent, 'session/create').getSnapshot()),
          signal,
          discover: async active => {
            const rows = await discover(target[0], target[1], active)
            if (!active.aborted && rows) remember(target[0].path, rows)
            return rows
          },
          cancelled,
          sessions: () => ctx.sessions.list.getSnapshot(),
          sessionSource: ctx.sessions.list,
          refreshSessions: () => ctx.sessions.refresh(),
          create: request => ctx.sessions.create(request),
          directory: sessionId => cwd(ctx.sessions.list.getSnapshot(), sessionId),
          open: (sessionId, workspaceId) => {
            setExpanded(old => revealGroup(old, group.row.main ? id : workspaceId, group))
            ctx.uiWorkspace.openSession(sessionId)
          },
        })
        if (!cancelled() && !['opened','pending','cancelled'].includes(outcome)) ctx.contextMenus.notify(t(outcome), false)
      } catch (error) {
        if (!cancelled()) ctx.contextMenus.notify(t(error?.name === 'TimeoutError' ? 'verifyFailed' : 'createFailed'), false)
      } finally {
        if (!request.signal.aborted) setWorking(null)
        if (creating.current === request) creating.current = null
      }
    }
    function factory(key, input, ...rest) {
      const target = input?.target
      if (key === 'contextMenu.button' && target?.kind === 'workspace' && scope?.collections.has(target.value.workspaceId)) return null
      const group = target?.kind === 'workspace' && scope?.virtual.get(target.value.workspaceId)
      if (key !== 'contextMenu.button' || !group) return props.renderFactorySlot(key, input, ...rest)
      const { row, parent } = group
      const canSwitch = !!user && (owner === parent || currentParent === parent) &&
        ctx.remoteAccess.source('session', user, 'commands/execute').getSnapshot()
      if (working === keyOf(row.path)) return h('span', { className: 'swp-pending', role: 'status' }, t('creating'))
      return h(React.Fragment, null,
        canSwitch && h('button', { type: 'button', className: 'swp-inline', title: `${t('switchFor')} · ${row.path}`,
          'aria-label': `${t('switch')} · ${group.item.title}`, onClick: e => { e.stopPropagation(); choose(user, row) } }, icon('swap', 15)))
    }
    function useMenu(...args) {
      const api = props.useContextMenu(...args)
      return { ...api, getTriggerProps(target, ...rest) {
        const virtual = target?.kind === 'workspace' && (scope?.virtual.has(target.value.workspaceId) || scope?.collections.has(target.value.workspaceId))
        return api.getTriggerProps(virtual ? undefined : target, ...rest)
      } }
    }
    function useAccess(id, action) {
      const group = scope?.virtual.get(id)
      const collection = scope?.collections.get(id)
      const allowed = props.useWorkspaceAccess(group?.registered ?? group?.parent ?? collection?.parent ?? id, action)
      if (collection) return false
      if (!group) return allowed
      // Let the native row render its own new-chat button and tooltip. Only the
      // creation callback is redirected, never a drag, rename or registry action.
      return !working && action === 'session/create' && allowed && (!!group.registered || canRegister)
    }
    const rows = cloneElement(source, {
      workspaces: displayed ?? workspaces, nestWorkspaces: true,
      t: (key, options) => key === 'hover.created' ? t('workspaceCreated', options) : props.t(key, options),
      groupExpansion: expansion, setGroupExpanded: toggle,
      useContextMenu: useMenu, useWorkspaceAccess: useAccess, renderFactorySlot: factory,
      setSessionOrder(key, order) {
        if (!scope) return props.setSessionOrder(key, order)
        const real = mapDrag(workspaces, scope.virtual, key, order)
        if (real) props.setSessionOrder(...real)
      },
      startSession: (id, ...args) => {
        if (scope?.collections.has(id)) return
        const group = scope?.virtual.get(id)
        if (group) { void newSession(id, group); return }
        return props.startSession(id, ...args)
      },
      insertWorkspaceBefore: (id, anchor) => scope?.virtual.has(id) || scope?.virtual.has(anchor) || scope?.collections.has(id) || scope?.collections.has(anchor)
        ? Promise.resolve() : props.insertWorkspaceBefore(id, anchor),
    })
    const loading = !workspaceReady || (targets.length > 0 && progress.key !== queue)
    const found = targets.some(([w]) => data.has(keyOf(w.path)))
    const message = loading ? 'loading' : conflict ? 'sharedMain' : changedFolder ? 'newMain' :
      !targets.length ? 'expandProject' : progress.failed ? 'unavailable' : !found ? 'noLinked' : null
    return h(React.Fragment, null, message && h('div', { className: 'swp-notice', role: 'status', 'aria-busy': loading }, t(message),
      loading && h('progress', { 'aria-label': t('loading') }),
      !loading && !!targets.length && h('button', { type: 'button', onClick: () => setRetry(x => x + 1) }, t('refresh'))), rows)
  }

  // Both wrappers have fixed render functions throughout their mount and call them
  // unconditionally. No React internals, document queries or native registrations are changed.
  function GroupOptions({ source, git, setGit }) {
    const useOptions = source.type
    const menu = useOptions(source.props)
    const patch = withGitOption(menu?.props, git, t('groupByGit'), icon('tree', 15), setGit)
    const supported = !!patch
    // Publish the Git renderer only if the *live* grouping menu matched the supported contract.
    useEffect(() => {
      if (!supported) { setGit(false); return }
      return ctx.slots.inject(gitSlot, () => ctx.slots.register({ name: gitSlot }, GitTree))
    }, [supported, setGit])
    return supported ? cloneElement(menu, patch) : menu
  }

  function Browse({ native, ...props }) {
    const [git, setGit] = useState(false)
    const renderSlot = useCallback((key, ...args) => props.renderSlot(prefix + key, ...args), [props.renderSlot])
    // Ask the stock browser for a grouped body when the user's previous view was flat.
    // Never send a fourth enum value to its persistent store.
    const useView = useCallback(selector => props.useStore(state => selector(git ? { ...state, groupBy: 'workspace-tree' } : state)), [git, props.useStore])
    const useBrowser = native.component
    const region = useBrowser({ ...props, renderSlot, useStore: useView })
    if (!props.wide || !isValidElement(region) || !Array.isArray(region.props.children)) return region
    const replaceOptions = (element, depth) => {
      if (!isValidElement(element)) return element
      const p = element.props
      if (typeof element.type === 'function' && typeof p.onGroupPick === 'function' &&
          typeof p.onOrderPick === 'function' && typeof p.onArchivedFilterPick === 'function') {
        return h(GroupOptions, { source: element, git, setGit, key: 'git-group-options' })
      }
      if (depth === 0 || element.type !== 'div' || !Array.isArray(p.children)) return element
      const children = p.children.map(child => replaceOptions(child, depth - 1))
      return children.some((child,i) => child !== p.children[i]) ? cloneElement(element, { children }) : element
    }
    const children = region.props.children.map(section => {
      if (!isValidElement(section)) return section
      if (Object.hasOwn(section.props, 'data-sidebar-workspace-header')) return replaceOptions(section, 2)
      if (!git || !Object.hasOwn(section.props, 'data-sidebar-list-area')) return section
      const body = section.props.children
      const next = mapTreeBody(body,
        child => isValidElement(child) && Array.isArray(child.props.workspaces) && typeof child.props.nestWorkspaces === 'boolean',
        source => h(React.Fragment, { key: gitSlot }, props.renderSlot(gitSlot, { source }, { fallback: source })))
      return next === body ? section : cloneElement(section, { children: next })
    })
    return cloneElement(region, { children })
  }

  // A failure in the version adapter falls back to DSH's original browser for this mount.
  class Guard extends React.Component {
    constructor(props) { super(props); this.state = { failed: false } }
    static getDerivedStateFromError() { return { failed: true } }
    render() {
      const { native, ...props } = this.props
      if (!this.state.failed) return h(Browse, this.props)
      return h(native.component, { ...props, renderSlot: (key, ...args) => props.renderSlot(prefix + key, ...args) })
    }
  }
  ctx.slots.inject('sidebar.workspaces.session.row.action', () => {
    const native = ctx.slots.entriesOfSlot(name)[0]
    if (!native?.children || !native.store || !native.inject || typeof native.component !== 'function' || native.locale !== 'workspace' ||
        (native.options.priority ?? 0) !== 0) return () => {}
    const keys = Object.keys(native.children)
    if (keys.some(k => native.children[k].scope !== 'root' || !['list','single'].includes(native.children[k].kind))) return () => {}
    const children = Object.fromEntries(keys.map(k => [prefix + k, { ...native.children[k] }]))
    children[gitSlot] = { kind: 'single', scope: 'root' }
    const cleanup = []
    const dispose = () => { for (const undo of cleanup.splice(0).reverse()) undo() }
    try {
      cleanup.push(ctx.slots.register({ name, priority: -10, children, store: native.store, locale: native.locale,
        inject: native.inject }, props => h(Guard, { ...props, native })))
      for (const key of keys) {
        const live = new Map()
        const sync = () => {
          const entries = ctx.slots.entriesOfSlot(key)
          for (const [entry, undo] of live) if (!entries.includes(entry)) { undo(); live.delete(entry) }
          for (const entry of entries) {
            if (live.has(entry) || entry.children || entry.select) continue
            const { inject, store, locale, component } = entry
            live.set(entry, ctx.slots.register({ name: prefix + key, ...entry.options, store, inject, locale }, component))
          }
        }
        cleanup.push(() => { for (const stop of live.values()) stop(); live.clear() })
        cleanup.push(ctx.slots.subscribe(key, sync))
        sync()
      }
    } catch (error) { dispose(); throw error }
    return dispose
  })
}
