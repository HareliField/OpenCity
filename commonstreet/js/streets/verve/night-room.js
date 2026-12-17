/* 105 Verve Street. At the entrance, +Z looks out onto the pavement.
 * All geometry is local to the shop centre, heights above street datum.
 * A floor, an aisle, the opening and all furniture share these dimensions. */
globalThis.NightShift=(()=>{
 const T=THREE,F=.174,pi=Math.PI,ivory=0xf8e7c9,ink=0x292423,red=0x792e29,oak=0x905136,brass=0xc69350;
 const white=[1001,998,10,10],grain=[10,773,810,239],wall=[8,520,688,242],floor=[8,8,1008,502];
 const {batch,random,plane,cube,rod}=ShopGeometry.create({blank:white,stone:grain});
 const lights=[-2.35,0,2.35],tables=[-3.30,3.30];
 const here={x:244,z:356.45};
 let live;
 // The floor borders follow the room. Individual glazed tiles vary slightly
 // in tone. All boards and joinery use the same lengthwise walnut sample.
 function atlas(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d');if(!g)return null;
  const rand=random(105);
  function rect(col,...args){g.fillStyle=col;g.fillRect(...args);}
  rect('#ffffff',0,0,1024,1024);
  rect('#867765',0,0,1024,769);
  for(let i=0;i<144;i++)for(let j=0;j<100;j++){
   const k=Math.min(i,j,143-i,99-j);
   const border=k===6||k===10||k===8&&(i+j)%2===0;
   const shade=border?['#54302b','#693026','#753a32']:['#e0d5c1','#d9cebc','#e6ddcd','#cabfae','#dbcebc'];
   const x=8+7*i,y=8+5.02*j;
   rect(shade[Math.floor(rand()*shade.length)],x,y,6.5,4.65);
   rect('#ffffff38',x+.4,y+.15,5.7,.35);
  }
  for(let i=0;i<64;i++)for(let j=0;j<22;j++){
   const x=8+10.75*i,y=520+11*j;
   rect(j===9||j===21?'#732c28':['#fff2d9','#fff5df','#ffefd0','#f8e6cc'][Math.floor(rand()*4)],x,y,10.25,10.5);
   rect('#ffffff54',x+.5,y+.36,9,.7);rect('#48332238',x+.5,y+9.8,9,.65);
  }
  rect('#efded0',0,770,830,254);
  for(let i=0;i<1800;i++){
   const x=rand()*1160-340,y=773+rand()*242;
   g.strokeStyle=i%3?'#441f101a':'#fff6d940';g.lineWidth=.28+rand()*.8;g.beginPath();
   for(let j=0;j<19;j++)g.lineTo(x+j*19,y+1.75*Math.sin(.57*j+y*.13)+rand()*.48);
   g.stroke();
  }
  rect('#183633',715,520,301,217);
  g.textAlign='center';g.fillStyle='#fff3d6';g.font='italic 36px Georgia,serif';g.fillText('Night Shift',866,581);
  rect('#cb9b5d',745,607,241,2);g.font='18px Georgia,serif';
  g.fillText('FRESH RINGS',866,651);g.fillText('BAKED HERE',866,693);
  const tex=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);tex.encoding=T.sRGBEncoding;tex.anisotropy=8;return tex;
 }
 function finishes(room){
  const map=atlas(),m={};
  for(const [key,name,roughness,metalness] of [
   ['wood','Oiled walnut and printed paper',.58,.02],['enamel','Glazed tile and baked enamel',.30,.08],
   ['metal','Spun bronze and darkened steel',.36,.67],['screen','Customer display',.36,0],['light','Opal diffusers',.37,0]]){
   const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness});
   mat.name=name;
   if(key==='light'){mat.emissive.setHex(0xffc584).convertSRGBToLinear();mat.emissiveIntensity=1.35;}
   if(key==='screen'){mat.emissiveMap=map;mat.emissive.setHex(0xffffff);}
   m[key]=room?roomLightMaterial(mat,room):mat;
  }
  return m;
 }
 function envelope(b,solid){
  b.add(cube,'enamel',0xffffff,0,F-.013,-3.23,9.30,.026,6.83,floor);
  b.add(cube,'wood',0xfff2de,0,3.595,-3.325,9.30,.15,6.65,white);
  b.add(cube,'enamel',0xffffff,0,1.847,-6.565,9.30,3.346,.17,wall);
  solid(-4.65,4.65,6.48,7.65,F,4.1);
  for(const s of [-1,1]){
   const x=s*4.565;
   b.add(cube,'enamel',0xffffff,x,1.847,-3.24,.17,3.346,6.48,wall);
   solid(x-.085,x+.085,0,6.48,F,3.52);
   for(const [h,y,d,col] of [[.126,F+.063,.035,ink],[.11,3.465,.083,0x5b3123],[.018,3.403,.052,brass]])
    b.box(col,s*(4.48-d/2),y,-3.24,d,h,6.48);
  }
  // Wall menus have separate timber rails and stay clear of the doorway.
  for(const s of [-1,1]){
   b.box(0x4e2c1e,s*4.44,1.83,-1.36,.08,.816,1.108);
   b.add(plane,'wood',0xffffff,s*4.399,1.83,-1.36,1.04,.753,1,[716,521,299,215],[0,-s*pi/2,0]);
   solid(s*4.439-.041,s*4.439+.041,.806,1.914,1.422,2.238);
  }
  // Brass shelf rails terminate either side of the steel extraction duct.
  for(const [a,c] of [[-4.16,-.11],[2.48,4.13]]){
   b.line(brass,[a,2.95,-6.393],[c,2.95,-6.393],.019);
   for(const x of [a,c]){
    b.line(brass,[x,2.95,-6.48],[x,2.95,-6.393],.018);
    b.line(brass,[x,2.95,-6.48],[x,2.95,-6.463],.045);
   }
   solid(a-.045,c+.045,6.374,6.48,2.905,2.995);
  }
  for(const x of lights){
   b.turn('metal',ink,x,3.52,-2.72,[[0,-.039],[.06,-.039],[.065,0]],12);
   b.line(ink,[x,3.481,-2.72],[x,2.91,-2.72],.009);
   b.turn('enamel',0x1f4139,x,2.72,-2.72,[[.253,0],[.249,.022],[.19,.079],[.08,.127],[.062,.172],[.052,.197],[0,.197]],24);
   b.turn('metal',brass,x,2.72,-2.72,[[.254,-.009],[.254,.002]],24);
   b.turn('light',ivory,x,2.72,-2.72,[[0,-.028],[.18,-.014],[.252,-.009]],24);
   solid(x-.254,x+.254,2.466,2.974,2.692,2.917);
   solid(x-.012,x+.012,2.708,2.732,2.917,3.52);
  }
  for(const x of [-3.6,-1.2,1.2,3.6])for(const z of [-1.27,-4.79]){
   b.turn('metal',ink,x,3.52,z,[[.073,-.015],[.091,-.015],[.091,0]],12);
   b.turn('light',ivory,x,3.52,z,[[0,-.018],[.073,-.015]],12);
  }
 }
 function till(b,solid){
  const x=-1.764,z=-3.72;
  b.box(0x302523,x,.247,z,1.406,.146,.679);
  b.box(oak,x,.68,z,1.49,.72,.74);
  for(const side of [-1,1]){
   b.box(0x533223,x+side*.355,.68,z+.377,.659,.63,.014);
   b.box(0x824329,x+side*.355,.68,z+.391,.617,.58,.014);
  }
  b.box(0x85472a,x,1.072,z,1.586,.064,.864);
  b.metal(brass,x,1.046,z+.434,1.578,.013,.006);
  solid(x-.793,x+.793,3.286,4.152,F,1.104);
  b.metal(ink,x,1.12,z,.312,.032,.244);
  b.line(ink,[x,1.136,z-.065],[x,1.364,z-.065],.027);
  b.line(ink,[x,1.364,z-.065],[x,1.364,z-.017],.023);
  b.metal(0x282321,x,1.364,z,.38,.249,.046,[-.16,0,0]);
  b.add(plane,'screen',0xffffff,x,1.368,z+.025,.356,.22,1,[716,521,299,215],[-.16,0,0]);
  solid(x-.2,x+.2,3.59,3.86,1.104,1.52);
  for(const dx of [-.611,-.462]){
   for(let i=0;i<6;i++)b.turn('wood',red,x+dx,1.104+i*.016,z+.14,
    [[.032,0],[.046,.109],[.048,.113],[.042,.115],[.038,.085],[0,.081]],12);
   b.turn('wood',ivory,x+dx,1.184,z+.14,[[.048,.107],[.049,.114],[.042,.114]],12);
  }
  for(let j=0;j<5;j++)b.box(0xc4965d,x+.50+j*.013,1.268,z-.056*j,.252,.328,.053,white);
  solid(x-.67,x-.406,3.52,3.64,1.104,1.30);
  solid(x+.374,x+.68,3.68,3.98,1.104,1.432);
 }
 function seating(root,m,b,solid){
  const chairs=[];
  for(const x of tables){
   const z=-1.316;
   b.turn('metal',ink,x,F,z,[[.29,0],[.29,.023],[.14,.045],[.07,.075],[.04,.14],[.04,.666],[.20,.708],[0,.708]],22);
   b.turn('wood',oak,x,F,z,[[0,.708],[.394,.708],[.404,.718],[.404,.749],[.397,.755],[0,.755]],32);
   b.turn('metal',brass,x,F,z,[[.405,.717],[.405,.723]],32);
   solid(x-.404,x+.404, .912,1.72,F,F+.755);
   const pot=x+Math.sign(x)*.12;
   b.turn('enamel',ivory,pot,F+.755,z,[[.059,0],[.078,.159],[.061,.178],[.043,.19],[.043,.155],[0,.15]],15);
   for(let j=0;j<5;j++){
    const tip=[pot+.121*Math.sin(j*4),F+1.068+.064*Math.cos(j*3),z+.114*Math.cos(j*4)];
    b.line(0x446546,[pot,F+.909,z],tip,.0035);
    for(let i=0;i<4;i++)
     b.add(rod,'wood',i===3?0xd38c26:0xffd66a,tip[0]+Math.sin(i*2)*.023,tip[1],tip[2]+Math.cos(i*2)*.023,.024,.025,.023,white);
   }
   solid(pot-.08,pot+.08,1.236,1.396,F+.755,F+.945);
   for(const s of [-1,1]){
    const c=batch(root,m,'Steam bent café chair',2),node=c.node;
    c.turn('wood',0x693b23,0,0,0,[[0,.417],[.203,.417],[.213,.426],[.21,.458],[0,.463]],20);
    for(const a of [-1,1])for(const k of [-1,1])
     c.line(0x603521,[a*.158,.016,k*.164],[a*.111,.417,k*.118],.017,'wood');
    for(const a of [-1,1])c.line(0x714125,[a*.168,.438,-.13],[a*.168,.719,-.183],.019,'wood');
    const back=new T.TorusGeometry(.168,.019,6,16,pi);
    c.add(back,'wood',oak,0,.719,-.183,1,1,1,white);
    c.line(oak,[-.168,.673,-.174],[.168,.673,-.174],.023,'wood');
    for(const a of [-1,1])for(const k of [-1,1])c.line(ink,[a*.158,0,k*.164],[a*.158,.02,k*.164],.016);
    c.finish();node.position.set(x+s*.72,F,z);node.rotation.y=-s*pi/2;chairs.push(node);
   }
  }
  return chairs;
 }
 function build(room){
  const root=new T.Group(),m=finishes(room),solids=[];
  const solid=(...row)=>solids.push(row);
  root.name='Night Shift • service room';
  const b=batch(root,m,'Mosaic, service counter, pendants and tables',1);
  envelope(b,solid);till(b,solid);
  const chairs=seating(root,m,b,solid);
  b.finish();
  const cases=NightCases.build(room),kitchen=NightKitchen.build(room);
  root.add(cases,kitchen);
  solids.push(...cases.userData.solids,...kitchen.userData.solids);
  Object.assign(root.userData,{solids,chairs,light:m.light,screen:m.screen,cases,kitchen});
  return root;
 }
 function place(block,M,u0,u1,depth){
  if(live||Math.abs(u1-u0-9.3)>.00001||Math.abs(depth-6.65)>.00001)throw Error('Unexpected Night Shift bay');
  const center=(u0+u1)/2,point=(x,v)=>lpt(M,center+x,v);
  const at=point(0,0),yaw=Math.atan2(M.elements[8],M.elements[10]);
  if(Math.hypot(at.x-here.x,at.z-here.z)>.001||Math.abs(yaw-pi/2)>.001)throw Error('Wrong Night Shift address');
  const room=shopLightingRoom(M,u0,u1,depth);
  weatherCeilings.push({...lrect(M,u0,u1,-.08,depth),h:3.67});
  (block.shopFloors||=[]).push({...lrect(M,u0,u1,-.19,depth),y:F,y0:.148,h:F});
  const root=build(room),d=root.userData;
  root.position.copy(at);root.rotation.y=yaw;scene.add(root);root.updateMatrixWorld(true);
  const front=NightFront.place(block,M,u0,u1,room);
  for(const [a,b,c,e,lo,hi] of d.solids)addRoomCollider(block,M,a+center,b+center,c,e,hi,lo);
  for(const node of d.chairs){
   const heading=node.rotation.y+yaw;
   scene.attach(node);
   const {x,y,z}=node.position;
   registerLooseFixture(node,'seat',x,y,z,heading,[.436,.906,.436],5.4);
   node.userData.screenBounds=new T.Box3().setFromObject(node);
   globalThis.CityView?.screen(node,node.userData.screenBounds,2);
  }
  for(const node of root.children)globalThis.CityView?.screen(node,new T.Box3().setFromObject(node),1);
  function lamp(x,y,v,colour,intensity,reach,display=false){
   const p=point(x,v);INTERIORS.emitters.push({x:p.x,y,z:p.z,colour,intensity,reach,display});
  }
  for(const x of lights)lamp(x,2.62,2.72,0xffd099,1.30,6.1);
  for(const x of [-2.4,2.4])lamp(x,3.2,4.94,0xffefce,.87,5.2);
  for(const x of [.17,2.45])lamp(x,1.42,3.42,0xffd692,.72,2.33,true);
  const pay=point(-1.76,3.02),switchAt=point(3.54,5.17);
  live={root,front,room,...d,contact:null,lastSale:null,impacts:0,near:false};
  worksPanel(pay.x,F,pay.z,()=>{
   const q=NightCases.next(d.cases);
   return q?'BUY '+q.flavor.toUpperCase()+' · $'+q.price.toFixed(2):'SOLD OUT';
  },()=>{
   const q=NightCases.next(d.cases);if(!q)return toast('Sold out',1200);
   if(!payAtCounter(pay.x,pay.z,'DOUGHNUT',q.flavor,q.price,4))return;
   live.lastSale=NightCases.take(d.cases);
  },1.16);
  worksPanel(switchAt.x,F,switchAt.z,()=>d.kitchen.userData.state.running?'STOP MIXER':'START MIXER',()=>{
   const state=d.kitchen.userData.state;
   if(!state.power)return toast('Mixer offline',1200);
   toast(NightKitchen.toggle(d.kitchen)?'Mixing':'Mixer stopping',1000);
  },.93);
  step(0,weather);return root;
 }
 // Reduce only the display detail. Keep stock, lighting, supports, motors,
 // temperatures and collision geometry on the same shop instance.
 function step(dt,w){
  if(!live)return;
  const {cases,kitchen,front,light}=live,power=!!cityPowerAt(here.x,here.z);
  if(live.power!==power){
   live.power=power;
   NightCases.setPower(cases,power);
   light.emissiveIntensity=power?1.35:0;
   live.screen.emissiveIntensity=power?.65:0;live.screen.color.setScalar(power?.7:.025);
  }
  NightFront.setPower(front,power,w.lamps);
  NightKitchen.step(kitchen,dt,{power,temperature:w.temperature});
  const eye=typeof camera!=='undefined'?camera.position:player.pos;
  const range=Math.hypot(eye.x-(here.x-3.7),eye.y-1.52,eye.z-here.z);
  const near=range<(live.near?13:11);
  const side=here.z-eye.z;
  const counterRange=Math.hypot(eye.x-here.x+3.72,eye.y-1.42,Math.min(Math.abs(side-.17),Math.abs(side-2.45)));
  live.near=near;NightCases.lod(cases,near,counterRange);NightKitchen.detail(kitchen,near);
  if(dt>0&&Number.isFinite(dt)){
   observeContact(player.pos,player.car,dt);
   NightCases.step(cases,dt);
  }
 }
 // Contact is sampled after the normal walking solver has stopped the
 // visitor at the cabinet. Use the preceding approach velocity, never
 // accumulate impulses from somebody standing still against the glass.
 function observeContact(pos,car,dt){
  const old=live.contact;
  if(car||Math.abs(pos.y-F)>1.18||Math.abs(pos.z-here.z)>5||Math.abs(pos.x-here.x+3.72)>2.5){
   live.contact=null;return;
  }
  const x=here.z-pos.z,z=pos.x-here.x;
  let nearest=Infinity,cx,cz;
  for(const [l,r,a,b] of live.cases.userData.solids){
   const u=T.MathUtils.clamp(x,l,r),v=T.MathUtils.clamp(z,-b,-a);
   const d=Math.hypot(x-u,z-v);
   if(d<nearest){nearest=d;cx=u;cz=v;}
  }
  // Reject discontinuities and require a new approach after contact.
  const previous=old&&old.dt<=.125&&Math.hypot(x-old.x,z-old.z)<=10.5*old.dt;
  const vx=previous?(x-old.x)/old.dt:0,vz=previous?(z-old.z)/old.dt:0;
  let latched=!!(previous&&old.latched&&nearest<.42);
  if(nearest<=.365&&nearest>.33&&!latched&&previous){
   latched=true;
   const nx=(cx-x)/nearest,nz=(cz-z)/nearest;
   const speed=Math.max(nx*vx+nz*vz,nx*old.vx+nz*old.vz);
   if(speed>.85&&NightCases.impact(live.cases,cx,42*speed*nx,42*speed*nz))live.impacts++;
  }
  live.contact={x,z,vx,vz,latched,dt};
 }
 function report(){
  if(!live)return null;
  return {power:live.power,near:live.near,stock:NightCases.stock(live.cases),next:NightCases.next(live.cases),
   lastSale:live.lastSale,impacts:live.impacts,kitchen:{...live.kitchen.userData.state}};
 }
 // The only opening is at the street. When the entire main-eye cone
 // points into the shop, the three opaque walls, floor and ceiling
 // separate this space from every other fitted business. Do not alter
 // the shadow draw, a clipped reflection, a doorway view or the camera.
 const vp=new T.Matrix4(),ray=new T.Vector3();
 function enclosed(eye){
  if(!live||!eye.isPerspectiveCamera||eye.near>.19||!live.root.visible||
     !live.root.children[0].visible||Math.abs(eye.projectionMatrix.elements[2])>0||
     Math.abs(eye.projectionMatrix.elements[6])>0)return false;
  const p=eye.matrixWorld.elements;
  if(p[12]<237.82||p[12]>243.70||p[13]<.49||p[13]>3.20||Math.abs(p[14]-here.z)>4.16)return false;
  vp.copy(eye.projectionMatrix).invert();
  for(let i=0;i<4;i++){
   ray.set(i&1?1:-1,i&2?1:-1,.5).applyMatrix4(vp).transformDirection(eye.matrixWorld);
   if(!(ray.x<-.008))return false;
  }
  return true;
 }
 // Intersection bounds include the wall thickness and air on both sides.
 // Other passes see the complete street. The street-facing opening itself
 // is never used to reject anything.
 const roomVolume=new T.Box3(new T.Vector3(237.25,.08,351.70),new T.Vector3(244.16,3.70,361.20));
 function volume(eye){return enclosed(eye)?roomVolume:null;}
 function cull(scene,eye,hidden){
  if(!enclosed(eye))return;
  function hide(o){
   if(o?.parent===scene&&o.visible){o.visible=false;hidden.push(o);}
  }
  // Avenue trees and planting stand outside the tiled envelope. Their
  // separate shadow draw still shades the window and the floor.
  if(typeof CITY_FOREST!=='undefined')for(const sector of CITY_FOREST.sectors)
   for(const group of sector.lods)hide(group);
  for(const room of SHOP_ROOMS){
   if(room===live.room)continue;
   // Only anchored fittings. A loose chair or broken pane could be
   // transported into this space and must retain independent visibility.
   hide(room.verve);hide(room.ferris);hide(room.juniper);hide(room.mare);hide(room.bookseller);
  }
  if(typeof ShopShifts!=='undefined')for(const row of ShopShifts.records){
   // These are stationary leases, with arms and clothing inside 2.36 m.
   if(Math.abs(row.z-here.z)>7||row.x>246.5||row.x<235)hide(row.live?.actor?.root);
  }
 }
 return {build,place,step,report,cull,enclosed,volume};
})();
