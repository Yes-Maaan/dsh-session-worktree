import test from 'node:test'
import assert from 'node:assert/strict'
import { worktreeViewModel } from '../view.mjs'
import { resolveWorkspace, workspaceDirectory } from '../switch.js'

const { workspaceRows, probeFor, mapTreeBody, keyOf, cwd, topLevel, project, groupWorktrees, creationTarget,
  createSessionLauncher, membership, visibleSessions, treeExpansion } = worktreeViewModel()
const root = 'D:\\实验项目'
const target = root + '\\.local\\实验分支\\搜索改进'
const other = 'D:\\共享工具'
const environment = (environmentId,...paths) => ({ environmentId, resources:paths.map(path=>({kind:'dir',path})) })
const environments = [environment('env-root',root,other),environment('env-target',target,other)]
const main = { workspaceId:'main',defaultEnvironmentId:'env-root',title:'项目',path:root,sessionIds:['A'] }
const linked = { workspaceId:'linked',defaultEnvironmentId:'env-target',title:'融合',path:target,sessionIds:['B'] }
const list = {ids:['A','B'],byId:{A:{id:'A',cwd:root},B:{id:'B',cwd:target}}}
const rows = [{main:true,path:root,branch:'master'},{main:false,path:target,branch:'实验/搜索改进'}]
const inventory = new Map([[keyOf(root),rows]])
const options = {label:n=>`其他工作树 (${n})`,emptyLabel:n=>`无会话的工作树 (${n})`,visible:new Set(['A','B'])}

test('0.4 环境更新先于工作区列表时使用主目录，不把附加文件夹当成工作树',()=>{
  const items = [main,linked]
  assert.equal(workspaceRows(items,environments),items)
  assert.equal(workspaceRows(items,undefined),items)
  const next = workspaceRows(items,[environments[0],environment('env-target',other,target)])
  assert.equal(next[0],main)
  assert.equal(next[1].path,other)
  assert.equal(linked.path,target)
  assert.equal(creationTarget({row:rows[1],parent:'main',registered:'linked'},next,rows),null)
  assert.notEqual(membership(items,list,inventory),membership(next,list,inventory))
  assert.notEqual(membership(items,list,inventory),membership([main,{...linked,defaultEnvironmentId:'new'}],list,inventory))
})

test('0.4 活动会话读取列表投影并排除远程执行主机',()=>{
  const snapshot={byId:{A:{cwd:root,projectionValues:{workingDirectory:target}}},
    projectionsBySession:{A:{values:{workingDirectory:root,workingDirectoryHost:null}}}}
  assert.equal(cwd(snapshot,'A'),target)
  assert.ok(topLevel(snapshot,'A'))
  snapshot.projectionsBySession.A.values.workingDirectoryHost={id:'remote',cwd:'/srv/project'}
  assert.equal(topLevel(snapshot,'A'),false)
})

test('主目录修改后不会拿原会话探测新仓库，新目录有会话后恢复',()=>{
  const changed={...main,path:target}
  assert.deepEqual(probeFor(changed,list,new Set()),{changed:true})
  assert.deepEqual(probeFor({...changed,sessionIds:['A','B']},list,new Set()),{id:'B'})
  assert.deepEqual(probeFor({...changed,sessionIds:['A','B']},list,new Set(['B'])),{changed:true})
  assert.deepEqual(probeFor(main,list,new Set()),{id:'A'})
})

test('仅收到工作区归属时等待会话实际目录，拒绝未知或错树，并回收订阅', async()=>{
  for (const [dir,outcome] of [[target,'opened'],[other,'wrongTree'],[undefined,'bindingPending']]) {
    const items=[main,{...linked,sessionIds:[]}]
    const sessions={byId:{fresh:{id:'fresh',blank:true}}}
    const open=[], watchers=new Set()
    const source={getSnapshot:()=>({items,phase:'ready',archivedSessionIds:[]}),subscribe:()=>()=>{}}
    const sessionSource={getSnapshot:()=>sessions,subscribe:cb=>{watchers.add(cb);return()=>watchers.delete(cb)}}
    const result=await createSessionLauncher(dir?1000:40)({row:rows[1],parent:'main',registered:'linked'},{
      source,sessionSource,workspaces:()=>items,discover:async()=>rows,allowed:()=>true,cancelled:()=>false,
      create:async()=>{items[1].sessionIds.push('fresh');return 'fresh'},
      directory:id=>cwd(sessions,id),refreshSessions:async()=>{
        if (!dir) return
        await new Promise(resolve=>setImmediate(resolve))
        assert.deepEqual(open,[])
        sessions.byId.fresh.cwd=dir
        for (const cb of watchers) cb()
      },open:id=>open.push(id),
    })
    assert.equal(result,outcome)
    assert.deepEqual(open,dir===target?['fresh']:[])
    assert.equal(watchers.size,0)
  }
})

test('0.4 并列搜索和列表、0.3 单个列表仅替换分组视图，保留原搜索结果',()=>{
  const isTree=part=>part==='tree', replace=()=> 'git'
  const active=[false,'tree'], searching=['search',false], flat=[false,'flat']
  assert.deepEqual(mapTreeBody(active,isTree,replace),[false,'git'])
  assert.deepEqual(active,[false,'tree'])
  assert.equal(mapTreeBody(searching,isTree,replace),searching)
  assert.equal(mapTreeBody(flat,isTree,replace),flat)
  assert.equal(mapTreeBody('tree',isTree,replace),'git')
  assert.equal(mapTreeBody('search',isTree,replace),'search')
})

test('同路径多个主工作区保留各自成员，重复检出不合并、不自动选择',()=>{
  const duplicate={...main,workspaceId:'duplicate',defaultEnvironmentId:'env-2',sessionIds:['B']}
  const items=[main,duplicate]
  assert.equal(project(items,list,inventory).items,items)
  const duplicateLinked={...linked,workspaceId:'other',defaultEnvironmentId:'env-other',sessionIds:['C']}
  const all=[main,linked,duplicateLinked]
  const data={ids:['A','B','C'],byId:{...list.byId,C:{id:'C',cwd:target}}}
  const scope=groupWorktrees(project(all,data,inventory),all,inventory,options)
  assert.deepEqual(scope.items.find(w=>w.workspaceId==='linked').sessionIds,['B'])
  assert.deepEqual(scope.items.find(w=>w.workspaceId==='other').sessionIds,['C'])
  assert.equal(creationTarget({parent:'main',row:rows[1]},all,rows),null)
  assert.equal(scope.collections.size,0)
})

test('旧空白会话按环境主目录唯一匹配，拒绝歧义，旧版工作区仍能解析', async()=>{
  const item={id:'linked',defaultEnvironmentId:'env-target'}
  const registry={findByMainDirectory:async dir=>dir===target?[item]:[],
    environments:{mainDirectory:id=>environments.find(e=>e.environmentId===id).resources[0].path}}
  assert.equal(await resolveWorkspace(registry,target),item)
  assert.equal(workspaceDirectory(registry,item),target)
  await assert.rejects(resolveWorkspace(registry,other),/changed/)
  await assert.rejects(resolveWorkspace({...registry,findByMainDirectory:async()=>[item,{...item,id:'copy'}]},target),/changed/)
  const legacy={id:'legacy',path:root}
  assert.equal(workspaceDirectory({},legacy),root)
  assert.equal(await resolveWorkspace({resolveByPath:async()=>legacy},root),legacy)
})

test('0.4 检出新建后环境变更，成员虽已到达也不会误开其他工作树',async()=>{
  const items = [main,{...linked,sessionIds:[]}]
  let envs=environments
  const source={getSnapshot:()=>({phase:'ready',state:'idle',items:workspaceRows(items,envs),archivedSessionIds:[]}), subscribe:()=>()=>{}}
  const base=project(items,list,inventory)
  const scope=groupWorktrees(base,items,inventory,options)
  const group=scope.virtual.get('linked')
  assert.equal(group.registered,'linked')
  assert.equal(group.item.defaultEnvironmentId,'env-target')
  const result=await createSessionLauncher()(group,{
    source,workspaces:()=>source.getSnapshot().items,discover:async()=>rows,allowed:()=>true,cancelled:()=>false,
    sessions:()=>list, create:async opts=>{
      assert.deepEqual(opts,{workspaceId:'linked'})
      items[1].sessionIds.push('fresh')
      envs=[environments[0],environment('env-target',other,target)]
      return 'fresh'
    },open:()=>assert.fail('目录已经变化，不能打开'),directory:()=>target,
  })
  assert.equal(result,'wrongTree')
})

test('0.4 环境与多目录视图保留原生行身份、空工作树折叠和切换后的唯一归组',()=>{
  const items=[main,linked]
  const moved={...list,byId:{...list.byId,B:{...list.byId.B,projectionValues:{workingDirectory:root}}}}
  const view=project(items,moved,inventory,'B')
  const scope=groupWorktrees(view,items,inventory,{...options,visible:visibleSessions(moved,'B',new Set(),'default')})
  const primary=[...scope.virtual.values()].find(g=>g.row.main)
  assert.deepEqual(primary.item.sessionIds,['A','B'])
  assert.equal(primary.item.defaultEnvironmentId,'env-root')
  assert.equal(treeExpansion(scope,{}, {})['git-empty:main'],false)
  assert.deepEqual(scope.items.flatMap(w=>w.sessionIds).sort(),['A','B'])
  assert.deepEqual(linked.sessionIds,['B'])
})
