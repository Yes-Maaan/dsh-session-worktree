import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { worktreeViewModel } from '../view.mjs'

const { keyOf, project, groupWorktrees, treeExpansion, revealGroup, creationTarget, createSessionLauncher, mapDrag,
  visibleSessions, membership, treeItems } = worktreeViewModel()
const root = 'D:\\样例\\demo-app'
const master = { path: root, branch: 'master', main: true }
const trees = [master, ...Array.from({length: 15}, (_,i) => ({
  main: false,
  branch: i === 14 ? '' : `实验/功能分支${i}`,
  path: root + (i === 14 ? '\\.local\\发布工作树\\构建预览' : `\\.local\\实验分支\\功能分支${i}`),
}))]
const projectRow = { workspaceId: 'project', title: '项目', path: root, sessionIds: ['A','B','D'] }
const workspaces = [projectRow]
const sessions = { ids:['A','B','D','X'], byId: {
  A:{cwd:root}, B:{cwd:root}, D:{cwd:root}, X:{cwd:trees[2].path, blank:true},
}, projectionsBySession: { D:{ values: { workingDirectory:trees[1].path } } } }
const label = count => `其他工作树 (${count})`
const emptyLabel = (count,filtered=false) => `${filtered ? '无可见会话的工作树' : '无会话的工作树'} (${count})`
function viewOf(registry=workspaces, list=sessions, rows=trees, current='A', archived=[], filter='default') {
  const inventory = new Map([[keyOf(root), rows]])
  const visible = visibleSessions(list,current,new Set(archived),filter)
  return groupWorktrees(project(registry,list,inventory,current,null,'分离 HEAD'),registry,inventory,{label,emptyLabel,visible})
}
const branch = (scope,row) => [...scope.virtual.values()].find(g=>g.row.path===row.path)

// DSH's stock tree chooses the deepest strict directory prefix, then omits
// descendants of folded headers. Exercise that path contract without any DOM.
function owner(items, node) {
  const p = keyOf(node.path)
  return items.filter(it=>p.startsWith(keyOf(it.path)+'/')).sort((a,b)=>b.path.length-a.path.length)[0]
}
function visible(scope,open) {
  return treeItems(scope,open).filter(w=>{
    for (let p=owner(scope.items,w);p;p=owner(scope.items,p)) if (!open[p.workspaceId]) return false
    return true
  }).map(w=>w.title)
}
test('示例中的 15 个非主工作树合并为一行，收起时保留主干与自己的会话', () => {
  const scope=viewOf()
  const [folder,empty] = scope.collections.keys()
  const open=treeExpansion(scope,{project:true},{})
  assert.equal(scope.collections.size,2)
  assert.equal(open[folder],false)
  assert.equal(open[empty],false)
  assert.deepEqual(visible(scope,open), ['项目','master','其他工作树 (15)'])
  assert.deepEqual(branch(scope,master).item.sessionIds,['A','B'])
  assert.deepEqual(branch(scope,trees[1]).item.sessionIds,['D'])
  assert.deepEqual(branch(scope,trees[2]).item.sessionIds,['X'])
  assert.deepEqual(visible(scope,{...open,[folder]:true}), ['项目','master',label(15),trees[1].branch,emptyLabel(14,true)])
  assert.equal(visible(scope,{...open,[folder]:true,[empty]:true}).length,19)
  for (const row of trees.slice(1)) {
    const item=branch(scope,row).item
    assert.equal(owner(scope.items,item).workspaceId,row===trees[1] ? folder : empty)
    assert.equal(open[item.workspaceId],false)
    assert.equal(path.win32.normalize(item.path),row.path)
  }
  assert.deepEqual(scope.items.flatMap(w=>w.sessionIds).sort(),sessions.ids)
  assert.equal(creationTarget(scope.collections.get(folder),workspaces,trees),null)
  assert.equal(creationTarget(scope.collections.get(empty),workspaces,trees),null)
  assert.deepEqual(creationTarget(branch(scope,trees[3]),workspaces,trees),{path:trees[3].path})
})

test('当前新会话在空分组外显示，离开未发送的空白页后重新收纳，首条消息使工作树保持可见', () => {
  const subset=trees.slice(0,3)
  const current=viewOf(workspaces,sessions,subset,'X')
  assert.equal(current.collections.size,1)
  const folder=branch(current,trees[2]).collection
  const open=treeExpansion(current,{project:true},{[folder]:true})
  assert.deepEqual(visible(current,open),['项目','master',label(2),trees[1].branch,trees[2].branch])
  const left=viewOf(workspaces,sessions,subset,'A')
  const [other,empty]=left.collections.keys()
  assert.deepEqual(visible(left,treeExpansion(left,{},open)),['项目','master',label(2),trees[1].branch,emptyLabel(1,true)])
  assert.equal(other,folder)
  const updated=structuredClone(sessions)
  updated.byId.X.blank=false
  const sent=viewOf(workspaces,updated,subset,'A')
  assert.equal(sent.collections.has(empty),false)
  assert.equal(owner(sent.items,branch(sent,trees[2]).item).workspaceId,folder)
  const inv=new Map([[keyOf(root),subset]])
  const signature=(list,id)=>membership(workspaces,list,inv,id,null,visibleSessions(list,id,new Set(),'default'))
  assert.notEqual(signature(sessions,'A'),signature(sessions,'X'))
  assert.notEqual(signature(sessions,'A'),signature(updated,'A'))
})

test('只有隐藏的归档会话时收起，显示归档时恢复，未展示的子会话不计数',()=>{
  const list=structuredClone(sessions)
  list.byId.X.blank=false
  list.byId.X.origin='side'
  list.byId.X.parentId='D'
  list.byId.child={origin:'subagent',parentId:'X',cwd:trees[3].path}
  list.ids.push('child')
  const subset=trees.slice(0,4)
  const hidden=viewOf(workspaces,list,subset,'A',['D'])
  const [folder,empty]=hidden.collections.keys()
  assert.equal(hidden.collections.get(empty).count,3)
  assert.equal(hidden.items.find(w=>w.workspaceId===empty).title,emptyLabel(3,true))
  const shown=viewOf(workspaces,list,subset,'A',['D'],'show')
  assert.equal(shown.collections.get(empty).count,2)
  assert.equal(owner(shown.items,branch(shown,trees[1]).item).workspaceId,folder)
  assert.deepEqual([...visibleSessions(list,'A',new Set(['D']),'only')],['D'])
  list.byId.D.blank=true
  assert.ok(visibleSessions(list,'child',new Set(),'default').has('D'))
  assert.equal(visibleSessions(list,'A',new Set(),'default').has('D'),false)
})

test('已登记空工作树仍收起，添加首条会话后移出空分组，清空后再次收起',()=>{
  const registered={workspaceId:'existing',path:trees[3].path,title:'已登记',sessionIds:[]}
  const registry=[registered,...workspaces]
  const before=viewOf(registry)
  const [folder,empty]=before.collections.keys()
  assert.equal(owner(before.items,branch(before,trees[3]).item).workspaceId,empty)
  const next={...registered,sessionIds:['new']}
  const list={...sessions,ids:[...sessions.ids,'new'],byId:{...sessions.byId,new:{blank:true}}}
  const after=viewOf([next,...workspaces],list,trees,'new')
  const group=branch(after,trees[3])
  assert.equal(owner(after.items,group.item).workspaceId,folder)
  assert.equal(group.registered,'existing')
  assert.equal(after.collections.get(empty).count,before.collections.get(empty).count-1)
  assert.deepEqual(after.items.flatMap(w=>w.sessionIds).sort(),list.ids.toSorted())
  const expanded=treeExpansion(after,{},revealGroup({},'existing',group))
  assert.equal(expanded[empty],false)
  assert.ok(visible(after,expanded).includes(trees[3].branch))
  assert.ok(!visible(before,treeExpansion(before,{},expanded)).includes(trees[3].branch))
})

test('当前实验会话展开完整路径，手动收起后标题更新保持收起，主干仍可单独折叠', () => {
  const scope=viewOf(), group=branch(scope,trees[1]), key=group.item.workspaceId
  const main=branch(scope,master).item.workspaceId
  const open=revealGroup({[main]:false},key,group)
  assert.ok(open.project && open[group.collection] && open[key])
  assert.equal(open[main],false)
  assert.equal(revealGroup(open,key,group),open)
  const closed={...open,[group.collection]:false}
  assert.equal(treeExpansion(viewOf(),{},closed)[group.collection],false)
  assert.equal(visible(scope,closed).length,3)
})

test('不同目录布局、同盘外部检出和另行登记的工作区均可正确折叠', () => {
  const outside={main:false,branch:'实验/场外',path:'D:\\其他工作树\\融合'}
  const rows=[master,trees[1],outside]
  const existing={ workspaceId:'actual',title:'登记过的实验',path:trees[1].path,sessionIds:[] }
  const registry=[projectRow, existing]
  const scope=viewOf(registry,sessions,rows)
  const [key,empty]=scope.collections.keys()
  assert.equal(scope.items.filter(w=>w.workspaceId==='actual').length,1)
  assert.equal(branch(scope,trees[1]).item.title,trees[1].branch)
  assert.equal(owner(scope.items,branch(scope,outside).item).workspaceId,empty)
  assert.equal(scope.collections.get(empty).collection,key)
  assert.equal(owner(scope.items,branch(scope,trees[1]).item).workspaceId,key)
  assert.equal(path.win32.normalize(branch(scope,outside).item.path),outside.path)
  assert.deepEqual(creationTarget(branch(scope,trees[1]),registry,rows),{workspaceId:'actual'})
  assert.equal(mapDrag(registry,scope.virtual,key,['D']),null)
  assert.equal(mapDrag(registry,scope.virtual,'actual',['D']),null)
})

test('单工作树仓库保持原生项目，不加空的收纳行', () => {
  const scope=viewOf(workspaces,sessions,[master])
  assert.equal(scope.collections.size,0)
  assert.deepEqual(scope.items,workspaces)
})

test('真正为空时标题准确，跨盘工作树跟随两级折叠，创建时仍使用原盘符', () => {
  const other={main:false,branch:'实验/跨盘',path:'E:\\检出\\无会话'}
  const rows=[master,trees[1],trees[3],other]
  const scope=viewOf(workspaces,sessions,rows)
  const [folder,empty]=scope.collections.keys()
  const open=treeExpansion(scope,{project:true},{[folder]:true})
  assert.deepEqual(visible(scope,open),['项目','master',label(3),trees[1].branch,emptyLabel(2)])
  assert.deepEqual(visible(scope,{...open,[empty]:true}).slice(-2),[trees[3].branch,other.branch])
  assert.equal(visible(scope,{...open,[folder]:false,[empty]:true}).length,3)
  assert.equal(branch(scope,other).item.path,other.path)
  assert.deepEqual(creationTarget(branch(scope,other),workspaces,rows),{path:other.path})
  assert.equal(treeItems(null,{}),undefined)
})

test('同一目录下无关工作区保持可见，Windows 路径分隔符混用时正确折叠', () => {
  const extra = { workspaceId:'other-project',title:'单独项目',path:root+'\\.local\\工具',sessionIds:[] }
  const mixed = [master, {...trees[1],path:trees[1].path.replaceAll('\\','/')}, trees[2]]
  const scope = viewOf([projectRow,extra], sessions, mixed)
  const [key] = scope.collections.keys()
  assert.equal(owner(scope.items,branch(scope,mixed[1]).item).workspaceId,key)
  assert.equal(owner(scope.items,extra).workspaceId,projectRow.workspaceId)
  assert.ok(visible(scope,treeExpansion(scope,{project:true},{})).includes(extra.title))
})

function operations(replace={}) {
  const calls=[]
  const state={items:structuredClone(workspaces), phase:'ready', state:'idle', archivedSessionIds:[]}
  const watchers=new Set()
  const publish=()=>{ for (const fn of [...watchers]) fn() }
  const source={getSnapshot:()=>state, subscribe:fn=>{watchers.add(fn);return ()=>watchers.delete(fn)}}
  const api={ discover:async()=>trees, workspaces:()=>state.items, sessions:()=>sessions, cancelled:()=>false,
    allowed:()=>true, source,
    register:async input=>{
      calls.push(['register',input])
      const registered={workspaceId:'actual',path:input.path,title:'实验目录',sessionIds:[]}
      state.items.unshift(registered)
      publish()
      return registered
    },
    create:async location=>{
      calls.push(['create',location])
      const target=state.items.find(w=>w.workspaceId===location.workspaceId)
      if (target) target.sessionIds.unshift('fresh')
      publish()
      return 'fresh'
    },
    open:id=>calls.push(['open',id]), directory:()=>trees[1].path, ...replace }
  return {calls,api,state,publish,watchers}
}

test('加号仅登记目标检出，传真实工作区编号，空白页能找到该会话所属工作区',async()=>{
  const launch=createSessionLauncher(), scope=viewOf()
  for(const row of [master,trees[1],trees[15]]) {
    const {api,calls,state,watchers}=operations({directory:()=>row.path})
    const group=branch(scope,row)
    assert.equal(await launch(group,api),'opened')
    const expected=row.main?[]:[['register',{path:row.path}]]
    assert.deepEqual(calls,[...expected,['create',{workspaceId:row.main?'project':'actual'}],['open','fresh']])
    const selected=state.items.find(w=>w.sessionIds.includes('fresh'))
    assert.equal(selected.path,row.path)
    assert.ok(selected.title)
    assert.equal(watchers.size,0)
    assert.equal(state.items.length,row.main?1:2)
    const after=viewOf(state.items,{...sessions,ids:[...sessions.ids,'fresh'],byId:{...sessions.byId,fresh:{blank:true}}})
    assert.equal(after.items.filter(item=>item.sessionIds.includes('fresh')).length,1)
    assert.equal(branch(after,row).item.sessionIds.includes('fresh'),true)
    assert.equal(after.items.filter(item=>item.title===branch(after,row).item.title).length,1)
  }
  assert.equal(sessions.byId.D.cwd,root)
})

test('已登记或并发登记的同路径工作区复用编号，其他分支的空白会话保持不动',async()=>{
  const scope=viewOf(), target=branch(scope,trees[1])
  const {api,calls,state}=operations({directory:()=>trees[1].path})
  state.items.unshift({workspaceId:'different',path:trees[2].path,title:'另一个分支',sessionIds:['draft']},
    {workspaceId:'same',path:trees[1].path.replaceAll('\\','/'),title:'目标工作区',sessionIds:['mine']})
  assert.equal(await createSessionLauncher()(target,api),'opened')
  assert.deepEqual(calls,[['create',{workspaceId:'same'}],['open','fresh']])
  assert.deepEqual(state.items[0].sessionIds,['draft'])
  assert.deepEqual(state.items[1].sessionIds,['fresh','mine'])
})

test('仅复用所选工作区的同目录空白草稿，跳过已切树、已归档和同名的其他会话', async()=>{
  const selected=trees[1], group=branch(viewOf(),selected)
  const {api,state,calls}=operations()
  state.items.push({workspaceId:'actual',path:selected.path,title:'实验分支',sessionIds:['moved','archived','real','busy','nonblank']})
  state.archivedSessionIds=['archived']
  const blank={cwd:selected.path,blank:true}
  const byId={moved:blank,archived:blank,real:{...blank,projectionValues:{agentPreset:'experiment'}},busy:{...blank,running:true},
    nonblank:{...blank,blank:false},other:{...blank,retainedBy:{mainView:1}}}
  api.sessions=()=>({byId,projectionsBySession:{moved:{values:{workingDirectory:trees[2].path}}}})
  api.create=async input=>{calls.push(['create',input]);return input.sessionId}
  assert.equal(await createSessionLauncher()(group,api),'opened')
  assert.deepEqual(calls,[['create',{workspaceId:'actual',sessionId:'real',agentPreset:'experiment'}],['open','real']])
})

test('延迟的成员推送到达前不打开，收到工作区确认后才导航', async()=>{
  const group=branch(viewOf(),trees[1]), {api,calls,watchers,state,publish}=operations()
  const subscribed=Promise.withResolvers()
  const original=api.source.subscribe
  api.source.subscribe=fn=>{const stop=original(fn);subscribed.resolve();return stop}
  api.create=async request=>{calls.push(['create',request]);return 'delayed'}
  const result=createSessionLauncher(1000)(group,api)
  await subscribed.promise
  assert.equal(calls.some(([kind])=>kind==='open'),false)
  assert.equal(watchers.size,1)
  state.items[0].sessionIds.push('delayed')
  publish()
  assert.equal(await result,'opened')
  assert.deepEqual(calls.at(-1),['open','delayed'])
  assert.equal(watchers.size,0)
})

test('工作区登记失败、匹配错误、权限撤销、登记中切换分支均不回退到其他目录',async()=>{
  const group=branch(viewOf(),trees[1])
  const launch=createSessionLauncher()
  let probes=0
  for(const [expected,opts] of [
    ['workspaceMismatch',{register:async()=>projectRow}],
    ['workspaceFailed',{register:async()=>{throw Error('missing')}}],
    ['createDenied',{allowed:target=>!target.workspaceId}],
    ['staleTree',{discover:async()=>++probes===1?trees:[master,{...trees[1],branch:'实验/另一项'}]}],
  ]) {
    const {api,calls}=operations(opts)
    assert.equal(await launch(group,api),expected)
    assert.ok(calls.every(([event])=>event==='register'))
  }
})

test('绑定到别的工作区、缺少确认或导航中断均不打开，且订阅能释放', async()=>{
  const group=branch(viewOf(),trees[1])
  for(const expected of ['wrongTree','bindingPending','cancelled']) {
    const ctrl=new AbortController()
    const {api,calls,watchers,state}=operations({signal:ctrl.signal})
    api.create=async()=>{
      if (expected==='wrongTree') state.items.find(w=>w.workspaceId==='project').sessionIds.push('fresh')
      if (expected==='cancelled') setTimeout(()=>ctrl.abort(),0)
      return 'fresh'
    }
    assert.equal(await createSessionLauncher(50)(group,api),expected)
    assert.equal(watchers.size,0)
    assert.equal(calls.some(([action])=>action==='open'),false)
  }
})

test('首次登记后超时或取消，迟到结果不能继续创建', async()=>{
  const group=branch(viewOf(),trees[1])
  const slow=Promise.withResolvers()
  const {api,calls}=operations({register:()=>slow.promise})
  assert.equal(await createSessionLauncher(12)(group,api),'workspaceUnknown')
  slow.resolve({workspaceId:'late',path:trees[1].path})
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(calls,[])
})

test('已删除、分支变化、目录重名、权限撤销和取消均不新建',async()=>{
  const launch=createSessionLauncher(), group=branch(viewOf(),trees[1])
  const cases=[
    ['verifyFailed',{discover:async()=>null}],
    ['staleTree',{discover:async()=>[master]}],
    ['staleTree',{discover:async()=>[master,{...trees[1],branch:'实验/新名字'}]}],
    ['staleTree',{discover:async()=>[master,trees[1],trees[1]]}],
    ['staleTree',{discover:async()=>[{...master,path:'D:\\别处'},trees[1]]}],
    ['staleTree',{workspaces:()=>[]}],
    ['createDenied',{allowed:()=>false}],
    ['cancelled',{cancelled:()=>true}],
  ]
  for(const [expected,options] of cases){
    const {api,calls}=operations(options)
    assert.equal(await launch(group,api),expected)
    assert.deepEqual(calls,[])
  }
})

test('连续点击只创建一次，创建中另行导航或返回目录不符均不切走',async()=>{
  const launch=createSessionLauncher(), group=branch(viewOf(),trees[1])
  const {api,calls}=operations()
  const first=launch(group,api)
  assert.equal(await launch(group,api),'pending')
  assert.equal(await first,'opened')
  assert.equal(calls.length,3)
  const cancelled=operations()
  cancelled.api.cancelled=()=>cancelled.calls.some(([event])=>event==='create')
  assert.equal(await launch(group,cancelled.api),'cancelled')
  assert.equal(cancelled.calls.length,2)
  const wrong=operations({directory:()=>root})
  assert.equal(await launch(group,wrong.api),'wrongTree')
  assert.equal(wrong.calls.length,2)
  assert.equal(await launch(group,operations({create:async()=>{throw new Error('offline')}}).api),'createFailed')
  assert.equal(await launch(group,api),'opened')
})

test('创建确认超时后释放按钮，迟到的结果不得触发第二次导航', async () => {
  const group=branch(viewOf(),trees[1]), launch=createSessionLauncher(10)
  const {promise,resolve}=Promise.withResolvers()
  const slow=operations({create:()=>promise})
  assert.equal(await launch(group,slow.api),'createUnknown')
  const next=operations()
  assert.equal(await launch(group,next.api),'opened')
  resolve('late')
  await promise
  assert.deepEqual(slow.calls,[['register',{path:trees[1].path}]])
  assert.equal(next.calls.length,3)
})
