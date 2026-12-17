'use strict';
// Build to a new directory only. Never overwrite a checkout or a deployed site.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='23f1c0747481599649019cb1896a2f496fa182c6';
if(!process.argv[2])throw Error('Specify a new recovery output directory');
const out=path.resolve(process.argv[2]);
if(out===root||out.startsWith(root+path.sep))throw Error('Use a directory outside the checkout');
const current=fs.readFileSync(path.join(root,'index.html'),'utf8');
const read206=file=>execFileSync('git',['show',base+':'+file],{cwd:root,maxBuffer:16e6,encoding:'utf8'});
let html=read206('index.html');
function pos(src,marker){
 const i=src.indexOf(marker);
 if(i<0||i!==src.lastIndexOf(marker))throw Error('Missing or ambiguous anchor '+marker);
 return i;
}
function graft(first,last,start207=first){
 html=html.slice(0,pos(html,first))+current.slice(pos(current,start207),pos(current,last))+html.slice(pos(html,last));
}
function replaceOnce(from,to){
 pos(html,from);html=html.replace(from,to);
}
// Revert the UI while retaining the journal, snapshot and move/undo contracts.
graft('  function dailyChange(', '  function qLoad(');
graft('  function qiyamGetDay(', '  function witrDay(');
graft('  function taskPostpone(', '  function taskPostponeOpen(');
graft('  function allDays(', '  let calendarCursor =');
graft('  function dataBuildSnapshot(', '  function dataLoadBackups(');
graft('  function dataValidatedEntries(', '  function restoreToCloud(');
graft('  function plannerTransaction(', '  function plannerMaterialize(', '  function plannerStoreDays(');
graft('  function plannerMove(', '  function plannerApplyCompletion(');
graft('  function plannerMoveDialog(', '  function plannerBulkCategory(');
// Recovery must not initiate an account transition or send pending data to a provider.
html=html.slice(0,pos(html,'  function initFirebase(){'))+'  function initFirebase(){}\n'+html.slice(pos(html,'  function dayRef(date){'));
html=html.slice(0,pos(html,'  async function calendarConnect(){'))+
 '  async function calendarConnect(){hifzShowToast("الربط متوقف أثناء الاسترداد");}\n'+
 html.slice(pos(html,'  function calendarApply('));
html=html.replace(/^<script src="https:\/\/www\.gstatic\.com\/firebasejs\/.*$/gm,'');
replaceOnce("object-src 'none'; base-uri 'self'", "object-src 'none'; base-uri 'self'; connect-src 'self'");
if(html.includes('firebase.initializeApp(')||html.includes('gstatic.com/firebasejs/'))throw Error('Recovery cannot load Firebase');
replaceOnce('\n<body>','\n<body><aside role="status" style="padding:12px;text-align:center;background:#704300;color:white">وضع استرداد محلي · واجهة ٢٠٦ بتخزين ٢٠٧ · المزامنة والربط متوقفان</aside>');
replaceOnce('APP_RELEASE=206','APP_RELEASE=208');
replaceOnce('data-core.js?v=203','data-core.js?v=208-recovery');
replaceOnce('src="planner-core.js"','src="planner-core.js?v=208-recovery"');
// Share the reviewed activation policy. Pin the recovery shell and asset URLs.
let sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
for(const [from,to] of [
 ['const CACHE = "mufakkirati-v207-atomic";','const CACHE = "mufakkirati-v208-recovery";'],
 ['data-core.js?v=207.1','data-core.js?v=208-recovery'],
 ['planner-core.js?v=207','planner-core.js?v=208-recovery']
]){
 pos(sw,from);
 sw=sw.replace(from,to);
}
fs.mkdirSync(out);
for(const file of ['data-core.js','sync-core.js','calendar-core.js','learning-core.js','fonts','icons','manifest.webmanifest','.nojekyll'])
 fs.cpSync(path.join(root,file),path.join(out,file),{recursive:true});
for(const [file,text] of Object.entries({'index.html':html,'sw.js':sw,'planner-core.js':read206('planner-core.js')}))
 fs.writeFileSync(path.join(out,file),text);
console.log('Local recovery build:',out);
