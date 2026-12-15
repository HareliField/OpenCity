/* The local coastal grid uses world metres for paper, destinations and
 * travel. Cluster the buttons in screen space only. A destination always
 * retains its own landing and facing, even when it shares a marker. */
globalThis.CompactGuide=(()=>{
 const city=globalThis.CompactCity;
 if(!city)return null;
 const {width:w,bounds,roadBounds,i0,i1,j0,j1}=city;
 const pier=w*.42,pi=Math.PI;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const position=p=>p.car?.pos||p.pos;
 const shore=z=>w-CoastalGround.shoreDistance(w,z,WATERT.value,weather.gust);
 function dry(x,z,r=0){
  if(!city.inside(x,z,r))return false;
  if(x<=HARBOR.basin.x0||z>=HARBOR.basin.z0||Math.abs(z-pier)<=3.76-r)return true;
  return x+r<shore(z);
 }

 // Keep the harbor crossing and walking decks pedestrian. A driver gets
 // the nearest clear traffic lane beside the destination, aligned with it.
 // On the last segment of each road leave both junctions clear too.
 function roads(target){
  const options=[];
  for(const axis of ['ns','ew']){
   const ns=axis==='ns';
   for(let line=ns?i0:j0;line<=(ns?i1:j1)+1;line++){
    for(let part=ns?j0:i0;part<=(ns?j1:i1);part++){
     if(!city.road(axis,line,part))continue;
     const section=streetSection(axis,line,part);
     for(const dir of [-1,1]){
      const dx=ns?0:dir,dz=ns?dir:0;
      const cross=line*CELL+(dx-dz)*laneCenter(section,dx,dz);
      const along=Math.max(part*CELL+16,Math.min((part+1)*CELL-16,ns?target.z:target.x));
      const stop={x:ns?cross:along,z:ns?along:cross,yaw:Math.atan2(dx,dz)};
      options.push(stop);
     }
    }
   }
  }
  return options.sort((a,b)=>distance(a,target)-distance(b,target)).slice(0,12);
 }
 function* candidates(target,car){
  if(car){yield* roads(target);return;}
  yield target;
  // Small steps first so a visitor at a till moves aside by less than
  // a metre. Do not silently move to a different shop across the street.
  for(const range of [.8,1.6,3,5,8]){
   for(let i=0;i<12;i++){
    const a=pi*i/6;
    yield {x:target.x+range*Math.cos(a),z:target.z+range*Math.sin(a)};
   }
  }
 }

 function address(p){
  if(p.z>=HARBOR.basin.z0&&p.x>roadBounds.x1)return HARBOR.name;
  if(p.x>HARBOR.basin.x0){
   if(Math.abs(p.z-pier)<4&&p.x>w+35)return 'Public pier';
   return Math.abs(p.z-COVE.z)<32?'Lighthouse Cove':'Pier Beach';
  }
  if(globalThis.LanternLane&&p.x>=136&&p.x<=248&&Math.abs(p.z-288)<6)return 'Lantern Lane';
  const i=Math.round(p.x/CELL),j=Math.round(p.z/CELL);
  return Math.abs(p.x-i*CELL)<Math.abs(p.z-j*CELL)?STREET_NAMES.ns[i]:STREET_NAMES.ew[j];
 }
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const tips={
  verve:'See the nail studio',books:'Open Charts at the desk',bakery:'Visit the bakery counter',
  ferris:'Shop for produce',tailor:'See the sewing machine',cafe:'Order and collect coffee',
  laundry:'Start a wash',pump:'Inspect the waterworks',fruit:'Find the fruit stall',
  vinyl:'Browse the record shop',court:'Use the gym equipment',boat:'Board the launch at berth 02',
  keeper:'Visit the lighthouse',beach:'Walk down to the sand',stair:'Walk out over the water',
  garage:'Visit the workshop',bank:'Visit the branch',listen:'Play a record',
  crossing:'Follow the walkway to the quay',records:'Visit the police station desk',
  lane:'Walk west to Union Ave',clinic:'Visit the reception desk'
 };
 const keywords={
  verve:'Suki Mossman',books:'Mavis Yeo atlas B5 bookshop',laundry:'Ida Mercer washer',
  vinyl:'Ivy Knight record player music',grocer:'Miro Quade',spin:'exercise bike gym',
  bench:'gym',treadmill:'gym',keeper:'lighthouse beacon',diner:'food eggs toast',
  garage:'repair workshop',lane:'residential homes',boat:'waterfront tour'
 };
 function directory(area,landmarks){
  const rows=[],seen=new Set();
  const custom=area.places();
  const has=id=>custom.some(p=>p.id==='town-'+id);
  const extras=landmarks.filter(p=>!(p.kind==='bank'&&has('bank')||p.kind==='police'&&has('records')||
   p.kind==='hospital'&&has('clinic')));
  const deck={id:'pier-end',name:'End of the pier',x:w+143,z:pier,yaw:-pi/2};
  for(const place of [...custom,deck,...extras]){
   if(!dry(place.x,place.z,.38))continue;
   const name=place.name===place.name.toUpperCase()?place.name.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()):place.name;
   const key=fold(name);
   if(seen.has(key))continue;
   seen.add(key);
   const id=(place.id||'').replace(/^(town|test)-/,'');
   const tip=tips[id]||'',street=address(place);
   rows.push({...place,name,tip,street,search:fold([name,tip,street,id,keywords[id]].join(' '))});
  }
  return rows;
 }
 function clusters(rows,gap){
  const groups=[];
  for(const row of rows){
   let best=gap,found;
   for(const group of groups){
    const d=distance(group.at,row);
    if(d<best){best=d;found=group;}
   }
   if(!found){
    found={at:row,number:groups.length+1,items:[]};
    groups.push(found);
   }
   found.items.push(row);
  }
  return groups;
 }

 // A lightweight street atlas. Footprints come from this session, including
 // re-sited shops. No rendered game frame or second WebGL view is retained.
 function draw(map,area,scale){
  const {x0,x1,z0,z1}=area.bounds;
  const {basin,quay,approach,docks}=HARBOR;
  const width=x1-x0,height=z1-z0;
  const pixelW=width*scale,pixelH=height*scale;
  if(map.width!==pixelW||map.height!==pixelH){map.width=pixelW;map.height=pixelH;}
  const g=map.getContext('2d');
  g.save();g.scale(scale,scale);g.translate(-x0,-z0);
  const ink='#243f40',paper='#fff8e6',sand='#e9cca0',sky='#a6d5cb';
  function fill(x,z,dx,dz,color){g.fillStyle=color;g.fillRect(x,z,dx,dz);}
  function box(r,color){fill(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0,color);}
  function dot(x,z,r,color){
   g.fillStyle=color;g.beginPath();g.arc(x,z,r,0,pi*2);g.fill();
  }
  function path(points,color,size){
   g.beginPath();
   for(const [x,z] of points)g.lineTo(x,z);
   if(size){g.lineWidth=size;g.strokeStyle=color;g.stroke();}
   else{g.fillStyle=color;g.fill();}
  }
  function text(x,z,title,size,max,colour=ink,turn=0,border){
   g.save();g.translate(x,z);g.rotate(turn);
   g.font='700 '+size+'px system-ui, sans-serif';
   g.textAlign='center';g.textBaseline='middle';
   if(border){g.lineJoin='round';g.lineWidth=2;g.strokeStyle=border;g.strokeText(title,0,0,max);}
   g.fillStyle=colour;g.fillText(title,0,0,max);g.restore();
  }
  const sea=g.createLinearGradient(w,z0,x1,z1);
  sea.addColorStop(0,'#408686');sea.addColorStop(1,'#215968');
  fill(x0,z0,width,height,sea);
  const coast=[];
  for(let z=z0;z<basin.z0;z+=2)coast.push([shore(z),z]);
  coast.push([shore(basin.z0),basin.z0],[basin.x0,basin.z0],[basin.x0,z1]);
  g.lineJoin='round';
  for(const r of [42,24,12])path(coast,'#c0f1e719',r);
  path([[w,z0],...coast,[w,z1]],sand);
  path(coast,'#ddf3dd',1.2);
  const deck=r=>{box(r,paper);fill(r.x0+.6,r.z0+.6,r.x1-r.x0-1.2,r.z1-r.z0-1.2,'#c99665');};
  deck({x0:w+HALF+.5,x1:basin.x0,z0,z1});
  for(const r of [approach,quay,...docks])deck(r);
  path(HARBOR.breakwater,'#214852',3.3);
  path(HARBOR.breakwater,'#6e9190',1.8);
  deck({x0:w+35.86,x1:w+40,z0:pier-2.3,z1:pier+2.3});
  deck({x0:w+40,x1:w+150,z0:pier-4,z1:pier+4});
  for(let x=w+41;x<w+150;x+=4)fill(x,pier-3,.4,6,'#edd1a7');
  dot(COVE.x,COVE.z,6,paper);dot(COVE.x,COVE.z,4.7,'#af553c');dot(COVE.x,COVE.z,2,paper);

  box(roadBounds,paper);
  for(const b of area.lots()){
   const {x0:a,x1:c,z0:d,z1:e}=b,x=(a+c)/2,z=(d+e)/2;
   box(b,'#cdbfaa');
   fill(a+.65,d+.65,c-a-1.3,e-d-1.3,'#e9dfc8');
   const gardens=b.i===2&&(b.j===3||b.j===4);
   fill(a+SW,d+SW,c-a-2*SW,e-d-2*SW,b.park?'#93b493':gardens?'#bbca9f':'#d9d3be');
   if(b.park){
    const h=(c-a)/2-SW;
    for(const sign of [-1,1]){
     const dx=b.diagonalPaths?h:sign===1?h:0,dz=b.diagonalPaths?h*sign:sign===1?0:h;
     path([[x-dx,z-dz],[x+dx,z+dz]],'#e9dcc0',2.3);
    }
    dot(x,z,5.1,paper);dot(x,z,4,'#619e9f');
   }
   for(const r of b.shopFloors||[])box(r,'#d3a780');
   for(const r of b.bld){
    if(r.y0>1.8||r.h<1.2||r.x1-r.x0<.08||r.z1-r.z0<.08)continue;
    const dx=Math.max(.55,r.x1-r.x0),dz=Math.max(.55,r.z1-r.z0);
    fill(r.x0+.88,r.z0+1.22,dx,dz,'#9b9987');
    fill(r.x0,r.z0,dx,dz,r.glass?'#80a9a3':r.h>12?'#abaf9f':'#bdb7a5');
   }
  }
  for(const trees of [TREES,PALMS])for(const [x,z,size] of trees){
   if(x<x0||x>basin.x0+5||z<z0||z>z1)continue;
   dot(x,z,Math.max(1.2,(size||1)*1.6),'#7c9d7b');
  }
  // Keep both halves of the public lane visible through the residential
  // blocks, including the crossing of Union Avenue.
  if(area.places().some(p=>p.name.includes('Lantern Lane'))){
   path([[136,288],[248,288]],paper,7);
   path([[136,288],[248,288]],'#d9bd8c',5);
   text(160,288,'Lantern Lane',6.8,44,ink,0,paper);
  }
  for(let i=i0;i<=i1+1;i++){
   text(i*CELL,96,STREET_NAMES.ns[i],7.1,51,ink,-pi/2,paper);
   if(i!==3)text(i*CELL,416,STREET_NAMES.ns[i],7,46,ink,-pi/2,paper);
  }
  for(let j=j0;j<=j1+1;j++)text(j===6?160:224,j*CELL,STREET_NAMES.ew[j],7.5,55,ink,0,paper);
  text(160,137,'OLD TOWN',7.1,51,ink,0,paper);
  text(160,244,'FERRY GARDENS',6.8,59,ink,0,paper);
  text(320,351,'Market St',7.3,48,ink,-pi/2,paper);
  text(256,382,'VERVE STREET',7.4,63,ink,0,paper);
  text(224,402,'BAY ARCADE',6.7,56,ink,0,paper);
  text(538,151,'PIER BEACH',8.3,56,paper);
  text(540,211,'Public pier',7.8,52,paper);
  text(543,COVE.z,'LIGHTHOUSE COVE',7.9,87,paper);
  text(531,350,'SOUTH SHORE',8.3,68,paper);
  text(531,361,'HARBOR',8.3,53,paper);
  const nx=x1-23,nz=z0+30;
  path([[nx-6,nz+9],[nx,nz-11],[nx+6,nz+9],[nx,nz+5]],paper);
  path([[nx,nz-11],[nx,nz+5],[nx+6,nz+9]],sky);
  text(nx,nz-18,'N',8.8,12,paper);
  path([[x1-66,z1-16],[x1-66,z1-13],[x1-16,z1-13],[x1-16,z1-16]],paper,1);
  text(x1-41,z1-23,'50 m',7.8,30,paper);
  g.restore();
 }

 const create=(tag,className,text)=>{
  const e=document.createElement(tag);
  e.className=className;
  if(text)e.textContent=text;
  return e;
 };
 function button(name,text,action){
  const b=create('button',name,text);b.type='button';
  b.addEventListener('click',action);return b;
 }
 let route=null,hint,needle,readout,next=0;
 function initialise(){
  if(hint)return;
  const radar=$('mapOpen');
  radar.setAttribute('aria-keyshortcuts','M');
  radar.title='City map (M)';
  hint=create('span','guide-key','M');
  needle=create('span','guide-bearing');
  readout=create('span','guide-readout');
  needle.hidden=readout.hidden=true;
  radar.append(hint,needle);
  $('tl').append(readout);
 }
 function follow(p){
  route=p;next=0;
  needle.hidden=readout.hidden=!p;
 }
 function tick(dt,p){
  if(!route||(next-=dt)>0)return;
  next=.08;
  const at=position(p),dx=route.x-at.x,dz=route.z-at.z;
  const metres=Math.hypot(dx,dz);
  if(metres<2.3&&!p.car){
   toast(route.name||address(route),1500);
   follow(null);return;
  }
  // The radar rotates with the camera, not the pedestrian. This arrow
  // indicates a bearing and straight-line distance, not a turn instruction.
  const angle=Math.atan2(dx,-dz)+camYaw+lookYaw-pi;
  needle.style.transform='rotate('+angle+'rad)';
  readout.textContent=(route.name||address(route))+' · '+Math.round(metres)+' m';
 }

 function setup(area,landmarks,choose,clearSelection,mapPosition){
  const panel=$('cityMap'),frame=$('mapFrame'),markerBox=$('mapMarkers');
  const controls=panel.querySelector('.city-map-controls');
  const confirm=$('mapConfirm'),actions=confirm.querySelector('.map-confirm-actions');
  const weatherPanel=create('details','guide-weather'),summary=create('summary','');
  summary.append('Time & weather');
  const forecast=create('span','');
  summary.append(forecast);weatherPanel.append(summary);
  while(controls.firstElementChild&&controls.firstElementChild!==confirm)
   weatherPanel.append(controls.firstElementChild);
  controls.append(weatherPanel);
  const head=create('div','guide-find');
  const input=create('input','guide-search');
  input.type='search';input.placeholder='Search places or streets';
  input.setAttribute('aria-label',input.placeholder);
  const count=create('span','guide-count');
  count.setAttribute('role','status');
  const reset=button('guide-reset','All places',()=>{
   search();input.focus({preventScroll:true});
  });
  const results=create('div','guide-results');
  const list=create('div','guide-list');
  list.setAttribute('role','group');list.setAttribute('aria-label','Destinations');
  head.append(input);results.append(count,reset);controls.prepend(head,results,list);
  $('cityMapTitle').textContent='Commonstreet';
  panel.classList.add('coastal-guide');
  const subtitle=create('span','guide-title','City map');
  $('cityMapTitle').append(subtitle);
  const here=create('span','guide-here');
  const stop=button('guide-stop','Clear pin',()=>{
   follow(null);clearSelection();show();$('mapClose').focus({preventScroll:true});
  });
  const key=create('span','guide-legend','Select a number or pick a point');
  $('mapLegend').append(here,key,stop);
  const detail=create('p','guide-detail');
  $('mapQuestion').after(detail);
  const pin=button('guide-pin','Pin',()=>{
   if(!selected)return;
   follow(selected);panel.close();
  });
  pin.title='Follow a pin on the radar';
  actions.insertBefore(pin,$('mapGo'));
  $('mapGo').textContent='Travel';
  const rows=directory(area,landmarks);
  let groups=[],selected=null,group=null,span=0;
  function distanceText(row){return Math.round(distance(row,position(player)))+' m';}
  function matching(row){
   return (!group||group.items.includes(row))&&fold(input.value).split(' ').every(t=>row.search.includes(t));
  }
  function mark(){
   for(const g of groups){
    g.marker.classList.toggle('chosen',g.items.includes(selected));
    g.marker.setAttribute('aria-pressed',String(g===group||g.items.includes(selected)));
   }
   for(const row of rows)row.button?.classList.toggle('chosen',row===selected);
  }
  function showList(){
   list.replaceChildren();
   const found=[];
   for(const g of groups){
    const matches=g.items.filter(matching);
    g.marker.classList.toggle('dim',matches.length===0);
    for(const row of matches)found.push({row,g});
   }
   count.textContent=found.length+' '+(found.length===1?'place':'places')+(group?' at '+group.number:'');
   reset.hidden=!group&&!input.value;
   if(!found.length)list.append(create('p','guide-empty','No matches. Try a street or shop name.'));
   for(const {row,g} of found){
    const b=button('guide-place','',()=>choose(row,b));
    const title=create('span','guide-name',row.name);
    const description=row.tip||row.street;
    title.append(create('small','',description));
    b.append(create('b','',String(g.number)),title,create('span','guide-distance',distanceText(row)));
    row.button=b;
    const highlight=on=>g.marker.classList.toggle('nearby',on);
    b.addEventListener('pointerenter',()=>highlight(true));
    b.addEventListener('pointerleave',()=>highlight(false));
    b.addEventListener('focus',()=>highlight(true));
    b.addEventListener('blur',()=>highlight(false));
    list.append(b);
   }
   list.scrollTop=0;
   mark();
  }
  function search(value=''){
   clearSelection();
   input.value=value;group=null;
   for(const g of groups)g.marker.classList.remove('nearby');
   showList();
  }
  function focusGroup(g){
   if(g.items.length===1){choose(g.at,g.marker);return;}
   clearSelection();input.value='';group=g===group?null:g;
   weatherPanel.open=false;
   showList();
   results.scrollIntoView({block:'nearest'});
   if(group)list.firstElementChild.focus({preventScroll:true});
  }
  function locate(){
   const at=position(player);
   const near=groups.some(g=>distance(g.at,at)*span/(bounds.x1-bounds.x0)<18);
   $('mapPlayer').classList.toggle('over-number',near);
   $('mapPlayer').style.setProperty('--heading',(pi-(player.car?.h??player.yaw))+'rad');
  }
  function layout(){
   const current=frame.clientWidth;
   if(!panel.open||!current||current===span)return;
   span=current;
   const scale=current/(bounds.x1-bounds.x0);
   const previous=group?.at;
   groups=clusters(rows,(current<430?29:34)/scale);
   group=groups.find(g=>g.items.includes(previous))||null;
   markerBox.replaceChildren();
   for(const g of groups){
    const b=button('guide-marker',String(g.number),()=>focusGroup(g));
    g.marker=b;
    b.title=g.items.map(p=>p.name).join(' · ');
    b.setAttribute('aria-label',g.number+' · '+b.title);
    b.classList.toggle('multiple',g.items.length>1);
    // Keep the number fully clickable at the outer end of the pier.
    const margin=(current<430?13:16)/scale;
    mapPosition(b,Math.min(bounds.x1-margin,Math.max(bounds.x0+margin,g.at.x)),
     Math.min(bounds.z1-margin,Math.max(bounds.z0+margin,g.at.z)));
    markerBox.append(b);
   }
   locate();showList();
  }
  function climate(){
   forecast.textContent=weather.clockText+' · '+WEATHER_FRONTS[weather.kind].label;
  }
  function select(p){
   selected=p;
   if(p){
    weatherPanel.open=false;
    $('mapQuestion').textContent=p.name||address(p);
    const visit=player.car?'Travel by car to a nearby street':p.tip||'Follow the pin on your radar';
    detail.textContent=distanceText(p)+' · '+visit;
   }
   mark();
  }
  function show(){
   const at=position(player);
   here.textContent='You · '+address(at);
   stop.hidden=!route;
   key.hidden=!!route;
   weatherPanel.open=false;
   input.value='';group=null;
   if(span===frame.clientWidth){locate();showList();}
   else layout();
   climate();
   if(route){
    mapPosition($('mapPin'),route.x,route.z);
    $('mapPin').hidden=false;
   }
  }
  input.addEventListener('input',()=>search(input.value));
  input.addEventListener('keydown',e=>{
   if(e.code==='Enter'&&list.firstElementChild?.tagName==='BUTTON'){
    e.preventDefault();list.firstElementChild.click();
   }
  });
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(layout).observe(frame);
  return {show,select,climate,arrived:()=>follow(null)};
 }
 return {initialise,tick,draw,setup,dry,directory,clusters,candidates};
})();
