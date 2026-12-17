'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');

const scope='https://example.test/Daily_tracker/';
const releases={'207':'mufakkirati-v207-atomic','208':'mufakkirati-v208-recovery'};
const builds=[['207',path.resolve(__dirname,'..')]];
if(process.env.RECOVERY_DIR) builds.push(['208',process.env.RECOVERY_DIR]);

for(const [version,dir] of builds) test('activation '+version+' preserves foreign files and removes only retired app caches',async()=>{
 const current=releases[version],handlers={};
 const app=[scope,scope+'index.html',scope+'data-core.js?v=203'];
 const foreign=['https://example.test/Other/index.html'];
 const stores=new Map([
  [current,app],['other',foreign],['mufakkirati-v204',foreign],
  ['mufakkirati-v205',app],['mufakkirati-v206',app],
  [releases[version==='207'?'208':'207'],app],
  ['mufakkirati-v207-other',foreign],['mufakkirati-v209',app]
 ]);
 const caches={
  keys:async()=>[...stores.keys()],
  open:async name=>({keys:async()=>stores.get(name).map(url=>({url}))}),
  delete:async name=>stores.delete(name)
 };
 let activation,claimed=false;
 vm.runInNewContext(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),{
  URL,caches,self:{registration:{scope},addEventListener:(k,f)=>handlers[k]=f,clients:{claim:async()=>{claimed=true}}}
 });
 handlers.activate({waitUntil:promise=>activation=promise});
 await activation;
 assert.ok(claimed);
 assert.deepEqual([...stores.keys()],[current,'other','mufakkirati-v204','mufakkirati-v207-other','mufakkirati-v209']);
});
