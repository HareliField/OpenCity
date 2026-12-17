/* Local port study. The supplied quay rails (z 1227,1246), lower boom
 * (37.70), ship slot and inland turnout (1221) stay fixed. In end elevation
 * the clear half-span at the head is 7.95 - .685, the load reaches 6.075.
 * Wheels hang below the .535-deep crossbeam. The service stair and pendant
 * are outboard, outside the lifting rectangle and south of the traffic lane.
 */
function freightReview(){
 if(typeof qp==='undefined'||qp.get('freight')!=='review'||typeof location==='undefined'||
    !['localhost','127.0.0.1','[::1]'].includes(location.hostname))return null;
 const T=THREE,{batch,cube,rod,up,plane,grid,random}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1024,height:512});
 const teal=0x518088,iron=0x26353b,rust=0x754738,edge=0xa0acad,gold=0xe4ab42,cream=0xe4e4db;
 const coating=(name,roughness,metalness)=>Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}),{name});
 const paints={metal:coating('Salt-weathered steel',.59,.45),glass:coating('Bridge glazing',.16,.33),
  trim:coating('Working edges',.72,.24)};
 // The bundled renderer can reuse a program requiring instanceColor
 // when a reflection swaps the order of two instanced draws. The rollers
 // use vertex colour only. Only the fittings carry per-instance tint.
 const wheelFinish=paints.trim.clone(),cornerFinish=paints.trim.clone();
 const root=new T.Group();root.name='Port of Asphalt · freight study';scene.add(root);
 const part=(name,parent=root)=>batch(parent,paints,name);
 const rail=(b,c,a,d,r)=>b.line(c,a,d,r,'trim');
 const fitting=(b,...args)=>b.add(cube,'trim',...args);
 const y=FREIGHT.y,berth=FREIGHT.z1-31,boxH=2.60,wireY=35.74;
 const mix=(a,b,u)=>a+(b-a)*u;
 function ease(t){t=clamp(t,0,1);return t*t*t*(10+t*(6*t-15));}
 const lamps=[],corners=new Map();
 let service;
 const pads={value:[]},workLight={value:new T.Vector4()};
 // Let salt pits and vertical streaks ride with each painted assembly.
 // The static bogies share geometry, so offset the field per mounting.
 paints.metal.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSteel;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvSteel=position+vec3(modelMatrix[3].x,0.,0.);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
   '#include <common>\nvarying vec3 vSteel;'+WETCODE)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float closeSteel=1.-smoothstep(5.,23.,length(vViewPosition));
    if(closeSteel>0.){
     vec2 paintUV=vec2(vSteel.x+vSteel.z,vSteel.y-.41*vSteel.z);
     float streak=vnoise(paintUV*vec2(16.,1.2));
     float grit=vnoise(paintUV*89.);
     float stain=smoothstep(.71,.91,.51*grit+.31*streak+.18*vnoise(paintUV*4.));
     diffuseColor.rgb*=mix(1.,.78+.26*streak+.14*grit,closeSteel);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.067,.033),closeSteel*stain);
     roughnessFactor+=.24*closeSteel*stain;
    }`);
 };
 // Cranes and service lamps share a feeder. One shielded work light
 // illuminates the landing, switch and wet track without a new light pass.
 function lightReceiver(mat,ground=false){
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-landing'+Number(ground);
  mat.onBeforeCompile=sh=>{
   before.call(mat,sh);
   sh.uniforms.landingLamp=workLight;
   if(!ground)sh.vertexShader=sh.vertexShader.replace('#include <common>',
    '#include <common>\nvarying vec3 vWP;').replace('#include <fog_vertex>',
    '#include <fog_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform vec4 landingLamp;'+(ground?'':'varying vec3 vWP;'))
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     vec3 toLamp=landingLamp.xyz-vWP;
     float sourceDist=dot(toLamp,toLamp);
     if(landingLamp.w>0.&&sourceDist<64.){
      vec3 ray=toLamp*inversesqrt(max(.0001,sourceDist));
      float cone=smoothstep(.47,.88,dot(ray,vec3(-.15,.81,.56)));
      vec3 L=mat3(viewMatrix)*ray;
      float incidence=max(0.,dot(normal,L));
      float glint=pow(max(0.,dot(reflect(-L,normal),normalize(vViewPosition))),32.);
      vec3 energy=landingLamp.w*cone*(1.-smoothstep(36.,64.,sourceDist))*vec3(7.,4.86,2.70)/(4.+sourceDist);
      reflectedLight.directDiffuse+=energy*incidence*diffuseColor.rgb;
      reflectedLight.directSpecular+=energy*incidence*glint*(1.-roughnessFactor);
     }`);
  };
  return mat;
 }
 // Fork just the seaward 38 m of concrete. The city's wet shader already
 // supplies rain, shelter, the shared road reflection and a single fog pass.
 function apron(concrete){
  const mat=makeWet(concrete.clone(),{tint:true}),before=mat.onBeforeCompile;
  mat.name='Quay hardstand';mat.color.multiplyScalar(.83);
  mat.customProgramCacheKey=()=>'quay-drain';
  mat.onBeforeCompile=sh=>{
   before(sh);sh.uniforms.landingPads=pads;
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform vec3 landingPads[4];')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     vec3 pad=landingPads[0];
     for(int i=1;i<4;i++)if(abs(vWP.x-landingPads[i].x)<abs(vWP.x-pad.x))pad=landingPads[i];
     vec2 localPad=vWP.xz-pad.xy;
     vec2 overhang=abs(localPad)-vec2(6.075,1.22);
     float underBox=1.-smoothstep(0.,.15,max(overhang.x,overhang.y));
     vec2 grate=abs(localPad+vec2(0.,3.285))-vec2(1.16,.215);
     float drainDist=length(max(grate,vec2(0.)));
     float alongRail=min(abs(vWP.z-1227.),abs(vWP.z-1246.));
     vec2 cuts=abs(mod(vWP.xz+vec2(2.35,2.5),vec2(5.2,4.5))-vec2(2.6,2.25));
     float joint=min(cuts.x,cuts.y);
     float fines=vnoise(vWP.xz*vec2(3.4,5.7));
     float rustLine=(1.-smoothstep(.2,.47,alongRail))*(.35+.51*fines);
     float jointWear=(1.-smoothstep(.009,.075,joint))*(.28+.43*fines);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.37,.27),rustLine)*(1.-jointWear);
     diffuseColor.rgb*=1.-.24*(1.-smoothstep(.0,.35,drainDist));`)
    .replace('float film=uWet*exposed*facingUp*uWetness;',`
     float film=uWet*exposed*facingUp*mix(uWetness,pad.z,underBox);
     pool+=.14*jointWear+.08*rustLine+.09*(1.-smoothstep(.15,2.,drainDist));
     pool-=.43*(1.-smoothstep(.0,.43,drainDist));`);
  };
  return lightReceiver(mat,true);
 }
 // The whole gantry is parked. Only the overhead crab runs along the boom.
 // Seat the supplied 220 mm rail head on a bed and add a polished wear strip.
 const crown=.046;
 function tracks(){
  const cap=lightReceiver(makeWet(new T.MeshStandardMaterial({color:0xa29f92,roughness:.46,metalness:.61})),true);
  const bed=new T.MeshStandardMaterial({color:0x604b40,roughness:.86,metalness:.28});
  for(const z of [FREIGHT.z1-25,FREIGHT.z1-6]){
   const lo=FREIGHT.x0+7,hi=FREIGHT.x1-5;
   plainBox(bed,lo,hi,y,y+.010,z-.196,z+.196,{shadow:false});
   plainBox(cap,lo,hi,y+.042,y+crown,z-.087,z+.087,{shadow:false});
  }
 }
 let foot;
 function bogie(x,z){
  // The flanges clear the head by 10 mm laterally and the bed by 6 mm.
  if(!foot){
   const b=part('Runway bogie',new T.Group());
   for(const hand of [-1,1]){
    const u=hand*1.51,h=crown+.41;
    for(const side of [-1,1]){
     const rim=[[0,.198],[.44,.198],[.44,.12],[.41,.12]];
     if(side>0)rim.reverse();
     b.turn('metal',0x554c43,u,h,0,rim.map(([r,d])=>[r,side*d]),24,[Math.PI/2,0,0]);
    }
    b.turn('trim',0x998d7a,u,h,0,[[.41,-.12],[.41,.12]],24,[Math.PI/2,0,0]);
    b.line(iron,[u,h,-.43],[u,h,.43],.14);
    for(const s of [-1,1]){
     b.metal(teal,u,.66,s*.32,.67,.74,.17);
     rail(b,0x44656b,[u,h,s*.4],[u,h,s*.48],.16);
     for(const [dx,dy] of [[0,.11],[0,-.11],[.11,0],[-.11,0]])
      fitting(b,edge,u+dx,h+dy,s*.49,.032,.032,.024);
     fitting(b,rust,u-.23,.54,s*.409,.032,.41,.012);
    }
    b.metal(iron,hand*2.47,.92,0,.34,.55,.95);
    b.metal(gold,hand*2.65,.92,0,.05,.47,.88);
   }
   b.metal(teal,0,1.19,0,4.75,.52,1.28);
   b.metal(iron,0,1.5,0,2.08,.11,1.61);
   b.metal(teal,0,1.75,0,1.64,.45,1.53);
   for(const s of [-1,1])for(let i=-4;i<=4;i++)
    fitting(b,edge,i*.48,1.18,s*.65,.067,.067,.034);
   foot=b.finish();
  }
  const base=foot.clone();base.position.set(x,y,z);root.add(base);
  freightSolid(x-2.675,x+2.675,z-.805,z+.805,y+1.975,y);
 }
 function structure(x,back,tip){
  const b=part('Maintenance landings and suspended runway');
  b.node.position.x=x;
  for(const s of [-1,1]){
   // Two continuous T tracks bolted below the boom, with end stops.
   b.metal(iron,s*2.16,37.10,(back+tip)/2,.10,.40,tip-back);
   b.metal(edge,s*2.16,36.87,(back+tip)/2,.64,.09,tip-back);
   for(const z of [back+.56,tip-.56])b.metal(gold,s*2.16,36.62,z,.76,.86,.31);
   for(let j=0;j<8;j++)fitting(b,iron,s*4.90,39.63,back+4+j*1.18,.09,1.38,.84);
   for(let j=0;j<13;j++){
    const z=back+j*6.75;
    b.metal(teal,s*2.58,41.77,z,.06,1.03,.06);
    if(j<12)rail(b,edge,[s*2.58,42.27,z],[s*2.58,42.27,z+6.75],.04);
   }
   b.metal(teal,s*2.29,41.51,(back+tip)/2,.84,.10,tip-back);
  }
  // Locked maintenance cage, independent of the cargo lane.
  const xx=-9.83;
  for(const dx of [-1.08,1.08])for(const z of [1227.84,1233.76])
   b.metal(teal,xx+dx,18.69,z,.14,37.16,.14);
  for(let i=0;i<11;i++){
   const sign=i%2?-1:1,a=1230.8-sign*2,h=y+i*3.36,u=xx-sign*.5;
   b.metal(teal,xx,h+.05,a-sign*.48,2.26,.10,1.0);
   for(let j=1;j<=16;j++)fitting(b,edge,u,h+.07+.21*j,a+sign*(j-.5)*.25,.94,.065,.26);
   for(const side of [-1,1]){
    const dx=u+side*.44;
    rail(b,teal,[dx,h,a],[dx,h+3.36,a+sign*4],.074);
    rail(b,gold,[dx,h+1.1,a],[dx,h+4.46,a+sign*4],.033);
    for(const j of [0,2,4])rail(b,teal,[dx,h+j*.84,a+sign*j],[dx,h+j*.84+1.1,a+sign*j],.028);
   }
   rail(b,edge,[xx-1,h+.95,a-sign*.91],[xx+1,h+.95,a-sign*.91],.04);
  }
  b.metal(teal,-7.8,37.13,1233.28,6.36,.16,1.04);
  for(const z of [1232.79,1233.77])rail(b,gold,[-10.8,38.13,z],[-4.85,38.13,z],.042);
  b.metal(iron,xx,1.2,1227.83,2,2.15,.06);
  for(let i=0;i<7;i++)fitting(b,edge,xx,.55+i*.21,1227.78,1.7,.038,.05);
  b.finish();
  freightSolid(x+xx-1.15,x+xx+1.15,1227.73,1233.85,37.21,y);
 }
 const rollerR=.112,rollerY=36.915+rollerR,guideR=.09,guideZ=.86-guideR;
 let roller,guide;
 function trolley(c){
  if(!roller){
   const wheel=part('Crab roller and outboard axle',new T.Group());
   // Positive local X points through the bearing to the exposed axle end.
   wheel.turn('trim',0x675d51,0,0,0,[[0,-.105],[rollerR,-.105],[rollerR,.105],[0,.105]],32,[0,0,-Math.PI/2]);
   rail(wheel,edge,[.105,0,0],[.45,0,0],.076);
   fitting(wheel,gold,.454,.034,0,.008,.074,.027);
   roller=wheel.finish().children[0].geometry;
   const pulley=part('Return sheave',new T.Group());
   pulley.turn('trim',0x535047,0,0,0,[[0,-.061],[.108,-.061],[.108,-.03],[.063,-.03],
    [.063,.03],[.108,.03],[.108,.061],[0,.061]],16,[0,0,-Math.PI/2]);
   fitting(pulley,gold,.062,.058,0,.005,.067,.021);
   guide=pulley.finish().children[0].geometry;
  }
  const b=part('Travelling crab, cab and lifting drums');
  b.metal(gold,0,36.09,0,5.78,.46,3.74);
  for(const s of [-1,1]){
   for(const j of [-1,1]){
    const z=j*1.33;
    b.metal(iron,s*2.64,36.70,z,.20,.84,.73);
    b.line(edge,[s*2.34,wireY,j*guideZ],[s*2.66,wireY,j*guideZ],.033);
    for(const d of [-.118,.118])b.metal(gold,s*2.50+d,35.77,j*guideZ,.052,.27,.24);
   }
   b.metal(iron,s*1.87,36.36,0,.61,.12,3.18);
   b.metal(teal,3.63,35.99,s*1.05,2.26,.30,.24);
   b.metal(teal,4.60,34.43,s*1.05,2.18,2.59,.08);
   b.add(cube,'glass',0x42606a,4.60,34.60,s*1.10,1.97,1.84,.046);
   b.metal(teal,4.60,34.65,s*1.13,.085,2.1,.07);
   b.add(cube,'glass',0x36535e,4.60+s*1.06,34.55,0,.058,1.93,2.06);
   for(const j of [-1,1])b.metal(cream,4.60+j*1.06,34.47,s*1.08,.098,2.46,.098);
  }
  b.metal(teal,4.60,35.74,0,2.42,.24,2.52);
  b.metal(iron,6.11,33.12,0,.81,.12,2.31);
  for(const s of [-1,1]){
   rail(b,teal,[6.43,33.14,1.08*s],[6.43,34.25,1.08*s],.044);
   rail(b,gold,[6.43,34.25,1.08*s],[5.68,34.25,1.08*s],.036);
   b.line(iron,[-1.32,35.59,s*.67],[1.32,35.59,s*.67],.355);
   for(let i=-7;i<=7;i++)b.line(edge,[i*.17,35.59,s*.67],[i*.17+.05,35.59,s*.67],.369);
  }
  for(const h of [33.65,34.25])rail(b,gold,[6.43,h,-1.08],[6.43,h,1.08],.036);
  b.metal(gold,4.60,33.26,0,2.31,.48,2.30);
  b.metal(iron,4.6,34.1,0,.73,1.24,.92);
  c.wheels=new T.InstancedMesh(roller,wheelFinish,4);
  c.wheels.name='Crab rollers';c.wheels.receiveShadow=true;
  c.guides=new T.InstancedMesh(guide,wheelFinish,4);
  c.guides.name='Fall guides';c.guides.receiveShadow=true;
  b.node.add(c.wheels,c.guides);
  return b.finish();
 }
 function spreader(){
  const b=part('Telescopic frame with four landing shoes');
  for(const s of [-1,1]){
   b.metal(gold,0,.35,s*.74,7.22,.45,.38);
   b.metal(iron,0,.31,s*.74,11.96,.29,.264);
   b.metal(gold,s*5.96,.35,0,.26,.37,2.40);
   b.metal(gold,s*2.5,.42,0,.31,.43,2.12);
   for(const j of [-1,1]){
    // Bearing plate seats directly on the casting. Neck and collar carry
    // the end beam, keeping its paint well above the landing surface.
    b.metal(iron,s*5.96,.025,j*1.11,.21,.05,.19);
    b.line(edge,[s*5.96,.05,j*1.11],[s*5.96,.13,j*1.11],.074);
    b.metal(iron,s*5.96,.15,j*1.11,.22,.05,.18);
    b.metal(iron,s*2.50,.69,j*.86,.25,.32,.24);
    rail(b,edge,[s*2.33,.76,j*.86],[s*2.67,.76,j*.86],.073);
    b.metal(gold,s*4.71,.49,j*.74,.36,.082,.29);
    rail(b,edge,[s*2.50,.81,j*.86],[s*2.50,1.01,j*.86],.061);
   }
  }
  b.metal(teal,0,.53,0,1.53,.47,1.27);
  for(const j of [-1,1]){
   for(const u of [-1,1]){
    rail(b,iron,[u*1.07,.49,j*.74],[u*1.07,1.35,j*.74],.028);
    for(let k=-1;k<=1;k++)b.metal(iron,u*6.095,.35,j*.86+k*.154,.01,.30,.073,[.56,0,0]);
   }
   rail(b,gold,[-1.07,1.35,j*.74],[1.07,1.35,j*.74],.023);
  }
  return b.finish();
 }
 function movingBox(x,z,width,h,depth){
  const r=freightSolid(x-width/2,x+width/2,z-depth/2,z+depth/2,h);
  r.moving=true;r.obb={p:new V3(),q:new T.Quaternion(),w:width,h,d:depth};return r;
 }
 function sync(r,node,dt){
  const {p,q,h,d}=r.obb;
  q.copy(node.quaternion);p.set(0,h/2,0).applyQuaternion(q).add(node.position);
  const c=Math.cos(node.rotation.x),s=Math.abs(Math.sin(node.rotation.x));
  r.y0=p.y-(h*c+d*s)/2;r.h=2*p.y-r.y0;r.z0=p.z-(d*c+h*s)/2;r.z1=2*p.z-r.z0;
  const body=STREETS_PHYS.bodies.get(r);
  if(!body||!dt)return;
  body.velocity.set(0,(p.y-body.position.y)/dt,(p.z-body.position.z)/dt);
  body.angularVelocity.set((node.rotation.x-2*Math.atan2(body.quaternion.x,body.quaternion.w))/dt,0,0);
 }
 // One enamel sheet for the four stations. The north plate faces the
 // existing C action. The other three plates identify it from the quay.
 function stationPlates(){
  const [canvas,g]=cvs(1024,512);
  g.fillStyle='#192b32';g.fillRect(0,0,1024,512);
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<4;i++){
   const x=i*256;
   g.fillStyle='#f5eed7';g.font='bold 43px Arial, sans-serif';
   g.fillText('CRANE '+(i+1),x+111,40,181);
   g.fillRect(x+17,72,222,3);
   g.font='bold 28px Arial, sans-serif';
   g.fillText('AUTO',x+64,100);g.fillText('HOLD',x+192,100);
   g.font='bold 44px Arial, sans-serif';g.fillText('CRANE',x+146,301);
   g.fillStyle='#ffc54c';g.font='bold 210px Arial, sans-serif';g.fillText(String(i+1),x+128,429);
  }
  paints.plate=new T.MeshStandardMaterial({map:ctex(canvas),roughness:.56,metalness:.09,name:'Crane plates'});
 }
 function station(c,index){
  if(!paints.plate)stationPlates();
  const u=c.x-10.1,z=1223.18,b=part('Shore pendant and guard posts '+(index+1));
  b.node.position.set(u,y,z);
  b.metal(teal,0,.49,0,.18,.92,.18);
  b.metal(iron,0,.024,0,.37,.048,.30);
  b.metal(gold,0,1.18,.04,.61,.56,.214);
  b.metal(iron,0,1.464,0,.612,.008,.29);
  b.metal(gold,0,1.474,0,.62,.012,.31);
  b.metal(iron,0,1.18,-.074,.56,.50,.018);
  const front=[256*index+1,1,254,254],rear=[front[0],257,254,254];
  b.add(plane,'plate',cream,0,1.18,-.084,.54,.48,1,front,[0,Math.PI,0]);
  b.add(plane,'plate',cream,0,1.18,.148,.54,.48,1,rear);
  freightSolid(u-.31,u+.31,z-.155,z+.155,y+1.48,y);
  for(const s of [-1,1]){
   b.add(plane,'plate',cream,s*.306,1.23,.04,.196,.213,1,rear,[0,s*Math.PI/2,0]);
   for(const j of [-1,1]){
    fitting(b,edge,s*.27,1.18+j*.239,-.086,.018,.018,.008);
    fitting(b,edge,s*.14,.057,j*.101,.033,.022,.033);
   }
   rail(b,gold,[s*.91,0,0],[s*.91,.95,0],.105);
   rail(b,iron,[s*.91,.68,0],[s*.91,.76,0],.107);
   freightSolid(u+s*.91-.11,u+s*.91+.11,z-.11,z+.11,y+.95,y).radius=.11;
  }
  // Both lenses show the same drive. The command is immediate, even
  // while the short lever is travelling and the machine coasts down.
  const pilot=part('Drive pilot',b.node);
  for(const [face,s] of [[-.084,-1],[.148,1]]){
   const lens=(batch,color,r,d)=>batch.line(color,[-.194,1.342,face],[-.194,1.342,face+s*d],r);
   lens(b,edge,.038,.004);lens(pilot,0xffffff,.028,.007);
  }
  const bulb=pilot.finish().children[0];
  bulb.castShadow=false;
  c.pilot=bulb.material=new T.MeshStandardMaterial({roughness:.21,name:'Drive pilot '+(index+1)});
  b.line(edge,[0,1.05,-.084],[0,1.05,-.107],.056);
  b.finish();
  const lever=part('Port hold selector '+(index+1));
  lever.node.position.set(u,y+1.05,z-.107);
  lever.metal(0xb92f1e,0,.083,-.012,.048,.172,.024);
  lever.line(0xef4931,[-.051,.165,-.022],[.051,.165,-.022],.022);
  lever.line(iron,[0,0,0],[0,0,-.029],.022);
  c.selector=lever.finish();c.selector.rotation.z=-.78;c.throwPhase=0;
  worksPanel(u,y,z-.34,()=>c.hold?'RESUME CRANE '+(index+1):'HOLD CRANE '+(index+1),()=>{
   c.hold=!c.hold;
   toast(c.hold?'Hoist brake applied':!cityPowerAt(c.x,berth)?'Feeder off':c.blocked?'Landing occupied':'Hoist released',1300);
  },1.55);
 }
 function transferBox(index){
  const b=part('Corrugated transfer box '+(index+1)),color=FREIGHT_PALETTE[index+1];
  const wear=random(947+index),paint=new T.Color(color);
  const scuff=()=>paint.setHex(color).multiplyScalar(.71+.22*wear()).getHex();
  b.metal(color,0,1.30,0,11.70,2.42,2.3);
  for(const s of [-1,1]){
   // One folded sheet per side. Splayed folds turn into the top and
   // bottom rails. Only the corner feet touch the pavement.
   const sheet=grid(48*4,1,(u,v,i)=>{
    const phase=i%4,t=Math.floor(i/4)+[0,.18,.59,.77][phase];
    return [s*(t/48-.5)*11.70,.185+2.23*v,s*(phase===1||phase===2?1.212:1.157)];
   });
   b.add(sheet,'metal',color,0,0,0);
   b.metal(color,s*5.938,1.30,0,.19,2.42,2.008);
   for(let i=-4;i<=4;i++)b.metal(color,s*(s>0?6.033:6.046),1.30,i*.217,s>0?.013:.036,2.21,.126);
   for(const j of [-1,1]){
    b.metal(scuff(),0,1.30+j*1.18,s*1.147,11.69,.165,.142);
    b.metal(scuff(),s*5.96,1.30+j*1.18,0,.212,.16,2);
    const u=s*5.96,v=j*1.11;
    b.metal(color,u,1.30,v,.224,2.24,.216);
    for(const h of [.09,2.51]){
     // Cast lips enclose recessed side and end pockets.
     fitting(b,iron,u,h,v,.165,.084,.156);
     for(const k of [-1,1]){
      fitting(b,scuff(),u,h+k*.066,v,.23,.048,.22);
      fitting(b,scuff(),u+k*.085,h,v+k*.078,.06,.084,.064);
      fitting(b,scuff(),u-k*.085,h,v+k*.078,.06,.084,.064);
     }
    }
    const r=j*(.60+s*.29);
    rail(b,edge,[6.051,.17,r],[6.051,2.43,r],.019);
    for(const h of [.24,1.08,2.36])fitting(b,iron,6.045,h,r,.059,.068,.093);
   }
  }
  return b.finish();
 }
 // The 54 mm fall projects below one pixel on a distant approach. Limit
 // the transverse correction to 45%, with both pivots and fog unchanged.
 const rope=new T.MeshStandardMaterial({color:lin(0x403c34),metalness:.39,roughness:.54});
 const pixelHeight={value:900},size=new T.Vector2();
 rope.onBeforeCompile=sh=>{
  sh.uniforms.fallHeight=pixelHeight;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float fallHeight;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 centerClip=projectionMatrix*(modelViewMatrix*(instanceMatrix*vec4(0.,position.y,0.,1.)));
    transformed.xz*=clamp(1.84*centerClip.w/(.054*projectionMatrix[1][1]*fallHeight),1.,1.45);`);
 };
 function crane(x,ship,index,boom,back,tip){
  structure(x,back,tip);
  const cables=new T.InstancedMesh(rod,rope,4),locks=new T.InstancedMesh(cube,MAT.darkMetal,4);
  cables.onBeforeRender=renderer=>{
   pixelHeight.value=renderer.getRenderTarget()?.height||renderer.getDrawingBufferSize(size).y;
  };
  cables.name='Hoist falls';locks.name='Rotating lock heads';locks.frustumCulled=cables.frustumCulled=false;
  const frame=spreader();frame.add(locks);root.add(cables);
  const c={x,shipZ:ship.z,landZ:berth,boom,frame,cables,locks,load:transferBox(index),
   solid:movingBox(x,ship.z,12.15,boxH,2.44),shoe:movingBox(x,ship.z,12.20,.64,2.4),
   clock:index*23,rate:1,offset:0,speed:0,hold:false,blocked:false};
  c.trolley=trolley(c);
  c.pad=new V3(x,berth,0);pads.value.push(c.pad);
  FREIGHT.cranes.push(c);
  station(c,index);
 }
 // 14 s lift, 16 s transfer, 14 s landing. Unload, clear the box by
 // 4 m, then come back down empty before taking the same box back.
 // Inertia uses a forced small-angle pendulum in the direction of travel.
 // Damping includes the operator's sway control. The brake needs 1.6 s
 // at full travel. This is a kinematic hoist, not a cable stress solver.
 function course(c){
  const back=c.clock>=56,t=c.clock%56;
  const end=back?FREIGHT_SHIP_DECK:y,start=back?y:FREIGHT_SHIP_DECK;
  c.z=mix(back?berth:c.shipZ,back?c.shipZ:berth,ease((t-14)/16));
  c.bottom=mix(mix(start,26.2,ease(t/14)),end,ease((t-30)/14));
  c.lock=1-ease((t-44)/1.5)+ease((t-54.5)/1.5);
  c.gap=4*(ease((t-45.5)/4)-ease((t-50.5)/4));
  c.landed=t>=44||t===0;
  c.phase=t<14?'lift':t<30?'travel':t<44?'lower':t<45.5?'release':t<50?'clear':t<54.5?'return':'lock';
 }
 function occupied(c){
  if(c.z>berth+2||c.bottom>10)return false;
  const p=typeof player!=='undefined'&&player?.pos;
  if(p&&Math.abs(p.x-c.x)<6.95&&Math.abs(p.z-berth)<2.42&&p.y<c.bottom+3.5)return true;
  if(typeof PH==='undefined'||!PH.w)return false;
  for(const b of PH.w.bodies){
   if(b.mass<=0||!b.collisionResponse)continue;
   const r=b.boundingRadius+1;
   if(Math.abs(b.position.x-c.x)>6.1+r||Math.abs(b.position.z-berth)>1.22+r)continue;
   b.updateAABB();
   const {lowerBound:a,upperBound:d}=b.aabb;
   if(a.x<c.x+6.6&&d.x>c.x-6.6&&a.z<berth+2.15&&d.z>berth-2.15&&a.y<c.bottom+3.45)return true;
  }
  return false;
 }
 function advance(c,h,wind){
  const target=!c.power||c.hold||c.blocked?0:1,last=c.rate;
  c.rate+=clamp(target-c.rate,-h/1.6,h/2.2);
  const old=c.z;
  c.clock=(c.clock+(last+c.rate)*h*.5)%112;course(c);
  const velocity=(c.z-old)/h,a=(velocity-(c.velocity??velocity))/h;
  c.velocity=velocity;
  const clearance=c.gap||c.bottom-(c.z>berth+20?FREIGHT_SHIP_DECK:y);
  const length=wireY-(c.bottom+boxH+c.gap+.76),omega=Math.sqrt(9.81/length);
  const loaded=!c.landed,mass=loaded?25000:7500,area=loaded?29:5;
  const breeze=clamp(wind,-18,18)-velocity;
  const force=.62*area*breeze*Math.abs(breeze);
  const acc=force/mass-.48*a-omega*omega*c.offset-1.48*omega*c.speed;
  c.speed+=acc*h;c.offset+=c.speed*h;
  // Slow guide mode at either landing. The two shoe faces align before
  // contact, even in gusts. Offset here is the damped travel residual.
  const max=.66*ease(clearance/2.8);
  if(Math.abs(c.offset)>=max){c.offset=clamp(c.offset,-max,max);c.speed=0;}
  c.pitch=-.21*Math.atan(c.offset/length);
 }
 const a=new V3(),d=new V3(),v=new V3(),q=new T.Quaternion(),m=new T.Matrix4(),scale=new V3(),aMirror=new V3(-1,1,-1);
 function pose(c,dt){
  // Advance from the current angle on reversal. A brief loss of power
  // stops the motor but cannot move the mechanical selector.
  if(c.throwPhase!==Number(c.hold)){
   c.throwPhase=clamp(c.throwPhase+(c.hold?1:-1)*dt/.24,0,1);
   c.selector.rotation.z=mix(-.78,.78,ease(c.throwPhase));
  }
  const signal=!c.power?0:c.rate===0?0xf54122:c.hold||c.blocked?0xffa116:0x32d999;
  if(c.signal!==signal){
   c.signal=signal;c.pilot.color.setHex(signal||0x293735).convertSRGBToLinear();
   c.pilot.emissive.copy(c.pilot.color).multiplyScalar(signal?1.3:0);
  }
  c.trolley.position.set(c.x,0,c.z);
  // Exact signed travel, including deceleration and reversal. Flip the
  // outboard axle on the west rail without reversing its world rotation.
  const roll=(c.z-berth)/rollerR;
  if(roll!==c.roll){
   c.roll=roll;
   let id=0;
   for(const s of [-1,1])for(const j of [-1,1]){
    m.makeRotationX(roll);
    if(s<0)m.scale(aMirror);
    c.wheels.setMatrixAt(id++,m.setPosition(s*2.355,rollerY,j*1.33));
   }
   c.wheels.instanceMatrix.needsUpdate=true;
  }
  const pitch=c.pitch||0,offset=c.offset;
  c.load.rotation.x=c.gap?0:pitch;
  c.load.position.set(c.x,c.bottom,c.z+(c.gap?0:offset));
  c.frame.rotation.x=pitch;
  c.frame.position.set(c.x,c.bottom+boxH*Math.cos(pitch)+c.gap,c.z+offset+boxH*Math.sin(pitch));
  sync(c.solid,c.load,dt);sync(c.shoe,c.frame,dt);
  let i=0;
  for(const x of [-1,1])for(const z of [-1,1]){
   a.set(x*2.50,.76,z*.86).applyQuaternion(c.frame.quaternion).add(c.frame.position);
   d.set(c.x+x*2.50,wireY,c.z+z*.86);
   v.subVectors(d,a);scale.set(.027,v.length(),.027);
   m.makeRotationX(z*scale.y/guideR);
   if(x<0)m.scale(aMirror);
   c.guides.setMatrixAt(i,m.setPosition(x*2.5,wireY,z*guideZ));
   q.setFromUnitVectors(up,v.normalize());
   c.cables.setMatrixAt(i,m.compose(a.lerp(d,.5),q,scale));
   q.setFromAxisAngle(up,c.lock*Math.PI/2);
   c.locks.setMatrixAt(i++,m.compose(a.set(x*5.96,.09,z*1.11),q,scale.set(.16,.047,.07)));
  }
  c.guides.instanceMatrix.needsUpdate=c.cables.instanceMatrix.needsUpdate=c.locks.instanceMatrix.needsUpdate=true;
 }
 function update(elapsed){
  const dt=Number.isFinite(elapsed)?clamp(elapsed,0,.1):0,steps=Math.ceil(dt*120);
  const wind=Number.isFinite(weather.windZ)?weather.windZ:0;
  for(const c of FREIGHT.cranes){
   c.power=cityPowerAt(c.x,berth);course(c);
   c.blocked=occupied(c);
   for(let i=0;i<steps;i++)advance(c,dt/steps,wind);
   pose(c,dt);
   // A box landing on rain-darkened concrete cannot instantly dry it.
   // Once lifted, the sheltered print catches up gradually with the slab.
   const water=clamp(weather.wetness??weather.rain,0,1);
   const clear=Math.abs(c.z-berth)>2||c.bottom>y+.15;
   if(clear){
    c.pad.z=c.padReady?mix(c.pad.z,water,1-Math.exp(-dt*.32)):water;
   }
   c.pad.z=Math.min(c.pad.z,water);c.padReady=true;
  }
  const level=clamp(weather.lamps||0,0,1),rain=clamp(weather.rain||0,0,1);
  for(const l of lamps){
   const on=cityPowerAt(l.x,l.z)?level:0;
   l.head.emissiveIntensity=2.5*on;
   l.pool.opacity=on*(.23+rain*.1);
   l.pool.visible=on>.001;
  }
  if(service)workLight.value.w=service.head.emissiveIntensity/2.5;
 }
 // The ground-tier leaves keep their shared Access hinges, locks, collision
 // and opening action. Only the fixed jambs and corner castings belong here.
 function stack(x,z,levels,seed){
  const key=Math.floor(x/64)+':'+Math.floor(z/64);
  if(!corners.has(key))corners.set(key,[]);
  const list=corners.get(key);
  for(let i=0;i<levels;i++)for(const hand of [-1,1]){
   list.push([x+(hand===1?12.16:0),y+i*2.60,z+1.22,hand,seed+i]);
  }
 }
 function fitCorners(){
  const b=part('Stack shoes and pivot straps',new T.Group());
  for(const s of [-1,1]){
   for(const h of [.063,2.537]){
    fitting(b,0x857565,-.082,h,s*1.15,.18,.126,.161);
    fitting(b,iron,.012,h,s*1.151,.011,.055,.088);
    fitting(b,iron,-.083,h,s*1.234,.10,.047,.008);
    fitting(b,rust,-.173,h,s*1.221,.061,.103,.009);
   }
   for(const h of [.36,1.35,2.26]){
    fitting(b,edge,-.057,h,s*1.17,.095,.079,.11);
    rail(b,iron,[-.057,h-.068,s*1.123],[-.057,h+.068,s*1.123],.022);
   }
   fitting(b,rust,.004,.23,s*1.19,.012,.224,.025);
  }
  const geometry=b.finish().children[0].geometry;
  for(const rows of corners.values()){
   const mesh=new T.InstancedMesh(geometry,cornerFinish,rows.length),bounds=new T.Box3();
   mesh.name='Corner castings and hinge pins';mesh.receiveShadow=true;
   rows.forEach(([x,h,z,hand,seed],i)=>{
    m.makeRotationY(hand===1?0:Math.PI);m.setPosition(x,h,z);mesh.setMatrixAt(i,m);
    mesh.setColorAt(i,new T.Color().setScalar(.62+(seed%5)*.13));
    bounds.expandByPoint(a.set(x,h,z));bounds.expandByPoint(a.set(x,h+2.6,z));
    if(seed%7===2){
     const u=x-.045*hand;
     const g=plainBox(MAT.metal,u-.034,u+.034,h+1.54,h+1.92,z-1.226,z-1.213,{shadow:false});
     g.userData.nearDetail=true;
    }
   });
   bounds.expandByScalar(1.25);globalThis.CityView?.screen(mesh,bounds,3);root.add(mesh);
  }
  corners.clear();
 }
 function ship({x,z,length,beam},aft,w,deck){
  const b=part('Bridge, launch davits and mooring bitts');
  const tint=random(Math.round(x+length*100));
  const pane=()=>[0x415864,0x394f5b,0x486069,0x435c5b][Math.floor(4*tint())];
  b.node.position.set(aft,deck,z);
  for(const side of [-1,1]){
   for(let level=0;level<4;level++){
    const h=level*2.62;
    for(let i=-3;i<=3;i++){
     const u=i*1.50;
     fitting(b,edge,u,h+1.65,side*(w+.031),1.04,.85,.079);
     b.add(cube,'glass',pane(),u,h+1.65,side*(w+.084),.90,.70,.048);
     fitting(b,cream,u,h+2.10,side*(w+.132),1.11,.071,.29);
    }
    // The ends step inward at every landing. Leave a solid bay for
    // the stair return and stop the accommodation row below the sill.
    const end=side>0?7.7-level*.20:-7.85+level*.22;
    fitting(b,edge,end+side*.048,h+2.55,0,.111,.069,w*1.99);
    for(let i=-2;i<=2;i++){
     if(i===(side>0?-2:1)&&level<2)continue;
     const v=i*w*.36;
     fitting(b,edge,end+side*.041,h+1.63,v,.098,.95,.78);
     b.add(cube,'glass',pane(),end+side*.091,h+1.63,v,.032,.78,.62);
     fitting(b,cream,end+side*.114,h+2.12,v,.26,.069,.94);
    }
    if(side<0||level!==2){
    b.metal(cream,0,h+.029,side*(w+.45),14.43,.13,1.03);
    for(let i=-4;i<=4;i++)rail(b,edge,[i*1.75,h,side*(w+.90)],[i*1.75,h+1.08,side*(w+.90)],.034);
    for(const a of [.55,1.07])rail(b,cream,[-7,h+a,side*(w+.90)],[7,h+a,side*(w+.90)],.032);
    }
    // Outboard access on the stair side and weather-tight service doors.
    fitting(b,edge,-6.03,h+1.13,side*(w+.03),1.13,2.12,.09);
    fitting(b,cream,-6.03,h+1.13,side*(w+.091),.94,1.96,.06);
    fitting(b,iron,-5.71,h+1.04,side*(w+.13),.22,.05,.05);
    for(let i=0;i<6;i++)fitting(b,edge,5.96,h+1.04+i*.15,side*(w+.067),1.1,.089,.136);
    if(side<0){
     b.metal(cream,-5.96,h+.029,-w-1.46,1.05,.13,.86);
     b.metal(cream,-1.64,h+2.65,-w-1.46,1.06,.13,.86);
     for(let i=0;i<13;i++)fitting(b,edge,-5.36+i*.26,h+.2*(i+1),-w-1.46,.27,.052,.82);
     for(const u of [-1.09,-1.84]){
      rail(b,cream,[-5.50,h,-w+u],[-2.11,h+2.62,-w+u],.089);
      rail(b,cream,[-5.50,h+1,-w+u],[-2.11,h+3.62,-w+u],.042);
      for(const k of [0,.5,1])rail(b,edge,[-5.50+k*3.39,h+k*2.62,-w+u],[-5.50+k*3.39,h+k*2.62+1,-w+u],.034);
     }
    }
   }
   const nose=side===1?8.3:-7.8;
   fitting(b,cream,nose+side*.23,13.20,0,.50,.14,2*w+2.35);
   fitting(b,iron,nose+side*.17,13.093,0,.36,.077,2*w+2.09);
   fitting(b,edge,nose+side*.136,11.67,0,.31,.10,2*w+2.10);
   for(let j=-6;j<=6;j++){
    const v=j*w/6;
    b.add(cube,'glass',pane(),nose+side*.047,12.38,v,.092,1.35,w/6-.109);
    if(j<6)fitting(b,cream,nose+side*.086,12.38,v+w/12,.18,1.36,.104);
    if(Math.abs(j)>4)fitting(b,edge,nose+side*.076,12.79,v,.17,.056,w/6-.105);
   }
   fitting(b,cream,.24,13.20,side*(w+1.29),16.14,.14,.48);
   fitting(b,edge,.24,11.67,side*(w+1.18),16.12,.10,.28);
   for(let i=-5;i<=5;i++){
    b.add(cube,'glass',pane(),i*1.34,12.38,side*(w+1.11),1.22,1.35,.10);
    if(i<5)fitting(b,cream,i*1.34+.67,12.38,side*(w+1.15),.116,1.36,.185);
   }
   b.metal(cream,0,10.46,side*(w+1.08),16.2,.14,1.68);
   for(let i=-5;i<=5;i++)rail(b,edge,[i*1.53,10.46,side*(w+1.82)],[i*1.53,11.5,side*(w+1.82)],.036);
   rail(b,cream,[-7.65,11.5,side*(w+1.82)],[7.65,11.5,side*(w+1.82)],.043);
   for(let j=0;j<5;j++)fitting(b,iron,-5.35,14.31+j*.34,side*2.39,3.4,.18,.19);
   const arm=1.7+side*2.63;
   b.metal(teal,arm,6.66,w+.29,.21,2.81,.31);
   b.metal(teal,arm,7.98,w+.89,.25,.23,1.64);
   rail(b,iron,[arm,7.96,w+1.36],[arm,5.91,w+1.36],.047);
  }
  for(const u of [x-length*.438,x+length*.398]){
   const px=u-aft,pz=-beam*.315;
   b.metal(iron,px,.14,pz,3.04,.27,1.46);
   for(const j of [-1,1]){
    b.line(iron,[px+j*.81,.26,pz],[px+j*.81,1.05,pz],.24);
    b.line(gold,[px+j*.81,.99,pz],[px+j*.81,1.09,pz],.32);
   }
   const post=FREIGHT.x0+6+18*Math.round((u-FREIGHT.x0-6)/18);
   const start=new V3(u+.81,deck+.87,z+pz),end=new V3(post,y+.37,FREIGHT.z1-1.32);
   const fairlead=beam*(u<x?.475:.392);
   const guide=new V3(u,deck+.86,z-fairlead);
   b.metal(edge,px,.42,-fairlead,.68,.84,.54);
   addGeo(MAT.wood,new T.TubeGeometry(new T.LineCurve3(start,guide),1,.072,7,false),false);
   const sag=guide.clone().lerp(end,.5);sag.y-=.74;
   addGeo(MAT.wood,new T.TubeGeometry(new T.QuadraticBezierCurve3(guide,sag,end),12,.072,7,false),false);
  }
  b.finish();
 }
 // Per-feeder additive pools have no shadow map or extra dynamic light.
 // The same material drives all fixtures on a given city service sector.
 let beamMap;
 function feeder(x,z){
  if(!beamMap){
   const pixels=new Uint8Array(64*64*4);
   for(let i=0;i<4096;i++){
    const u=(i%64-31.5)/31.5,v=(Math.floor(i/64)-31.5)/31.5;
    pixels.set([255,255,255,255*Math.max(0,1-u*u-v*v)**2],4*i);
   }
   beamMap=new T.DataTexture(pixels,64,64);beamMap.magFilter=T.LinearFilter;beamMap.needsUpdate=true;
  }
  let l=lamps.find(l=>serviceSector(l.x,l.z)===serviceSector(x,z));
  if(!l){
   const head=new T.MeshStandardMaterial({color:0xabb3aa,emissive:0xffce89,roughness:.29});
   const pool=new T.MeshBasicMaterial({map:beamMap,color:0xffcc88,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
   lamps.push(l={head,pool,x,z});
  }
  return l;
 }
 function lamp(x,z){
  const l=feeder(x,z);
  for(const side of [-1,1]){
   const u=x+side*1.24;
   plainBox(MAT.darkMetal,u-.46,u+.46,13.99,14.27,z-.43,z+.43);
   plainBox(l.head,u-.39,u+.39,13.94,14.01,z-.39,z+.39,{shadow:false});
   for(const j of [-1,0,1])plainBox(MAT.metal,u-.45,u+.45,14.22,14.46,z+j*.33-.025,z+j*.33+.025,{shadow:false});
  }
  topQuad(l.pool,x-10,x+10,y+.022,z-9,z+9,20,null,false);
 }
 function servicePost(c){
  const x=c.x-10.91,z=1227.84;
  service=feeder(x,z);
  const b=part('Crane 3 · stair work light and loading slip');
  b.node.position.set(x,0,z);
  b.metal(teal,.11,2.42,-.087,.43,2.32,.044);
  for(const h of [1.25,2.33,3.48]){
   fitting(b,iron,0,h,.007,.175,.067,.187);
   for(const u of [-.072,.29])fitting(b,edge,u,h,-.114,.025,.025,.016);
  }
  rail(b,edge,[-.058,1.21,-.126],[-.058,3.12,-.126],.015);
  rail(b,edge,[-.058,3.12,-.126],[.112,3.22,-.126],.015);
  rail(b,edge,[.112,3.22,-.126],[.112,3.41,-.126],.015);
  for(const h of [1.43,2.06,3.07])fitting(b,iron,-.058,h,-.128,.081,.034,.041);
  // Sloping hood, back box, ribbed guard and sealed diffuser.
  b.metal(teal,.11,3.55,-.304,.54,.033,.43,[-.16,0,0]);
  b.metal(iron,.11,3.43,-.20,.38,.185,.20);
  const lens=new T.Mesh(new T.SphereGeometry(1,14,8),service.head);
  lens.name='Landing diffuser';lens.scale.set(.178,.104,.114);
  lens.position.set(.11,3.41,-.30);b.node.add(lens);
  workLight.value.set(x+.11,3.41,z-.30,0);
  for(const u of [-.10,0,.10]){
   const r=u?.107:.127;
   for(let i=0;i<6;i++){
    const p=k=>[.11+u,3.41+r*Math.cos(k*Math.PI/6),-.30-r*Math.sin(k*Math.PI/6)];
    rail(b,iron,p(i),p(i+1),.007);
   }
   rail(b,iron,[.11+u,3.41-r,-.30],[.11+u,3.41-r,-.107],.007);
   rail(b,iron,[.11+u,3.41-r,-.107],[.11+u,3.41,-.107],.007);
  }
  fitting(b,edge,.145,1.63,-.123,.285,.388,.03);
  fitting(b,iron,.145,1.63,-.139,.246,.341,.004);
  const [paper,g]=cvs(192,320);
  g.fillStyle='#d8cbb1';g.fillRect(0,0,192,320);
  g.fillStyle='#22323a';g.fillRect(0,0,192,63);
  g.font='bold 34px Arial, sans-serif';g.fillStyle='#f1eadc';g.fillText('CRANE 3',17,42);
  g.font='bold 20px Arial, sans-serif';g.fillStyle='#504939';g.fillText('LOAD CHECK',22,116);
  for(let i=0;i<=6;i++)g.fillRect(16,132+i*26,160,2);
  for(const u of [16,43,140,175])g.fillRect(u,132,2,156);
  g.fillStyle='#2a4358';g.font='bold 28px Arial, sans-serif';g.fillText('✓',146,156);
  paints.slip=lightReceiver(new T.MeshStandardMaterial({map:ctex(paper),roughness:.73,name:'Loading slip'}));
  b.add(plane,'slip',cream,.145,1.63,-.142,.199,.26,1,[0,104,1024,408],[0,Math.PI,0]);
  b.add(plane,'slip',cream,.145,1.95,-.11,.31,.097,1,[0,0,1024,98],[0,Math.PI,0]);
  fitting(b,edge,.145,1.82,-.147,.301,.014,.09);
  fitting(b,0xa97939,.145,1.765,-.153,.046,.072,.022);
  for(const u of [.022,.268])for(const h of [1.46,1.79])fitting(b,rust,u,h,-.143,.013,.013,.014);
  b.finish();
 }
 function finish(white,yellow){
  servicePost(FREIGHT.cranes[2]);
  for(const mat of [paints.metal,paints.trim,paints.plate])lightReceiver(mat);
  tracks();fitCorners();makeWet(white);makeWet(yellow);
  const seam=new T.MeshStandardMaterial({color:0x47494a,roughness:.88});
  for(const c of FREIGHT.cranes){
   // Mark only the real set-down rectangle. Put the gully on its downhill
   // edge, clear of the turning vehicles and outside the load's footprint.
   const x=c.x,z=berth;
   for(const s of [-1,1]){
    for(const j of [-1,1]){
     const edge=x+s*6.54;
     topQuad(yellow,edge-.07,edge+.07,y+.009,z+j*1.25-.55,z+j*1.25+.55,1);
     topQuad(yellow,edge-s*.87-1,edge-s*.87+1,y+.009,z+j*1.75-.07,z+j*1.75+.07,1);
     topQuad(seam,x+s*5.90-.21,x+s*5.90+.21,y+.003,z+j*1.14-.19,z+j*1.14+.19,1);
    }
    topQuad(seam,x+s*7.61,x+s*7.61+.031,y+.002,1214,1250,2);
   }
   topQuad(seam,x-1.16,x+1.16,y+.004,z-3.5,z-3.07,1);
   for(let i=-10;i<=10;i++)topQuad(MAT.metal,x+i*.108-.019,x+i*.108+.019,y+.006,z-3.49,z-3.08,1);
  }
  // Parallel tyre traces through the two signed approaches into aisle 1206.
  for(const gate of FREIGHT.gates)for(const s of [-1,1])for(const off of [-.95,.95]){
   const arc=new T.RingGeometry(14+off-.145,14+off+.145,28,1,0,Math.PI/2);
   arc.rotateX(-Math.PI/2);arc.rotateY(s===1?Math.PI:-Math.PI/2);
   arc.translate(gate.x+14*s,y+.003,1192);addGeo(seam,arc,false);
  }
  // Screen stationary detail through the city distance and shadow budgets.
  root.updateMatrixWorld(true);
  for(const node of root.children){
   if(FREIGHT.cranes.some(c=>[c.trolley,c.frame,c.load,c.cables].includes(node))||node.isInstancedMesh)continue;
   const bounds=new T.Box3().setFromObject(node);
   node.traverse(o=>{if(o.isMesh)globalThis.CityView?.screen(o,bounds,o.material===paints.slip?3:1);});
  }
 }
 return {crane,ship,stack,finish,update,bogie,lamp,lamps,root,apron};
}
