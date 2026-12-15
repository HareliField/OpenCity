// Exercise the local plan and map handlers without a renderer. The fixtures
// record their coordinates, button actions and submitted travel destinations.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const source=read('ui/compact-guide');
const off={};vm.runInNewContext(source,off);assert.equal(off.CompactGuide,null);
const g=vm.createContext({URLSearchParams,location:{hostname:'127.0.0.1',search:'?city=compact'},
 qp:new URLSearchParams('district=verve'),HALF:8,SW:4,CELL:64,N:16,WATERT:{value:0},
 weather:{hour:10,clockText:'10:00',kind:'clear',gust:3},TREES:[[168,198,1]],PALMS:[]});
const run=code=>vm.runInContext(code,g);
run(read('streets/compact-plan'));
const city=g.CompactCity;
g.W=city.width;
g.blocks=[];
for(let i=city.i0;i<=city.i1;i++)for(let j=city.j0;j<=city.j1;j++){
 g.blocks.push({i,j,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56,park:i===4&&j===4,bld:[]});
}
run(read('places/harbor').split('function inDockYard')[0]);
run(read('places/lighthouse').split('function coveBeaconReview')[0]);
run(read('streets/street-plan'));
run(read('ui/district-test'));
run(read('places/compact-facilities'));
run('const THREE={},ShopGeometry={create:()=>({})};');
run(read('places/quay-market'));
run(read('environment/microclimate'));
run(source);
const guide=g.CompactGuide,area=g.DistrictTest;
assert(!guide.directory(area,[]).some(p=>p.name==='Lantern Lane'));
g.LanternLane={};
const rows=guide.directory(area,[{name:'HOSPITAL',kind:'hospital',x:340,z:96},
 {name:'BANK OF THE COAST',kind:'bank',x:288,z:246},{name:'Police',kind:'police',x:180,z:160}]);
assert.equal(rows.length,area.places().length+1);
assert.equal(new Set(rows.map(p=>p.name)).size,rows.length);
assert(rows.some(p=>p.search.includes('mare coffee')));
assert(rows.some(p=>p.name==='Lantern Lane'));
assert.equal(rows.filter(p=>p.name.startsWith('Quay Market')).length,3);
for(const key of ['verve','books','bakery','ferris','tailor','cafe','laundry','boat','keeper','pier-end'])
 assert(rows.some(r=>r.id.endsWith(key)),key);
assert(!guide.dry(522,295,.38)); // off the shore
assert(!guide.dry(524,384,.38)); // gap between two fingers
assert(!guide.dry(485,360,.38)); // gap behind the quay
assert(!guide.dry(119,180,.38)); // beyond the retaining wall
assert(guide.dry(485,395,.38));
assert(guide.dry(585,city.width*.42,.38));
assert(!guide.dry(585,city.width*.42+3.6,.38));
for(const gap of [18,27,43,50]){
 const groups=guide.clusters(rows,gap);
 assert.equal(groups.flatMap(g=>g.items).length,rows.length);
 for(const a of groups)for(const b of groups)if(a!==b)
  assert(Math.hypot(a.at.x-b.at.x,a.at.z-b.at.z)>=gap);
}
for(const r of rows){
 assert(guide.dry(r.x,r.z,.38),r.name);
 const stops=Array.from(guide.candidates(r,true));
 assert(stops.length);
 for(const p of stops){
  const east=Math.abs(Math.sin(p.yaw))>.99;
  const center=east?p.z:p.x,along=east?p.x:p.z;
  assert(Math.abs(center-Math.round(center/64)*64)<3);
  assert(along%64>=16&&along%64<=48);
  assert(city.inside(p.x,p.z,2.5));
 }
}
const labels=[],drawn=[];
const ctx2d=new Proxy({createLinearGradient(){return {addColorStop(){}};},
 fillText(label,x,z){labels.push(label);},fillRect(...args){assert(args.every(Number.isFinite));drawn.push(args);}},
 {get:(o,k)=>o[k]||(()=>{})});
class Node{
 constructor(tag='div'){
  this.tagName=tag.toUpperCase();this.children=[];this.listeners={};this.value='';
  this.dataset={};this.style={setProperty(){}};this.classList={add(){},toggle(){},remove(){}};
 }
 get firstElementChild(){return this.children[0];}
 append(...items){
  for(const item of items){
   if(item.parent)item.parent.children=item.parent.children.filter(c=>c!==item);
   if(item instanceof Node)item.parent=this;
   this.children.push(item);
  }
 }
 prepend(...items){this.children.unshift(...items);}
 replaceChildren(...items){this.children=items;}
 insertBefore(item,before){this.children.splice(this.children.indexOf(before),0,item);}
 querySelector(key){return $(key);}
 focus(){} scrollIntoView(){} after(){} matches(){return false;}
 setAttribute(key,v){this[key]=v;}
 getContext(){return ctx2d;}
 addEventListener(name,fn){this.listeners[name]=fn;}
 showModal(){this.open=true;}
 close(){this.open=false;this.listeners.close();}
 click(){this.listeners.click();}
}
const nodes={},$=id=>nodes[id]??=new Node();
const dialog=$('cityMap'),panel=$('.city-map-controls');
panel.append($('heading'),$('mapWeather'),$('mapConfirm'),$('mapStatus'));
$('.map-confirm-actions').append($('mapCancel'),$('mapGo'));
$('mapFrame').clientWidth=670;
let shortcut,landed,blocked=false;
Object.assign(g,{$,cityMap:dialog,addEventListener:(event,fn)=>{shortcut=fn;},
 document:{createElement:tag=>new Node(tag),querySelector:()=>null},WEATHER_FRONTS:{clear:{label:'Clear'}},
 MICON:{},state:'play',places:[],cars:[],peds:[],canvas:$('c'),caseCamera:{enabled:false},shopOpen:false,
 player:{pos:{x:245,z:337,y:.17},yaw:0},resetGameControls(){},resetGraphicsSample(){},clock:{getDelta(){}},
 groundY:()=>.17,collideWorld:()=>blocked,V3:class{constructor(x,y,z){Object.assign(this,{x,y,z});}},
 relocatePlayer(at,yaw){landed={...at,yaw};},hud(){},drawMap(){},renderFrame(){},time:0,camYaw:0,lookYaw:0});
guide.initialise();
run(read('ui/city-map'));
shortcut({code:'KeyM',target:$('c')});
assert(dialog.open);
assert(labels.includes('Ocean Dr')&&labels.includes('Public pier')&&labels.includes('Verve St'));
assert(labels.includes('Lantern Lane'));
assert(drawn.length>area.count);
assert.equal($('travelMap').width,3*(city.bounds.x1-city.bounds.x0));
const search=panel.children[0].firstElementChild,list=panel.children[2];
assert.equal(list.children.length,rows.length);
$('mapMarkers').firstElementChild.click();assert(list.children.length<rows.length);
function find(query){
 search.value=query;search.listeners.input();
 assert.equal(list.children.length,1,query);
 assert.equal(list.firstElementChild.tagName,'BUTTON',query);
 list.firstElementChild.click();
 assert(!$('mapPin').hidden);
}
find('mare coffee');
$('.map-confirm-actions').children[1].click();
assert(!dialog.open);
guide.tick(1,g.player);
assert.match($('tl').firstElementChild.textContent,/Maré Coffee/);
$('mapOpen').click();
find('harbor launch');
blocked=true;$('mapGo').click();
assert(!landed&&dialog.open);
blocked=false;$('mapGo').click();
assert(!dialog.open&&landed);
const boat=rows.find(p=>p.id==='town-boat');
assert.equal(landed.x,boat.x);assert.equal(landed.z,boat.z);assert.equal(landed.yaw,boat.yaw);
g.player.car={pos:g.player.pos,spec:{W:1.84,L:4.63}};
$('mapOpen').click();find('harbor launch');$('mapGo').click();
assert(landed.x<city.roadBounds.x1);
g.player.car=null;
$('mapOpen').click();find('harbor launch');$('mapGo').click();
assert.equal(landed.yaw,boat.yaw);
console.log('Compact guide passed for '+rows.length+' destinations, grouping, search, pins, dry landings and road arrivals.');
