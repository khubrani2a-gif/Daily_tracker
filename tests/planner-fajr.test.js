'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('./audit-browser-helper.cjs');
let b;test.before(async()=>b=await chromium.launch());test.after(async()=>b.close());
async function run(fn){
 const {p,c,errors}=await device(b);
 try{
  await p.goto('https://audit.local/index.html?routine=fajr#tasksCard');
  await p.waitForFunction(()=>window.__appReady);p.setDefaultTimeout(4000);
  assert.equal(await p.locator('#plannerFajr').count(),1);
  await fn(p);assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
const days=p=>p.evaluate(()=>{const day=audit.todayStr(),end=__mfkrPlanner.core.plus(day,6);return __mfkrPlanner.rows(day,end).filter(r=>r.date>=day&&r.date<=end&&r.task.text.includes('الفجر')).map(r=>[r.date,r.task.dueTime,r.task.endTime,r.task.durationMinutes,r.task.notes,r.task.subtasks?.length])});
async function seed(p,count=1){await p.evaluate(n=>{
 const d=audit.todayStr();
 audit.get().tasks=Array.from({length:n},(_,i)=>({id:'routine'+i,text:'روتين الفجر ☀️🕌',status:'pending',kind:'task',plannerVersion:1,dueDate:d,repeat:'daily',durationMinutes:88,dueTime:'04:50',endTime:'06:18',notes:'محفوظ',subtasks:[{id:'step',text:'أذكار',done:false}]}));audit.save();__mfkrPlanner.render()
},count)}
test('routine link only prepares a fixed daily task and reopening does not duplicate it',()=>run(async p=>{
 await p.click('#plannerFajr');assert.equal(await p.isVisible('#tmRepeat'),true);
 assert.equal(await p.inputValue('#tmRepeat'),'daily');assert.deepEqual(await days(p),[]);
 await p.click('#tmSave');await p.reload();
 const rows=await days(p);assert.equal(rows.length,7);
 for(const row of rows)assert.deepEqual(row.slice(1,4),['05:00','06:30',90]);
 await p.click('#plannerFajr');assert.equal(await p.locator('#tmSave').count(),0);
 assert.deepEqual(await days(p),rows)
}));
test('retiming a routine keeps steps and notes and replaces its future schedule',()=>run(async p=>{
 await seed(p);await p.click('#plannerFajr');assert.equal(await p.inputValue('#tmScope'),'future');
 await p.click('#tmSave');const rows=await days(p);assert.equal(rows.length,7);
 for(const row of rows)assert.deepEqual(row.slice(1),['05:00','06:30',90,'محفوظ',1]);
}));
test('ambiguous matches and late sync never silently add another routine',()=>run(async p=>{
 await seed(p,2);await p.click('#plannerFajr');assert.equal(await p.locator('#tmSave').count(),0);
 await seed(p,0);await p.click('#plannerFajr');await seed(p);await p.click('#tmSave');
 assert.match(await p.innerText('#tmErr'),/تغيّر/);assert.equal((await days(p)).length,7);
}));
