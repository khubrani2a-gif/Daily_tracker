'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('./audit-browser-helper.cjs');
let browser;
before(async()=>{browser=await chromium.launch()});
after(()=>browser.close());
async function run(fn){
 const {p,c,errors}=await device(browser);
 try{
  await p.waitForFunction(()=>window.testAuthSettled);
  await p.evaluate(()=>{
   const day=audit.todayStr();
   audit.get().tasks=[{id:'sample',text:'synthetic',dueDate:day,plannerVersion:1,status:'pending'}];
   audit.get().priorities=[{id:'linked',sourceTaskId:'sample',text:'synthetic'}];audit.save();
   const original=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(window.rejectMove&&k.startsWith('mfkr-write-v1:')&&v.includes('h2do-tracker:'+__mfkrPlanner.core.plus(day,1)))
      throw new DOMException('full','QuotaExceededError');
    return original.call(this,k,v);
   };
  });
  await fn(p);assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
const move=(p,fail=false)=>p.evaluate(f=>{
 window.rejectMove=f;
 return __mfkrPlanner.move(__mfkrPlanner.rows(null,null,false).find(r=>r.task.id==='sample'),__mfkrPlanner.core.plus(audit.todayStr(),1));
},fail);
async function verify(p,where){
 const result=await p.evaluate(()=>{
  const d=audit.todayStr(),dates=[d,__mfkrPlanner.core.plus(d,1)];
  return [__mfkrPlanner.rows(null,null,false).filter(r=>r.task.id==='sample').map(r=>dates.indexOf(r.day)),
   ...dates.map(day=>{const v=JSON.parse(localStorage.getItem(audit.storageKey(day))||'{}');
    return [v.tasks?.filter(t=>t.id==='sample').length||0,v.priorities?.filter(t=>t.sourceTaskId==='sample').length||0]})];
 });
 assert.deepEqual(result,[[where],where?[0,0]:[1,1],where?[1,1]:[0,0]]);
}
test('move and linked priority persist once after reload',()=>run(async p=>{
 await move(p);await verify(p,1);await p.reload();await verify(p,1);
}));
test('move quota failure leaves origin intact without a destination or undo',()=>run(async p=>{
 await move(p,true);await verify(p,0);
 assert.equal(await p.evaluate(()=>!!__mfkrPlanner.ui.undo),false);
 await p.reload();await verify(p,0);
}));
test('failed undo retains moved task and is retryable',()=>run(async p=>{
 await move(p);await p.evaluate(()=>{window.rejectMove=true;return __mfkrPlanner.undo()});await verify(p,1);
 await p.evaluate(()=>{window.rejectMove=false;return __mfkrPlanner.undo()});await verify(p,0);
 await p.reload();await verify(p,0);
}));
test('failed undo survives reload on destination',()=>run(async p=>{
 await move(p);await p.evaluate(()=>{window.rejectMove=true;return __mfkrPlanner.undo()});
 await p.reload();await verify(p,1);
}));
test('aborted IndexedDB checkpoint replays the entire move when storage is writable again',()=>run(async p=>{
 await p.evaluate(()=>{
  const put=IDBObjectStore.prototype.put,day=__mfkrPlanner.core.plus(audit.todayStr(),1);
  window.checkpointFailures=0;
  IDBObjectStore.prototype.put=function(row,...args){
   if(row.key.endsWith('h2do-tracker:'+day)){
    window.checkpointFailures++;
    throw new DOMException('full','QuotaExceededError');
   }
   return put.call(this,row,...args);
  };
 });
 await move(p);await p.waitForFunction(()=>window.checkpointFailures>0);
 await verify(p,1);await p.reload();await verify(p,1);
 assert.deepEqual(await p.evaluate(()=>{
  const d=audit.todayStr(),journal=audit.dailyPending();
  return [d,__mfkrPlanner.core.plus(d,1)].map(day=>journal[day].value.tasks.filter(t=>t.id==='sample').length);
 }),[0,1]);
}));
test('legacy postpone refuses a full store without marking the original deferred',()=>run(async p=>{
 await p.evaluate(()=>{
  window.rejectMove=true;
  const task=audit.get().tasks[0];
  delete task.plannerVersion;
  audit.taskPostpone(task,__mfkrPlanner.core.plus(audit.todayStr(),1),'09:00','');
 });
 await verify(p,0);await p.reload();await verify(p,0);
}));
