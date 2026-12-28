window.__ModuleLoader__.load({
  id: 'dsh-session-worktree',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } = React
    const ns = 'session-worktree-picker'
    const strings = {
      zh: {
        groupByGit: '按 Git 工作树', switch: '切换工作树', current: '当前', primary: '主工作树', detached: '分离 HEAD',
        unavailable: '部分项目的 Git 清单不可用，已保留原分组。', otherTrees: '其他工作树', emptyTrees: '无会话的工作树', creating: '新建中…',
        noVisibleTrees: '无可见会话的工作树',
        sharedMain: '多个工作区共用同一主目录，已保留这些工作区各自的分组。',
        newMain: '工作区主目录已更改。点该工作区的加号，在新目录创建会话后即可查看工作树。',
        staleTree: '工作树或分支已变化，请重新展开项目后再选择。', createDenied: '当前没有在此目录新建会话的权限。',
        createFailed: '无法新建会话，请检查工作树目录和访问权限。', wrongTree: '已创建会话，但未能确认工作目录，因此未打开。',
        workspaceFailed: '工作树目录未能登记为工作区，未新建会话。', workspaceMismatch: '工作区目录与所选工作树不一致，已停止。',
        workspaceUnknown: '工作区登记尚未确认，未新建会话。可稍后在同一分支重试。',
        bindingPending: '已创建会话，但未能确认工作区归属，已保留当前页面。',
        bindTree: '绑定当前工作树', binding: '绑定中…', bound: '已绑定当前工作树，可以直接输入。',
        repairFailed: '未能绑定当前工作树。请在目标分支右侧点加号重新打开。',
        verifyFailed: '无法确认工作树，未新建会话。请刷新后再试。', createUnknown: '新建会话确认超时，请先检查会话列表，避免重复创建。',
        expandProject: '展开有会话的项目以查看 Git 工作树。', noLinked: '已展开的项目中没有发现额外工作树。', workspaceCreated: '工作区创建于 {time}',
        untitled: '未命名会话', search: '搜索分支或目录', refresh: '刷新', retry: '重新读取', cancel: '取消', close: '关闭',
        loading: '正在读取 Git 工作树…', saving: '切换中…', success: '当前会话已切换', here: '当前工作目录',
        note: '切换此会话后续操作的工作目录。工作区的其他目录设置保持不变，已有终端和进程留在原处。',
        empty: '未找到匹配的工作树', only: '此仓库只有一个可用工作树。创建独立工作树后再刷新。',
        openFirst: '请先打开项目中的一条会话', unknown: '未能确认当前目录，请重新读取。',
        omitted: '个目录已失效或无法验证，未显示', busy: '会话正在工作，请等本轮结束后刷新再切换。',
        changed: '会话目录或目标版本已经变化，请刷新后重新选择。', expired: '选择已过期，请刷新后重选。',
        remote: '仅支持本机 Git 会话，请检查执行主机和工作区权限。',
        git: '无法读取 Git 工作树。请检查本机 Git 和目录访问权限。', sandbox: '无法建立只读 Git 查询环境。',
        unverified: '无法验证本地 Git 检出，请确认项目目录可用。', tooMany: '工作树清单过大，未执行切换。',
        notRepo: '这条会话的工作目录不在 Git 仓库内。请先打开项目里的会话。', timeout: '读取超时，请刷新。',
        uncertain: '未收到切换确认，请刷新核对实际目录。', inactive: '请先打开这条会话，再切换工作树。',
        list: '已有工作树', switchFor: '为当前会话选择工作树', selected: '目标目录',
      },
      en: {
        groupByGit: 'By Git worktree', switch: 'Switch worktree', current: 'Current', primary: 'Main worktree', detached: 'Detached HEAD',
        unavailable: 'Some workspaces could not load worktrees and kept their existing groups.', otherTrees: 'Other worktrees', emptyTrees: 'Worktrees without sessions', creating: 'Creating…',
        noVisibleTrees: 'Worktrees without visible sessions',
        sharedMain: 'Workspaces sharing a main folder have kept their own groups.',
        newMain: 'The main folder changed. Start a session with the plus beside that workspace to view its worktrees.',
        staleTree: 'The branch or checkout changed. Reopen the project and select it again.', createDenied: 'You cannot create a conversation in this directory.',
        createFailed: 'Could not create a session. Check the checkout directory and access permissions.', wrongTree: 'A session was created but its directory could not be verified. It was left unopened.',
        workspaceFailed: 'Could not register the checkout as a workspace. No session was created.', workspaceMismatch: 'The workspace and checkout directories differ. Stopped.',
        workspaceUnknown: 'Workspace registration is unconfirmed. No session was created. Retry this branch later.',
        bindingPending: 'The session was created but its workspace could not be confirmed. Your current view is unchanged.',
        bindTree: 'Bind this worktree', binding: 'Binding…', bound: 'The current worktree is ready for input.',
        repairFailed: 'Could not bind this worktree. Use the plus beside the branch to start a session.',
        verifyFailed: 'The worktree could not be verified. No session was created. Refresh and try again.', createUnknown: 'Session creation timed out. Check your session list before trying again.',
        expandProject: 'Expand a project with sessions to see its Git worktrees.', noLinked: 'No extra worktrees found in expanded workspaces.', workspaceCreated: 'Workspace created {time}',
        untitled: 'Untitled', search: 'Search branches or paths', refresh: 'Refresh', retry: 'Reload', cancel: 'Cancel', close: 'Close',
        loading: 'Reading Git worktrees…', saving: 'Switching…', success: 'Session switched', here: 'Working directory',
        note: 'Change the working directory for this session. Other workspace folders, terminals and running processes stay in place.',
        empty: 'No matching worktrees', only: 'This repository has one available checkout. Refresh after creating a worktree.',
        openFirst: 'Open a project conversation first', unknown: 'Could not confirm the directory. Refresh to check.',
        omitted: 'unavailable or unverified entries hidden', busy: 'This conversation is running. Refresh after the turn ends.',
        changed: 'The session directory or target changed. Refresh and select again.', expired: 'Selection expired. Refresh and choose again.',
        remote: 'Only local Git sessions are supported. Check the host and workspace permissions.',
        git: 'Cannot read Git worktrees. Check Git and folder permissions.', sandbox: 'Read-only Git queries are unavailable.',
        unverified: 'Could not verify the local checkout. Check that the project directory is available.', tooMany: 'Worktree list is too large.',
        notRepo: 'This conversation is outside a Git repository. Open a conversation in your project.', timeout: 'Request timed out. Refresh to retry.',
        uncertain: 'Switch not confirmed. Refresh to check the working directory.', inactive: 'Open this conversation before switching its worktree.',
        list: 'Available worktrees', switchFor: 'Select a worktree for this conversation', selected: 'Target directory',
      },
    }
    const css = `
    .swp-bind{max-width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:4px 8px;cursor:pointer}.swp-bind:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}.swp-bind:disabled{opacity:.6;cursor:wait}
    .swp-local{--ink:var(--dsw-alias-label-primary);--muted:var(--dsw-alias-label-secondary);--edge:var(--dsw-alias-border-l2);--accent:var(--dsw-alias-brand-primary);--wash:color-mix(in srgb,var(--accent) 10%,transparent);font:inherit;color:var(--ink);box-sizing:border-box;min-width:0;pointer-events:auto}
    .swp-local *{box-sizing:border-box}.swp-local button{display:flex;align-items:center;gap:7px;min-width:0;color:inherit;background:transparent;border:0;cursor:pointer;font:inherit;text-align:start;padding:6px 8px;border-radius:7px;line-height:1.4}
    .swp-local button:not(:disabled):hover{background:color-mix(in srgb,currentColor 7%,transparent)}.swp-local button:disabled{opacity:.53;cursor:default}
    .swp-local :focus-visible,.swp-inline:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
    .swp-local svg{flex-shrink:0}.swp-cut{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.swp-local .swp-cut{flex:1}
    .swp-notice{padding:6px 9px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}.swp-notice button{border:0;background:none;color:var(--dsw-alias-label-primary);cursor:pointer;font:inherit;text-decoration:underline}
    .swp-notice progress{display:block;accent-color:var(--dsw-alias-brand-primary);width:100%;height:3px;margin-top:4px}.swp-pending{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
    .swp-pill,.swp-count{color:var(--muted);font-size:12px;flex:none}.swp-pill{font-weight:600;color:var(--ink)}
    .swp-local .swp-small{font-size:12px;line-height:1.55;color:var(--muted);margin:0;overflow-wrap:anywhere}.swp-local .swp-warn,.swp-local .swp-error{color:var(--ink);border-inline-start:3px solid var(--dsw-alias-state-warn-primary);padding-inline-start:8px}.swp-local .swp-error{border-color:var(--dsw-alias-state-error-primary)}
    .swp-inline{display:inline-grid;place-items:center;width:24px;height:24px;border:0;border-radius:6px;padding:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}.swp-inline:hover{background:color-mix(in srgb,currentColor 9%,transparent);color:var(--dsw-alias-label-primary)}
    dialog.swp-dialog{width:min(590px,calc(100vw - 26px));max-height:min(86dvh,750px);margin:auto;inset:0;border:1px solid var(--edge);border-radius:17px;color:var(--ink);background:var(--dsw-alias-bg-overlay);padding:0;overflow:hidden;box-shadow:0 14px 50px color-mix(in srgb,var(--ink) 15%,transparent);font-size:14px}
    .swp-dialog[open]{display:flex;flex-direction:column}.swp-dialog::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 25%,transparent)}
    .swp-top{display:flex;gap:10px;align-items:center}.swp-top h2{font-size:17px;font-weight:620;margin:0;flex:1}.swp-head{padding:16px 19px 12px}.swp-head .swp-title{font-size:13px;margin:2px 0 8px;color:var(--muted)}
    .swp-head input{font:inherit;color:inherit;width:100%;background:var(--dsw-alias-bg-base);padding:9px 12px;border-radius:9px;border:1px solid var(--edge);margin-top:12px}.swp-list{min-height:54px;flex:1;overflow:auto;overscroll-behavior:contain;padding:3px 11px 7px;scrollbar-width:thin}.swp-list>p{padding:8px}
    .swp-list .swp-option{padding:9px 10px;width:100%;gap:10px;margin:1px 0}.swp-local .swp-option[aria-pressed=true]{background:var(--wash);box-shadow:inset 0 0 0 1px var(--accent)}.swp-name{flex:1;min-width:0;display:block}.swp-name strong{font-weight:550;overflow-wrap:anywhere;display:block}.swp-name small{display:block;margin-top:2px;color:var(--muted);font-size:12px;overflow-wrap:anywhere}
    .swp-bottom{padding:12px 19px 16px;border-top:1px solid var(--edge);display:grid;gap:8px;max-height:40dvh;overflow:auto}.swp-buttons{display:flex;justify-content:flex-end;gap:8px}.swp-buttons button{min-height:34px;justify-content:center;padding:6px 15px;border:1px solid var(--edge)}.swp-local .swp-confirm{background:var(--accent);border-color:var(--accent);color:var(--dsw-alias-bg-base);font-weight:550}.swp-local .swp-confirm:not(:disabled):hover{background:color-mix(in srgb,var(--accent) 90%,var(--ink))}
    .swp-complete{padding:24px 22px;display:grid;gap:13px}.swp-complete strong{display:flex;align-items:center;gap:8px;color:var(--ink);font-size:16px}.swp-complete strong svg{color:var(--dsw-alias-state-success-primary)}
    `
    const paths = {
      tree: 'M6 8v8m0-5c0 4 12 4 12-3M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
      folder: 'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
      chat: 'M4 5h16v12H9l-5 4Zm0 0', close: 'm6 6 12 12M18 6 6 18',
      tick: 'm4 12 5 5 11-11', open: 'm6 9 6 6 6-6', closed: 'm9 6 6 6-6 6',
      refresh: 'M4 10a8 8 0 1 1 1 7M4 4v6h6', swap: 'M4 8h16l-4-4m4 12H4l4 4',
    }
    const icon = (key, width = 16) => h('svg', { viewBox: '0 0 24 24', width, height: width, stroke: 'currentColor', fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: paths[key] }))
    const activeId = list => Object.values(list.byId ?? {}).find(row => row.retainedBy?.mainView > 0)?.id
    const keyOf = value => {
      if (typeof value !== 'string') return ''
      return (/^[a-z]:[\\/]/i.test(value) ? value.toLowerCase().replaceAll('\\', '/') : value).replace(/\/+$/, '')
    }
    return {
      inject: ['slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'layout', 'remote', 'connection', 'contextMenus', 'remoteAccess'],
      apply(ctx) {
        // Cordis changed associated service keys in the same release as workspace environments.
        ctx.inject([ctx.workspaces.environments ? 'remote:commands' : 'remote.commands'], mount)
      },
    }

    function mount(ctx) {
        for (const [locale, dictionary] of Object.entries(strings)) ctx.effect(() => ctx.locale.register(ns, locale, dictionary))
        const t = ctx.locale.bind(ns)
        const titleOf = row => row.branch || `${t('detached')} · ${row.head.slice(0, 8)}`
        const errorText = key => t(Object.hasOwn(strings.en, key) ? key : 'unknown')
        const watch = new Set()
        const subscribe = fn => { watch.add(fn); return () => watch.delete(fn) }
        let state = { sessionId: null, rows: [], show: false }
        const read = () => state
        const patch = next => { state = { ...state, ...next }; for (const fn of watch) fn() }
        function useStore() { return useSyncExternalStore(subscribe, read) }
        let request
        const stop = () => { request?.abort(); request = null }
        ctx.effect(() => () => { stop(); watch.clear() })

        async function send(id, input, signal) {
          if (activeId(ctx.sessions.list.getSnapshot()) !== id) throw Error('inactive')
          const result = await ctx.remote.commands.execute(id, '/session-worktrees ' + input, [],
            AbortSignal.any([signal, AbortSignal.timeout(25000)]))
          signal.throwIfAborted()
          const reply = result?.ok && result.value?.result
          if (!reply) throw Error('unknown')
          if (reply.kind !== 'success') throw Error(reply.text)
          const value = JSON.parse(reply.text)
          if (value.sessionId !== id) throw Error('changed')
          return value
        }

        async function load(sessionId, show, preferred) {
          if (!sessionId || state.saving) return
          stop()
          const ticket = request = new AbortController()
          patch({ sessionId, show, loading: true, error: '', saved: null, pick: null, busy: false,
            rows: [], cwd: '', omitted: 0, saving: false })
          try {
            const data = await send(sessionId, 'list', ticket.signal)
            if (ticket !== request) return
            const pick = data.rows.find(row => !row.current && keyOf(row.path) === keyOf(preferred?.path) && row.branch === preferred?.branch)?.id
            patch({ ...data, pick, loading: false })
          } catch (e) {
            if (ticket === request) patch({ loading: false, error: e.name === 'TimeoutError' ? 'timeout' : e.message || 'unknown' })
          }
        }
        function choose(id, row) {
          void load(id, true, row)
        }
        function dismiss() {
          if (state.saving) return
          if (state.loading) stop()
          patch({ show: false, loading: false, saved: null, pick: null })
        }
        async function confirm(id) {
          const target = state.rows.find(r => r.id === state.pick)
          if (!target || target.current || state.saving || state.sessionId !== id || !state.show) return
          stop()
          const ticket = request = new AbortController()
          patch({ saving: true, error: '' })
          try {
            const result = await send(id, 'select ' + target.id, ticket.signal)
            if (ticket !== request) return
            if (result.path !== target.path || result.branch !== target.branch) throw Error('uncertain')
            patch({ saving: false, saved: result, cwd: result.path, pick: null,
              rows: state.rows.map(row => ({ ...row, current: row.id === target.id })) })
            void ctx.sessions.refreshProjections(id).catch(() => {})
          } catch (e) {
            if (ticket === request) patch({ saving: false, pick: null, error: e.message === 'unknown' || e.name === 'TimeoutError' ? 'uncertain' : e.message, rows: [] })
          }
        }

        // Delegate menu focus, keyboard handling and dismissal to the installed menu service.
        const canChoose = id => !!id && activeId(ctx.sessions.list.getSnapshot()) === id &&
          ctx.remoteAccess.source('session', id, 'commands/execute').getSnapshot()
        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: ns }, () => icon('swap')))
        for (const target of ['session', 'sessionHeader']) ctx.effect(() => ctx.contextMenus.register({
          id: ns, target, order: 350,
          observe: ({ sessionId }) => [ctx.locale, ctx.remoteAccess.source('session', sessionId, 'commands/execute')],
          resolve: ({ sessionId }) => canChoose(sessionId) ? [{ id: 'switch', label: t('switch'), icon: { key: ns },
            run: () => { if (canChoose(sessionId)) choose(sessionId) } }] : [],
        }))

        function Picker({ s, title }) {
          const [filter, setFilter] = useState('')
          const dialog = useRef(null)
          const search = useRef(null)
          const done = useRef(null)
          const id = s.sessionId
          useLayoutEffect(() => {
            const node = dialog.current
            node.showModal()
            search.current?.focus()
            return () => node.close()
          }, [])
          useEffect(() => { if (s.saved) done.current?.focus() }, [s.saved])
          const query = filter.trim().toLowerCase()
          const rows = s.rows.filter(row => [row.path, row.branch, row.head].some(text => text.toLowerCase().includes(query)))
          const selected = rows.find(r => r.id === s.pick)
          const here = s.rows.find(r => r.current)
          const button = (key, click, options = {}) => h('button', { type: 'button', onClick: click, disabled: s.saving, ...options }, t(key))
          const message = (txt, kind = '') => h('p', { className: 'swp-small ' + kind, role: kind ? 'alert' : 'status' }, txt)
          return h('dialog', { ref: dialog, className: 'swp-local swp-dialog', 'aria-label': t('switch'),
            onCancel: e => { e.preventDefault(); dismiss() },
            onClick: e => { if (e.target === dialog.current && !s.saving) {
              const r = dialog.current.getBoundingClientRect()
              if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
            } } },
          s.saved ? h('div', { className: 'swp-complete', role: 'status' },
            h('strong', null, icon('tick'), t('success')), h('b', null, titleOf(s.saved)), message(s.saved.path),
            h('div', { className: 'swp-buttons' }, button('close', dismiss, { ref: done, className: 'swp-confirm' }))) :
            h(React.Fragment, null,
              h('div', { className: 'swp-head' },
                h('div', { className: 'swp-top' }, h('h2', null, t('switch')),
                  h('button', { type: 'button', 'aria-label': t('refresh'), title: t('refresh'), disabled: s.loading || s.saving, onClick: () => choose(id) }, icon('refresh')),
                  h('button', { type: 'button', 'aria-label': t('close'), disabled: s.saving, onClick: dismiss }, icon('close'))),
                h('div', { className: 'swp-title swp-cut', title }, title || t('untitled')),
                here && message(`${t('here')} · ${titleOf(here)} · ${s.cwd}`),
                h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), ref: search, value: filter,
                  disabled: s.saving, onChange: e => { setFilter(e.target.value); patch({ pick: null }) } })),
              h('div', { className: 'swp-list', 'aria-busy': s.loading, 'aria-label': t('list') },
                s.loading ? message(t('loading')) : s.error ? message(errorText(s.error), 'swp-error') :
                rows.length === 0 ? message(t('empty')) : rows.map(row => h('button', {
                  type: 'button', key: row.id, className: 'swp-option', 'aria-pressed': s.pick === row.id,
                  disabled: row.current || s.saving, onClick: () => patch({ pick: row.id }) },
                icon(row.main ? 'folder' : 'tree', 18), h('span', { className: 'swp-name' },
                  h('strong', { dir: 'auto' }, titleOf(row)), h('small', { dir: 'auto' }, row.path)),
                row.main && h('span', { className: 'swp-count' }, t('primary')),
                row.current ? h('span', { className: 'swp-pill' }, t('current')) : s.pick === row.id && icon('tick', 17)))),
              h('div', { className: 'swp-bottom' },
                s.rows.length === 1 && message(t('only')),
                s.omitted > 0 && message(`${s.omitted} ${t('omitted')}`, 'swp-warn'),
                selected && message(`${t('selected')} · ${selected.path}`),
                s.busy ? message(t('busy'), 'swp-warn') : message(t('note')),
                h('div', { className: 'swp-buttons' }, button('cancel', dismiss),
                  s.error || s.busy ? button('retry', () => choose(id)) : button(s.saving ? 'saving' : 'switch', () => confirm(id),
                    { className: 'swp-confirm', disabled: !selected || s.saving || s.loading })))))
        }

        function Surface({ useSessions }) {
          const s = useStore()
          const id = useSessions(activeId)
          const title = useSessions(list => list.byId?.[id]?.displayTitle || list.byId?.[id]?.title || '')
          useEffect(() => {
            if (state.sessionId && state.sessionId !== id && !state.saving) {
              stop(); patch({ sessionId: null, rows: [], show: false, loading: false, error: '', saved: null })
            }
          }, [id, s.saving])
          return h(React.Fragment, null, h('style', null, css),
            s.show && s.sessionId === id && h(Picker, { key: id, s, title }))
        }
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: ns, order: 35 }, Surface))
        ;(function mountNativeTree(ctx, React, model, { choose, icon, usePicker, activeId, send, t }) {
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
})(ctx, React, (function worktreeViewModel() {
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
})(), { choose, icon, usePicker: useStore, activeId, send, t })
    }
  },
})
