'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright');
test('startup conflict offers a local recovery download preserving both versions',async()=>{
 const b=await chromium.launch(),c=await b.newContext();try{const p=await c.newPage();await p.route('**/*',r=>{const name=new URL(r.request().url()).pathname.split('/').pop();return r.fulfill({contentType:name.endsWith('.js')?'application/javascript':'text/html',body:['index.html','data-core.js','sync-core.js','planner-core.js','learning-core.js','calendar-core.js'].includes(name)?fs.readFileSync(path.join(__dirname,'..',name)):''});});
 await p.addInitScript(()=>{if(sessionStorage.getItem('seed'))return;localStorage.setItem('h2do-note','unscoped original');localStorage.setItem('mfkr-account-v1:guest:h2do-note','scoped original');sessionStorage.setItem('seed','1');});
 await p.goto('https://recovery.local/index.html');await p.getByRole('button',{name:'إعادة المحاولة',exact:true}).last().waitFor();
 const button=p.getByRole('button',{name:'تنزيل نسخة إنقاذ',exact:true});assert.equal(await button.count(),1);
 const ready=p.waitForEvent('download');await button.click();const download=await ready,file=path.join(os.tmpdir(),'daily-recovery-'+Date.now()+'.json');await download.saveAs(file);const snapshot=JSON.parse(fs.readFileSync(file,'utf8'));fs.unlinkSync(file);
 assert.equal(snapshot.format,'mufakkirati-storage-recovery-v1');const entries=[...snapshot.native,...snapshot.durable];assert.equal(entries.find(r=>r.key==='h2do-note').value,'unscoped original');assert.equal(entries.find(r=>r.key==='mfkr-account-v1:guest:h2do-note').value,'scoped original');assert.equal(await p.evaluate(()=>window.__appReady===true),false);
 }finally{await c.close();await b.close();}
});
