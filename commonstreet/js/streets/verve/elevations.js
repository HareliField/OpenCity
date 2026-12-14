/* Seven surveyed shop lots. This file is loaded only by the local review
 * book. Openings and room uses are measured from the running planners.
 * Trim dimensions, finishes, drainage and plant siting are design estimates. */
globalThis.VerveElevations=(()=>{
 if(!['street','ground'].includes(globalThis.VerveSite?.revision))return null;

 // Masonry tint, painted metal, coping height, blind party edges.
 const designs={
  studio: [0xffe4ce,0x674e41,.62,'S'],
  books:  [0xcda99a,0x3c524a,.45,'N'],
  donuts: [0xffd09c,0x813e32,.53,'S'],
  laundry:[0xbcafac,0x485663,.72,'N'],
  deli:   [0xffefd2,0x314c44,.80,'S'],
  tailor: [0xf9cba8,0x303b50,.42,'NS'],
  cafe:   [0xfffaeb,0x39655e,.95,'N']
 };
 const lots=new Map(),materials=new Map();
 function finish(name){
  if(materials.has(name))return materials.get(name);
  let m;
  if(name==='metal')m=new THREE.MeshStandardMaterial({roughness:.49,metalness:.39});
  else if(name==='linen'){
   m=new THREE.MeshStandardMaterial({roughness:.93});
   m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWeave;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvWeave=position.zy;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWeave;\n'+WETCODE)
     .replace('#include <color_fragment>',`#include <color_fragment>
      float yarn=vnoise(vWeave*vec2(122.,6.));
      float slub=vnoise(vWeave*vec2(7.,170.));
      diffuseColor.rgb*=.79+.21*yarn+.19*slub;`);
   };
   m.customProgramCacheKey=()=>'verve-woven-shade';
  }
  else if(name==='stone')m=SHOP_ELEVATIONS.sill.clone();
  else m=wallMaterial(name==='render');
  m.vertexColors=true;
  materials.set(name,m);
  return m;
 }
 function wallMaterial(render){
  const m=(render?SHOP_ELEVATIONS.stucco:SHOP_ELEVATIONS.brick).clone();
  // Use identical running bond coordinates for the merged jambs, streamed
  // return walls and distant masonry. No brick instances over the finish.
  m.onBeforeCompile=sh=>{
   sh.uniforms.elevationWet=climateUniforms.uWetness;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCourse;')
    .replace('#include <uv_vertex>',`#include <uv_vertex>
     vec4 blockPoint=vec4(position,1.);
     #ifdef USE_INSTANCING
      blockPoint=instanceMatrix*blockPoint;
     #endif
     vec3 lot=(modelMatrix*blockPoint).xyz;
     vCourse=abs(normal.y)>.5?lot.xz:vec2(lot.z+lot.x,lot.y);
     vUv=(uvTransform*vec3(vCourse/${render?'vec2(1.)':'vec2(3.16,1.58)'},1.)).xy;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying vec2 vCourse; uniform float elevationWet;\n'+WETCODE)
    .replace('#include <map_fragment>',`#include <map_fragment>
     // Sun-faded clay, washed lime and darker bands of replacement stock.
     float stockChange=vnoise(floor(vCourse*vec2(1.215,3.8))*.76);
     float oxide=vnoise(vCourse*vec2(.73,.24));
     float drip=smoothstep(.6,.94,vnoise(vCourse*vec2(7.3,.35)))*oxide;
     float rainFilm=elevationWet*(.38+.62*drip);
     ${render?'':`#ifdef USE_COLOR
     float lightness=dot(diffuseColor.rgb,vec3(.32,.55,.13));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lightness),smoothstep(.29,.83,vColor.g)*.74)
       *(1.08+.97*vColor.g);
     #endif`}
     diffuseColor.rgb*=.89+.18*oxide+.14*stockChange-.17*drip-.24*rainFilm;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=.21*rainFilm;');
  };
  m.customProgramCacheKey=()=>render?'verve-lime':'verve-running-bond';
  return m;
 }
 // Static assemblies join the normal geometry buckets, sharing PBR textures
 // and one material per finish. Matrix M is only needed at the shop front.
 function box(name,color,x0,x1,y0,y1,z0,z1,M=null){
  return plainBox(finish(name),x0,x1,y0,y1,z0,z1,{M,tint:color,uvm:1.15});
 }

 // Cut radial joints in a shallow segmental arch. The steel lintel carries
 // the rectangular sash below. The crown clears the top-storey cornice.
 function arch(M,centre,radius,head,rise,paint){
  const count=11;
  for(let i=0;i<count;i++){
   const key=i===(count-1)/2;
   const g=new THREE.BoxGeometry(),p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j)+.5;
    const t=(2*(i+.5+.95*u)/count-1)*(1+.054*v);
    const y=head+.034+rise*(1-t*t)+v*(key?.115:.089);
    p.setXYZ(j,centre+t*radius,y,.025+(p.getZ(j)+.5)*(key?.109:.078));
   }
   setColor(g,key?0xe4d2b2:paint);
   g.computeVertexNormals();g.applyMatrix4(M);addGeo(finish('metal'),g,true);
  }
 }

 function prepare(s,row,M,u0,u1){
  const B=s.block,id=Object.keys(designs).find(k=>row===RETAIL[k]);
  if(B.j!==5||!id||!s.core||B.i!==(id==='deli'||id==='tailor'||id==='cafe'?4:3))return;
  const [tint,paint,height,party]=designs[id];
  const face=finish(id==='cafe'?'render':'brick'),tier=s.levels[0].tier;
  // Instanced walls receive the same tint from buildPartBatches.
  const wall=instancedTintMaterial(face);
  wall.vertexColors=false;
  tier.finish=wall;tier.tint=tint;tier.brick=false;
  const bays=[],lot={id,s,paint,party,height,bays,area:(s.x1-s.x0)*(s.z1-s.z0)};
  lots.set(id,lot);
  const local=(name,c,a,b,lo,hi,back,front)=>box(name,c,a,b,lo,hi,back,front,M);
  function strip(a,b,y,h){
   setColor(frontageMasonry(face,M,a,b,y,h,.022,false),tint);
  }
  function bay(j,k,l,r,sill,head){
   const centre=(l+r)/2;
   const {x,z}=lpt(M,centre,.30);
   bays.push({j,k,l,r,sill,head,x,z});
   const heavy=id==='studio'||id==='deli',stone=heavy?0xfff5df:0xe4ddd1;
   const deep=id==='books'||id==='tailor',reach=heavy?.211:deep?.167:.146;
   local('stone',stone,l-.108,r+.108,sill-(heavy?.136:.094),sill+.028,-.26,reach);
   // Cast drip lip and weathered underside stay clear of the AC seat.
   local('metal',heavy?0x988b77:paint,l-.106,r+.106,sill-.112,sill-.085,reach-.014,reach+.008);
   for(const x of [l+.038,r-.038])
    local('metal',paint,x-.038,x+.038,sill+.028,head-.012,-.218,-.124);
   if(id==='studio'&&j===0){
    const pitch=(u1-u0)/Math.round((u1-u0)/2.73);
    // Full-height pilasters, with a fluted centre and a stepped capital.
    const pier=x=>{
     local('stone',0xf5e6d1,x-.167,x+.167,4.1,s.h-.20,.021,.097);
     for(const offset of [-.124,-.062,0,.062,.124])
      local('stone',0xf5e6d1,x+offset-.019,x+offset+.019,4.45,s.h-.51,.097,.132);
     local('stone',0xdacab5,x-.201,x+.201,4.1,4.45,.022,.165);
     local('stone',0xfff8e4,x-.235,x+.235,s.h-.51,s.h-.309,.022,.18);
     local('stone',0xfff8e4,x-.282,x+.282,s.h-.309,s.h-.174,.022,.212);
    };
    pier(k===0?u0+.285:centre-pitch/2);
    if(r>u1-pitch/2)pier(u1-.285);
   }
   if(id==='cafe'&&k===0){
    local('metal',paint,u0+.268,u1-.268,sill-.302,sill-.116,.021,.063);
    local('metal',0x66958b,u0+.261,u1-.261,sill-.314,sill-.293,.063,.077);
    for(const a of [u0+.07,u1-.22])
     local('stone',0xfff7e9,a,a+.15,s.levels[j+1].y0,s.levels[j+1].h,.02,.156);
   }
   if(id==='deli'&&k===0)for(let i=0;i<6;i++){
    const y=s.levels[j+1].y0+.089+i*.58;
    for(const a of [u0,u1-.415])local('stone',stone,a,a+.415,y,y+.239,.019,.075);
    box('stone',stone,s.x0,s.x0+.44,y,y+.239,s.z0-.075,s.z0+.001);
   }
   if(id==='donuts'){
    local('stone',0xbb9473,l-.115,r+.115,head-.012,head+.20,-.26,.049);
    const count=Math.round((r-l+.23)/.106),pitch=(r-l+.23)/count;
    for(let i=0;i<count;i++){
     const a=l-.115+i*pitch;
     local('stone',[0xba684d,0xbb7855,0xa85a3b][(k+2*j+i*7)%3],a,a+pitch-.007,head-.012,head+.198,.049,.077);
    }
   }else if(heavy||id==='cafe'){
    local('stone',stone,l-.138,r+.138,head-.012,head+.167,-.26,.122);
    local('metal',paint,l-.137,r+.137,head+.167,head+.197,.018,.144);
    if(id==='studio')local('stone',0xfff9ec,centre-.092,centre+.092,head-.012,head+.214,.122,.155);
   }else{
    local('metal',paint,l-.14,r+.14,head-.012,head+.089,-.26,.062);
    if(deep)arch(M,centre,(r-l)/2+.126,head,j===s.levels.length-2?.026:.138,id==='books'?0x984e38:0xc8b596);
    else local('metal',0x958b7c,l-.14,r+.14,head+.089,head+.112,.015,.096);
    if(deep)for(const x of [l-.032,r+.032])
     local('metal',paint,x-.032,x+.032,sill+.028,head-.012,.021,.068);
   }
  }
  // Horizontal flashings stop at the property line, above the last sash.
  const steps=id==='studio'?3:id==='deli'||id==='books'?2:1;
  for(let i=0;i<steps;i++)
   local('stone',0xe0d4c3,u0,u1,s.h-.174+i*.058,s.h-.116+i*.058,.019,.113+.074*i);
  local('metal',paint,u0,u1,s.h-.026,s.h+.022,.02,.154+.074*steps);
  return s.elevation={party,strip,bay,roof:()=>roof(lot),finish(){
   for(const bay of bays)dress(lot,local,bay);
   returns(s,face,tint);
  }};
 }
 // Fixed, bracketed sun screens on the room side of the track. Upper
 // downtown units are offices where the core leaves enough breadth.
 // In undivided areas use only a short transom shade. Leave the handle
 // and the complete swept depth (including the pull) accessible.
 function dress(lot,local,b){
  const {s,id,paint}=lot,l=s.levels[b.j+1],c=s.core;
  const u=c.alongX?b.z:b.x,v=c.alongX?b.x:b.z;
  const room=l.rooms.find(r=>(u-r.partition)*r.sign>0&&v>=r.v0&&v<=r.v1);
  const desk=room?.office&&l.fittings.find(f=>f.id==='workstation'&&Math.abs(f.z-b.z)<1.75);
  b.use=desk?'desk':room?.office?'office':'open';
  const code=(b.k*7+b.j*11+Math.round(s.z0*10)+b.j*b.k)%9;
  if(!desk&&code>(room?4:2))return;
  const h=b.head-.054,drop=desk?.56+.048*(code%3):room?.28+.094*(code%4):.185+.032*code;
  const left=b.l+.052,right=b.r-.052;
  local('metal',paint,left,right,h,h+.087,-.311,-.272);
  const cloth=id==='tailor'?0xf0e1c6:[0xc9b89f,0xe1d7bf,0x8c9a94,0xd5c9b4][code%4];
  local('linen',cloth,left+.018,right-.018,h-drop,h,-.302,-.294);
  local('metal',0x847d71,left+.014,right-.014,h-drop-.022,h-drop,-.309,-.283);
  b.screen={bottom:h-drop-.022,drop};
 }
 // Reuse the physical partitions, slab breaks and precise openings for
 // the distant view instead of a second procedurally spaced window grid.
 function returns(s,face,tint){
  for(const l of s.levels){
   for(const p of storeyParts(l)){
    const brick=p.side&&p.role==='wall';
    const slab=p.role==='floor'&&p.h===l.h;
    const glass=p.role==='glass';
    const trim=p.side&&p.role==='trim';
    if(!brick&&!glass&&!slab&&!trim)continue;
    const g=new THREE.BoxGeometry().applyMatrix4(partMatrix(p));
    if(brick)setColor(g,tint);
    collectBuildingProxy(s.block,brick?face:glass?architecturalGlass(true):p.mat,g);
   }
   releaseStoreyParts(l);
  }
 }

 // Instantaneous gross rainfall entering each downpipe before restrictions.
 // Match VerveRunoff's city clock and quadratic precipitation conversion.
 function runoff(id,w){
  return (lots.get(id)?.area||0)*.08*Math.min(1,Math.max(0,w?.rain||0))**2;
 }

 function roof(lot){
  const {s,id,height,paint}=lot,{x0,x1,z0,z1,h,core}=s;
  const zinc=0x919492,lead=0x5e6260,dark=0x424647;
  const steel=(...args)=>box('metal',...args);
  const solid=(r,y0,h)=>s.block.bld.push({...r,y0,h});
  const west=s.block.i===3;
  // The weather membrane is 6 mm over the structural walking plane.
  // Falls are confined to the internal perimeter gutters outside foot travel.
  for(const p of subtractCityOpenings(s,[core.opening]))
   topQuad(MAT.roof,p.x0,p.x1,h+.006,p.z0,p.z1,1,null,false);
  const bakery=id==='donuts',rear=west?x0:x1;
  const outlet=bakery?{x:237.8,z:z0-.14}:{x:rear+(west?-.14:.14),z:z1-.37};
  lot.outlet={...outlet,y:h};
  for(const side of ['N','S','E','W']){
   const across=side==='N'||side==='S',a=across?x0:z0+.19,b=across?x1:z1-.19;
   const edge=(u,v,l,r)=>wallRect(s,side,u,v,l,r);
   const band=(color,u,v,l,r,y,t,name='metal')=>{
    const p=edge(u,v,l,r);
    box(name,color,p.x0,p.x1,h+y,h+t,p.z0,p.z1);
   };
   const drain=bakery?side==='N':side===(west?'W':'E');
   const mid=across?outlet.x:outlet.z;
   const extent=lot.party.includes(side)?.007:-.043;
   solid(edge(a,b,extent,.19),h,h+height+.04);
   // Slot through the masonry. The opening is narrower than an actor.
   if(drain){
    band(0xd6cec0,a,mid-.128,extent,.19,0,.18,'stone');
    band(0xd6cec0,mid+.128,b,extent,.19,0,.18,'stone');
    band(dark,mid-.128,mid+.128,-.06,.36,.005,.009);
    for(const u of [mid-.128,mid+.116])band(zinc,u,u+.012,-.23,.35,.009,.166);
    band(lead,mid-.143,mid+.143,-.241,-.032,.166,.191);
    cyl(MAT.darkMetal,outlet.x,h,outlet.z,.11,.065,.012,12,{open:true});
    // Paired zinc gutter pans fall to the throat from either side.
    for(const [u,v,sign] of [[a,mid-.128,-1],[mid+.128,b,1]]){
     const r=edge(u,v,.19,.35);
     const g=steel(lead,r.x0,r.x1,h+.005,h+.009,r.z0,r.z1);
     const pos=g.attributes.position;
     for(let i=0;i<pos.count;i++)if(pos.getY(i)>h+.007){
      const offset=sign*((across?pos.getX(i):pos.getZ(i))-mid)-.128;
      pos.setY(i,h+.009+offset*.001);
     }
     g.computeVertexNormals();g.computeBoundingBox();
     band(zinc,u,v,.19,.208,.006,.119);
    }
    if(!bakery){
     // Keep the lane hopper and leader against the blank outer pier.
     const z=outlet.z,x=outlet.x,y=.18;
     cyl(MAT.darkMetal,x,y,z,.059,.059,h-y,10);
     solid({x0:x-.059,x1:x+.059,z0:z-.059,z1:z+.059},y,h);
     for(const l of s.levels){
      cyl(MAT.metal,x,l.h-.22,z,.071,.071,.043,10);
      steel(lead,Math.min(x,rear),Math.max(x,rear),l.h-.213,l.h-.189,z-.022,z+.022);
     }
     steel(dark,x-.135,x+.135,.151,y,z-.13,z+.13);
    }
   }
   band(0xe0d6c3,a,b,extent,.19,drain?.18:0,height,'stone');
   band(zinc,a,b,extent-.006,.216,height,height+.041);
   band(dark,a,b,extent-.006,extent+.008,height-.049,height);
   for(let u=a+.91;u<b-.1;u+=1.57)band(lead,u,u+.024,extent-.008,.217,height+.041,height+.055);
   if(!drain)band(lead,a,b,.19,.217,.006,.117);
  }

  // Three closed sides and an open exit at v0. No door across a stair.
  const c=core,top=id==='books'?2.72:2.39;
  const rect=(u,v,a,b)=>orientedRect(c.alongX,u,v,a,b);
  const rim=c.v1+c.landing,entry=c.v0;
  const piece=(r,color,lo,hi,blocking=true)=>{
   steel(color,r.x0,r.x1,h+lo,h+hi,r.z0,r.z1);
   if(blocking)solid(r,h+lo,h+hi);
  };
  for(const u of [c.u0-.10,c.u1]){
   piece(rect(u,u+.10,entry,rim),paint,.006,.96);
   for(const v of [entry,(entry+rim)/2,rim-.074])
    piece(rect(u,u+.10,v,v+.074),paint,.96,top);
   piece(rect(u-.008,u+.108,entry,rim),zinc,.96,1.007,false);
   piece(rect(u-.004,u+.104,entry,rim),lead,top-.185,top,false);
  }
  piece(rect(c.u0-.10,c.u1+.10,rim,rim+.092),lead,.006,top);
  const cover=rect(c.u0-.205,c.u1+.205,entry-.42,rim+.22);
  piece(cover,lead,top,top+.122);
  const places=Math.ceil((c.u1-c.u0)/.49);
  for(let i=0;i<=places;i++){
   const u=c.u0+(c.u1-c.u0)*i/places;
   piece(rect(u,u+.022,entry-.42,rim+.22),zinc,top+.122,top+.151,false);
  }

  // Previous tank outlines are retained on the bakery and coffee lots.
  // Fix the frames to the concrete plinth and keep the existing moving
  // condenser models on the grid. Colliders cover the service envelopes.
  function pad(x,z,w,d,height){
   const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
   box('stone',0xd3cbbc,a,b,h+.006,h+.145,l,r);
   solid({x0:a,x1:b,z0:l,z1:r},h,h+height);
  }
  function vent(x,z,r,rise){
   pad(x,z,r*2+.21,r*2+.21,rise);
   cyl(MAT.darkMetal,x,h+.145,z,r,r+.065,.177,12);
   cyl(MAT.metal,x,h+.322,z,r,r,rise-.44,12);
   for(let t=.45;t<rise-.18;t+=.83)cyl(MAT.darkMetal,x,h+t,z,r+.014,r+.014,.046,12);
   cyl(MAT.darkMetal,x,h+rise-.118,z,r+.021,r+.021,.072,12);
   cyl(MAT.metal,x,h+rise-.046,z,r+.065,r+.065,.046,12);
  }
  function plant(x,z,w,d){
   pad(x,z,w+.18,d+.21,1.31);
   for(const e of [-1,1]){
    const a=z+e*(d/2-.13);
    steel(dark,x-w/2,x+w/2,h+.145,h+.207,a-.058,a+.058);
   }
   worksModel('condenser-bank',x,h+.207,z,[w,1.10,d],0,false);
   const a=x-w/2-.08,b=x+w/2+.08,l=z+d/2+.39;
   for(const t of [a,b])steel(lead,t-.035,t+.035,h+.006,h+1.47,l-.04,l+.04);
   for(let k=0;k<12;k++)steel(zinc,a,b,h+.164+.109*k,h+.241+.109*k,l-.03,l+.03);
   solid({x0:a-.035,x1:b+.035,z0:l-.04,z1:l+.04},h,h+1.47);
  }
  if(id==='studio'){plant(238.55,334.08,2.05,1.18);vent(237.42,336.23,.163,1.42);}
  if(id==='books')vent(235.14,347.54,.088,.79);
  if(id==='laundry'){
   for(const x of [238.91,239.65])vent(x,365.6,.202,1.48);
   vent(234.44,370.11,.09,.87);
  }
  if(id==='deli'){plant(274.31,335.14,2.76,1.61);plant(274.31,339.40,2.12,1.41);}
  if(id==='tailor')vent(272.28,349.6,.165,.98);
  if(bakery||id==='cafe'){
   const x=bakery?238.28:274.10,z=bakery?357.62:363.21;
   pad(x,z,3.36,3.36,.145);
   worksRoofTank(x,h+.145,z);
   // Tank legs are open. Follow the existing inward rake and crossing braces.
   for(const sign of [-1,1])for(const axis of ['x','z']){
    const v=(axis==='x'?x:z)+sign*1.11;
    const r=axis==='x'?{x0:v-.13,x1:v+.13,z0:z-1.24,z1:z+1.24}:
     {x0:x-1.24,x1:x+1.24,z0:v-.13,z1:v+.13};
    solid(r,h+.145,h+2.29);
   }
   if(bakery)vent(238.035,355.26,.272,2.86);
   else{plant(274.15,368.63,2.45,1.20);vent(275.97,358.71,.193,1.94);}
  }
  // Replaceable mineral walk pads mark the route from the last stair to
  // a service position, avoiding the open well and plant foundations.
  const destination={
   studio:[238.55,332.79],books:[234.84,346.91],
   donuts:[238.035,354.19],laundry:[239.1,364.32],
   deli:[274.31,333.33],tailor:[272.28,348.78],cafe:[274.1,360.78]
  }[id];
  const start=suitePoint(c,c.uc+.61,c.v0-(id==='cafe'?1.28:id==='deli'?1.93:.83));
  const [x,z]=destination;
  const bend=c.alongX?[start.x,z]:[x,start.z];
  lot.path=[[start.x,start.z],bend,destination];
  const padSize=.64;
  for(let i=1;i<3;i++){
   const [a,b]=lot.path[i-1],[p,q]=lot.path[i];
   const count=Math.round(Math.hypot(p-a,q-b)/padSize);
   for(let k=0;k<count;k++){
    const cx=a+(p-a)*k/count,cz=b+(q-b)*k/count;
    const half=Math.min(.313,(Math.hypot(p-a,q-b)/count-.023)/2);
    box('stone',(k+i)%5===0?0xaba598:0xbcb6a8,cx-half,cx+half,h+.006,h+.015,cz-half,cz+half);
   }
  }
 }
 return {prepare,runoff,lots};
})();
