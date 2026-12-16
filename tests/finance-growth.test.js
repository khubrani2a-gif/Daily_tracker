const {device,chromium}=require('./audit-browser-helper.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
async function run(fn){const b=await chromium.launch();try{const c=await device(b);c.p.setDefaultTimeout(5000);await fn(c,b);assert.deepEqual(c.errors,[]);}finally{await b.close();}}
test('multi-year ledger migrates, updates only changed pages and survives another browser',()=>run(async({p,cloud,writes},b)=>{
 const ok=await p.evaluate(async()=>{audit.login();const e=audit.expState();e.settings.pristineSeed=false;e.transactions=Array.from({length:12000},(_,i)=>({id:'r'+i,transactionDate:(2016+i%10)+'-01-01',amountMinor:100,categoryId:e.categories[0].id,transactionType:'expense',description:'شراء '+i,updatedAt:100}));return (await audit.expPushRemote(e)).ok;});
 assert.ok(ok);const pages=Object.keys(cloud).filter(k=>k.includes('financePage_'));assert.ok(pages.length>5);assert.ok(Object.values(cloud).every(d=>Buffer.byteLength(JSON.stringify(d))<700000));
 writes.length=0;assert.ok(await p.evaluate(async()=>{const e=audit.expState();e.transactions[300].amountMinor=200;e.transactions[300].updatedAt=200;return (await audit.expPushRemote(e)).ok;}));
 assert.equal(writes.filter(k=>k.includes('financePage_')&&JSON.parse(cloud[k].body)[0]==='transactions').length,1);
 const second=await device(b,{},cloud);assert.deepEqual(await second.p.evaluate(async()=>{audit.login();await audit.expPullRemote({manual:true});const e=audit.expState();return [e.transactions.length,e.transactions.find(t=>t.id==='r300')?.amountMinor];}),[12000,200]);
 delete cloud[pages[0]];const third=await device(b,{},cloud);assert.equal(await third.p.evaluate(async()=>{audit.login();return (await audit.expPullRemote({manual:true})).status;}),'failed');
}));
test('quick draft, privacy, impact and repeated entry',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('dash')});await p.click('#finPrivacy');assert.equal(await p.locator('#expDashSummary').isVisible(),false);await p.click('#finPrivacy');
 await p.click('#expAddBtn');await p.fill('#fqAmount','34');await p.keyboard.press('Escape');await p.click('#expAddBtn');assert.equal(await p.inputValue('#fqAmount'),'34');assert.match(await p.innerText('#finImpact'),/بعد/);await p.click('#finAgain');assert.equal(await p.inputValue('#fqAmount'),'');assert.equal(await p.evaluate(()=>audit.expState().transactions.length),1);
}));
test('weekly transfer conserves total, season is temporary and reversal is explicit',()=>run(async({p})=>{
 await p.evaluate(()=>{const e=audit.expState();e.categories=e.categories.filter(c=>c.section==='variable'&&c.isActive).slice(0,2);e.categories.forEach(c=>c.budgets=[{from:'2020-01-01',amountMinor:50000}]);audit.expOpenOverlay();audit.expSetView('plan');});
 const total=()=>p.evaluate(()=>audit.expFinancePeriods(audit.todayStr()).weekBudget);const before=await total();await p.click('#finBudget');await p.fill('#fbValue','100');await p.click('#fbApply');assert.equal(await total(),before);await p.selectOption('#fbMode','season');await p.fill('#fbValue','50');await p.click('#fbApply');assert.equal(await total(),before+5000);await p.locator('[data-reverse-budget]').first().click();assert.equal(await total(),before);
}));
test('installments end, postponement only affects one payment, calendar and reports open',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('plan');audit.expOpenFixedForm(null);});await p.fill('#ffName','قسط');await p.fill('#ffAmt','300');await p.fill('#ffDue','15');await p.fill('#ffCount','3');await p.click('#ffSave');await p.click('#finCalendar');assert.match(await p.innerText('#expFormBox'),/٩٠٠/);await p.locator('[data-fin-due]').first().click();await p.fill('#finDelay',await p.locator('#finDelay').getAttribute('max'));await p.click('#finDelaySave');assert.equal(await p.evaluate(()=>audit.expState().fixedTemplates.at(-1).dueDay),15);await p.keyboard.press('Escape');await p.click('#finInsights');await p.selectOption('#finPeriod','year');assert.match(await p.innerText('#expFormBox'),/السنة/);
}));
test('a simple amount edit can be restored from history',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('dash');});await p.click('#expAddBtn');await p.fill('#fqAmount','20');await p.click('#fqSave');await p.evaluate(()=>{const e=audit.expState();e.transactions.at(-1).amountMinor=3500;audit.expSave(e);audit.expSetView('ledger');});await p.click('#finHistory');await p.click('[data-fin-revert]');assert.equal(await p.evaluate(()=>audit.expState().transactions.at(-1).amountMinor),2000);
}));
test('payment receipt is viewable after reload, backup can be checked without restoring',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('plan');audit.expOpenFixedForm(null);});await p.fill('#ffName','فاتورة');await p.fill('#ffAmt','200');await p.click('#ffSave');await p.locator('[data-payinst]').first().click();
 await p.setInputFiles('#finReceipt',{name:'invoice.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]),'base64')});
 await p.waitForFunction(()=>document.getElementById('finReceiptStatus')?.textContent.includes('جاهزة'));await p.click('#pfSave');await p.reload();await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('ledger');});await p.click('[data-receipt]');assert.ok(await p.locator('#expFormBox img').isVisible());await p.keyboard.press('Escape');await p.click('#expFinanceMore summary');await p.click('#expProtectionBtn');await p.click('#finBackupCheck');await p.waitForFunction(()=>document.getElementById('finCheckResult')?.textContent.includes('سليمة'));
}));
test('privacy allows returning to family and favorites fill a draft without charging again',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('dash')});await p.click('#finPrivacy');await p.click('#expFinanceContext [data-view=family]');assert.equal(await p.isVisible('#expViewFamily'),true);
 await p.evaluate(()=>audit.expSetView('dash'));if(await p.getAttribute('#finPrivacy','aria-pressed')==='true')await p.click('#finPrivacy');
 await p.click('#expAddBtn');await p.fill('#fqAmount','15');await p.click('#fqDetails summary');await p.fill('#fqName','قهوة');await p.check('#fqTemplate');await p.click('#fqSave');await p.click('#expAddBtn');await p.click('#finFavorites summary');await p.click('#finFavorites [data-use-template]');assert.equal(await p.inputValue('#fqAmount'),'15');assert.equal(await p.evaluate(()=>audit.expState().transactions.length),1);
}));
test('unsaved quick expense survives reload in its tab and clears after saving',()=>run(async({p})=>{
 const open=()=>p.evaluate(()=>{audit.expOpenOverlay();audit.expSetView('dash');audit.expOpenQuickExpense();});await open();await p.fill('#fqAmount','42');await p.reload();await open();assert.equal(await p.inputValue('#fqAmount'),'42');await p.click('#fqSave');await p.reload();await open();assert.equal(await p.inputValue('#fqAmount'),'');assert.equal(await p.evaluate(()=>audit.expState().transactions.length),1);
}));
