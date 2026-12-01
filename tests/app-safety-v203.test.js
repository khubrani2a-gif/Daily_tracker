'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('./audit-browser-helper.cjs');let browser;
test.before(async()=>browser=await chromium.launch());test.after(async()=>browser?.close());
async function run(fn,seed){const d=await device(browser,seed);try{await fn(d.p);assert.deepEqual(d.errors,[]);}finally{await d.c.close();}}
test('daily backup round trip retains its scope and does not erase financial records',()=>run(async p=>{
 const result=await p.evaluate(async()=>{localStorage.setItem('h2do-expenses',JSON.stringify({transactions:[{id:'preserve',amountMinor:5900}]}));const first=audit.dataNormalizeImported({'2026-11-30':{notes:'daily only',tasks:[]}},'old.json');const imported=audit.dataNormalizeImported(JSON.parse(JSON.stringify(first)),'export.json');await audit.dataApplySnapshot(imported);return{scope:imported.scope,finance:JSON.parse(localStorage.getItem('h2do-expenses')),day:JSON.parse(localStorage.getItem('h2do-tracker:2026-11-30'))};});
 assert.equal(result.scope,'daily');assert.equal(result.finance.transactions[0].id,'preserve');assert.equal(result.day.notes,'daily only');
}));
test('excluded-only restore cannot clear current user records',()=>run(async p=>{
 const result=await p.evaluate(async()=>{localStorage.setItem('h2do-reading-items','[{"id":"keep"}]');let rejected=false;try{await audit.dataApplySnapshot({schema:1,entries:{'h2do-restore-pending-v1':'{}'}});}catch{rejected=true;}return{rejected,items:localStorage.getItem('h2do-reading-items')};});assert.equal(result.rejected,true);assert.equal(result.items,'[{"id":"keep"}]');
}));
test('daily backup rejects unrelated records before any changes',()=>run(async p=>{
 assert.equal(await p.evaluate(()=>{try{audit.dataNormalizeImported({schema:1,scope:'daily',entries:{'h2do-expenses':'{}'}});return false;}catch{return true;}}),true);
}));
test('task sheet contains keyboard focus and restores its opener',()=>run(async p=>{
 await p.locator('#customizeBtn').focus();await p.evaluate(()=>audit.taskSheet('اختبار الوصول','<input aria-label="الاسم"><button id="lastFocus">حفظ</button>'));
 assert.equal(await p.evaluate(()=>document.querySelector('.task-sheet-overlay').contains(document.activeElement)),true);
 await p.locator('#lastFocus').focus();await p.keyboard.press('Tab');assert.equal(await p.locator('.task-sheet-close').evaluate(el=>el===document.activeElement),true);
 await p.keyboard.press('Shift+Tab');assert.equal(await p.locator('#lastFocus').evaluate(el=>el===document.activeElement),true);
 await p.keyboard.press('Escape');assert.equal(await p.locator('#customizeBtn').evaluate(el=>el===document.activeElement),true);
}));
test('null navigation and card preferences cannot block application startup',()=>run(async p=>{
 assert.equal(await p.locator('[data-app-view="today"]').first().isVisible(),true);
},{'h2do-bottom-nav-v1':'null','h2do-card-layout-v1':'null'}));
test('nested sheets keep focus in the top sheet and restore scroll after both close',()=>run(async p=>{
 await p.evaluate(()=>{audit.taskSheet('الأولى','<button id="parentAction">التالي</button>');document.getElementById('parentAction').focus();audit.taskSheet('الثانية','<button id="childAction">حفظ</button>');});
 await p.keyboard.press('Escape');assert.equal(await p.locator('.task-sheet-overlay').count(),1);assert.equal(await p.locator('#parentAction').evaluate(el=>el===document.activeElement),true);assert.equal(await p.evaluate(()=>document.body.style.overflow),'hidden');
 await p.keyboard.press('Escape');assert.equal(await p.locator('.task-sheet-overlay').count(),0);assert.notEqual(await p.evaluate(()=>document.body.style.overflow),'hidden');
}));
