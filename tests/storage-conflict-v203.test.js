'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const core=require('../data-core');
function memory(entries){
 const values=new Map(Object.entries(entries)),mutations=[];
 return {values,mutations,keys:()=>[...values.keys()],getItem:key=>values.get(key)??null,
 setItem:(key,value)=>{mutations.push(['set',key]);values.set(key,String(value));},
 removeItem:key=>{mutations.push(['remove',key]);values.delete(key);},flush:async()=>{}};
}
for(const asyncMode of [false,true]){
 test(`${asyncMode?'async':'sync'} account migration preflights all collisions without mutations`,async()=>{
  const before={'h2do-first':'safe to migrate','h2do-note':'unique old note','h2do-other':'other original','mfkr-account-v1:guest:h2do-note':'scoped note','mfkr-account-v1:guest:h2do-other':'scoped other','mfkr-bulk-v1':'pending'};
  const raw=memory(before);let error;
  try{if(asyncMode)await core.openAccountStorageAsync(raw);else core.openAccountStorage(raw);}catch(e){error=e;}
  assert.equal(error?.code,'STORAGE_CONFLICT');assert.equal(error.conflictKind,'account-migration');
  assert.deepEqual(error.conflicts,[{sourceKey:'h2do-note',targetKey:'mfkr-account-v1:guest:h2do-note'},{sourceKey:'h2do-other',targetKey:'mfkr-account-v1:guest:h2do-other'}]);
  assert.deepEqual(raw.mutations,[]);assert.deepEqual(Object.fromEntries(raw.values),before);
  assert.deepEqual(Object.fromEntries(error.recoverySnapshot.native.map(r=>[r.key,r.value])),before);
 });
 test(`${asyncMode?'async':'sync'} account migration permits identical copies and missing targets`,async()=>{
  const raw=memory({'h2do-note':'same','mfkr-account-v1:guest:h2do-note':'same','h2do-other':'keep'});
  const account=asyncMode?await core.openAccountStorageAsync(raw):core.openAccountStorage(raw);
  assert.equal(account.storage.getItem('h2do-note'),'same');assert.equal(account.storage.getItem('h2do-other'),'keep');
  assert.equal(raw.getItem('h2do-note'),null);assert.equal(raw.getItem('h2do-other'),null);
 });
}
test('durable conflict snapshot preserves native copies, checkpoint tombstones, and raw pending journal',async()=>{
 const {chromium}=require('playwright'),browser=await chromium.launch();
 try{
  const c=await browser.newContext();await c.route('**/*',r=>r.fulfill({contentType:r.request().url().endsWith('.js')?'application/javascript':'text/html',body:r.request().url().endsWith('.js')?fs.readFileSync('data-core.js','utf8'):'<script src="/data-core.js"></script>'}));
  const p=await c.newPage();await p.goto('https://conflict.local/');
  await p.evaluate(async()=>{const s=await MufDataCore.openDurableStorage(localStorage,indexedDB);s.setItem('h2do-note','checkpoint');s.removeItem('h2do-deleted');await s.flush();});
  await p.reload();
  const result=await p.evaluate(async()=>{
   localStorage.setItem('h2do-note','native changed');localStorage.setItem('h2do-deleted','native resurrected');
   localStorage.setItem('mfkr-write-v1:pending',JSON.stringify({key:'h2do-note',value:'pending third copy',clock:Date.now()+100,id:'pending'}));
   const before=Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]));
   try{await MufDataCore.openDurableStorage(localStorage,indexedDB);}catch(e){return {code:e.code,kind:e.conflictKind,conflicts:e.conflicts,snapshot:e.recoverySnapshot,before,after:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))};}
  });
  assert.equal(result.code,'STORAGE_CONFLICT');assert.equal(result.kind,'legacy-durable');assert.equal(result.conflicts.length,2);
  assert.deepEqual(result.after,result.before);assert.deepEqual(Object.fromEntries(result.snapshot.native.map(r=>[r.key,r.value])),result.before);
  assert.equal(result.snapshot.durable.find(r=>r.key==='h2do-note').value,'checkpoint');assert.equal(result.snapshot.durable.find(r=>r.key==='h2do-deleted').value,null);
  assert.equal(JSON.parse(result.snapshot.native.find(r=>r.key==='mfkr-write-v1:pending').value).value,'pending third copy');
 }finally{await browser.close();}
});
