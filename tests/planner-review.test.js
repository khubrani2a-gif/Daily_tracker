'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('./audit-browser-helper.cjs');
let browser;
test.before(async()=>browser=await chromium.launch());
test.after(()=>browser.close());
async function run(fn){
 const {p,c,errors}=await device(browser);
 try{p.setDefaultTimeout(6000);const result=await fn(p);assert.deepEqual(errors,[]);return result;}finally{await c.close();}
}
test('past review pages 454 prior occurrences separately from a follow-up today and archives reversibly',()=>run(async p=>{
 await p.evaluate(()=>{
   const d=audit.todayStr(),plus=n=>__mfkrPlanner.core.plus(d,n);
   audit.get().tasks=Array.from({length:454},(_,i)=>({id:'t'+i,recurrenceRootId:'root',text:'روتين',dueDate:plus(-i-1),status:'pending',occurrenceOnly:true}));
   audit.get().tasks.push({id:'follow',text:'متابعة',dueDate:d,status:'waiting',followUpDate:d});
   audit.save();__mfkrPlanner.render();
 });
 assert.match(await p.innerText('#tasks'),/454 عناصر/);
 await p.click('#plannerOverdue');
 assert.equal(await p.inputValue('#plannerFilter'),'past');
 assert.equal(await p.locator('.planner-row').count(),40);
 assert.match(await p.innerText('#tasks'),/40 من 454/);
 await p.click('#plannerNextPage');assert.match(await p.innerText('#tasks'),/80 من 454/);
 await p.click('#plannerReviewed');
 await p.locator('[data-planner-select]').first().check();
 p.removeAllListeners('dialog');p.once('dialog',d=>d.accept());await p.click('#plannerReviewed');
 assert.match(await p.innerText('#tasks'),/من 453/);
 await p.click('#plannerUndo');
 assert.match(await p.innerText('#tasks'),/من 454/);
}));
test('legacy copies are collapsed by occurrence without deleting data or merging distinct series',()=>run(async p=>{
 const counts=await p.evaluate(()=>{
   const day=audit.todayStr();
   audit.get().tasks=['a','a','b'].map((root,i)=>({id:'task'+i,text:'روتين',recurrenceRootId:root,dueDate:day,status:'pending',repeat:'daily'}));
   const rows=__mfkrPlanner.rows;
   return [rows(day,day).length,rows(null,null,false).length];
 });
 assert.deepEqual(counts,[2,3]);
}));
test('two independent devices produce the same identity for a daily task and its steps',async()=>{
 const seed=()=>run(async p=>p.evaluate(()=>{
   const day=audit.todayStr(),tomorrow=__mfkrPlanner.core.plus(day,1);
   audit.get().tasks=[{id:'source',text:'ورد',dueDate:day,status:'pending',repeat:'daily',plannerVersion:1,subtasks:[{id:'x',text:'خطوة'}]}];
   audit.save();audit.go(tomorrow);
   const task=audit.get().tasks.find(t=>t.text==='ورد');
   return [task.id,task.subtasks[0].id];
 }));
 const [a,b]=await Promise.all([seed(),seed()]);
 assert.ok(a[0]&&a[1]);assert.deepEqual(a,b);
});
