const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('runtime Firebase scripts use integrity hashes matching the tested SDK bytes',()=>{
 const sdkRoot=path.dirname(require.resolve('firebase-app-sdk/package.json'));
 const scripts=[...html.matchAll(/<script\b[^>]*src="https:\/\/www\.gstatic\.com\/firebasejs\/10\.14\.1\/([^"/]+)"[^>]*>/g)].map(m=>({tag:m[0],file:m[1]}));
 assert.equal(scripts.length,3);
 for(const {tag,file} of scripts){const digest='sha384-'+crypto.createHash('sha384').update(fs.readFileSync(path.join(sdkRoot,file))).digest('base64');assert.ok(tag.includes('integrity="'+digest+'"'),file);assert.ok(tag.includes('crossorigin="anonymous"'));}
});
test('document prevents object embedding and base URL replacement without weakening script policy',()=>{
 assert.match(html,/<meta name="referrer" content="same-origin">/);
 assert.match(html,/<meta http-equiv="Content-Security-Policy" content="object-src 'none'; base-uri 'self'">/);
});
