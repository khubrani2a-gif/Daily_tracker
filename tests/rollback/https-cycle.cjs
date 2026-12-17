'use strict';
// Run manually on Linux from the checkout. No system/user trust store changes.
const fs=require('node:fs'),https=require('node:https'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),crypto=require('node:crypto');
const path=require('node:path'),{execFileSync:run}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tracker-cycle-'));
process.on('exit',()=>fs.rmSync(temp,{recursive:true,force:true}));
const dirs={206:path.join(temp,'206'),207:root,208:path.join(temp,'208')};
fs.mkdirSync(dirs[206]);
const archive=run('git',['archive','23f1c0747481599649019cb1896a2f496fa182c6','index.html','sw.js','manifest.webmanifest','data-core.js','planner-core.js','calendar-core.js','learning-core.js','sync-core.js','fonts','icons'],{cwd:root,maxBuffer:32e6});
run('tar',['-xf','-'],{cwd:dirs[206],input:archive});
run(process.execPath,[path.join(root,'scripts/build-recovery.cjs'),dirs[208]]);
function local(cmd,...args){run(cmd,args,{cwd:temp,stdio:'pipe'});}
local('openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=Disposable Tracker Test CA','-addext','basicConstraints=critical,CA:TRUE','-keyout','ca.key','-out','ca.crt');
local('openssl','req','-newkey','rsa:2048','-nodes','-subj','/CN=127.0.0.1','-keyout','key','-out','server.csr');
fs.writeFileSync(path.join(temp,'ext'),'subjectAltName=IP:127.0.0.1\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n');
local('openssl','x509','-req','-in','server.csr','-CA','ca.crt','-CAkey','ca.key','-CAcreateserial','-days','1','-extfile','ext','-out','cert');
local('openssl','verify','-CAfile','ca.crt','-verify_ip','127.0.0.1','cert');
for(const db of ['.pki/nssdb','.local/share/pki/nssdb']){
 fs.mkdirSync(path.join(temp,db),{recursive:true});
 local('certutil','-N','-d','sql:'+db,'--empty-password');
 local('certutil','-A','-d','sql:'+db,'-t','C,,','-n','Tracker test','-i','ca.crt');
}
let v=206,live=true,network=0,errors=[];
const server=https.createServer({key:fs.readFileSync(path.join(temp,'key')),cert:fs.readFileSync(path.join(temp,'cert'))},(req,res)=>{
 if(!live){req.socket.destroy();return}
 network++;
 const file=new URL(req.url,'https://localhost').pathname.replace(/^\/Daily_tracker\//,'')||'index.html';
 if(!/^(?:[a-z-]+\.js|index\.html|manifest\.webmanifest|(?:icons|fonts)\/[\w.-]+)$/.test(file)){res.writeHead(404);return res.end()}
 const path=dirs[v]+'/'+file;
 if(!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..')||!fs.existsSync(path)){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':({'js':'application/javascript','html':'text/html; charset=utf-8','woff2':'font/woff2','png':'image/png','webmanifest':'application/manifest+json'})[file.split('.').at(-1)]||'text/plain'});
 res.end(fs.readFileSync(path))
});
const names={206:'mufakkirati-v206',207:'mufakkirati-v207-atomic',208:'mufakkirati-v208-recovery'};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='https://127.0.0.1:'+server.address().port+'/Daily_tracker/';
 const b=await chromium.launch({env:{...process.env,HOME:temp,XDG_DATA_HOME:temp+'/.local/share',XDG_CONFIG_HOME:temp+'/.config'},args:['--disable-background-networking','--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1']});
 try{
 const c=await b.newContext({serviceWorkers:'allow',timezoneId:'Asia/Riyadh'});
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 c.on('page',p=>p.on('pageerror',e=>errors.push(e.message.slice(0,120))));
 let p,stage=0;
 for(v of [206,207,208,207]){
 stage++;live=true;await c.setOffline(false);
 p=await c.newPage();p.setDefaultTimeout(18000);
 const online=await p.goto(url+'?view=today');
 if(stage===1){
  const tls=await online.securityDetails();
  console.log('TLS',tls);assert.match(tls.issuer,/Disposable Tracker Test CA/);
 }
 await p.waitForFunction(async name=>window.__appReady&&!!navigator.serviceWorker.controller&&(await caches.keys()).includes(name)&&!!(await navigator.serviceWorker.getRegistration())?.active,names[v]);
 await p.waitForTimeout(550);
 await p.waitForFunction(()=>window.__appReady);
 const meta=await p.evaluate(async name=>{
 const cache=await caches.open(name),reqs=await cache.keys();
 const files=await Promise.all(reqs.map(async r=>[new URL(r.url).pathname.split('/Daily_tracker/')[1]||'index.html',Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await(await cache.match(r)).arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')]));
 return {label:document.querySelector('.app-version').textContent,caches:await caches.keys(),files,controller:navigator.serviceWorker.controller?.scriptURL};
 },names[v]);
 console.log('online',stage,v,meta.label,meta.caches,'assets',meta.files.length);
 assert.ok(meta.controller.endsWith('sw.js'));assert.equal(meta.files.length,17);
 for(const [file,hash] of meta.files)assert.equal(hash,crypto.createHash('sha256').update(fs.readFileSync(dirs[v]+'/'+file)).digest('hex'),file);
 assert.equal(meta.label.replace(/[^٠-٩]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),String(v));
 const count=()=>p.evaluate(()=>__mfkrPlanner.rows(null,null,false).filter(r=>r.task.text.startsWith('DEMO-')).map(r=>r.task.text).sort());
 const previous=Array.from({length:stage-1},(_,i)=>'DEMO-'+(i+1));
 assert.deepEqual(await count(),previous);
 live=false;await c.setOffline(true);
 const before=network;
 assert.equal(await p.evaluate(()=>navigator.onLine),false);
 await p.evaluate(()=>__mfkrPlanner.open(null,{}));await p.fill('#tmText','DEMO-'+stage);await p.click('#tmSave');
 await p.waitForFunction(n=>__mfkrPlanner.rows(null,null,false).filter(r=>r.task.text.startsWith('DEMO-')).length===n,stage);
 const expected=[...previous,'DEMO-'+stage];
 assert.deepEqual(await count(),expected);
 console.log('offline save',expected);
 if(stage===1)await p.evaluate(async()=>{
  for(const name of ['unrelated-demo','mufakkirati-v204','mufakkirati-v207-other']){
   await (await caches.open(name)).put('/Other/index.html',new Response('foreign-'+name));
  }
  await (await caches.open('mufakkirati-v205')).put('./index.html',new Response('obsolete'));
 });
 await p.close();
 p=await c.newPage();p.setDefaultTimeout(16000);
 const nav=await p.goto(url+'?view=today&offline='+stage);await p.waitForFunction(()=>window.__appReady);
 assert.ok(nav.fromServiceWorker());assert.equal(network,before);
 assert.deepEqual(await count(),expected);
 const preserved=await p.evaluate(async()=>{
  const keys=await caches.keys(),files=[];
  for(const name of ['unrelated-demo','mufakkirati-v204','mufakkirati-v207-other']){
   const response=await caches.match('/Other/index.html',{cacheName:name});
   if(await response?.text()==='foreign-'+name)files.push(name);
  }
  return {keys,files};
 });
 console.log('foreign contents intact',preserved.files.length,'cache names',preserved.keys);
 assert.equal(preserved.files.length,3);
 if(stage>1)assert.deepEqual(preserved.keys.sort(),[names[v],...preserved.files].sort());
 const snapshot=await p.evaluate(()=>({label:document.querySelector('.app-version').textContent,keys:Object.keys(localStorage).length,ctrl:!!navigator.serviceWorker.controller,legacy:!!localStorage.getItem('h2do-pending-days-v1'),modern:localStorage.keys().some(k=>k.startsWith('h2do-day-queue:'))}));
 console.log('offline reopen',stage,JSON.stringify(snapshot),'tasks',expected.length,'server responses',network-before);
 assert.equal(snapshot.label,meta.label);assert.ok(snapshot.ctrl&&snapshot.legacy);if(v!==206)assert.ok(snapshot.modern);await p.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS',b.version(),'no page errors');
 }finally{console.log('errors',errors);await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
