'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('../audit-browser-helper.cjs');
const {readFileSync}=require('node:fs'),{execFileSync}=require('node:child_process');
const base='23f1c0747481599649019cb1896a2f496fa182c6';
const sources=new Map();
function asset(mode,name){
 const key=mode+name;
 if(!sources.has(key))sources.set(key,mode==='206'?execFileSync('git',['show',base+':'+name],{encoding:'utf8',maxBuffer:16e6}):
 readFileSync((mode==='recovery'?process.env.RECOVERY_DIR+'/':'')+name,'utf8'));
 return sources.get(key);
}
test('206 to 207 to offline recovery and back retains queued edits, task move and newer journal-only day',async()=>{
 const b=await chromium.launch();
 try{
  const {p,errors}=await device(b);
  let mode='206';
  await p.route('https://audit.local/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(!['index.html','data-core.js','planner-core.js'].includes(file))return route.fallback();
   let body=asset(mode,file);
   if(file==='index.html')body=body.replace('function storageKey(date){',
     'window.probe={todayStr,save,persistDay,state:()=>state,backup:dataBuildSnapshot,pending:dailyPending,online:()=>!!db};function storageKey(date){');
   return route.fulfill({body,contentType:file==='index.html'?'text/html':'application/javascript'});
  });
  await p.reload();await p.waitForFunction(()=>window.testAuthSettled);
  await p.evaluate(()=>{
   probe.state().notes='legacy';
   probe.state().tasks=[{id:'sample',text:'sample',dueDate:probe.todayStr(),plannerVersion:1,status:'pending'}];
   probe.save();
  });
  mode='207';await p.reload();await p.waitForFunction(()=>window.testAuthSettled);
  assert.equal(await p.evaluate(()=>probe.state().notes),'legacy');
  await p.evaluate(()=>{
   const d=probe.todayStr(),next=__mfkrPlanner.core.plus(d,1);
   probe.state().notes='new';probe.save();
   __mfkrPlanner.move(__mfkrPlanner.rows(null,null,false).find(r=>r.task.id==='sample'),next);
   const day=__mfkrPlanner.core.plus(d,2);
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){if(k.endsWith('h2do-tracker:'+day))throw new DOMException('full','QuotaExceededError');return orig.call(this,k,v)};
   try{probe.persistDay(day,{tasks:[{id:'journal-only',text:'journal only',dueDate:day}]});}
   catch(e){if(e.name!=='QuotaExceededError')throw e;}finally{Storage.prototype.setItem=orig;}
  });
  for(const version of ['recovery','207']){
   mode=version;await p.reload();
   const info=await p.evaluate(()=>{
    const d=probe.todayStr(),days=probe.pending(),other=__mfkrPlanner.core.plus(d,2);
    const pending=JSON.parse(probe.backup().entries['h2do-pending-days-v1']);
    return [probe.state().notes,days[d].value.notes,pending[d].value.notes,!!pending[other],
      __mfkrPlanner.rows(null,null,false).filter(r=>r.task.id==='sample').map(r=>r.date===__mfkrPlanner.core.plus(d,1)),
      __mfkrPlanner.rows(null,null,false).some(r=>r.task.id==='journal-only')];
   });
   const expected=mode==='recovery'?'new':'recovered';
   assert.deepEqual(info,[expected,expected,expected,true,[true],true]);
   if(mode==='recovery'){
    assert.equal(await p.evaluate(()=>probe.online()),false);
    await p.evaluate(()=>{probe.state().notes='recovered';probe.save()});
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
