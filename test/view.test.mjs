import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { worktreeViewModel } from '../view.mjs'

const { project, rowsFromPanel, keyOf, membership, mapDrag, withGitOption, groupPath } = worktreeViewModel()
const repo = 'D:\\示例\\演示\\demo-app'
const experiment = repo + '\\.local\\实验分支\\界面重构'
const sibling = repo + '\\.local\\实验分支\\搜索改进'
const groups = [{ workspaceId: 'root', path: repo, title: '演示', sessionIds: ['A','B','C','D','E','F'] },
  { workspaceId: 'other', path: repo + '-old', title: '另一个项目', sessionIds: ['G'] }]
const rows = [ { main: true, branch: 'master', path: repo },
  { main: false, branch: '实验/界面重构', path: experiment },
  { main: false, branch: '实验/搜索改进', path: sibling },
  { main: false, branch: '实验/分页功能', path: repo + '\\.local\\实验分支\\分页' } ]
const inventory = new Map([[keyOf(repo),rows]])
const list = {
  ids: ['A','B','C','D','E','F','G'],
  byId: Object.fromEntries(['A','B','C','D','E','F','G'].map(id => [id, { id, cwd: id==='G' ? repo+'-old' : repo }])),
  projectionsBySession: {
    D: { values: { workingDirectory: experiment.replaceAll('\\','/').toLowerCase() + '/src' } },
    E: { values: { workingDirectory: sibling } },
    F: { values: { workingDirectory: rows[3].path } },
  },
}
const members = view => Object.fromEntries([...view.virtual.values()].map(x=>[x.row.branch, x.item.sessionIds]))
const run = (items=groups, l=list, selected='D', pending) => project(items,l,inventory,selected,pending,'分离 HEAD')

test('原工作区下依次显示主干和三个实验，六条会话按真实目录归组', () => {
  const before = JSON.stringify([groups, list])
  const view = run()
  assert.deepEqual(members(view), { master:['A','B','C'], '实验/界面重构':['D'], '实验/搜索改进':['E'], '实验/分页功能':['F'] })
  assert.deepEqual(view.items.flatMap(w=>w.sessionIds).sort(),list.ids)
  assert.deepEqual(view.items.at(-1),groups[1])
  assert.equal(JSON.stringify([groups,list]),before)
  assert.ok(view.items.slice(1,-1).every(w=>w.path.startsWith(repo+'\\')))
})

test('切换同一会话，原组移出，新组只显示一次，返回后恢复', () => {
  const swapped = run(groups,list,'B',experiment)
  assert.deepEqual(members(swapped).master,['A','C'])
  assert.deepEqual(members(swapped)['实验/界面重构'],['B','D'])
  assert.equal(swapped.items.flatMap(w=>w.sessionIds).filter(id=>id==='B').length,1)
  assert.deepEqual(members(run(groups,list,'B',repo)).master,['A','B','C'])
})

test('不复制已有工作区，独立子项目与同前缀路径保持归属', () => {
  const nested={ workspaceId:'linked', path:experiment,title:'既有工作区',sessionIds:[] }
  const child={ workspaceId:'isolated',path:repo+'\\other', title:'另一个仓库',sessionIds:['Z'] }
  const view=run([...groups,nested,child],{...list,ids:[...list.ids,'Z'],byId:{...list.byId,Z:{cwd:child.path}}})
  assert.equal(view.items.filter(r=>keyOf(r.path)===keyOf(experiment)).length,1)
  assert.deepEqual(view.items.find(r=>r.workspaceId==='linked').sessionIds,['D'])
  assert.deepEqual(view.items.find(r=>r.workspaceId==='isolated').sessionIds,['Z'])
  assert.deepEqual(view.items.find(r=>r.workspaceId==='other').sessionIds,['G'])
})

test('没有仓库信息时保持原生列表，过滤失效和其他仓库检出', () => {
  assert.equal(project(groups,list,new Map()).items,groups)
  const value={ kind:'repo-list',worktrees:'ok',repos:[
    {role:'main',root:repo,branch:'master',path:''},
    {role:'linked',root:experiment,primaryRoot:repo,branch:'实验/界面重构'},
    {role:'linked',root:sibling,primaryRoot:'D:/other'},
    {role:'linked',root:repo+'/stale',primaryRoot:repo,disabled:'stale'}] }
  assert.deepEqual(rowsFromPanel(value,repo).map(r=>r.branch),['master','实验/界面重构'])
  assert.deepEqual(rowsFromPanel({...value,worktrees:'failed'},repo),[])
})

test('标题更新、流式响应和会话时间变化都不触发重新归组', () => {
  const base = membership(groups, list, inventory, 'A')
  for (let n = 0; n < 1500; n++) {
    const active = { ...list.byId.A, title: `第 ${n} 步`, running: !!(n % 2), updatedAt: n }
    const state = { ...list, ids: n % 2 ? list.ids : [...list.ids].reverse(), byId: { ...list.byId, A: active } }
    assert.equal(membership(groups, state, inventory, 'A'), base)
  }
  assert.notEqual(membership(groups, list, inventory, 'A', experiment), base)
  assert.equal(membership(groups, list, inventory, 'A', repo), base)
})

test('工作树仅供展示，排序不能遗漏其他分支会话或写入虚拟分组', () => {
  const original = ['B','D','C','A','E','F']
  const workspaces = [{ ...groups[0], sessionIds: original }, groups[1]]
  const {virtual}=run(workspaces)
  const master = [...virtual].find(([,item])=>item.row.main)[0]
  assert.deepEqual(mapDrag(workspaces,virtual,master,['A','C','B']),['root',['A','D','C','B','E','F']])
  assert.deepEqual(mapDrag(workspaces,virtual,'other',['G']),['other',['G']])
  assert.equal(mapDrag(workspaces,virtual,'not-registered',['A']),null)
  assert.equal(mapDrag(workspaces,virtual,master,['G']),null)
  assert.equal(mapDrag(workspaces,virtual,master,['Z']),null)
})

test('非树形、缺失和重复的工作树记录均不造成层级循环', () => {
  const root=keyOf(repo)
  const mixed = new Map([[root,[rows[0], {...rows[0],main:false},rows[1],rows[1]]]])
  const view = project(groups, list, mixed, 'A', null, '分离')
  assert.equal(view.virtual.size,2)
  assert.equal(new Set(view.items.map(w=>w.workspaceId)).size,view.items.length)
  assert.equal(new Set(view.items.flatMap(w=>w.sessionIds)).size,7)
  const result = project(groups,list,new Map([[root,[rows[1]]]]),'A',null,'分离')
  assert.strictEqual(result.items,groups)
})

test('独立外部检出使用真实路径，无虚构的 Git 元数据位置', () => {
  const outside = 'D:\\其他检出\\搜索改进'
  const repos = new Map([[keyOf(repo), [rows[0], { ...rows[2], path: outside }]]])
  const group = project(groups,list,repos,'B',outside,'分离').items.find(w=>w.title==='实验/搜索改进')
  assert.equal(path.win32.normalize(group.path),outside)
  assert.ok(group.path.startsWith(repo+'\\'))
  assert.equal(groupPath(repo,'E:\\different',false),'E:\\different')
  assert.equal(path.posix.normalize(groupPath('/fixtures/a/repo','/fixtures/b/repo',false)),'/fixtures/b/repo')
  assert.equal(path.win32.normalize(groupPath(repo,repo,true)),repo)
  assert.deepEqual(group.sessionIds,['B'])
})

test('新增第四项，独立选择，不写入原生分组设置，并保留排序及归档选项', () => {
  const native = ['workspace','workspace-tree','flat']
  const ids = ['group-by', ...native, 'order-by-separator','order-by','manual','updated','only-archived']
  for (const mode of native) {
    const picked = []
    let git = false, closed = 0
    const existing = {items: ids.map(id=>({id})),selectedIds: [mode,'manual','only-archived'],
      onSelect: id=>picked.push(id), onClose: ()=>closed++}
    const getMenu = () => withGitOption(existing,git,'按 Git 工作树',null,enabled=>{ git=enabled })
    assert.deepEqual(getMenu().items.slice(1,5).map(row=>row.id),[...native,'git-worktrees'])
    assert.deepEqual(getMenu().selectedIds,[mode,'manual','only-archived'])
    getMenu().onSelect('git-worktrees')
    assert.deepEqual(picked,[])
    assert.equal(closed,1)
    assert.equal(git,true)
    assert.deepEqual(getMenu().selectedIds,['git-worktrees','manual','only-archived'])
    getMenu().onSelect('updated')
    getMenu().onSelect('only-archived')
    assert.equal(git,true)
    getMenu().onSelect(mode)
    assert.equal(git,false)
    assert.deepEqual(picked,['updated','only-archived',mode])
    assert.deepEqual(existing.items.map(r=>r.id),ids)
    assert.equal(withGitOption({...existing,items:[...getMenu().items]},false,'Git',null,()=>{}),null)
    assert.equal(withGitOption({...existing,items:[]},false,'Git',null,()=>{}),null)
  }
})
