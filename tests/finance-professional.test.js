const test=require('node:test'),assert=require('node:assert/strict');
const {device,chromium}=require('./audit-browser-helper.cjs');
async function run(fn){const b=await chromium.launch();try{const c=await device(b);c.p.setDefaultTimeout(4000);await c.p.clock.install({time:new Date('2026-10-28T09:00:00Z')});await c.p.evaluate(()=>{const e=audit.expState();Object.assign(e.settings,{weekStartDay:6,salaryCycleStartDay:27,salaryAmountMinor:800000});Object.assign(e,{transactions:[],financeEntries:[],instances:[],fixedTemplates:[],recurringTransactions:[],savingsGoals:[],categories:[{id:'c',name:'بقالة',section:'variable',isActive:true,subcategories:[],budgets:[{from:'2026-01-01',amountMinor:70000}]}]});audit.expSave(e);audit.expOpenOverlay();audit.expSetView('dash');});await fn(c);assert.deepEqual(c.errors,[]);}finally{await b.close();}}
test('cycle available leads summary and spend and commitments open their own evidence',()=>run(async({p})=>{
 assert.equal(await p.locator('#expDashSummary [data-finance-detail]').first().getAttribute('data-finance-detail'),'available');
 for(const key of ['spent','outstanding']){await p.locator('#expDashSummary [data-finance-detail="'+key+'"]').click();assert.equal(await p.locator('#expFormOverlay').isVisible(),true);await p.keyboard.press('Escape');}
 assert.match(await p.locator('#expDashSummary').innerText(),/ليس رصيد البنك/);
}));
test('large ledger renders bounded daily groups, loads more and resets filters without modifying money',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expState().transactions=Array.from({length:125},(_,i)=>({id:'t'+i,transactionType:'expense',amountMinor:100,categoryId:'c',transactionDate:i<70?'2026-10-28':'2026-10-27',description:'عملية '+i}));audit.expSetView('ledger');});
 assert.equal(await p.locator('[data-ledger-id]').count(),50);assert.equal(await p.locator('.finance-ledger-day').count(),1);
 await p.locator('#ulMore').click();assert.equal(await p.locator('[data-ledger-id]').count(),100);assert.equal(await p.locator('.finance-ledger-day').count(),2);
 await p.locator('#ulText').fill('غير موجود');assert.equal(await p.locator('[data-ledger-id]').count(),0);await p.locator('#ulReset').click();assert.equal(await p.locator('[data-ledger-id]').count(),50);
 assert.equal(await p.evaluate(()=>audit.expFinancePeriods('2026-10-28').spent),12500);
}));
test('overdue partial obligation displays remainder and named payment without changing template',()=>run(async({p})=>{
 await p.evaluate(()=>{const e=audit.expState();e.fixedTemplates=[{id:'t',name:'كهرباء',isActive:true,startMonth:'2026-10',dueDay:27,defaultAmountMinor:20000}];e.instances=[{id:'i',templateId:'t',year:2026,month:10,dueDate:'2026-10-27',plannedAmountMinor:20000,status:'partial',paidAmountMinor:5000}];e.transactions=[{id:'p',transactionType:'expense',amountMinor:5000,fixedExpenseInstanceId:'i',transactionDate:'2026-10-27'}];audit.expSetView('plan');});
 assert.match(await p.locator('#expFixedCard').innerText(),/متأخر/);assert.match(await p.locator('[data-payinst="i"]').innerText(),/استكمال/);assert.match(await p.locator('[data-payinst="i"]').getAttribute('aria-label'),/كهرباء/);
}));
test('cycle review includes recorded comparison and completeness caveat',()=>run(async({p})=>{
 await p.evaluate(()=>audit.expOpenCycleReview('2026-10-28'));assert.match(await p.locator('#frComparison').innerText(),/السجلات/);assert.match(await p.locator('#frComparison').innerText(),/اكتمال/);
}));
test('protection reports growing serialized data without deleting records',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expState().transactions=Array.from({length:5000},(_,i)=>({id:'large'+i,description:'بقالة '.repeat(20),amountMinor:100,transactionType:'expense',transactionDate:'2026-10-28',categoryId:'c'}));});
 await p.locator('#expFinanceMore summary').click();await p.locator('#expProtectionBtn').click();assert.match(await p.locator('#fpCapacity').innerText(),/تقدير/);assert.match(await p.locator('#fpCapacity').innerText(),/متزايد/);assert.equal(await p.evaluate(()=>audit.expState().transactions.length),5000);
}));
test('quick expense keeps timing optional and retains selected date and payment on save',()=>run(async({p})=>{
 await p.locator('#expAddBtn').click();assert.equal(await p.locator('#fqDate').isVisible(),false);await p.locator('#fqTiming summary').click();await p.locator('#fqDate').fill('2026-10-27');await p.locator('#fqPay').selectOption('نقد');await p.locator('#fqAmount').fill('12');await p.locator('#fqSave').click();assert.deepEqual(await p.evaluate(()=>{const t=audit.expState().transactions[0];return [t.amountMinor,t.transactionDate,t.paymentMethod];}),[1200,'2026-10-27','نقد']);
}));
test('opening a specific old movement reveals and focuses it beyond the first ledger page',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expState().transactions=Array.from({length:125},(_,i)=>({id:'t'+String(i).padStart(3,'0'),transactionType:'expense',amountMinor:100,categoryId:'c',transactionDate:'2026-10-28'}));audit.expOpenUnifiedLedger('t124');});assert.equal(await p.locator('[data-ledger-id="t124"]').count(),1);assert.equal(await p.locator('[data-ledger-id="t124"]').evaluate(e=>e===document.activeElement),true);
}));
test('paid obligation opens its payment history rather than requesting another payment',()=>run(async({p})=>{
 await p.evaluate(()=>{const e=audit.expState();e.fixedTemplates=[{id:'t',name:'كهرباء',isActive:true,startMonth:'2026-10',dueDay:27,defaultAmountMinor:20000}];e.instances=[{id:'i',templateId:'t',year:2026,month:10,dueDate:'2026-10-27',plannedAmountMinor:20000,status:'paid',paidAmountMinor:20000}];e.transactions=[{id:'p',transactionType:'expense',amountMinor:20000,fixedExpenseInstanceId:'i',transactionDate:'2026-10-27'}];audit.expSetView('plan');});await p.locator('[data-payinst="i"]').click();assert.equal(await p.locator('#pfSave').count(),0);assert.match(await p.locator('#expFormBox').innerText(),/سجل دفعات/);
}));
test('net refunds do not receive deficit styling or change signed spending',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expState().transactions=[{id:'refund',transactionType:'refund',amountMinor:10000,transactionDate:'2026-10-28',categoryId:'c'}];audit.expSetView('dash');});assert.equal(await p.locator('[data-finance-detail="spent"]').evaluate(e=>e.closest('section').classList.contains('finance-negative')),false);assert.equal(await p.evaluate(()=>audit.expFinancePeriods('2026-10-28').spent),-10000);
}));
test('ledger distinguishes obligation payments from purchases without changing their expense impact',()=>run(async({p})=>{
 await p.evaluate(()=>{audit.expState().transactions=[{id:'payment',transactionType:'expense',fixedExpenseInstanceId:'i',amountMinor:20000,transactionDate:'2026-10-28'},{id:'buy',transactionType:'expense',amountMinor:10000,categoryId:'c',transactionDate:'2026-10-28'}];audit.expSetView('ledger');});assert.equal(await p.locator('#ulType option[value="payment"]').count(),1);await p.locator('#ulType').selectOption('payment');assert.equal(await p.locator('[data-ledger-id]').count(),1);assert.equal(await p.locator('[data-ledger-id]').getAttribute('data-ledger-id'),'payment');assert.match(await p.locator('#ulRows').innerText(),/سداد التزام/);assert.equal(await p.evaluate(()=>audit.expFinancePeriods('2026-10-28').spent),30000);
}));
test('payment history renders imported payment method as text, never markup',()=>run(async({p})=>{
 await p.evaluate(()=>{const e=audit.expState();e.fixedTemplates=[{id:'t',name:'كهرباء',isActive:true,startMonth:'2026-10',dueDay:27,defaultAmountMinor:20000}];e.instances=[{id:'i',templateId:'t',year:2026,month:10,dueDate:'2026-10-27',plannedAmountMinor:20000,status:'paid',paidAmountMinor:20000}];e.transactions=[{id:'p',transactionType:'expense',amountMinor:20000,fixedExpenseInstanceId:'i',transactionDate:'2026-10-27',paymentMethod:'<img data-imported-payment="unsafe">'}];audit.expSetView('plan');});await p.locator('[data-payinst="i"]').click();assert.equal(await p.locator('#expFormBox [data-imported-payment]').count(),0);assert.match(await p.locator('#expFormBox').innerText(),/<img data-imported-payment="unsafe">/);
}));
