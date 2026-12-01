'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {device,chromium}=require('./audit-browser-helper.cjs');
const wrapperSource=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').match(/  function plannerAccessibleSheet\(sheet,trigger\)\{[^\n]+/)[0];
let browser;
test.before(async()=>browser=await chromium.launch());test.after(async()=>browser?.close());
async function run(fn){const d=await device(browser);try{await fn(d.p);assert.deepEqual(d.errors,[]);}finally{await d.c.close();}}
async function focused(p,selector){assert.equal(await p.locator(selector).evaluate(el=>el===document.activeElement),true);}
for(const wrapped of [false,true])test(`${wrapped?'planner':'generic'} sheet traps focus around nested closed disclosures`,()=>run(async p=>{
 await p.evaluate(({wrapped,source})=>{
   const opener=document.getElementById('customizeBtn');opener.focus();
   const sheet=audit.taskSheet('التفاصيل','<button id="beforeDetails">إجراء</button><details id="outerDetails"><summary id="outerSummary">المزيد</summary><input id="hiddenInput"><details id="innerDetails"><summary id="innerSummary">تفصيل</summary><button id="hiddenAction">حفظ</button></details></details>');
   if(wrapped){const wrap=Function('return ('+source+')')();wrap(sheet,opener);}
 },{wrapped,source:wrapperSource});
 await p.locator('#beforeDetails').focus();await p.keyboard.press('Tab');await focused(p,'#outerSummary');
 await p.keyboard.press('Tab');await focused(p,'.task-sheet-close');
 await p.keyboard.press('Shift+Tab');await focused(p,'#outerSummary');
 await p.keyboard.press('Enter');assert.equal(await p.locator('#outerDetails').evaluate(el=>el.open),true);
 await p.keyboard.press('Tab');await focused(p,'#hiddenInput');
 await p.keyboard.press('Tab');await focused(p,'#innerSummary');
 await p.keyboard.press('Tab');await focused(p,'.task-sheet-close');
 await p.keyboard.press('Shift+Tab');await focused(p,'#innerSummary');
 await p.keyboard.press('Enter');await p.keyboard.press('Tab');await focused(p,'#hiddenAction');
 await p.keyboard.press('Tab');await focused(p,'.task-sheet-close');
 await p.keyboard.press('Escape');assert.equal(await p.locator('.task-sheet-overlay').count(),0);await focused(p,'#customizeBtn');
}));
test('a final disclosure without controls stays keyboard reachable',()=>run(async p=>{
 await p.evaluate(()=>audit.taskSheet('المزيد','<button id="beforeDetails">إجراء</button><details><summary id="lastSummary">تفصيل</summary><p>نص إضافي</p></details>'));
 await p.locator('#beforeDetails').focus();await p.keyboard.press('Tab');await focused(p,'#lastSummary');
 await p.keyboard.press('Tab');await focused(p,'.task-sheet-close');
 await p.keyboard.press('Shift+Tab');await focused(p,'#lastSummary');
}));
