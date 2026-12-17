/* The city map shares the radar's north-up geometry and landmark types. */
(() => {
 const opener=$('mapOpen'),map=$('travelMap'),frame=$('mapFrame');
 const markers=$('mapMarkers'),loc=$('mapPlayer'),pin=$('mapPin');
 const confirm=$('mapConfirm'),question=$('mapQuestion'),status=$('mapStatus');
 const timeControl=$('mapTime'),clockLabel=$('mapClock'),weatherChoices=$('mapWeather');
 const legendLabels={store:'Shop',bank:'Bank',gunshop:'Gun shop',hospital:'Hospital',police:'Police',
  chop:'Salvage',spray:'Respray',harbor:'Harbor',port:'Port',lighthouse:'Lighthouse'};
 const area=globalThis.DistrictTest;
 const guide=area?.compact&&globalThis.CompactGuide;
 let directory;
 if(area)legendLabels.site=area.compact?'Destination':'Test stop';
 const icons={...MICON,site:['•','#e8b679'],harbor:['⚓','#abe1df'],port:['▥','#e6c57e'],lighthouse:['✦','#eedda9']};
 const weatherIcons={clear:'☀',clouds:'⛅',overcast:'☁',fog:'≋',drizzle:'☂',rain:'🌧',
  storm:'⛈',mix:'🌨',snow:'❄',blizzard:'❅'};
 let destination=null,returnFocus=null,initialized=false,previewFrame=0;

 const origin=area?area.bounds:{x0:-HALF,z0:-HALF};
 const scale=guide?3:area?6:MAP_SCALE;
 function mapPosition(element,x,z){
  element.style.left=100*(x-origin.x0)*scale/map.width+'%';
  element.style.top=100*(z-origin.z0)*scale/map.height+'%';
 }
 function streetPlan(){
  if(area.compact&&globalThis.CompactGuide?.draw){CompactGuide.draw(map,area,scale);return}
  const {x0,x1,z0,z1}=area.bounds;
  map.width=(x1-x0)*scale;map.height=(z1-z0)*scale;
  $('cityMapTitle').textContent=area.name;
  const g=map.getContext('2d');
  g.save();g.fillStyle='#192c35';g.fillRect(0,0,map.width,map.height);
  g.scale(scale,scale);g.translate(-x0,-z0);
  for(const b of area.lots()){
   const w=b.x1-b.x0,d=b.z1-b.z0;
   g.fillStyle='#708589';g.fillRect(b.x0,b.z0,w,d);
   g.fillStyle=b.park?'#476e53':'#344950';g.fillRect(b.x0+SW,b.z0+SW,w-2*SW,d-2*SW);
   for(const r of b.shopFloors||[]){
    g.fillStyle='#8a6e51';g.fillRect(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0);
   }
   for(const r of b.bld){
    if(r.y0>1.8||r.h<.55)continue;
    g.fillStyle=r.glass?'#83c3c8':'#526770';
    g.fillRect(r.x0,r.z0,Math.max(.32,r.x1-r.x0),Math.max(.32,r.z1-r.z0));
   }
  }
  // Street names follow the same grid as the junction signs.
  function street(x,z,turn,text){
   g.save();g.translate(x,z);g.rotate(turn);
   g.strokeStyle='#35535b';g.lineWidth=.22;
   for(const sign of [-1,1]){g.beginPath();g.moveTo(-22,sign*3.6);g.lineTo(22,sign*3.6);g.stroke();}
   g.fillStyle='#d1dfdd';g.font='600 '+(area.count===1?2.45:3.1)+'px system-ui,sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillText(text,0,0,38);g.restore();
  }
  const i0=Math.round(x0/CELL),j0=Math.round(z0/CELL);
  for(let i=i0;i<=Math.round(x1/CELL);i++)street(i*CELL,(j0+.5)*CELL,-Math.PI/2,STREET_NAMES.ns[i]);
  for(let j=j0;j<=Math.round(z1/CELL);j++)street((i0+.5)*CELL,j*CELL,0,STREET_NAMES.ew[j]);
  g.restore();
 }
 function landmark(place){
  const at=place.road||place.door;
  const yaw=SIDEANG[place.side];
  const x=at.x+(place.road?0:Math.sin(yaw)*2.4);
  const z=at.z+(place.road?0:Math.cos(yaw)*2.4);
  return {kind:place.kind,name:place.name,x,z,yaw};
 }
 function setup(){
  if(area)streetPlan();
  else{
   map.width=MMB.width;map.height=MMB.height;
   map.getContext('2d').drawImage(MMB,0,0);
  }
  frame.style.setProperty('--map-ratio',String(map.width/map.height));
  if(guide)directory=guide.setup(area,places.map(landmark),choose,clearSelection,mapPosition);
  else addLandmarks();
  for(const [key,front] of Object.entries(WEATHER_FRONTS)){
   const button=document.createElement('button');
   button.type='button';button.className='map-weather-choice';button.textContent=weatherIcons[key];
   button.dataset.weather=key;button.title=front.label;button.setAttribute('aria-label',front.label);
   button.addEventListener('click',()=>setConditions(undefined,key));
   weatherChoices.append(button);
  }
  initialized=true;
 }
 function addLandmarks(){
  const destinations=places.map(landmark),legend=new Set();
  if(area){
   const stops=area.places();
   if(stops.length){
    const label=document.createElement('label'),list=document.createElement('select');
    label.className='street-selector';label.append(area.compact?'Find a place':'Street test stops',list);
    list.add(new Option('Choose a destination',''));
    for(const p of stops)list.add(new Option(p.name,p.id));
    list.onchange=()=>{
     const at=stops.find(p=>p.id===list.value);
     if(at)choose(at,list);
     list.value='';
    };
    weatherChoices.closest('.city-map-controls').prepend(label);
   }
   destinations.push(...stops);
  }
  if(!area&&globalThis.Retail){
   for(const [name,item] of [['Juniper Tailor','Canvas work coat'],['Coastal Vinyl','Salt & Brass'],['Ferris Market','Oranges'],['Maré Coffee','House coffee']]){
    const shop=Retail.shops.find(s=>s.items.some(a=>a.name===item));
    if(!shop)continue;
    const x=(shop.bounds.x0+shop.bounds.x1)/2,z=(shop.bounds.z0+shop.bounds.z1)/2;
    const a=shop.items[0];destinations.push({kind:'store',name,x,z,yaw:Math.atan2(a.x-x,a.z-z)});
   }
  }
  const washHouse=globalThis.WashHouse?.destination();
  if(washHouse)destinations.push({...washHouse,kind:'store'});
  if(globalThis.Fitness)destinations.push(Fitness.destination());
  destinations.push({kind:'lighthouse',name:'Lighthouse Cove',x:COVE.x-6,z:COVE.z,yaw:Math.PI/2});
  destinations.push({kind:'harbor',name:HARBOR.name,x:HARBOR.quay.x0+2,z:(HARBOR.approach.z0+HARBOR.approach.z1)/2});
  for(const gate of FREIGHT.gates)destinations.push({kind:'port',name:gate.name,x:gate.x,z:FREIGHT.z0+10});
  if(!area){
   const label=document.createElement('label'),list=document.createElement('select');
   label.className='street-selector';label.append('Travel to',list);
   list.add(new Option('Choose a place',''));
   const options=destinations.concat(globalThis.Peninsula?.destinations||[]).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
   options.forEach((place,i)=>list.add(new Option(place.name,String(i))));
   list.onchange=()=>{
    if(list.value!=='')choose(options[Number(list.value)],list);
    list.value='';
   };
   weatherChoices.closest('.city-map-controls').prepend(label);
  }
  for(const target of destinations){
   if(globalThis.DistrictTest&&!DistrictTest.inside(target.x,target.z,1))continue;
   legend.add(target.kind);
   const [icon,color]=icons[target.kind];
   const button=document.createElement('button');
   button.type='button';button.className='map-marker';button.textContent=icon;
   if(target.kind==='site')button.classList.add('test-stop');
   button.title=target.name;button.setAttribute('aria-label',legendLabels[target.kind]+': '+target.name);
   button.style.setProperty('--marker-color',color);
   mapPosition(button,target.x,target.z);
   button.addEventListener('click',()=>choose(target,button));
   markers.append(button);
  }
  for(const [kind,label] of Object.entries(legendLabels)){
   if(area&&!legend.has(kind))continue;
   const span=document.createElement('span'),badge=document.createElement('b');
   badge.textContent=icons[kind][0];badge.style.setProperty('--marker-color',icons[kind][1]);
   badge.setAttribute('aria-hidden','true');span.append(badge,label);$('mapLegend').append(span);
  }
 }
 function syncClimate(){
  const minutes=Math.min(1439,Math.floor(weather.hour*60+1e-6));
  if(Number(timeControl.value)!==minutes)timeControl.value=String(minutes);
  clockLabel.textContent=weather.clockText;
  timeControl.setAttribute('aria-valuetext',weather.clockText);
  $('mapWeatherName').textContent=WEATHER_FRONTS[weather.kind].label;
  directory?.climate();
  for(const button of weatherChoices.children)button.setAttribute('aria-pressed',String(button.dataset.weather===weather.kind));
 }
 function setConditions(hour,kind){
  setCityEnvironment(hour,kind);
  hud();syncClimate();
  if(!previewFrame)previewFrame=requestAnimationFrame(()=>{
   previewFrame=0;
   if(cityMap.open)renderFrame(time);
  });
 }
 function clearSelection(){
  destination=null;pin.hidden=confirm.hidden=true;status.textContent='';
  directory?.select(null);
 }
 function choose(target,source){
  const invalid=guide?!guide.dry(target.x,target.z,.38):area&&!area.inside(target.x,target.z,1);
  if(invalid){
   clearSelection();status.textContent=area?.compact?'Choose a street, walkway or dry landing.':'Outside this street test. Pick a point further inside the map.';return;
  }
  destination=guide?{...target}:target;returnFocus=source;
  mapPosition(pin,target.x,target.z);
  question.textContent=target.name?'Travel to '+target.name+'?':'Travel to this location?';
  pin.hidden=confirm.hidden=false;status.textContent='';
  directory?.select(target);
  $('mapCancel').focus({preventScroll:true});
  confirm.scrollIntoView({block:'nearest'});
 }
 function open(){
  if(state!=='play'||shopOpen||caseCamera.enabled||cityMap.open)return;
  if(!initialized)setup();
  resetGameControls();
  clearSelection();
  returnFocus=null;
  const at=player.car?.pos||player.pos;
  mapPosition(loc,at.x,at.z);
  syncClimate();
  // The dialog restores the previously focused element when it closes.
  canvas.focus({preventScroll:true});
  cityMap.showModal();
  directory?.show();
  cityMap.scrollTop=0;
 }
 function landing(target){
  const car=player.car,radius=car?Math.hypot(car.spec.W,car.spec.L)/2:.36;
  if(guide){
   for(const spot of guide.candidates(target,car)){
    const {x,z}=spot;
    if(!guide.dry(x,z,radius+.02))continue;
    const at=new V3(x,groundY(x,z),z);
    if(!Number.isFinite(at.y)||at.y<-.1||collideWorld(at,radius))continue;
    if(cars.some(other=>other!==car&&bodyInsideCar(other,at,radius)))continue;
    if(peds.some(p=>!p.dead&&Math.abs(p.pos.y-at.y)<1.5&&dist2(p.pos,at)<radius+.7))continue;
    if(car)target.yaw=spot.yaw;
    return at;
   }
   return null;
  }
  if(globalThis.DistrictTest&&!DistrictTest.inside(target.x,target.z,radius+1))return null;
  if(target.x<MINX||target.z<MINZ||target.x>W+150||target.z>FREIGHT.z1)return null;
  // Clamp nothing to the shore. A point in the water should stay invalid.
  if(target.z>MAXZ&&!inFreightPort(target.x,target.z)&&!inDockYard(target.x,target.z))return null;
  const coastMax=Math.abs(target.z-W*.42)<3.76&&target.x>W+39?W+149.45:harborWalkingLimit(target.z)??MAXX;
  if(target.x>coastMax&&!inFreightPort(target.x,target.z)&&!inDockYard(target.x,target.z))return null;
  for(let range=0;range<=36;range+=4){
   const samples=range?Math.max(8,Math.ceil(range)):1;
   for(let i=0;i<samples;i++){
    const angle=i*2*Math.PI/samples,x=target.x+Math.cos(angle)*range,z=target.z+Math.sin(angle)*range;
    if(globalThis.DistrictTest&&!DistrictTest.inside(x,z,radius+1))continue;
    const at=new V3(x,groundY(x,z),z);
    if(collideWorld(at,radius))continue;
    if(cars.some(other=>other!==car&&bodyInsideCar(other,at,radius)))continue;
    if(peds.some(p=>!p.dead&&Math.abs(p.pos.y-at.y)<1.5&&dist2(p.pos,at)<radius+.7))continue;
    return at;
   }
  }
  return null;
 }
 opener.addEventListener('click',open);
 addEventListener('keydown',e=>{
  if(e.code!=='KeyM'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
     e.target.matches?.('input,textarea,select,[contenteditable]'))return;
  if(cityMap.open)cityMap.close();
  else if(!document.querySelector('dialog[open]'))open();
 });
 $('mapClose').addEventListener('click',()=>cityMap.close());
 cityMap.addEventListener('close',()=>{
  clearSelection();clock.getDelta();resetGraphicsSample();
  if(state==='play')canvas.focus({preventScroll:true});
 });
 map.addEventListener('click',event=>{
  const rect=map.getBoundingClientRect();
  const x=(event.clientX-rect.left)/rect.width*map.width/scale+origin.x0;
  const z=(event.clientY-rect.top)/rect.height*map.height/scale+origin.z0;
  choose({x,z},null);
 });
 $('mapCancel').addEventListener('click',()=>{
  clearSelection();
  (returnFocus||$('mapClose')).focus({preventScroll:true});
 });
 $('mapGo').addEventListener('click',()=>{
  if(!destination||state!=='play')return;
  const landed=landing(destination);
  if(!landed){
   status.textContent='No clear landing spot. Choose another location.';
   return;
  }
  relocatePlayer(landed,destination.yaw??player.yaw);
  directory?.arrived();
  hud();drawMap();renderFrame(time);
  globalThis.commonstreetAgentEvent?.('mapTravel',{destination:destination.name,position:{x:player.pos.x,y:player.pos.y,z:player.pos.z}});
  cityMap.close();
 });
 timeControl.addEventListener('input',()=>setConditions(Number(timeControl.value)/60));
})();
