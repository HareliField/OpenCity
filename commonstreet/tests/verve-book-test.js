// Exercise the drawing book in its shipped classic-script order. The preview
// template is inert here, just as it is in the standalone planning document.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('verve-plan.html').split('<template id="verve-preview">')[0];
const elements={},handlers={},location={hash:'#city'};
const node=(dataset={})=>({
 dataset,innerHTML:'',textContent:'',focus(){},setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
 closest:()=>null,classList:{toggle:()=>true}
});
for(const [,id] of html.matchAll(/ id="([^"]+)"/g))elements[id]=node();
const nav=Array.from(html.matchAll(/data-view="([^"]+)"/g),m=>node({view:m[1]}));
const listen=(key,fn)=>{handlers[key]=fn;};
const doc={
 addEventListener:listen,querySelectorAll:sel=>sel==='nav button'?nav:[],querySelector:()=>null,
 getElementById(id){
  if(elements[id])return elements[id];
  assert(elements.controls.innerHTML.includes('id="'+id+'"'),'absent control '+id);
  return node();
 }
};
const g=vm.createContext({location,document:doc,addEventListener:listen,window:{scrollTo(){}},
 history:{pushState(a,b,hash){location.hash=hash;}}});
for(const [,src] of html.matchAll(/<script src="([^"]+)"><\/script>/g)){
 assert(src.startsWith('js/streets/verve/'),'book must stay independent of the game');
 vm.runInContext(read(src),g,{filename:src});
}
const {VerveWorksPlan:works,VerveParcels:{parcels},VerveHouseholds:homes}=g;
const {paper,brief,controls,legend,title}=elements;
function verify(){
 const svg=paper.innerHTML;
 assert.match(svg,/^<svg viewBox="0 0 840 610".+<\/svg>$/);
 assert.match(svg,/<(?:rect|path|polygon) /);
 assert.doesNotMatch([svg,brief.innerHTML,controls.innerHTML,legend.innerHTML].join(' '),/NaN|Infinity|undefined|\[object Object\]/);
 for(const [,k,value] of svg.matchAll(/ (x|y|cx|cy|width|height|r|stroke-width)="([^"]+)"/g)){
  assert(value.length&&Number.isFinite(+value),k+'='+value);
  if(['width','height','r'].includes(k))assert(+value>0,k+'='+value);
 }
 assert(title.textContent&&brief.innerHTML&&controls.innerHTML&&legend.innerHTML,location.hash);
 assert.equal(nav.filter(b=>b['aria-current']==='page').length,1);
 return svg;
}
function route(hash){
 location.hash=hash;
 paper.innerHTML=brief.innerHTML=controls.innerHTML=legend.innerHTML=title.textContent='';
 handlers.hashchange();
 return verify();
}
function click(dataset){
 handlers.click({target:{closest:()=>node(dataset)}});
 return verify();
}
function change(id,value){
 handlers.change({target:{id,value:String(value)}});
 return verify();
}
function count(svg,cl){return svg.split('class="'+cl+'"').length-1;}
const city=verify();
for(const [name] of g.PeninsulaPlan.districts)assert(city.includes(name),name);
assert(city.includes('data-go="map"'));
assert.equal(route('#city'),city);
let prevented=false;
handlers.keydown({target:{matches:()=>true,dataset:{go:'map'}},key:'Enter',preventDefault(){prevented=true;}});
assert(prevented);
assert.equal(location.hash,'#site');
const plan=verify();
assert.equal(plan,route('#site'));
const services=click({pipes:'1'});
assert.notEqual(services,plan);
assert.equal(services,route('#site/utilities'));
assert.equal(click({pipes:'0'}),plan);
assert.equal(parcels.length,7);
assert.equal(homes.houses.length,32);
assert.equal(homes.occupants,52);
for(const n of [32,52])assert(brief.innerHTML.includes('<b>'+n+'</b>'));
assert.equal(route('#floor'),route('#floor/101/G'));
let people=0;
const visited=new Set();
for(const p of parcels){
 for(const page of [plan,services])assert(page.includes('data-go="'+p.number+'"'));
 route('#site');
 const ground=click({go:String(p.number)});
 assert.equal(title.textContent,p.name);
 assert.equal(location.hash,'#floor/'+p.number+'/G');
 assert.equal(ground,route(location.hash));
 assert.equal(change('building',p.number),ground);
 for(const f of p.floors){
  const first=click({level:String(f.level)});
  assert.equal(count(first,'shared'),f.shared.length);
  assert.equal(count(first,'gallery'),f.circulation.length);
  for(const r of f.shared)assert(first.includes(r.name));
  const pockets=f.units.flatMap(u=>u.openings.flatMap(o=>o.pockets||[]));
  assert.equal(count(first,'pocket'),pockets.length);
  assert.equal(count(first,'activity'),f.units.flatMap(u=>u.activity).length);
  for(const panel of pockets)assert(first.includes(Math.round(panel.travel*1000)+' mm travel'));
  for(const unit of f.units){
   assert(first.includes('data-go="'+unit.id+'"'));
   const rooms=click({go:unit.id}),hash='#floor/'+p.number+'/'+unit.label;
   assert.equal(location.hash,hash);
   assert.equal(route(hash),rooms);
   const h=homes.byId[unit.id];
   for(const person of [h,...h.companions]){
    assert(brief.innerHTML.includes(person.name),person.name);
    people++;
   }
   assert(brief.innerHTML.includes(h.title));
   const use=click({use:'1'});
   assert.equal(location.hash,hash+'/use');
   assert.equal(route(hash+'/use'),use);
   assert.notEqual(rooms,use);
   for(const zone of unit.activity)assert(use.includes(zone.name));
   for(const op of unit.operations)assert(use.includes(op.name+' · standing position'));
   assert.equal(click({use:'0'}),rooms);
   if(f.units.length>1)assert.equal(click({flat:unit.label}),rooms);
   visited.add(unit.id);
  }
 }
}
assert.equal(visited.size,32);
assert.equal(people,52);
assert.equal(route('#works'),route('#works/markings/cover'));
assert.equal(works.stages.length,13);
for(const [cut,z] of [['cover',356],['inlet',340.6],['road',351.25]]){
 if(cut!=='road'){
  route('#site');
  click({go:cut});
  assert.equal(location.hash,'#works/markings/'+cut);
 }
 change('cut',cut);
 const sections=new Set();
 for(const [i,stage] of works.stages.entries()){
  const svg=change('stage',i);
  assert.equal(location.hash,'#works/'+stage.id+'/'+cut);
  assert.equal(route(location.hash),svg);
  assert(svg.includes('Z = '+z+' m'));
  assert(brief.innerHTML.includes(stage.title));
  assert.equal(svg.includes('class="assembly"'),cut!=='road'&&i>=3);
  if(cut!=='road')assert.equal(svg.includes(' · seated'),i>=11);
  assert.equal(count(svg,'stripe'),i===12?2:0);
  assert.equal(brief.innerHTML.includes('class="marking"'),i===12);
  sections.add(svg.replace(/aria-label="[^"]*"/g,''));
 }
 assert.equal(sections.size,13,'distinct measured sections at '+cut);
 click({step:'-1'});
 assert.equal(location.hash,'#works/frames/'+cut);
 click({step:'1'});
 assert.equal(location.hash,'#works/markings/'+cut);
}
for(const hash of ['', '#missing','#floor/unknown/1B','#floor/106/ZZ','#works/unknown/absent'])route(hash);
for(const button of nav)click(button.dataset);
console.log('Verve drawing book passed · city, both site plans, 7 buildings, 32 homes, 52 residents, 39 staged sections and navigation.');
