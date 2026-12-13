// Test the two entry paths without creating a WebGL context or a world.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('index.html');
assert(html.includes('href="workshop.html"'));
assert(html.indexOf('src="js/ui/launch.js"')<html.indexOf('src="js/main.js"'));
assert(!read('js/main.js').includes('loop();boot()'));
const ctx=vm.createContext({console:{error(){}}});
vm.runInContext(read('js/ui/launch.js'),ctx);
function fixture(preload=false){
 const button={disabled:true,firstElementChild:{},addEventListener(type,fn){this[type]=fn;}};
 const progress={},status={},settings={};
 const data={button,settings,progress,status,builds:0,entries:0,retries:0};
 data.launch=ctx.CommonstreetLaunch.bind({button,progress,status,settings,dialogs:[],preload,
  build:()=>new Promise((resolve,reject)=>{data.builds++;data.resolve=resolve;data.reject=reject;}),
  enter:()=>data.entries++,retry:()=>data.retries++});
 return data;
}
async function test(){
 const entry=fixture();
 assert(!entry.button.disabled&&entry.progress.hidden&&entry.builds===0);
 entry.button.click();entry.button.click();
 assert.equal(entry.launch.phase,'loading');assert(entry.settings.disabled&&entry.button.disabled);
 assert.equal(entry.builds,1);
 entry.resolve();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(entry.launch.phase,'play');assert.equal(entry.entries,1);
 entry.button.click();assert.equal(entry.entries,1);
 const debug=fixture(true);
 assert.equal(debug.launch.phase,'loading');assert(debug.button.disabled);
 debug.resolve();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(debug.launch.phase,'ready');assert(!debug.button.disabled);assert.equal(debug.entries,0);
 debug.button.click();assert.equal(debug.entries,1);
 const error=fixture();
 error.button.click();error.reject(Error('Test asset'));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(error.launch.phase,'failed');assert.equal(error.button.firstElementChild.textContent,'RETRY');
 assert(error.status.textContent.includes('Test asset'));error.button.click();assert.equal(error.retries,1);
 console.log('Low-memory title, one-click launch, duplicate guard, agent preload and retry passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
