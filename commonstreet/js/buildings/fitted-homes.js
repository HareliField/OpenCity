/* Loopback study. Proposed tenancies from cast.json, no change to the resident
 * roster. Metres, +Z out of cabinets. Source study: cape-bedroom.png.
 * The Cove partition is the north wall. Galley and bathroom west, seating
 * centre, open linen press on the partition. The pillow end faces west so
 * Nell can reach the log and light from bed without sacrificing either sash.
 * Vinyl House has a south-facing workbench, with a clear run from Cal's
 * entrance past the washroom to the bed. Only the chair moves independently. */
globalThis.FittedHomes=(()=>{
 if(typeof location==='undefined'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)
   ||new URLSearchParams(location.search).get('home')!=='review')return null;
 const T=THREE,pi=Math.PI,sides=[-1,1],homes=[],cache=new Map();
 const {Batch,duvet,cloth,turn,oak,steel,glaze,linen,striped,carpet}=CottageFittings.joinery;
 const wood=0x875239,edge=0x603928,brass=0xd49c52,ink=0x282420,paper=0xfff1d3;
 const point=(f,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(f.frame);
 function line(b,points,r,c,k,n){
  b.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,6),0,0,0,c,k);
 }
 function lathe(b,x,y,z,shape,c,k,n){
  b.add(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),n),x,y,z,c,k);
 }
 function book(b,x,y,z,c,w=.146,d=.204){
  for(const t of [.002,.026])b.box(x,y+t,z,w,.004,d,c,linen);
  b.box(x,y+.014,z,w-.006,.020,d-.006,paper);
  b.box(x-w/2+.002,y+.014,z,.005,.022,d,c,linen);
  b.box(x+.016,y+.021,z+d/2,.012,.002,.055,0xa64936);
 }
 function nightstand(b,near,wall){
  // A fixed open shelf with four tapered feet and a back chase.
  for(const s of sides){
   for(const z of sides)b.rod([.225*s,0,z*.146],[.207*s,.318,z*.134],.016,wood,oak,near?12:6,.026);
   b.box(s*.239,.439,0,.023,.242,.34,wood,oak);
  }
  b.box(0,.329,0,.456,.022,.34,edge,oak);
  b.box(0,.450,-.162,.456,.22,.016,wood,oak);
  b.box(0,.575,0,.54,.03,.38,wood,oak);
  b.box(0,.555,0,.511,.01,.352,edge,oak);
  book(b,-.109,.34,.044,0x67372a);
  // Lamp base, neck and shade carrier. Local rocker is a separate pivot.
  const x=.098,z=-.026;
  b.rod([x,.59,z],[x,.631,z],.076,brass,steel,near?36:12,.070);
  if(near){
   for(const h of [.594,.628])b.add(new T.TorusGeometry(h<.6?.075:.07,.002,5,32),x,h,z,brass,steel,turn(pi/2,0,0));
   b.box(x,.613,.049,.057,.031,.012,brass,steel);
   for(const s of sides)b.rod([x+s*.024,.613,.055],[x+s*.024,.613,.056],.002,ink,0,6);
  }
  b.box(x,.613,.049,.043,.026,.014,ink);
  lathe(b,x,.631,z,[[.058,0],[.069,.011],[.073,.019],[.076,.036],[.077,.058],[.075,.077],
   [.07,.091],[.059,.11],[.042,.126],[.027,.141],[.022,.155],[.021,.17],[.019,.18],[.008,.18]],
   0x89a077,glaze,near?36:12);
  b.rod([x,.808,z],[x,.893,z],.013,brass,steel,12);
  if(!near)return;
  for(const s of sides){
   b.add(new T.TorusGeometry(.026,.0015,5,20),.106+s*.032,.353,.095,brass,steel,turn(-1.13,0,0));
   b.rod([.106+s*.058,.354,.094],[.106-s*.042,.345,.05],.0016,brass);
  }
  b.rod([.099,.353,.095],[.113,.353,.095],.0014,brass);
  // Cup and pressed flowers.
  b.rod([-.083,.59,.069],[-.083,.596,.069],.055,edge,oak,18);
  lathe(b,-.083,.596,.069,[[.031,0],[.039,.01],[.042,.079],[.039,.079],[.035,.014],[.001,.01]],paper,glaze,20);
  b.add(new T.TorusGeometry(.024,.005,6,18),-.04,.637,.069,paper,glaze);
  b.add(new T.TorusGeometry(.0405,.0017,5,24),-.083,.675,.069,paper,glaze,turn(pi/2,0,0));
  b.rod([-.083,.65,.069],[-.083,.652,.069],.0368,0x633724,glaze,24);
  lathe(b,-.161,.59,-.073,[[.026,0],[.034,.012],[.018,.085],[.019,.098],[.015,.098]],0x927757,glaze,14);
  for(let j=0;j<9;j++){
   const dx=.06*Math.cos(j*2.4),dz=.046*Math.sin(j*2.4),top=.762+.035*Math.sin(2*j);
   const tip=[-.161+dx,top,-.073+dz];
   b.rod([-.161,.678,-.073],tip,.0014,0x70804c,oak,4);
   for(let k=0;k<4;k++){
    const angle=k*pi/2+j*1.7;
    b.add(new T.SphereGeometry(.0045,5,3),tip[0]+.005*Math.sin(angle),tip[1]-.002,tip[2]+.005*Math.cos(angle),
     j%2?0xcd897b:paper,linen,turn(.4,angle,0),[.93,1.45,.78]);
   }
   b.add(new T.SphereGeometry(.004,5,3),...tip,0xcb8b43,linen);
  }
  for(const h of [.823,.996])b.add(new T.TorusGeometry(h===.823?.125:.097,.0024,5,28),x,h,z,brass,steel,turn(pi/2,0,0));
  for(let i=0;i<3;i++)b.rod([x,.851,z],[x+.125*Math.cos(i*2*pi/3),.823,z+.125*Math.sin(i*2*pi/3)],.0016,brass);
  // Cord crosses the back edge above the top, descends through two
  // brass clips and lies on the floor before the low wall outlet.
  for(const y of [.39,.49])b.box(x,y,-.197,.029,.006,.014,brass,steel);
  line(b,[[x,.605,-.095],[x,.603,-.182],[x,.581,-.2],[x,.39,-.2],[x,.067,-.212],
   [.12,.008,-.268],[.225,.006,-wall+.12],[.29,.04,-wall+.06],[.29,.194,-wall+.045]],.004,ink,0,28);
  outlet(b,.29,.194,wall);
 }
 function outlet(b,x,y,wall){
  b.box(x,y,-wall+.008,.085,.088,.016,paper);
  b.rod([x,y,-wall+.014],[x,y,-wall+.046],.024,ink,0,12);
  for(const s of sides)b.rod([x+s*.034,y,-wall+.016],[x+s*.034,y,-wall+.018],.003,brass);
 }
 function bed(b,near,coast){
  // Frame on four feet, headboard, rail-supported slats and piped ticking.
  const dye=coast?0x35486c:0x407168;
  for(const s of sides){
   for(const q of sides)b.box(.644*s,.156,.932*q,.075,.312,.075,wood,oak);
   b.box(.662*s,.251,0,.052,.122,1.91,wood,oak);
   b.box(0,.251,.955*s,1.28,.122,.054,wood,oak);
   b.box(.644*s,.568,.956,.075,.534,.064,wood,oak);
  }
  b.box(0,.798,.953,1.29,.073,.056,wood,oak);
  for(let j=-6;j<=6;j++)b.box(.091*j,.534,.962,.048,.456,.036,wood,oak);
  if(near)for(let j=-7;j<=7;j++)b.box(0,.298,j*.121,1.27,.028,.087,edge,oak);
  duvet(b,0,.429,-.017,1.354,.234,1.889,paper,0);
  for(const s of sides){
   duvet(b,s*.324,.629,.684,.638,.194,.43,paper,s);
   if(near){
    b.rod([s*.674,.515,-.903],[s*.674,.515,.87],.004,0xb7a898,linen);
    line(b,[[s*.059,.63,.49],[s*.324,.628,.469],[s*.594,.636,.49],
     [s*.642,.634,.67],[s*.591,.633,.876],[s*.33,.63,.899]],.004,dye,linen,20);
   }
  }
  // Non-planar side and foot drops share the same fold field and hem.
  const shape=(u,v,throwing=false)=>{
   const sx=u*2-1,side=Math.max(0,(Math.abs(sx)-.75)*4),foot=Math.max(0,(v-.8)*5);
   const z=.486-1.462*Math.min(v/.8,1),hang=Math.max(foot,side);
   const crease=.008*Math.cos(25*sx+6*z)+.006*Math.sin(38*z+5*sx)+.004*Math.sin(19*sx+12*z);
   const channel=Math.cos(16*pi*sx)*Math.cos(27*pi*v);
   const x=Math.sign(sx)*(.68*Math.min(1,Math.abs(sx)/.75)+.047*Math.sin(side*pi/2)+side*crease);
   return [x+(throwing?.009*Math.sign(sx)*side:0),.589+crease+.004*channel-.313*hang**1.31+(throwing?.018:0),
    z-.064*Math.sin(foot*pi/2)+crease*foot,.945+.047*channel-.14*hang];
  };
  cloth(b,near?48:16,near?40:10,shape,dye,linen);
  cloth(b,near?32:16,near?8:4,(u,v)=>shape(u,.52+v*.203,true),0xe3c79f,striped);
  if(near)for(const s of sides){
   for(let j=0;j<16;j++){
    const [x,y,z]=shape(s===1?1:0,.52+.203*j/15,true);
    b.rod([x,y,z],[x+s*.009,y-.038-.009*Math.sin(j),z-.006],.0025,0xd3ab82,linen,4);
   }
  }
 }
 function press(b,near){
  // Open press, folded linen and hanging rail. No decorative false doors.
  for(const s of sides)b.box(s*.57,.965,0,.032,1.93,.525,wood,oak);
  b.box(0,.965,-.25,1.108,1.924,.022,edge,oak);
  for(const y of [.095,.48,1.55,1.913])b.box(0,y,0,1.108,.032,.511,wood,oak);
  b.rod([-.56,1.48,.018],[.56,1.48,.018],.014,brass);
  for(const s of sides)for(let n=0;n<3;n++){
   const x=.271*s,c=[0xb8ac95,0x677775,0xe7daca][(n+(s===1?1:0))%3];
   b.box(x,.154+.086*n,0,.438,.086,.403,c,linen);
   if(near)b.rod([x-.209,.155+.086*n,.201],[x+.209,.155+.086*n,.201],.006,paper,linen);
  }
  for(let i=0;i<6;i++){
   const x=-.454+.102*i;
   b.rod([x,1.483,.018],[x,1.382,.018],.004,brass);
   for(const s of sides)b.rod([x,1.39,.018],[x,1.312,.018+s*.199],.012,wood,oak);
   const dye=[0x88544a,0x475865,0xd6bc8e][i%3];
   for(const s of sides)cloth(b,near?12:4,6,(u,v)=>{
    const t=s===1?1-u:u,wave=Math.sin(29*t+1.9*v);
    return [x+s*(.027+.011*wave),.56+.822*v-.07*Math.abs(t*2-1)*v,.018+.405*(t-.5),.87+.12*wave];
   },dye,linen);
  }
  b.box(0,1.69,0,.81,.248,.416,0x956846,linen);
  for(const x of [-.256,.256])b.box(x,1.69,.209,.035,.248,.01,edge,oak);
 }
 function desk(b,near,wall){
  for(const s of sides){
   for(const q of sides)b.rod([s*.563,0,q*.261],[s*.544,.719,q*.248],.022,wood,oak,10,.036);
   b.box(s*.546,.674,0,.033,.089,.491,wood,oak);
  }
  b.box(0,.674,-.245,1.072,.089,.033,wood,oak);
  b.box(0,.739,0,1.26,.042,.64,wood,oak);
  for(let i=0;i<5;i++)b.box(-.561+.049*i,.88+.008*i,-.201,.048,.24+.016*i,.164,
   [edge,0x395247,0x846440,0x47515b,wood][i],linen);
  b.box(-.071,.765,.072,.391,.01,.263,0x704334,linen);
  for(const s of sides)cloth(b,near?16:6,4,(u,v)=>[-.071+s*.19*u,
   .771+.018*Math.sin(pi*u),.072+s*.127*(1-2*v),.92+.06*u],paper,linen);
  // Pin-jointed task lamp locked against its stops.
  const base=[.483,.843,-.11],elbow=[.559,1.179,-.11],head=[.274,1.251,-.043];
  b.rod([.483,.76,-.11],[.483,.791,-.11],.087,brass,steel,20,.078);
  b.box(.483,.781,-.03,.044,.022,.022,ink);
  b.rod([.483,.791,-.11],base,.028,brass);
  b.rod(base,elbow,.012,brass);b.rod(elbow,head,.012,brass);
  for(const [x,y,z] of [base,elbow,head])b.rod([x,y,z-.022],[x,y,z+.022],.021,brass,steel,12);
  b.rod(head,[.274,1.216,-.043],.029,brass);
  b.rod([.274,1.119,-.043],[.274,1.222,-.043],.101,brass,steel,20,.034,true);
  if(!near)return;
  for(const s of sides)for(let n=0;n<11;n++)for(let i=0;i<3;i++){
   const u=.19+i*.3;
   b.box(-.071+s*.19*u,.773+.018*Math.sin(pi*u),-.025+n*.018,.03+.007*Math.sin(n+i),.001,.002,0x686372,0,turn(0,0,s*.26*Math.cos(pi*u)));
  }
  for(let i=0;i<5;i++)for(const y of [.903,.915])b.box(-.561+.049*i,y,-.118,.039,.004,.002,brass,steel);
  outlet(b,.494,.23,wall);
  line(b,[[.483,.774,-.17],[.498,.769,-.318],[.498,.734,-.344],[.494,.23,-wall+.043]],.004,ink,0,18);
 }
 function chair(b,near){
  for(const s of sides)for(const q of sides)b.rod([s*.144,0,q*.139],[s*.144,.415,q*.139],.015,wood,oak,10,.023);
  b.rod([0,.415,0],[0,.45,0],.231,wood,oak,near?24:12);
  b.rod([0,.45,0],[0,.459,0],.206,0xc39b65,linen,near?24:12);
  b.add(new T.TorusGeometry(.20,.011,6,16),0,.189,0,wood,oak,turn(pi/2,0,0));
  for(const r of [.174,.106])line(b,[[-r,.436,-.142],[-r,.705,-.196],[0,.825+r*.18,-.214],
   [r,.705,-.196],[r,.436,-.142]],r>.15?.019:.012,wood,oak,near?22:10);
 }
 function rug(b){
  b.box(0,.0018,0,2.55,.0036,2.29,0xe6cda9,carpet);
 }
 function meshFor(id,near,parameter){
  const key=[id,near,parameter].join('/');
  if(!cache.has(key)){
   const batch=new Batch();
   ({bed,desk,press,nightstand,chair,rug})[id](batch,near,parameter);
   const mesh=new T.Mesh(batch.geometry(),CottageFittings.finishes().finish);
   mesh.name=id;mesh.castShadow=near;mesh.receiveShadow=true;cache.set(key,mesh);
  }
  return cache.get(key).clone();
 }
 // Bentwood frame moves and streams with the city's existing prop rig.
 const chairs={
  items:{'bentwood-chair':{mass:5.6,size:[.462,.876,.466]}},
  build(id,{lod}){
   const root=new T.Group(),frame=meshFor('chair',!lod);
   const boxes=[{center:[0,.437,0],size:[.456,.044,.456]},{center:[0,.649,-.182],size:[.37,.416,.068]}];
   for(const s of sides)for(const q of sides)boxes.push({center:[s*.144,.2075,q*.139],size:[.038,.415,.038]});
   frame.userData.physics={mass:5.6,strength:1e8,boxes};
   root.add(frame);return root;
  }
 };
 function mount(home,id,x,z,yaw,parameter){
  const f={id,x,z,y:home.y,parameter,frame:new T.Matrix4().makeRotationY(yaw).setPosition(x,home.y,z)};
  home.items.push(f);
  function solid(x,y,z,w,h,d){
   const a=point(f,x-w/2,y,z-d/2),b=point(f,x+w/2,y+h,z+d/2);
   const box={x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z),
    y0:a.y,h:b.y,role:'furniture',mat:null};
   home.solids.push(box);home.destination.push(box);
  }
  if(id==='bed'){
   solid(0,.188,0,1.38,.408,1.98);solid(0,.596,.956,1.37,.245,.064);
   for(const s of sides)for(const q of sides)solid(s*.644,0,q*.932,.075,.188,.075);
   return;
  }
  if(id==='rug')return;
  if(id==='press'){solid(0,0,0,1.172,1.93,.525);return;}
  const task=id==='desk';
  if(task){
   solid(0,.718,0,1.26,.042,.64);
   for(const a of sides)for(const q of sides)solid(a*.555,0,q*.255,.065,.718,.062);
   solid(-.464,.76,-.201,.245,.304,.164);
   solid(.483,.76,-.11,.174,.42,.174);solid(.274,1.119,-.043,.202,.132,.202);
  }else{
   solid(0,.318,0,.51,.242,.34);solid(0,.56,0,.54,.03,.38);
   for(const a of sides)for(const q of sides)solid(a*.216,0,q*.14,.051,.318,.05);
   solid(.098,.59,-.026,.152,.233,.152);solid(.098,.823,-.026,.25,.175,.25);
  }
  f.task=task;
  f.switchAt=task?[.483,.781,-.017]:[.098,.613,.058];
  f.target=point(f,...f.switchAt);
  f.on=!task;
  const p=point(f,...(task?[.274,1.133,-.043]:[.098,.898,-.026]));
  f.light={x:p.x,y:p.y,z:p.z,floorY:home.y,colour:task?0xffe8b9:0xffce8b,
   reach:task?3.4:4.25,intensity:task?1.08:1.27,disabled:!f.on};
  if(home.localLight)home.field=bedsideField(p);
  else INTERIORS.emitters.push(f.light);
 }
 function create(personId,y,destination){
  const home={personId,y,destination,items:[],solids:[]};homes.push(home);return home;
 }
 // One lamp, one light path. The near-room pass uses normal Three physical
 // shading on selected receivers. No scene point light or cube shadow map.
 // Dimensions follow the shade, neck, ceramic shoulder, mug and tabletop
 // above. Occluders are fixed to this stand, not a shadow for moving people.
 function bedsideField(origin){
  const source={value:new T.Vector4(origin.x,origin.y,origin.z,0)},finishes=new Map();
  function receive(mat){
   if(finishes.has(mat))return finishes.get(mat);
   const local=mat.clone();
   local.customProgramCacheKey=()=>mat.customProgramCacheKey()+'-cove-reading-light';
   local.onBeforeCompile=(s,renderer)=>{
    mat.onBeforeCompile.call(local,s,renderer);
    s.uniforms.bedsideBulb=source;
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     uniform vec4 bedsideBulb;
     float bedsideTransmission(vec3 delta){
      float drop=-delta.y;
      float radius=length(delta.xz);
      // Diffusion through the linen and the two clear ends of the shade.
      float lower=smoothstep(.44,.78,drop/max(radius,.001));
      float upper=smoothstep(.73,1.32,-drop/max(radius,.001));
      float light=.33+.55*lower+.43*upper;
      if(drop>.05){
       // Project the neck and shoulders onto the receiver. The finite
       // bulb softens the edge with increasing distance from each part.
       float stem=smoothstep(.013,.043,radius*.073/drop);
       float shoulder=smoothstep(.044,.091,radius*.177/drop);
       light*=mix(1.,.12+.88*stem,smoothstep(.07,.116,drop));
       light*=mix(1.,.14+.86*shoulder,smoothstep(.176,.213,drop));
       vec2 atRim=delta.xz*(.223/drop);
       float cup=smoothstep(.031,.057,distance(atRim,vec2(.181,-.095)));
       light*=mix(1.,.15+.85*cup,smoothstep(.223,.254,drop));
       // The 30 mm slab intercepts downward rays to the shelf and boards.
       vec2 overTop=abs(delta.xz*(.308/drop)-vec2(.098,-.026));
       float edge=max(overTop.x-.27,overTop.y-.19);
       light*=mix(1.,.125+.875*smoothstep(-.054,.07,edge),smoothstep(.308,.34,drop));
      }
      if(drop>.874){
       // The carpet-side edge of the bed masks the floor below its footprint.
       vec2 frame=abs(delta.xz-vec2(1.224,-1.181))-vec2(.99,.69);
       light*=.06+.94*smoothstep(-.037,.071,max(frame.x,frame.y));
      }
      return light;
     }`).replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
     vec3 bedsideDelta=(cameraPosition-bedsideBulb.xyz)-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     float bedsideR2=dot(bedsideDelta,bedsideDelta);
     if(bedsideBulb.w>0. && bedsideR2<7.29){
      float cutoff=1.-smoothstep(1.12,2.7,sqrt(bedsideR2));
      float illumination=bedsideBulb.w*cutoff*bedsideTransmission(bedsideDelta)/(.19+bedsideR2);
      IncidentLight readingLight;
      readingLight.direction=normalize(mat3(viewMatrix)*(-bedsideDelta));
      readingLight.color=vec3(1.,.57,.26)*illumination;
      readingLight.visible=true;
      RE_Direct(readingLight,geometry,material,reflectedLight);
      // A little diffuse return from the lit wood on the switch and pot.
      float bounce=(1.-smoothstep(.10,.25,length(bedsideDelta.xz)))*
       smoothstep(.09,.19,-bedsideDelta.y)*(1.-smoothstep(.292,.32,-bedsideDelta.y));
      reflectedLight.indirectDiffuse+=bedsideBulb.w*bounce*vec3(.255,.174,.088)*diffuseColor.rgb*
       (.54+.46*dot(geometry.normal,mat3(viewMatrix)*vec3(-.51,-.42,-.75)));
     }`);
   };
   finishes.set(mat,local);return local;
  }
  return {source,receive};
 }
 function receivers(l,parts){
  const m=INTERIORS.materials,field=l.bedside;
  const plaster=constructionFinish(m.plaster),boards=constructionFinish(m.wood);
  for(const p of parts){
   // The liner and floor finish stop at this flat. Never shade the slab
   // below it, the facing facade, an exterior pane or a neighbour's wall.
   if(p.role!=='trim'||p.mat!==plaster&&p.mat!==boards)continue;
   if(rectDistance(p,field.source.value.x,field.source.value.z)>2.7)continue;
   p.mat=field.receive(p.mat);
  }
 }
 function linenShade(mat){
  mat.emissive.setHex(0xff751e);
  mat.emissiveMap=mat.map;
  mat.customProgramCacheKey=()=>'bedside-linen';
  mat.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 shadeLocal;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nshadeLocal=position-vec3(.098,.898,-.026);');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 shadeLocal;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     float ringDistance=min(shadeLocal.y+.075,.098-shadeLocal.y);
     float rim=smoothstep(.001,.011,ringDistance);
     float glow=1./(1.+154.*shadeLocal.y*shadeLocal.y);
     float transmission=mix(.56,1.,rim)*(.46+.76*glow);
     totalEmissiveRadiance*=length(shadeLocal.xz)<.04?1.7:transmission;`);
  };
 }
 // The roof-level flat is visible from the lighthouse after the block
 // drops to its painted proxy. Retain one actual storey out to the cove.
 // Keep the four original facade vertices per face so a release restores
 // the exact original seed, material and window grid without shifting the retained courses.
 let lookout;
 function findElevation(l){
  if(l!==l.owner.levels.at(-1))return;
  const r=l.rect,faces=[];
  for(const g of l.owner.block.proxyGeometries?.get(l.tier.mat)||[]){
   const {position:p,fac}=g.attributes;
   if(!fac||p.count!==4||g.aperture)continue;
   const {min,max}=new T.Box3().setFromBufferAttribute(p);
   if(Math.abs(max.y-l.h)>.001||min.y>=l.y0)continue;
   const match=(a,b)=>Math.abs(min[a]-r[a+'0'])<.001&&Math.abs(max[a]-r[a+'1'])<.001&&
    (Math.abs(max[b]-r[b+'0'])<.001||Math.abs(min[b]-r[b+'1'])<.001);
   if(match('x','z')||match('z','x'))faces.push(g);
  }
  if(faces.length!==4)return;
  lookout={l,panels:faces.map(g=>g.aperture={})};
 }
 function elevation(x,z,next){
  if(!lookout)return;
  const {l,panels}=lookout;
  const active=!next.has(l.owner.block)&&rectDistance(l.rect,x,z)<(l.lookoutMeshes?84:76);
  if(active===!!l.lookoutMeshes||panels.some(p=>!p.sector?.mesh))return;
  for(const {sector,vertex} of panels){
   const {position,uv}=sector.mesh.geometry.attributes;
   for(let i=vertex;i<vertex+4;i++)if(position.getY(i)>l.y0-.01){
    position.setY(i,active?l.y0:l.h);uv.setY(i,active?l.y0:l.h);
   }
   position.needsUpdate=uv.needsUpdate=true;
  }
  if(active)l.lookoutMeshes=buildPartBatches(storeyParts(l));
  else{
   disposePartBatches(l.lookoutMeshes);l.lookoutMeshes=null;
   for(const p of l.parts)p.draw=null;
   releaseStoreyParts(l);
  }
 }
 function cove(l,r){
  const {block,core}=l.owner;
  if(block.i!==15||block.j!==12||Math.abs(l.y0-14)>.01||!core.alongX||r.sign!==1||
   r.v1<1011||r.edge<819||r.breadth<4.9||r.v1-r.v0<20)return false;
  const h=r.fittedHome=create('AH-R0020',l.y0+.003,l.fittedSolids=[]);
  const x=r.v1-2.91,z=r.edge-.61;
  h.localLight=true;
  mount(h,'bed',x+1.126,z-1.155,-pi/2,true);
  mount(h,'nightstand',x,z,pi,.6275);
  l.bedside=h.field;l.bedside.partition=r.partition;findElevation(l);
  for(const item of h.items)item.field=h.field;
  mount(h,'press',x-1.42,r.partition+.338,0);
  return true;
 }
 function vinyl(B,unit,y,floor,k){
  if((globalThis.CompactCity?B.i!==6||B.j!==5:B.i!==15||B.j!==10)||floor!==1||k!==1)return false;
  const h=create('AH-R0069',y,B.bld);
  const x=unit.x1-2.50,z=unit.z1-2.0,deskX=unit.x0+4.89;
  mount(h,'bed',x,z,0,false);
  mount(h,'nightstand',x-1.026,z+1.26,pi,.77);
  mount(h,'desk',deskX,unit.z1-.447,pi,.477);
  h.chair=StreetFurniture.furnish(chairs,'bentwood-chair',deskX+.17,y,unit.z1-1.26,0,{site:'vinyl-house-1B'});
  mount(h,'press',unit.x0+.35,z-3.09,pi/2);
  // South light on the map table. Leave the north passage to the bath
  // clear even with the desk chair a further 50 cm out.
  const lounge=unit.x0+9.43;
  mount(h,'rug',lounge,z-2.72,0);
  h.loose=[['sofa',z-3.32],['coffee-table',z-2.09]].map(([id,at])=>
   StreetFurniture.furnish(RoomFurniture,id,lounge,y,at,0,{site:'vinyl-house-1B-'+id,variant:1}));
  return true;
 }
 // The west middle cottage already has a sofa and rug in the kitchen.
 // The resident mends household linens at the side sash.
 function cottage(B,p,x,z){
  const h=create(null,.262,B.bld),u=x-p.w+.643;
  mount(h,'desk',u,z+3.31,pi/2,.4745);
  h.chair=StreetFurniture.furnish(chairs,'bentwood-chair',u+.86,h.y,z+3.5,-pi/2,{site:'garden-west-2'});
 }
 function fixture(f){
  const group=new T.Group(),task=f.task;
  group.name='Mounted '+f.id;group.applyMatrix4(f.frame);
  if(f.light){
   const base=CottageFittings.finishes().finish;
   const shade=base.clone();
   shade.side=T.DoubleSide;shade.emissive.setHex(0xffba60);
   if(f.field)linenShade(shade);
   const b=new Batch();
   if(!task)b.rod([.098,.823,-.026],[.098,.996,-.026],.125,0xffeaca,linen,32,.097,true);
   b.add(new T.SphereGeometry(task?.029:.032,12,8),...(task?[.274,1.137,-.043]:[.098,.897,-.026]),paper,glaze);
   f.diffuser=new T.Mesh(b.geometry(),shade);f.diffuser.name='Bulb and shade';group.add(f.diffuser);
   const rocker=new Batch();rocker.box(0,0,0,.038,.019,.017,brass,steel);
   if(f.field){
    rocker.box(0,.0046,.0089,.0016,.0055,.001,paper);
    rocker.add(new T.TorusGeometry(.0029,.00071,5,16),0,-.004,.0089,paper);
   }else rocker.box(0,.004,.009,.019,.003,.002,ink);
   f.rocker=new T.Mesh(rocker.geometry(),f.field?f.field.receive(base):base);f.rocker.name='Brass rocker';
   f.rocker.position.fromArray(f.switchAt);group.add(f.rocker);
  }
  return group;
 }
 function refresh(x,y,z){
  for(const h of homes)for(const f of h.items){
   const d=(x-f.x)**2+(y-f.y)**2+(z-f.z)**2;
   const lit=f.light&&f.on&&cityPowerAt(f.light.x,f.light.z);
   if(f.light)f.light.disabled=!lit;
   if(f.light&&f.field)f.field.source.value.w=lit?.71:0;
   if(d>(f.field&&lookout?.l.lookoutMeshes?115:68)**2){
    if(f.group?.parent)scene.remove(f.group);
    continue;
   }
   if(!f.group)f.group=fixture(f);
   const near=d<((f.near?14:11)**2);
   if(near!==f.near){
    if(f.mesh)f.group.remove(f.mesh);
    f.near=near;f.mesh=meshFor(f.id,near,f.parameter);
    if(f.field)f.mesh.material=f.field.receive(f.mesh.material);
    f.group.add(f.mesh);
   }
   if(!f.group.parent)scene.add(f.group);
   if(f.light){
    f.diffuser.material.emissiveIntensity=lit?(f.field?1.86:1.04):0;
    f.rocker.rotation.x=f.on?-.39:.39;
   }
  }
 }
 function interaction(pos){
  const appliance=CottageFittings.handleAction(pos);if(appliance)return appliance;
  for(const h of homes){
   if(Math.abs(h.y-pos.y)>.15)continue;
   for(const f of h.items){
    if(!f.target)continue;
    const {x,y,z}=f.target;
    // A small forward lean gives a hand path
    // under 0.84 m from the lowered shoulder. Test the whole approach.
    if((pos.x-x)*f.frame.elements[8]+(pos.z-z)*f.frame.elements[10]<=0||Math.hypot(pos.x-x,pos.z-z,pos.y+1.13-y)>.84||
       rayWorld(pos.x,pos.z,x,z,pos.y+1.13,y,.006)<.99)continue;
    const name=f.task?'DESK LAMP':'BEDSIDE LAMP';
    return {hot:true,label:'TURN '+name+(f.on?' OFF':' ON'),fn:()=>{
     f.on=!f.on;INTERIORS.clock=0;
     if(f.on&&!cityPowerAt(f.light.x,f.light.z))toast('No power',1100);
     globalThis.commonstreetAgentEvent?.('home-light',{personId:h.personId,fixture:f.id,on:f.on});
    }};
   }
  }
  return null;
 }
 return {cove,vinyl,cottage,receivers,elevation,interaction,refresh,homes};
})();
