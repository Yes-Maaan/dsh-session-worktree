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
        /* workspace-view */
    }
  },
})
