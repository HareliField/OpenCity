/* Lantern Lane, the two short residential runs on either side of Union.
 * A surveyed 1:1 walking street with two-storey houses, private entrances,
 * service drainage and shared public verges. +X east, +Z south, metres.
 * Each facade is built from the same nominal doorway but varied in plan.
 */
globalThis.LanternLane=(()=>{
 if(!globalThis.CompactCity||globalThis.location&&
    new URLSearchParams(location.search).get('arrival')==='verve')return null;
 const T=THREE,H=Math.PI/2,P=Math.PI,ground=.15;
 const lots=[{x0:140,x1:180,i:2},{x0:204,x1:244,i:3}];
 const center=x=>288+1.05*Math.sin((x-232)*.088)+.29*Math.sin((x-204)*.177+1);
 const lane={center,lots,ground},homes=[],attachments=[],levels=[],lamps=[];
 const unit=[0,0,1,1],tools=ShopGeometry.create({blank:unit,stone:unit,width:1,height:1});
 const {batch,random,grid}=tools;
 const black=0x24272a, iron=0x343b3c,cream=0xeae2cf,stain=0x675444,ivory=0xf9f0d8,
       zinc=0x7a8584,brass=0xb29663;
 const wallTones=[0xd1c5ad,0xbbc2bb,0xe6d6c0,0xa99f92,0xe9ded4,0x84918c],
       woodTones=[0x6d4935,0x895b3c,0x46352f,0x795d45,0x655044],
       roofs=[0x4b5153,0x3c4146,0x5a6469,0x4d4c4d,0x63534d];
 let materials,asphalt,ready=false,powerClock=0;

 function look(){
  const m=(name,rough,metal=0,opts={})=>{
   const a=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal,...opts});a.name=name;return a
  };
  function finish(key,name,rough,metal=0){
   const a=pbr(key,1,{rough,metal,ns:.56,env:.56});a.vertexColors=true;a.name=name;return a
  }
  const texture=(seed)=>{
   const [c,g]=cvs(512,256),r=random(seed);
   // Ribbed curtains, lapped seams, backing silhouettes and an irregular hem.
   g.fillStyle='#75654e';g.fillRect(0,0,c.width,c.height);
   const haze=g.createLinearGradient(0,0,0,256);
   for(const [p,k]of [[0,'#c4b494'],[.23,'#fdf5d6'],[.8,'#f2e4c0'],[1,'#8d785f']])haze.addColorStop(p,k);
   g.fillStyle=haze;g.fillRect(0,0,512,256);
   for(let u=0;u<512;u++){
    const shade=.13+.084*Math.sin(u*.161)+.068*Math.cos(u*.323)+.04*r();
    g.fillStyle='rgba(43,29,22,'+shade+')';g.fillRect(u,0,1,256);
   }
   for(let n=0;n<4;n++)for(let i=0;i<28;i++){
    const x=74+n*112,y=180+r()*40;
    g.fillStyle='rgba(55,50,39,.12)';g.beginPath();g.ellipse(x+r()*65-32,y,8+r()*12,4+r()*2,r()*3,0,P*2);g.fill()
   }
   const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t
  };
  const fabric=texture(9241),warm=m('Behind the reed blinds',.82,0,{map:fabric,emissiveMap:fabric,emissive:0xffbd76,emissiveIntensity:.25});
  const opal=m('Porch lanterns',.5,0,{emissive:0xffb36a,emissiveIntensity:.4});
  const walls=finish('plaster','Limewash · weathered edges',.92);
  const wood=finish('planks','Sawn and oiled cedar',.82);
  const slate=finish('roof_clay','Overlapping ceramic courses',.66);
  const stone=finish('concrete','Weathered cement block',.92);
  // Protect most of the wall behind the eave. Wet stains track the foot of
  // the facade and the periodic downpipe streaks at the boundary.
  for(const mat of [walls,stone]){
   mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLaneWall;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLaneWall=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLaneWall;'+WETCODE)
     .replace('#include <map_fragment>',`#include <map_fragment>
      float along=vLaneWall.x+vLaneWall.z*.97;
      float streak=fbm2(vec2(along*7.1,vLaneWall.y*.4))*.48+fbm2(vec2(along*1.6,vLaneWall.y*.81))*.52;
      float baseSoil=1.-smoothstep(.14,.69,vLaneWall.y+.39*(streak-.5));
      float mineral=.06+.12*streak+.15*smoothstep(.51,.79,streak);
      diffuseColor.rgb*=mix(vec3(1.-mineral),vec3(.47,.52,.37),baseSoil*(.33+.46*streak));
     `)
   };mat.customProgramCacheKey=()=>'lantern-stucco-v2';
  }
  const road=makeWet(pbr('street-asphalt',1,{rough:.91,ns:.51,rmap:true,color:0x898788,env:.38}),{road:true,tint:true});
  const old=road.onBeforeCompile;
  road.onBeforeCompile=sh=>{
   old.call(road,sh);
   // This is a bowed 4.2 m lane inside a parcel. The main grid's
   // 16 m gutter and wheel tracks fall elsewhere. Keep the water line
   // in lane coordinates, in particular on the shoulder by the grates.
   sh.fragmentShader=sh.fragmentShader.replace('float waterLevel=.828-.39*uWetness;',`
    vec2 pavement=vWP.xz;
    float centre=288.+1.05*sin((pavement.x-232.)*.088)+.29*sin((pavement.x-204.)*.177+1.);
    float sideways=pavement.y-centre,offset=abs(sideways);
    vec2 paving=vec2(pavement.x,sideways);
    float tyre=1.-smoothstep(.09,.29,abs(offset-.741));
    float grit=vnoise(paving*vec2(12.1,17.3))-.5;
    float highSpots=fbm2(paving*vec2(.69,1.98)+4.3);
    float compaction=.59*fbm2(paving*vec2(.27,.62)+23.5)+.41*highSpots;
    float channel=smoothstep(1.41,2.1,offset);
    float drainX=mod(pavement.x-140.,64.);
    float grate=abs(mod(drainX+(sideways>0.?-.4-3.2:-.4)+4.4,8.8)-4.4);
    float outlet=1.-smoothstep(.05,.9,grate);
    retention=mix(.43,.91,channel);
    basin=.167+.82*compaction+.078*tyre-.047*(1.-smoothstep(.16,.51,offset));
    basin+=channel*(.059-.206*outlet)+grit*.053+.076*(aggregateRidges-.5);
    float waterLevel=.929-.389*uWetness;
    diffuseColor.rgb*=1.-.147*tyre-.11*channel;
    diffuseColor.rgb*=.91+.22*highSpots+.166*grit;
   `).replace('pud*.90','pud*(.70+.23*big)')
      .replace('dist.y+=(aggregateRidges-.5)*.006*pud;',
       'dist.y+=(aggregateRidges-.5)*.012*pud+(grain-.5)*.0026;');
  };
  road.name='Lane wearing course';road.customProgramCacheKey=()=>'lantern-asphalt-v4';
  asphalt=road;
  return {metal:m('Fasteners, fittings and cut edges',.61,.26),wood,wall:walls,stone,roof:slate,
   rubber:m('Ironwork',.88),warm,opal,
   glass:m('Clear street windows',.18,.09,{transparent:true,opacity:.24,depthWrite:false,envMapIntensity:1.08,side:T.DoubleSide}),
   enamel:m('Enamel and painted timber',.69,.07),
   dark:m('Rooms behind screens',.94),fine:m('Handrail and window trim',.57,.33)}
 }
 function kit(group,name,range=1){
  const b=batch(group,materials,name,range);
  const add=(type,color,x,y,z,w,h,d,rot)=>b.add(tools.cube,type,color,x,y,z,w,h,d,[0,0,Math.max(.1,w*.83),Math.max(.1,h*.67)],rot);
  return {...b,p:add,w:(...a)=>add('wall',...a),timber:(...a)=>add('wood',...a),
   trim:(...a)=>add('fine',...a),cement:(...a)=>add('stone',...a)};
 }
 function watch(obj,range){
  const box=new T.Box3().setFromObject(obj);
  levels.push({obj,box,range});return obj;
 }
 function tag(b,x,y,z,w,h,d,ry=0){
  const ct=Math.abs(Math.cos(ry)),sn=Math.abs(Math.sin(ry)),u=(w*ct+d*sn)/2,v=(d*ct+w*sn)/2;
  b.bld.push({x0:x-u,x1:x+u,z0:z-v,z1:z+v,y0:y,h:y+h})
 }
 function patchGrid(B,l){
  const z0=B.z0+SW,z1=B.z1-SW;
  // Same height as the adjoining walk. A narrow open lane crosses Union
  // between the two lots and widens at the two pedestrian mouths.
  topQuad(MAT.grass,l.x0,l.x1,ground-.008,z0,z1,4.5,null,false);
  STREET.steps.push({x0:l.x0,x1:l.x1,z0,z1,y:ground});
  function strip(material,left,right,y,repeat){
   const pos=[],uv=[],idx=[],n=76;
   for(let i=0;i<=n;i++){
    const x=l.x0+i*(l.x1-l.x0)/n;
    for(const side of [left,right]){
     const z=center(x)+side;pos.push(x,y,z);uv.push(x/repeat,z/repeat);
    }
    if(i){let k=2*i;idx.push(k-2,k-1,k,k-1,k+1,k)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
   addGeo(material,g,false)
  }
  strip(asphalt,-2.1,2.1,ground+.001,5.05);
  const root=new T.Group();root.name='Lantern Lane · iron, gravel and drainage';scene.add(root);
  const b=kit(root,'Rain channels and lids'),r=random(32645+l.i);
  for(const side of [-1,1]){
   strip(MAT.sidewalk,Math.min(side*2.08,side*4.7),Math.max(side*2.08,side*4.7),ground,2.1);
   const angle=x=>-Math.atan2(center(x+.25)-center(x-.25),.5);
   for(let k=0;k<50;k++){
    const x=l.x0+.4+k*.8,z=center(x)+side*2.19,ry=angle(x);
    const grate=k%11===((side+1)*2);
    b.p('enamel',grate?iron:0x948f84,x,.154,z,.799,.008,.235,[0,ry,0]);
    b.trim(0x504c44,x,.16,z+.102*side,.8,.004,.015,[0,ry,0]);
    if(grate){
     for(let a=-4;a<=4;a++){
      const u=a*.082;
      b.trim(0x2c3131,x+u*Math.cos(ry),.161,z-u*Math.sin(ry),.036,.004,.191,[0,ry,0])
     }
    }else if(k%3===1)b.trim(0x494a46,x,.161,z,.092,.005,.032,[0,ry,0]);
   }
  }
  for(const [ox,v] of [[6.77,.8],[24.65,-.27],[32.33,1.18]]){
   const x=l.x0+ox,z=center(x)+v;
   b.turn('metal',0x55524c,x,.151,z,[[0,0],[.37,0],[.355,.008],[.313,.008],[.31,.003],[0,.003]],24);
   b.turn('metal',0x40423e,x,.154,z,[[0,0],[.303,0],[0,.002]],24);
   for(let j=-4;j<=4;j++)b.trim(0x60625f,x,.157,z+j*.059,2*Math.sqrt(.282**2-(j*.059)**2),.003,.012)
  }
  for(let n=0;n<130;n++){
   const x=l.x0+.2+39.6*r(),side=r()>.5?-1:1;
   const z=center(x)+side*(1.61+r()*.49);
   b.p('rubber',r()>.66?0x84542d:r()>.5?0x60542c:0xad803c,x,.154,z,.018+.045*r(),.003,.009+.019*r(),[.05,r()*P,.04])
  }
  watch(b.finish(),60)
 }

 function appliance(b,x,base,z,k,side){
  // Punched case, face grille, four blades, copper line set + sleeve.
  const pale=k%2?0xd7d1ba:0xabb5ad;
  const u=x-.092,y=base+.313;
  b.p('enamel',pale,x,base+.313,z,.865,.575,.318);
  for(const s of [-1,1]){
   b.trim(iron,x+s*.307,base,z,.048,.05,.412);
   b.trim(zinc,x+s*.307,base-.135,z-.143,.048,.257,.046);
   b.line(zinc,[x+s*.307,base-.255,z-.136],[x+s*.307,base-.005,z+.137],.017)
  }
  b.turn('metal',0x4f5552,u,y,z+.16,[[0,0],[.237,.004],[.244,.013],[.243,.022],[.225,.022],[.217,.008]],24,[H,0,0]);
  for(let i=0;i<5;i++){
   const a=i*P*.4;
   b.p('rubber',0x323a39,u+.119*Math.cos(a),y+.119*Math.sin(a),z+.183,.159,.079,.008,[0,0,a-.21])
  }
  for(let i=-6;i<=6;i++){
   const f=i*.033,h=Math.sqrt(.224**2-f*f)*2;
   b.trim(0xa3aaa2,u+f,y,z+.199,.006,h,.005);
   b.trim(0xadb2ae,u,y+f,z+.198,h,.006,.006);
  }
  b.line(pale,[u,y,z+.189],[u,y,z+.208],.039);
  for(let i=0;i<4;i++)b.trim(0x858881,x+.229+i*.041,y-.026,z+.161,.018,.381,.006);
  b.trim(0x456e81,x+.299,y+.202,z+.162,.174,.044,.005);
  const p=x+.453,d=z-.13;
  b.line(0xb8b3a5,[p,base+.19,z],[p+.086,base+.106,z],.026);
  b.line(0xb8b3a5,[p+.086,base+.106,z],[p+.086,base-.061,d],.026);
  b.line(0xb8b3a5,[p+.086,base-.061,d],[p+.086,base-.064,d-.22],.026)
 }
 function house(h,root,ordinary,details,grain,r){
  const {s,x,front,variant:v,gate,height,fenceZ}=h;
  const half=(h.x1-h.x0)/2-.32,depth=h.depth,face=s<0?'S':'N';
  const R={x0:x-half,x1:x+half,z0:Math.min(front,front+s*depth),z1:Math.max(front,front+s*depth)};
  const M=lotFace(R,face).matrix,dir=-s,angle=s<0?0:P;
  const block=h.block,door=dir*(gate-x),floor=.226;
  const tone=woodTones[v%5],off=wallTones[v%6],tile=roofs[v%5],b=ordinary,d=details;
  const trim=v%3===0?0x575349:v%3===1?0x824736:0x283536;
  const shutters=v%4!==2, upper=h.upper;
  const dark=0x362d27,wood=h.variant%3===1,plain=0xb0a18d;
  const local=(u,w)=>[x+dir*u,front+dir*w];
  const collider=(u,w,wid,dep,base,top)=>{
   const [wx,wz]=local(u,w);tag(block,wx,base,wz,wid,top-base,dep);
  };
  const shell=(u0,u1,lo,hi,back=0,t=.166,ink=off)=>{
   if(u1-u0<.01||hi-lo<.01)return;
   (wood&&lo>.5?b.timber:b.w)(wood&&lo>.5?0x967d64:ink,(u0+u1)*.5,(lo+hi)*.5,back-t*.5,u1-u0,hi-lo,t);
   if(lo<3.06)collider((u0+u1)*.5,back-t*.5,u1-u0,t,lo,hi)
  };
  b.p('wood',0xbd9b72,0,.194,-depth/2,half*2,.064,depth);
  block.shopFloors??=[]; block.shopFloors.push({...R,y:floor,y0:.155,h:floor});
  block.bld.push({...R,y0:3.12,h:upper+.2});
  weatherCeilings.push({...R,h:upper});
  // Deep side walls and a service yard in each back garden.
  for(const sign of [-1,1]){
   const u=sign*(half-.083);
   b.w(off,u,(upper+floor)*.5,-depth/2,.166,upper-floor,depth);
   collider(u,-depth/2,.166,depth,floor,3.2);
   b.cement(0x8b8174,u,.398,-depth/2,.204,.36,depth);
   b.timber(trim,u,upper-.06,-depth/2,.19,.18,depth+.43);
   for(let k=0;k<2;k++){
    const at=-depth*(k===0?.33:.71);
    b.p('dark',0x414641,sign*(half+.004),1.7,at,.051,.86,1.4);
    for(const side of [-1,1])b.trim(paleTrim(),sign*(half+.04),1.7,at+side*.61,.043,.885,.038)
   }
  }
  function paleTrim(){return v%3?0x948574:0xc6c0b0}
  b.w(off,0,(upper+floor)*.5,-depth+.074,half*2-.332,upper-floor,.148);
  collider(0,-depth+.074,half*2-.332,.148,floor,3.14);
  b.w(0xb0a188,0,3.112,-depth/2,half*2,.119,depth);
  b.w(0xad9b81,0,upper-.085,-depth/2,half*2,.154,depth);
  // Real gaps in the walls. The door leaf and the narrow step belong
  // to the same contact system as the Verve shops.
  const doorW=1.06,doorH=2.11,wnd=door>0?-half*.318:half*.318;
  const winW=half*(v%3===1?.796:1.063),winBottom=v%2?1.105:.874;
  const holes=[
   [door-doorW/2,door+doorW/2,floor,floor+doorH],
   [wnd-winW/2,wnd+winW/2,winBottom,2.269]
  ].sort((a,c)=>a[0]-c[0]);
  let edge=-half+.166;
  for(const [a,c,y0,y1]of holes){
   shell(edge,a,floor,3.22);shell(a,c,floor,y0);shell(a,c,y1,3.22);edge=c
  }
  shell(edge,half-.166,floor,3.22);
  registerDoor(M,door,.082,floor,doorW-.04,doorH-.022,'wood',false,door>0);
  for(const i of [-1,1])b.timber(trim,door+i*(doorW*.5+.025),1.334,.018,.082,2.255,.115);
  b.timber(trim,door,2.36,.022,1.292,.153,.125);
  b.timber(0x584333,door,2.66,.018,1.243,.44,.112);
  for(let k=-4;k<=4;k++)d.trim(brass,door+k*.122,2.659,.085,.023,.42,.03);
  const patio=(front-fenceZ)*s;
  const step=lrect(M,door-.682,door+.682,-.624,.031);
  b.cement(0x9e9185,door,.188,.3,1.364,.076,.655);
  STREET.steps.push({...step,y:floor});
  b.cement(0x655b4d,door,.231,.344,.821,.009,.367);
  const e=door+(door>0?1:-1)*.8;
  // Lacquered intercom, faceplate, backlit bell and letter chute.
  d.metal(0x383531,e,1.515,.064,.184,.303,.14);
  d.trim(0xbfc4bb,e,1.518,.14,.153,.261,.018);
  d.trim(0x232527,e,1.563,.157,.125,.102,.017);
  d.p('opal',0xffddb4,e,1.443,.164,.051,.036,.012);
  d.metal(0x46514c,e,1.045,.09,.404,.226,.179);
  d.trim(0x141716,e,1.064,.185,.311,.035,.012);
  d.trim(zinc,e,1.16,.101,.436,.031,.211,[.11,0,0]);
  d.trim(iron,door,2.467,.45,.117,.29,.118);
  d.turn('metal',iron,door,2.28,.45,[[.045,.12],[.1,.036],[.178,.012],[.18,0]],10);
  d.turn('opal',0xffd196,door,2.15,.45,[[0,0],[.076,.02],[.086,.106],[.059,.16]],10);
  function windowBay(pos,low,wide,topLevel,style){
   const height=topLevel?1.315:2.269-low,y=low+height*.5,halfWid=wide*.5;
   const posts=wide>2.28?4:3,lit=topLevel||v%3===1;
   const vertical=style%2?trim:paleTrim();
   if(!topLevel)collider(pos,-.063,wide,.05,low,low+height);
   // Glass is recessed behind timber. Only some blinds are drawn.
   b.p('glass',0xa8bbb8,pos,y,-.058,wide,height,.014);
   if(lit)b.p(v%6===0?'dark':'warm',v%2?0xf6ebd3:0xffefcd,pos,y,-.113,wide-.045,height-.018,.012);
   else{
    const sw=.12+r()*.21;
    for(const n of [-1,1])b.p('enamel',0xcfc5b5,pos+n*(halfWid-sw*.5),y,-.17,sw,height-.05,.05)
   }
   for(const n of [-1,1]){
    b.timber(trim,pos,y+n*(height*.5-.028),.013,wide+.14,.077,.139);
    b.timber(trim,pos+n*(halfWid+.009),y,.004,.084,height+.053,.138)
   }
   b.cement(plain,pos,low-.061,.057,wide+.29,.077,.257);
   for(let k=1;k<posts;k++)b.trim(vertical,pos-halfWid+k*wide/posts,y,.036,.044,height,.051);
   b.trim(vertical,pos,y+.29,.033,wide,.044,.058);
   if(shutters&&!topLevel){
    const count=Math.floor(wide/.164);
    for(let j=0;j<count;j++)d.timber(trim,pos-halfWid+(j+.5)*wide/count,y-.155,.122,.021,height-.19,.034);
    for(const dy of [-.41,.111])d.timber(trim,pos,y+dy,.125,wide+.148,.037,.039)
   }
   // Short metal drip hoods on outriggers and one recessed window unit.
   if(topLevel||style%3!==0){
    b.metal(iron,pos,low+height+.126,.146,wide+.29,.06,.43,[.118,0,0]);
    for(const s of [-1,1])d.line(zinc,[pos+s*wide*.407,low+height+.05,.01],[pos+s*wide*.407,low+height+.133,.262],.014);
   }
   if(topLevel&&style%2===0){
    for(let i=0;i<=12;i++)d.trim(iron,pos+wide*(i/12-.5),low+.19,.312,.016,.59,.015);
    for(let k of [-1,1])b.metal(iron,pos,low+.19+k*.299,.31,wide+.14,.033,.055);
    for(const n of [-1,1])d.trim(iron,pos+n*halfWid,low+.48,.178,.035,.035,.268);
   }
  }
  windowBay(wnd,winBottom,winW,false,v);
  const w1=half*.666,w2=half*(v%3===0?.52:.615),u1=-half*.492,u2=half*.498;
  // The upper storey has a real recess and empty dark corners beyond it.
  const lower=3.89;
  shell(-half+.166,half-.166,3.18,lower);
  shell(-half+.166,half-.166,lower+1.315,upper);
  shell(-half+.166,u1-w1*.5,lower,lower+1.315);
  shell(u1+w1*.5,u2-w2*.5,lower,lower+1.315);
  shell(u2+w2*.5,half-.166,lower,lower+1.315);
  windowBay(u1,lower,w1,true,v);windowBay(u2,lower,w2,true,v+1);
  for(const k of [-1,1]){
   b.timber(trim,k*(half-.092),upper*.5+.08,.022,.1,upper-.16,.108);
   b.cement(0x7f776d,k*(half-.12),.43,.034,.264,.412,.11);
  }
  if(v%3===1){
   for(let j=0;j<13;j++)d.timber(0x88694d,0,3.28+.042*j,.032,half*2,.031,.051)
  }
  // A tiled roof has an actual pitched section. Keep the gable under
  // the ridge and the underside closed along both party walls.
  const rise=h.rise,run=depth/2+.38,hyp=Math.hypot(rise,run),slope=Math.atan2(rise,run);
  for(const side of [-1,1]){
   const z=-depth/2+side*run*.5,oy=upper+rise*.5;
   b.p('roof',tile,0,oy,z,half*2+.46,.137,hyp,[side*slope,0,0]);
   b.timber(dark,0,upper-.022,-depth/2+side*run,half*2+.448,.18,.135);
   for(const flank of [-1,1])b.timber(trim,flank*(half+.151),oy-.039,z,.133,.205,hyp,[side*slope,0,0]);
   for(let k=1;k<hyp/.32;k++){
    const t=.32*k/hyp;
    d.trim(tile,0,upper+t*rise+.071,-depth/2+side*run*(1-t),half*2+.44,.047,.049,[side*slope,0,0])
   }
  }
  const roofFace=new T.BufferGeometry();
  roofFace.setAttribute('position',new T.Float32BufferAttribute([0,0,-run,0,0,run,0,rise,0],3));
  roofFace.setAttribute('normal',new T.Float32BufferAttribute([-1,0,0,-1,0,0,-1,0,0],3));
  roofFace.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));roofFace.setIndex([0,1,2]);
  for(const side of [-1,1])b.add(roofFace,'wall',off,side*half,upper-.034,-depth/2,1,1,1,unit,[0,side>0?P:0,0]);
  roofFace.dispose();
  b.line(tile,[-half-.3,upper+rise+.04,-depth/2],[half+.3,upper+rise+.04,-depth/2],.113);
  // Porch eave, truss ties, rain chain, elbows and downpipes.
  b.p('roof',tile,0,3.003,.404,half*2+.148,.088,.91,[.266,0,0]);
  b.timber(trim,0,2.84,.836,half*2+.174,.122,.12);
  for(let j=0;j<=6;j++)d.timber(tone,(half-.25)*(j/3-1),2.92,.318,.07,.119,.822,[.275,0,0]);
  const gutter=half-.286;
  for(const [yy,zz]of [[2.821,.913],[upper-.043,.407]]){
   b.line(iron,[-half-.075,yy,zz],[half+.075,yy,zz],.056);
   d.line(zinc,[gutter,yy,zz],[gutter,yy-.171,.133],.041)
  }
  b.line(iron,[gutter,upper-.22,.133],[gutter,.267,.133],.045);
  b.line(iron,[gutter,.267,.133],[gutter,.221,.33],.045);
  for(let i=1;i<7;i++)d.line(zinc,[gutter,.83*i,.127],[gutter,.83*i+.055,.127],.061);
  const pumpX=door>0?-half+.849:half-1.172;
  appliance(d,pumpX,3.315,.26,v);
  d.line(iron,[pumpX,3.86,.08],[pumpX,4.374,.08],.02);
  d.metal(zinc,pumpX,4.504,.09,.168,.301,.144);
  const [ax,az]=local(pumpX,.22);
  attachments.push([ax,4.514,az]);
  if(v%3!==0){
   const pinX=door>0?-half+.468:half-.426;
   b.line(0x64685f,[pinX,upper+rise-.15,-depth*.5],[pinX,upper+rise+1.295,-depth*.5],.025);
   const z=-depth*.5,top=upper+rise;
   b.line(iron,[pinX-.759,top+.97,z],[pinX+.759,top+.97,z],.02);
   for(let i=-2;i<=2;i++)b.line(0x767976,[pinX+i*.3,top+.97,z-.39],[pinX+i*.3,top+.97,z+.39],.011)
  }
  // Set a concrete cap, separate gate posts and varied sliding slats
  // around the occupied gardens, preserving a clear path to every door.
  function fence(){
   const bottom=ground,panelH=height-bottom;
   const opening=.826;
   const spans=[[-half-.19,door-opening],[door+opening,half+.19]];
   for(const [a,c]of spans){
    const len=c-a,mid=(a+c)*.5;
    if(len<.05)continue;
    const timber=v%3!==1;
    const lo=timber?(v%2?.541:.354):height;
    b.cement(0xb4ab9c,mid,(lo+bottom)*.5,patio,len,lo-bottom,.181);
    b.cement(0x756f67,mid,lo+.022,patio,len+.024,.046,.227);
    if(timber){
     const count=Math.ceil(len/.17);
     for(let i=0;i<count;i++){
      const p=a+(i+.5)*len/count;
      d.timber(i%7===0?0x9b775c:tone,p,lo+.04+(height-lo)*.5,patio+.059,len/count-.014,height-lo-.02,.062);
     }
     b.timber(tone,mid,(height+lo)*.5+.034,patio-.004,len,height-lo,.068);
     b.timber(trim,mid,height+.04,patio,len+.05,.078,.219)
    }else{
     for(let y=bottom+.194;y<height-.04;y+=.2)d.trim(0x756f69,mid,y,patio+.092,len,.011,.011);
     for(let i=1;i<len/.406;i++)d.trim(0x837b6f,a+i*.406,(height+bottom)*.5,patio+.092,.009,panelH,.009)
    }
    collider(mid,patio,len,.19,ground,height+.075)
   }
   for(const sign of [-1,1]){
    const x=door+sign*(opening+.061);
    b.cement(0xc0bbaf,x,.15+panelH/2+.065,patio,.253,panelH+.13,.283);
    b.timber(0x6d6861,x,height+.171,patio,.341,.084,.348);
    collider(x,patio,.26,.286,.15,height+.212);
   }
   const post=door+opening+.06;
   d.p('enamel',v%2?0x823c32:0x385859,post,1.008,patio+.191,.298,.245,.128);
   d.trim(black,post,1.038,patio+.259,.207,.038,.019);
   d.trim(cream,post,1.12,patio+.207,.338,.023,.16,[.07,0,0]);
   const ident=worksSign(String(h.number),v%2?'#273f45':'#704732','#fcf2cf');
   const [px,pz]=local(post,patio+.164);
   worksPlacard(ident,px,1.265,pz,.239,.099,angle);
   for(let j=.717;j<patio+.38;j+=.46){
    b.cement(0x938d81,door,.159,Math.min(j,patio+.26),1.375,.018,.431);
   }
  }
  if(patio>.56)fence();
  // The ground room is fitted behind working doors. The aisle to the
  // street stays free of the moving table and the door leaf.
  const furnish=(source,kind,u,v,ry=0)=>{
   const [bx,bz]=local(u,-v);
   StreetFurniture.furnish(source,kind,bx,floor+.002,bz,angle+ry,{variant:h.variant%3})
  };
  const l=door>0?-1:1;
  furnish(RoomFurniture,'sofa',l*(half-1.086),3.03,-l*H);
  furnish(RoomFurniture,'coffee-table',l*(half-2.536),3.03,-l*H);
  if(v%3===1)furnish(RoomFurniture,'workstation',-l*(half-1.11),5.43,l*H);
  else furnish(RetailFixtures,'bookcase',-l*(half-1.13),depth-.52);
  const [a,z]=local(0,-3.33);
  INTERIORS.emitters.push({x:a,y:2.748,z,colour:0xffdfac,intensity:1.32,reach:6.5,floorY:floor});
  b.line(iron,[0,3.104,-3.33],[0,2.778,-3.33],.009);
  b.turn('opal',0xf7e1bb,0,2.647,-3.33,[[.214,0],[.18,.106],[.051,.148]],12);
  // A sideboard with a dial radio, two speakers, crockery and seed pots.
  const u=door>0?-1:1;
  b.timber(0x865e40,0,.636,-depth+.672,3.03,.823,.849);
  b.timber(0xa57750,0,1.072,-depth+.672,3.12,.066,.942);
  collider(0,-depth+.672,3.12,.95,floor,1.106);
  for(const s of [-1,1]){
   d.trim(brass,s*.271,.914,-depth+1.105,.152,.031,.036);
   d.timber(0x60422f,s*.744,.585,-depth+1.104,1.44,.391,.023);
  }
  d.metal(0x403e38,u*.68,1.243,-depth+.701,.67,.271,.248);
  for(const s of [-1,1])d.line(black,[u*.68+s*.225,1.24,-depth+.841],[u*.68+s*.225,1.24,-depth+.848],.098);
  for(let i=0;i<3;i++)d.turn('enamel',i%2?0xb8ccc6:0xf1e8cc,-u*(.312+i*.209),1.106,-depth+.861,[[0,0],[.055,0],[.076,.105],[.065,.11],[.056,.04]],10);
  const [mx,mz]=local(wnd,-.48);
  if(!litWindow(v))worksModel('salon-plant',mx,floor,mz,[.49,1.25,.49],angle);
  function litWindow(k){return k%3===1}
 }

 function build(B){
  const lot=lots.find(l=>l.i===B.i);
  if(!lot||B.j!==4)throw Error('Lantern Lane on wrong parcel');
  if(!materials)materials=look();
  patchGrid(B,lot);
  const r=random(B.i*87211);
  for(const s of [-1,1]){
   // Side-to-side bow in the street. The four plots deliberately
   // have unequal widths and setbacks on opposite sides.
   const boundaries=(s<0?[0,10.54,19.73,31.07,40]:[0,8.33,20.22,29.38,40]).map(u=>lot.x0+u);
   for(let n=0;n<4;n++){
    const x0=boundaries[n],x1=boundaries[n+1],x=(x0+x1)*.5;
    const variant=(n*3+(s<0?0:5)+(B.i===2?1:3))%13;
    const garden=(n+(s>0?1:0)+B.i)%3!==1;
    const fenceZ=center(x)+s*3.22;
    const front=fenceZ+s*(garden?2.25+r()*.74:.94+r()*.28);
    const side=(n+B.i+(s<0?0:1))%2===1?-1:1;
    const gate=x+side*(x1-x0)*.268,number=(B.i===2?1:9)+2*n+(s>0?1:0);
    const depth=8.25+r()*2.1,upper=(n===0&&s===1?5.83:6)+r()*.77;
    const height=1.198+r()*.354;
    const treeX=garden?x-side*(x1-x0)*.18:null,treeZ=garden?fenceZ+.628*s:null;
    const h={x0,x1,x,s,y:ground,gate,front,i:B.i,n,variant,block:B,garden,treeX,treeZ,fenceZ,height,number,depth,upper,rise:.987+r()*.905};
    homes.push(h);
    const group=new T.Group();group.name='Lantern Lane · No. '+number;
    group.position.set(x,0,front);group.rotation.y=s<0?0:P;scene.add(group);
    const b=kit(group,'Lantern Lane · residence'),d=kit(group,'Lantern Lane · porch',2);
    house(h,group,b,d,null,r);
    const basic=b.finish(),near=d.finish();
    group.updateMatrixWorld(true);
    watch(near,46);
    // Rear court: a bin enclosure, a plinth, two laundry rails and
    // timber dividers around the household plot.
    const yard=s>0?B.z1-SW-.3:B.z0+SW+.3,back=front+depth*s,
     sidewall=s*(yard-back),m=CITY_WORKS.m;
    if(sidewall>1){
     const rear=new T.Group();rear.name='Lantern Lane · yard';scene.add(rear);
     const a=kit(rear,'Back garden');
     const length=x1-x0-.15;
     a.cement(0x948c7f,x,.56,yard,length,.82,.16);
     a.timber(woodTones[variant%5],x,1.035,yard,length+.03,.138,.235);
     tag(B,x,.15,yard,length,1,.18);
     const halfSide=(back+yard)*.5;
     for(const sign of [-1,1]){
      const edge=x+sign*(length*.5-.065);
      a.p('wood',woodTones[(variant+1)%5],edge,.774,halfSide,.091,1.25,sidewall);
      tag(B,edge,.15,halfSide,.091,1.25,sidewall);
     }
     const placement=x-side*2.38;
     for(const j of [-1,1]){
      const ox=placement+.35*j;
      a.p('enamel',j>0?0x4f655b:0x576875,ox,.527,back+1.48*s,.602,.748,.631);
      a.timber(0x414345,ox,.919,back+1.48*s,.66,.063,.722)
     }
     tag(B,placement,.15,back+1.48*s,1.34,.82,.72);
     for(const j of [-1,1]){
      const ox=x+side*1.74+j*1.27;
      a.line(zinc,[ox,.15,halfSide],[ox,2.149,halfSide],.028);
      tag(B,ox,.15,halfSide,.063,2.01,.063)
     }
     a.line(zinc,[x+side*1.74-1.314,2.127,halfSide],[x+side*1.74+1.314,2.127,halfSide],.024);
     if(variant%3!==0)for(let i=0;i<3;i++)a.p('enamel',[0xaaaa9e,0xd7c8ad,0x62828a][(i+variant)%3],x+side*1.74+(i-1)*.651,1.66+i*.05,halfSide,.535,.955-i*.095,.046,[.095,0,0]);
     watch(a.finish(),68)
    }
   }
  }
 }
 function finish(){
  if(ready||!homes.length)return;ready=true;
  globalThis.LanternServices?.build(lane,attachments);
  globalThis.LanternGardens?.build(lane,homes);
  globalThis.LanternServices?.illuminate(asphalt);
 }
 function start(){
  // An occupied shoulder has to leave space for a bicycle, a pedestrian
  // and opening gates. No scripted motion through a person or a post.
  if(!ready||!player)return;
  const x=213.6,z=center(x)-.99;
  const c=spawnCar(globalThis.EstateReview?'volvo240':'golf',x,z,Math.PI/2+.04,null);
  if(c){paintCar(c,0x24473c);c.keep=true;c.heroWanted=false}
  tick(0,player);
 }
 function tick(dt,p){
  if(!ready)return;
  globalThis.LanternServices?.tick(dt);
  globalThis.LanternGardens?.tick?.(dt,p);
  const pos=p.car?.pos||p.pos;
  const dim=.05+weather.lamps*1.55;
  const streetOn=cityPowerAt(224,288);
  materials.warm.emissiveIntensity=streetOn?dim:.005;
  materials.opal.emissiveIntensity=streetOn?.218+weather.lamps*3.4:0;
  for(const q of levels)q.obj.visible=q.box.distanceToPoint(pos)<q.range;
 }
 return {build,finish,tick,start,center,homes,attachments,lots};
})();
