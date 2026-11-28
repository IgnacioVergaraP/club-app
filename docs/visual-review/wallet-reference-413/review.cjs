const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const WebSocket=require(path.join(__dirname,'../../../frontend/node_modules/ws'));
const out=__dirname+'/';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'void-frontend412-'));
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','about:blank'],{stdio:'ignore'});
let acceptDialog=true;let ws,id=0; const pending=new Map();let phase='setup';
const report={date:'2026-11-27',browser:'Chrome Headless real, isolated profile; local Angular development; no payment session created',matrix:[],screenshots:[],keyboard:[],flows:{},errors:[],writes:[],httpErrors:[],checks:[],paid:false};
function save(){fs.writeFileSync(out+'review.json',JSON.stringify(report,null,2));}
function send(method,params={}){return new Promise((resolve,reject)=>{const key=++id;const timer=setTimeout(()=>{pending.delete(key);reject(new Error('CDP timeout '+method));},45000);pending.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));});}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function until(fn,label){const end=Date.now()+30000;while(Date.now()<end){if(await fn())return;await delay(100);}throw Error('Timeout '+label);}
async function click(sel){await ev(`document.querySelector(${JSON.stringify(sel)}).click()`);await delay(140);}
async function nav(route,sel){await send('Page.navigate',{url:'http://localhost:4300'+route});await until(()=>ev(`!!document.querySelector(${JSON.stringify(sel)})`),route);await delay(150);}
async function key(k,code=k){const v={Enter:13,Tab:9,ArrowRight:39,ArrowLeft:37,Home:36,End:35}[k]||0;await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v,...(k==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v});await delay(70);}
async function shot(label){await ev('window.scrollTo(0,0)');await delay(100);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const file=label+'.png';fs.writeFileSync(out+file,Buffer.from(r.data,'base64'));report.screenshots.push(file);}
(async()=>{
 const pf=path.join(profile,'DevToolsActivePort');await until(()=>fs.existsSync(pf),'chrome');const port=fs.readFileSync(pf,'utf8').split('\n')[0];
 const targets=await fetch(`http://127.0.0.1:${port}/json/list`).then(r=>r.json());ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});
 ws.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}
 if(m.method==='Page.javascriptDialogOpening'){report.checks.push({dialog:m.params.type,accepted:acceptDialog});send('Page.handleJavaScriptDialog',{accept:acceptDialog}).catch(()=>{});}
 if(m.method==='Network.requestWillBeSent'&&!['GET','HEAD','OPTIONS'].includes(m.params.request.method))report.writes.push({phase,method:m.params.request.method,url:m.params.request.url.split('?')[0]});
 if(m.method==='Runtime.exceptionThrown')report.errors.push({phase,text:m.params.exceptionDetails.text});
 if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')report.errors.push({phase,text:m.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,220)});
 if(m.method==='Network.responseReceived'&&m.params.response.status>=400){const u=new URL(m.params.response.url);report.httpErrors.push({phase,host:u.hostname,path:u.pathname,status:m.params.response.status});}});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');

 async function spa(route,sel){await ev(`history.pushState({},'',${JSON.stringify(route)});dispatchEvent(new PopStateEvent('popstate'))`);await until(()=>ev(`!!document.querySelector(${JSON.stringify(sel)})`),route);await delay(120);}
 async function set(sel,value){await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error('Missing field');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));e.dispatchEvent(new Event('blur',{bubbles:true}));})()`);await delay(60);}
 async function textClick(selector,text){await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.includes(${JSON.stringify(text)}));if(!e)throw Error('Missing action '+${JSON.stringify(text)});e.click();})()`);await delay(130);}
 async function matrix(label){phase=label;for(const width of [320,390,768,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(90);const check=await ev(`({overflow:document.documentElement.scrollWidth>innerWidth,error:!!document.querySelector('vite-error-overlay')})`);assert(!check.overflow,label+' overflow '+width);assert(!check.error);report.matrix.push({label,width});await shot(label+'-'+width);}}

 await nav('/wallet','app-wallet');
 await matrix('wallet-entries');assert.equal(await ev("document.querySelectorAll('.ticket-card').length"),3);
 const status=await ev("[...document.querySelectorAll('.ticket-card .status')].map(e=>e.textContent)");
 await ev("document.querySelector('.ticket-actions button').focus()");await key('Enter');await until(()=>ev("document.querySelector('.ticket-card details').open"),'keyboard QR');assert.equal(await ev("document.querySelector('.ticket-actions button').getAttribute('aria-expanded')"),'true');await matrix('wallet-qr');
 await click('.ticket-actions button');await click('.ticket-actions button:nth-child(2)');assert(await ev("document.querySelectorAll('.ticket-card details')[1].open"));await matrix('wallet-details');assert.deepEqual(await ev("[...document.querySelectorAll('.ticket-card .status')].map(e=>e.textContent)"),status);
 await click('.ticket-card:nth-of-type(2) .ticket-qr-button');assert(await ev("document.querySelectorAll('.ticket-card')[1].querySelector('.qr-status').textContent.includes('Utilizada')"));await matrix('wallet-used-qr');
 await click('#wallet-tab-drinks');await matrix('wallet-drinks-regression');await click('#wallet-tab-history');await matrix('wallet-history-regression');
 await spa('/admin/listas','app-admin-lists');await textClick('app-admin-lists button','Preparar ejemplo');await click('app-admin-lists .list-card details summary');const code=await ev("document.querySelector('app-admin-lists .list-card details a').getAttribute('href').split('/').pop()");await spa('/listas/'+code,'app-public-list');await set('#guest-first-name','Invitado');await set('#guest-last-name','Prueba');await set('#guest-rut','12.345.678-5');await set('#guest-email','invitado@example.com');await click('#guest-register');await click('#link-wallet');await spa('/wallet','app-wallet');assert.equal(await ev("document.querySelectorAll('.ticket-card').length"),4);assert(await ev("document.querySelectorAll('.ticket-card')[3].textContent.includes('Invitación por lista')"));await matrix('wallet-list-invitation');await click('.ticket-card:last-of-type .ticket-qr-button');assert(await ev("document.querySelector('.ticket-card:last-of-type app-invitation-qr img')!==null"));await matrix('wallet-list-qr');
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));assert.equal(report.httpErrors.length,0,JSON.stringify(report.httpErrors));assert.equal(report.writes.length,0);report.result='PASS';save();console.log(JSON.stringify({result:'PASS',matrix:report.matrix.length}));
})().catch(e=>{report.result='FAIL';report.failure={phase,message:e.stack||e.message};save();console.error(e);process.exitCode=1;}).finally(()=>{ws?.close();chrome.kill('SIGTERM');});
