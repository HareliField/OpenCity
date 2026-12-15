/* Wharf 02 inspection bay. Metres from RepairYard's northwest corner.
 * The plates sit in the slab, with no lift or change to wheel support. */
globalThis.GarageReview=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('garage')!=='review')return null;
 const T=THREE,iron=0x303336,steel=0x7e7e74,chrome=0xcac7bb,amber=0xe8b649;
 const lane=11,stop=9.28,spacing=.84,halfWidth=.39,halfLength=.67;
 const tracks=new WeakMap(),scale=16,width=8*scale,height=12*scale;
 const pixels=new Uint8Array(width*height*4),film=new T.DataTexture(pixels,width,height,T.RGBAFormat);
 const damp=new Uint16Array(width*height);
 film.minFilter=film.magFilter=T.LinearFilter;film.needsUpdate=true;
 let station=null,drying=0,count=0;
 function connect(origin,yard,signal,update){
  station={origin,yard,signal,update};
 }
 function power(on){
  const {yard,signal}=station;
  // One pair of pressure plates. Amber asks for alignment. Red means stop.
  const state=!on?'off':yard.loaded?'stop':'align';
  if(yard.signal===state)return;
  yard.signal=state;
  signal.emissive.setHex(!on?0:yard.loaded?0xff1104:0xff8b07);
  signal.emissiveIntensity=on?2.6:0;
 }
 // The mask covers x=7..15, z=-3..9. Keep a stationary contact clean.
 // Tyres recharge outside, then dry over the first few metres under cover.
 function roll(wheel,x,z,dt){
  if(x<7||x>15||z< -3||z>9){tracks.delete(wheel);return false;}
  const last=tracks.get(wheel);
  const d=last?Math.hypot(x-last.x,z-last.z):Infinity;
  if(d>1.5||!last){
   tracks.set(wheel,{x,z,water:0});return false;
  }
  last.water=Math.max(0,last.water-dt*.035);
  if(d<.045)return false;
  const n=Math.ceil(d*scale),dx=(x-last.x)/n,dz=(z-last.z)/n,weight=d*scale/n;
  let changed=false;
  for(let i=0;i<n;i++){
   last.x+=dx;last.z+=dz;
   last.water=last.z<0?weather.wetness:Math.max(0,last.water-d/n*.164);
   if(last.water<.04)continue;
   const u=(last.x-7)*scale,v=(last.z+3)*scale;
   for(let a=Math.max(0,Math.floor(u)-2);a<Math.min(width,u+2);a++)
    for(let b=Math.max(0,Math.floor(v)-2);b<Math.min(height,v+2);b++){
     const q=(b*width+a)*4,r=(a+.5-u)**2+(b+.5-v)**2;
     if(r>=3.6)continue;
     const water=Math.round((3.6-r)*9*last.water*weight);
     if(!water)continue;
     if(!pixels[q])damp[count++]=q/4;
     pixels[q]=Math.min(255,pixels[q]+water);
     changed=true;
    }
  }
  return changed;
 }
 function step(dt){
  if(!station)return;
  const {origin:[X,Y,Z],yard,update}=station;
  let fresh=false;
  // Unloading a parked vehicle clears the suspension rays. Retain its
  // last measured load only while that same car is asleep in place.
  const parked=station.parked,c=parked?.car;
  if(c&&(c.driver||!cars.includes(c)||c.phys&&c.body.sleepState!==CANNON.Body.SLEEPING||
   c.pos.distanceToSquared(parked.pos)>.0001||Math.abs(c.h-parked.h)>.005))station.parked=null;
  yard.loaded=!!station.parked;
  for(const car of PH.cars){
   const p=car.body.position;
   if(Math.abs(p.x-X-lane)>8||Math.abs(p.z-Z-4)>12)continue;
   let contact=0;
   for(const wheel of car.veh.wheelInfos){
    const hit=wheel.raycastResult;
    if(!hit.body||wheel.suspensionForce<30||Math.abs(hit.hitPointWorld.y-Y)>.035){
     tracks.delete(wheel);continue;
    }
    const x=hit.hitPointWorld.x-X,z=hit.hitPointWorld.z-Z;
    if(roll(wheel,x,z,dt))fresh=true;
    if(wheel.isFrontWheel&&Math.abs(z-stop)<=halfLength&&Math.abs(Math.abs(x-lane)-spacing)<=halfWidth)
     contact|=x<lane?1:2;
   }
   if(contact===3){
    yard.loaded=true;
    if(!station.parked&&!car.driver&&car.body.sleepState===CANNON.Body.SLEEPING)
     station.parked={car,pos:car.pos.clone(),h:car.h};
   }
  }
  update();
  if(!count)return;
  drying+=dt;
  if(drying>=.25){
   const drop=Math.floor(drying*8);drying-=drop/8;
   // Visit only damp texels. Compact the index list as patches dry.
   let keep=0;
   for(let i=0;i<count;i++){
    const p=damp[i],q=p*4;
    if(pixels[q]>drop){pixels[q]-=drop;damp[keep++]=p;}
    else pixels[q]=0;
   }
   count=keep;
   film.needsUpdate=true;
  }else if(fresh)film.needsUpdate=true;
 }
 // Reuse the existing slab and brick batches, weather clock and grain.
 function weatherFinish(sh,key){
  if(key!=='brick'&&key!=='cast')return '';
  const brick=key==='brick';
  const uniforms=brick?'uniform float sillWet,sillRain;':'uniform sampler2D tyreWater;';
  if(brick){
   const climate=typeof climateUniforms==='undefined'?null:climateUniforms;
   sh.uniforms.sillWet=climate?.uWetness||{value:0};
   sh.uniforms.sillRain=climate?.uRain||{value:0};
  }else sh.uniforms.tyreWater={value:film};
  // These two paths start at the exposed ends of projecting sills.
  // Limit to their outward faces and the courses below the drip edge.
  const finish=brick?`
   if(p.y<1.761&&((p.z<-.99&&vYardN.z<-.9)||(p.x>32.99&&vYardN.x>.9))){
    float foot=1.-smoothstep(.02,1.74,p.y);
    float sillEnd=p.x>32.99?abs(p.z-2.78):abs(p.x-31.43);
    float run=1.-smoothstep(.026,.17+.25*foot,sillEnd+.125*(salt-.5)+.09*(streak-.5));
    float wet=run*(.16+.48*sillWet+.21*sillRain);
    diffuseColor.rgb*=1.-wet*(.67+.33*patches);
   }`:`
   if(p.y<.012&&vYardN.y>.9&&p.x>7.&&p.x<15.&&p.z<9.&&p.z>=-3.){
    float water=texture2D(tyreWater,(p.xz-vec2(7.,-3.))/vec2(8.,12.)).r;
    diffuseColor.rgb*=1.-water*(.49+.21*salt);
   }`;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+uniforms);
  return finish;
 }
 function markLane(g){
  g.save();
  g.fillStyle='#ecc25c';g.globalAlpha=.83;
  for(const side of [-1,1]){
   const x=lane+side*spacing;
   // Broken lead-in and a pair of worn corners around each embedded frame.
   for(let i=0;i<6;i++)g.fillRect(x-.052,3.5+i*.77,.104,.36);
   for(const u of [-1,1])for(const v of [-1,1]){
    const a=x+.525*u,b=stop+.8*v;
    g.fillRect(a,b,-u*.31,-v*.094);g.fillRect(a,b,-u*.094,-v*.29);
   }
   g.fillRect(lane+side*1.48,stop-.069,side*.8,.138);
   g.fillRect(x-.395,stop-.96,.79,.121);
   for(let k=0;k<110;k++)g.clearRect(x-.4+k*.21%.8,stop-.96+k*k*.017%.127,.021,.022);
  }
  g.translate(lane,stop+1.9);g.rotate(Math.PI);
  g.font='900 .87px Arial';g.textAlign='center';g.fillText('STOP',0,0);
  for(let i=0;i<350;i++)g.clearRect(-1.25+i*1.67%2.5,-.69+i*i*.037%.77,.035,.024);
  g.restore();
 }
 // Rolled chequer tread with two polished wheel paths. The plate, frame
 // and recessed heads are bonded to the slab, all within 5 mm of its face.
 function tread(){
  const mat=new T.MeshStandardMaterial({roughness:.56,metalness:.45,color:0x646663});
  if(typeof document==='undefined')return mat;
  const c=document.createElement('canvas');c.width=256;c.height=440;
  const g=c.getContext('2d'),relief=document.createElement('canvas');
  relief.width=c.width;relief.height=c.height;
  const h=relief.getContext('2d');
  h.fillStyle='#555';h.fillRect(0,0,256,440);
  const wear=g.createLinearGradient(0,0,256,0);
  for(const [p,c] of [[0,'#38332e'],[.2,'#545450'],[.43,'#888881'],[.67,'#767770'],[1,'#3d3a35']])wear.addColorStop(p,c);
  g.fillStyle=wear;g.fillRect(0,0,256,440);
  for(let i=0;i<14;i++)for(let j=0;j<24;j++){
   for(const ctx of [g,h]){
    ctx.save();ctx.translate(10+i*18,12+j*18);ctx.rotate((i+j)%2?.68:-.68);
    ctx.fillStyle=ctx===h?'#ccc':'#929487';
    ctx.beginPath();ctx.ellipse(0,0,7,2.1,0,0,2*Math.PI);ctx.fill();ctx.restore();
   }
  }
  // Captive rubber insert and countersunk corner sockets, drawn in the
  // same UV space as the diamonds to keep their profiles in grazing light.
  for(const ctx of [g,h]){
   ctx.fillStyle=ctx===h?'#222':'#1e1e1c';ctx.fillRect(73,30,110,380);
   for(let i=0;i<34;i++){
    ctx.fillStyle=ctx===h?'#999':i%5?'#343432':'#3d3935';
    ctx.fillRect(76,34+i*11,104,8);
   }
   for(const x of [17,239])for(const y of [16,424]){
    ctx.fillStyle=ctx===h?'#111':'#25221f';
    ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();
   }
  }
  for(let k=0;k<8300;k++){
   g.fillStyle=k%5?'#332923':'#d3c8aa';g.globalAlpha=.15;
   g.fillRect(k*91.718%256,k*k*1.331%440,1+k%3,1+k%6);
  }
  mat.color.setHex(0xffffff);mat.map=new T.CanvasTexture(c);mat.map.encoding=T.sRGBEncoding;mat.map.anisotropy=8;
  mat.bumpMap=new T.CanvasTexture(relief);mat.bumpScale=.0016;mat.bumpMap.anisotropy=4;
  return mat;
 }
 function fit(m,trim,detail,solid){
  m.plate=tread();
  m.signal=new T.MeshStandardMaterial({roughness:.22,color:0x391a0c});
  for(const s of [-1,1]){
   const x=lane+s*spacing;
   trim.box(m.metal,iron,x-.448,x+.448,.004,.006,stop-.73,stop+.73);
   trim.add(m.plate,new T.BoxGeometry(2*halfWidth,.002,2*halfLength),[x,.007,stop]);
   for(const u of [-1,1]){
    const a=x+u*.419;
    trim.box(m.metal,steel,a-.02,a+.02,.006,.008,stop-.721,stop+.721);
    const z=stop+u*.698;
    trim.box(m.paint,amber,x-.399,x+.399,.006,.008,z-.019,z+.019);
    for(const t of [-1,1]){
     const bolt=x+u*.338,v=stop+t*.621;
     detail.tube(m.metal,chrome,[bolt,.008,v],[bolt,.009,v],.021,10);
     detail.add(m.metal,new T.CircleGeometry(.009,6),[bolt,.0093,v],iron,[-Math.PI/2,0,0]);
    }
   }
   // Lower face of each rubber buffer meets the leaf at full travel.
   const jamb=lane+s*2.806;
   trim.box(m.metal,iron,jamb-.06,jamb+.06,6.93,7.02,.305,.485);
   solid(jamb-.06,jamb+.06,6.93,7.02,.305,.485);
   // Each lens sits in a hood above the stop, bonded to the rear lintel.
   const lamp=lane+s*.84;
   trim.tube(m.metal,iron,[lamp,2.29,14.76],[lamp,2.29,14.48],.226,16);
   trim.tube(m.signal,0xffffff,[lamp,2.29,14.48],[lamp,2.29,14.45],.162,16);
   trim.box(m.metal,steel,lamp-.24,lamp+.24,2.513,2.54,14.36,14.76);
   solid(lamp-.24,lamp+.24,2.06,2.54,14.36,14.76);
  }
  // Sheet laps and discoloured return against the surviving western
  // eave only. The exposed first truss and the gap at the ridge stay open.
  for(const [start,end] of [[3.31,7.22],[7.22,11.09],[11.09,14.92]]){
   trim.box(m.metal,steel,20,20.025,6.57,6.91,start,end);
   trim.box(m.metal,0x736556,20,20.23,6.61,6.64,start,end,[0,0,Math.atan(1.89/6.5)]);
   trim.box(m.metal,iron,20.025,20.064,6.601,6.92,start,start+.067);
  }
 }
 function job(m,d,solid,z,top,bottom){
  // One ring spanner on its folded rag. The vacant hook and rubbed
  // outline reference precisely the same centres as its two ends.
  const box=(c,...bounds)=>d.box(m.metal,c,...bounds);
  const x=19.23,y=1.065,a=z-.18,b=a+top-bottom;
  box(0x92866e,19.578,19.58,bottom,top,z-.019,z+.019);
  box(iron,19.51,19.58,top+.007,top+.023,z-.014,z+.014);
  box(chrome,x-.015,x+.015,y-.009,y+.009,a+.03,b-.03);
  for(const [u,v] of [[top,a],[bottom,b]]){
   d.add(m.metal,new T.CircleGeometry(.044,12),[19.577,u,z],0x92866e,[0,-Math.PI/2,0]);
   d.add(m.metal,new T.TorusGeometry(.033,.009,8,12),[x,y,v],chrome,[Math.PI/2,0,0]);
  }
  // Woven folds, stitched selvedges and a clipped ticket. The back edge
  // of the bench and its selector remain within reach.
  d.box(m.paint,0x7b3f32,19.05,19.419,1.036,1.046,a-.113,b+.096);
  d.box(m.paint,0xa05440,19.061,19.427,1.046,1.056,a-.089,b+.105);
  for(const [u,v,r] of [[19.33,a+.04,.039],[19.356,a+.06,.035],[19.371,a+.14,.018],[19.108,b-.11,.025]])
   d.add(m.paint,new T.CircleGeometry(r,9),[u,1.0565,v],0x553833,[-Math.PI/2,0,0]);
  for(const edge of [a-.063,b+.083])box(0xd0b696,19.061,19.427,1.056,1.057,edge,edge+.008);
  solid(19.05,19.427,1.036,1.074,a-.113,b+.105);
  box(0xd6c497,19.572,19.58,1.305,1.6,6.51,6.72);
  box(chrome,19.558,19.573,1.57,1.62,6.57,6.66);
  for(let k=0;k<6;k++)box(k?steel:0x974532,19.57,19.572,1.525-k*.031,1.53-k*.031,6.526,6.69-.028*(k%3));
  // The pan fits between the two steel chests and clears the centre leg.
  box(0x625951,19.051,19.569,.242,.252,5.995,6.603);
  for(const u of [19.051,19.55])box(steel,u,u+.019,.252,.336,5.995,6.603);
  for(const v of [5.995,6.584])box(steel,19.07,19.55,.252,.336,v,v+.019);
  box(iron,19.036,19.051,.281,.31,6.175,6.413);
  for(const [u,v,r] of [[19.31,6.31,.097],[19.22,6.37,.052],[19.38,6.47,.031]])
   d.add(m.metal,new T.CircleGeometry(r,9),[u,.2525,v],0x3b3026,[-Math.PI/2,0,0]);
 }
 function boards(m,trim,d,solid,origin){
  // Two masonry anchors per rail. Uprights bear on the apron and share
  // the rails' outer face. The diagonal is through-bolted to the uprights.
  const timber=(c,...r)=>{trim.box(m.wood,c,...r);solid(...r);};
  function fixing(x,y,z){
   d.tube(m.metal,steel,[x,y,z],[x,y,z-.007],.039,10);
   d.tube(m.metal,iron,[x,y,z-.007],[x,y,z-.024],.024,6);
  }
  for(const y of [.99,2.47]){
   timber(0x938471,23.45,28.58,y-.151,y+.151,-1.08,-1);
   for(const x of [23.606,28.44])fixing(x,y,-1.08);
  }
  for(const [x,h] of [[24.43,3.72],[27.49,3.34]]){
   timber(0xc4af90,x-.185,x+.185,.004,h,-1.16,-1.08);
   for(const y of [.99,2.47])fixing(x,y,-1.16);
  }
  const a=[24.32,3.42,-1.2],b=[27.6,1.95,-1.2],dx=b[0]-a[0],dy=b[1]-a[1];
  trim.bar(m.wood,0xf0d6a6,a,b,.322,.08);
  for(const x of [24.43,27.49])fixing(x,a[1]+(x-a[0])*dy/dx,-1.24);
  const p=new T.Vector3(...a).lerp(new T.Vector3(...b),.5).add(new T.Vector3(...origin));
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(dy,dx));
  solid(24.25,27.67,1.80,3.57,-1.24,-1.16,{walkIgnore:true,obb:{p,q,w:Math.hypot(dx,dy),h:.322,d:.08}});
 }
 return {markLane,fit,boards,job,weather:weatherFinish,connect,step,power};
})();
