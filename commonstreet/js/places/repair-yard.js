/* Wharf Street, south side between Port and Cypress. Source views in
 * Blender Sources/Coastal Renewal/References/yard{,-bay}.png.
 * Survey origin is the working building's NW corner. +z into the shop.
 * The old engine works is condemned. The fleet bay has a separate egress,
 * a manually counterbalanced vertical gate and a switched lighting circuit. */
globalThis.RepairYard=(()=>{
 const review=globalThis.GarageReview;
 const T=THREE,V=T.Vector3,pi=Math.PI,half=pi/2,site=globalThis.CompactCity?[338,.15,399]:[402,.15,975],centre=[16.5,0,7.5];
 const steel=0x494a46,iron=0x34363a,oxide=0x814b31,white=0xe7e1d1,ochre=0xf1bd43,
  sea=0x87a29a,blue=0x32555c,chrome=0xcac7bb,black=0x242425,red=0xb73724;
 const gate={name:'Counterweighted lift gate',kind:'shutter',x:11,z:.39,w:5.58,h:3.4,d:.124};
 const exit={name:'Personnel door',kind:'egress',x:3.5,z:.13,w:1.18,h:2.17,d:.068};
 const lamps=[[7,4.68,4],[14,4.68,4],[7,4.68,10.8],[14,4.68,10.8],[18.96,2.36,6.91]];
 const offset=([x,y,z])=>[x-centre[0],y,z-centre[2]];
 const wallSwitch=[19.32,0,4.56];
 const vec=p=>new V(...p);
 const layout={
  title:'Wharf 02 · fleet bay',size:[33,8.65,18],span:21,
  build:()=>exhibit({phase:0}),lamps:lamps.map(offset),
  views:[
   ['Wharf St',[0,2.21,-38],[0,3.56,-7],43],
   ['Engine works',[22.6,2.1,-19],[10.5,3.4,-6],54],
   ['Roof',[9,27,-27],[0,3,0],51],
   ['Apron',[-8.6,1.49,-14.3],[-5.4,1.55,-7.3],54],
   ['Inside',[-5.7,1.63,-5.55],[-4.2,2.12,5.4],72],
   ['Bench',[-.56,1.54,-4.43],[2.99,1.24,-.48],50],
   ['Rear',[-3,2.56,34],[0,3.5,6],46]
  ],proof:[0,1,2,5]
 };
 // Pressure marks at the tyres, old oil beneath parked engines, mortar dust
 // beside the broken wall. Sample the mask inside the wettable slab.
 function workshopWear(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');g.scale(c.width/33,c.height/18);g.translate(0,3);
  let seed=13452;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function stain(x,z,w,h,density,ink='#29241f'){
   g.fillStyle=ink;
   for(let k=0;k<38;k++){
    const a=random()*Math.PI*2,r=random();
    g.globalAlpha=density*(1-r*.8);
    g.beginPath();g.ellipse(x+Math.cos(a)*r*w,z+Math.sin(a)*r*h,w*(.13+random()*.3),h*(.08+random()*.33),random()*.6,0,Math.PI*2);g.fill();
   }
  }
  for(let k=0;k<78;k++){
   const x=(review?10.04+(k%2)*1.71:10.03+(k%2)*1.94)+random()*.21,z=random()*15-2.8;
   stain(x,z,.235,.88,.051);
  }
  for(const [x,z,w,h] of [[11.13,8.93,.83,1.38],[10.6,7.63,.3,.42],[11.48,5.3,.57,.67],[10.73,.64,.61,.43],[11.45,2.15,.69,.72],[9.22,3.76,.48,.7],
   [18.27,8.92,.47,1.08],[20.88,-1.07,.92,.5],[31.7,-1.58,1.45,.63],[16.8,2,.57,.63]])stain(x,z,w,h,.185);
  for(let k=0;k<135;k++){
   const x=random()*33,z=x>20?-1:0;
   stain(x,z,.41,.33,.063,x>20?'#635036':'#3f382f');
  }
  for(let k=0;k<132;k++){
   const z=random()*15;
   stain(k%2?.26:19.74,z,.3,.4,.03);
  }
  g.globalAlpha=.43;g.fillStyle='#544a41';
  for(const z of [0,4.61,9.2,14.64])g.fillRect(.2,z,19.6,.026);
  for(const x of [4.11,8.19,13.81,17.2])g.fillRect(x,0,.024,14.64);
  for(let k=0;k<12500;k++){
   const x=random()*33,z=random()*18-3;
   g.globalAlpha=random()*.36;g.fillRect(x,z,.068*random(),.052*random());
  }
  // Worn chalk alignment marks, visible under a parked vehicle.
  g.globalAlpha=.74;g.strokeStyle='#ede7c8';g.lineWidth=.04;
  for(const u of [9.33,12.67])for(const z of [3.3,6.4,10.2]){
   g.beginPath();g.moveTo(u-.12,z+.01);g.lineTo(u+.17,z-.015);g.moveTo(u,z-.14);g.lineTo(u,z+.17);g.stroke();
  }
  g.fillStyle='#e7bb54';
  for(let i=0;i<17;i++)g.fillRect(8.7+.27*i,12.74,.179,.12);
  review?.markLane(g);
  g.fillStyle='#f8e6aa';g.textAlign='center';g.font='900 1.22px Arial';g.translate(11,2.52);g.rotate(Math.PI);g.fillText('02',0,0);
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.anisotropy=8;
  return map;
 }
 // The same periodic noise field drives soot, wash marks, chipped mortar
 // and oxidation. Surface coordinates stay fixed when the shutter moves.
 function ageSurfaces(m,city){
  const size=256,bytes=new Uint8Array(size*size*4);
  let seed=839301;
  for(let i=0;i<bytes.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;bytes[i]=seed>>>24;
  }
  const grain=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
  const fields={
   brick:`
    float edge=mix(6.5,5.55+2.36*smoothstep(23.,33.,p.x),1.-step(-.61,p.z));
    float plume=smoothstep(edge-1.38,edge+.13,p.y+1.16*(patches-.48)+.43*salt);
    float pipe=(1.-smoothstep(.19,.84,abs(p.x-32.34)))*(1.-step(-.61,p.z));
    float base=1.-smoothstep(.09,1.25,p.y+.72*(patches-.52));
    float leach=smoothstep(.59,.79,patches+.26*(salt-.5)+.18*(streak-.45));
    float mortar=smoothstep(.105,.22,diffuseColor.g)*smoothstep(.4,.76,patches+.31*(salt-.5));
    diffuseColor.rgb*=mix(.62,1.21,patches)*(1.-.71*mortar);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.298,.216),.58*leach);
    diffuseColor.rgb*=1.-.71*plume;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.46,.31),base);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.30,.17),pipe*(.44+.56*streak));`,
   cast:`
    if(abs(vYardN.y)>.6&&p.x>=0.&&p.x<=33.&&p.z>=-3.&&p.z<=15.){
     float falloff=1.-smoothstep(.14,1.44,min(abs(p.z-14.76),min(abs(p.x-.24),abs(p.x-19.76))));
     vec4 marks=texture2D(yardMarks,vec2(p.x/33.,(15.-p.z)/18.));
     diffuseColor.rgb*=mix(.39,.91,patches)*(1.-.48*falloff);
     diffuseColor.rgb=mix(diffuseColor.rgb,marks.rgb*marks.rgb,marks.a);
    }else if(abs(vYardN.y)<.6){
     float damp=1.-smoothstep(.04,.73,p.y+.43*(patches-.55)+.16*(salt-.55));
     float run=smoothstep(.52,.82,streak+.26*(patches-.52));
     float rust=run*(.26+.65*smoothstep(.88,1.87,p.y)+.68*damp);
     diffuseColor.rgb*=mix(.50,.98,patches)*(1.-.57*damp);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.066,.022),min(.87,rust));
    }`,
   siding:`
    float seam=smoothstep(.69,.95,streak+.15*(salt-.45));
    float foot=1.-smoothstep(1.84,2.56,p.y+.58*(patches-.5));
    float oxide=smoothstep(.51,.83,patches+.43*(salt-.5));
    diffuseColor.rgb*=.57+.47*patches+.16*streak;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.174,.067,.028),min(.82,.38*seam+oxide*(foot+.63*step(20.1,p.x))));`,
   roof:`
    float lap=1.-smoothstep(.012,.041,abs(fract(p.x*.81)-.5));
    diffuseColor.rgb*=mix(.47,1.18,patches)*(1.-.34*lap);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.084,.036),.71*smoothstep(.55,.78,patches+.24*(salt-.48))); `,
   paint:`
    float chips=smoothstep(.62,.84,patches+.42*(salt-.5));
    float corrosion=1.-smoothstep(.02,.76,p.y+.36*(patches-.55));
    diffuseColor.rgb*=.77+.31*patches;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.047,.014),min(.81,chips*(.7+corrosion)+corrosion*.38));`
  };
  const marks=workshopWear();
  for(const [key,field] of Object.entries(fields)){
   const material=m[key],previous=material.onBeforeCompile;
   material.onBeforeCompile=(sh,renderer)=>{
    previous.call(material,sh,renderer);
    sh.uniforms.yardNoise={value:grain};
    if(key==='cast')sh.uniforms.yardMarks={value:marks};
    const study=review?.weather(sh,key)||'';
    const common='varying vec3 vYardP,vYardN;';
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+common)
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvYardP=position;vYardN=normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+common+
     'uniform sampler2D yardNoise;'+(key==='cast'?'uniform sampler2D yardMarks;':''))
     .replace('#include <color_fragment>',`#include <color_fragment>
     {
      vec3 p=vYardP;
      vec2 uvY=abs(vYardN.y)>.61?p.xz:abs(vYardN.x)>.6?p.zy:p.xy;
      float patches=texture2D(yardNoise,uvY*.0062).r*.46+texture2D(yardNoise,uvY*.021).b*.31+texture2D(yardNoise,uvY*.098).r*.23;
      float salt=texture2D(yardNoise,uvY*.31).a;
      float streak=texture2D(yardNoise,uvY*vec2(.042,.0028)).g*.63+texture2D(yardNoise,uvY*vec2(.142,.005)).a*.37;
      ${field}${study}
     }`);
   };
   material.customProgramCacheKey=()=> 'wharf-weather-'+key+'-'+city+(review?'-inspection':'');
  }
 }
 // Match the city's metre-scale colour/normal pairs in the isolated workshop.
 function materials(city){
  const make=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  const loader=typeof document!=='undefined'&&!city?(globalThis.CityTextures?.artwork?.()??new T.TextureLoader()):null;
  function surface(name,width,rough,metal=0,ns=.66){
   if(city)return pbr(name,width,{rough,metal,ns,extra:{vertexColors:true}});
   const m=make(rough,metal);
   if(loader){
    for(const [slot,id] of [['map','d'],['normalMap','n']]){
     const t=loader.load('tex/'+name+'_'+id+'.webp');
     t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.setScalar(1/width);t.anisotropy=8;
     if(id==='d')t.encoding=T.sRGBEncoding;
     m[slot]=t;
    }
    m.normalScale.setScalar(ns);
   }
   return m;
  }
  const m={bay:bayStencil(),metal:make(.54,.46),glass:make(.24,.52),lamp:make(.4,.03),
   brick:surface('riverside-brick',3.5,.94),cast:surface('concrete',2.5,.88),
   wood:surface('pier-timber',2,.84),siding:surface('corrugated',2,.59,.32),
   roof:surface('quay-roof',1.82,.93),paint:surface('concrete',2,.64,.26)};
  m.brick.userData.tallUV=true;m.glass.side=T.DoubleSide;
  if(city)for(const key of ['cast','roof'])makeWet(m[key],{wet:.5});
  ageSurfaces(m,city);
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=1024;c.height=160;
   const g=c.getContext('2d');
   g.font='900 155px Arial, sans-serif';g.fillStyle='#f1ece0';g.textBaseline='middle';
   g.scale(998/g.measureText('WHARF 02').width,1);g.fillText('WHARF 02',5,89);g.resetTransform();
   g.clearRect(713,0,5,160);g.clearRect(870,0,4,160);
   for(let i=0;i<1000;i++)g.clearRect((i*299.38)%1024,(i*i*1.371)%160,i%6,1.8);
   const t=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
   m.sign=new T.MeshStandardMaterial({map:t,alphaTest:.46,roughness:.76});
  }else m.sign=make(.76,0);
  return m;
 }
 // One draw per finish and distance tier, including a separate pair of
 // moving assemblies. No independent scene nodes for bricks or fasteners.
 class Batch {
  constructor(name,range){
   this.root=new T.Group();this.root.name=name;this.root.userData.range=range;this.buffers=new Map();
  }
  add(m,g,pos,colour=0xffffff,rotation){
   if(rotation){
    const q=rotation.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
   }
   g.translate(...pos);
   if(!this.buffers.has(m))this.buffers.set(m,{position:[],normal:[],uv:[],color:[],indices:[]});
   const b=this.buffers.get(m),start=b.position.length/3,c=new T.Color(colour).convertSRGBToLinear();
   const {position,normal,uv}=g.attributes;
   for(let j=0;j<position.count;j++){
    b.position.push(position.getX(j),position.getY(j),position.getZ(j));
    b.normal.push(normal.getX(j),normal.getY(j),normal.getZ(j));
    b.uv.push(uv.getX(j),uv.getY(j));b.color.push(c.r,c.g,c.b);
   }
   if(g.index)for(const i of g.index.array)b.indices.push(i+start);
   else for(let i=0;i<position.count;i++)b.indices.push(i+start);
   g.dispose();
  }
  box(m,c,x0,x1,y0,y1,z0,z1,rotation){
   const w=x1-x0,h=y1-y0,d=z1-z0;
   const g=new T.BoxGeometry(w,h,d),{normal:n,uv}=g.attributes;
   for(let i=0;i<uv.count;i++){
    const side=Math.abs(n.getX(i))>.5,cap=Math.abs(n.getY(i))>.5;
    uv.setXY(i,(side?z0:x0)+uv.getX(i)*(side?d:w),((cap?z0:y0)+uv.getY(i)*(cap?d:h))*(m.userData.tallUV?2:1));
   }
   this.add(m,g,[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],c,rotation);
  }
  bar(m,c,a,b,w,d){
   const v=vec(b).sub(vec(a)),l=v.length(),mid=vec(a).lerp(vec(b),.5);
   const q=new T.Quaternion().setFromUnitVectors(new V(1,0,0),v.normalize());
   this.box(m,c,mid.x-l/2,mid.x+l/2,mid.y-w/2,mid.y+w/2,mid.z-d/2,mid.z+d/2,q);
  }
  tube(m,c,a,b,r,n=10){
   const v=vec(b).sub(vec(a)),g=new T.CylinderGeometry(r,r,v.length(),n);
   this.add(m,g,vec(a).lerp(vec(b),.5).toArray(),c,new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
  }
  finish(mats){
   for(const [m,b] of this.buffers){
    const g=new T.BufferGeometry();
    for(const k of ['position','normal','uv','color'])g.setAttribute(k,new T.Float32BufferAttribute(b[k],k==='uv'?2:3));
    g.setIndex(b.indices);g.computeBoundingBox();g.computeBoundingSphere();
    const node=new T.Mesh(g,m);node.castShadow=m!==mats.glass&&m!==mats.lamp;node.receiveShadow=true;
    node.name=this.root.name+' · '+Object.keys(mats).find(k=>mats[k]===m);
    this.root.add(node);
   }
   this.buffers.clear();return this.root;
  }
 }
 function leaves(m){
  const lift=new Batch(gate.name,1),door=new Batch(exit.name,1);
  // syncDoorMesh places the origin at the sill and reverses both horizontal axes.
  lift.box(m.paint,blue,-2.79,2.79,.02,3.4,-.044,.044);
  for(let k=0;k<32;k++){
   const y=.108+k*.103;
   lift.box(m.metal,k%5?0x426770:0x3d6066,-2.79,2.79,y,y+.035,-.059,.059,[.09,0,0]);
  }
  const face=review?.054:.062;
  lift.box(m.metal,iron,-2.79,2.79,0,.104,-.062,face);
  lift.box(m.metal,steel,-2.785,2.785,.031,.048,face,face+.004);
  for(let x=-2.69;x<2.79;x+=.38)lift.tube(m.metal,chrome,[x,.072,face],[x,.072,face+.008],.011,6);
  door.box(m.paint,0x737982,-.59,.59,0,2.17,-.034,.034);
  door.box(m.metal,iron,.34,.49,.91,1.16,.034,.045);
  door.tube(m.metal,chrome,[.44,1.07,.045],[.44,1.07,.105],.023);
  door.tube(m.metal,chrome,[.44,1.07,.105],[.29,1.07,.105],.021);
  door.box(m.metal,steel,-.52,.52,.96,1.08,-.098,-.034);
  door.box(m.paint,ochre,-.104,.104,1.59,1.82,.034,.036);
  door.box(m.metal,iron,-.083,.083,1.725,1.766,.036,.038);
  return [lift.finish(m),door.finish(m)];
 }
 function build(city){
  const m=materials(city),hull=new Batch('Wharf Street shells',0),trim=new Batch('Window steel and fittings',2),
   detail=new Batch('Weathering and fasteners',3);
  const solids=[],deck=[],root=new T.Group();
  root.name='Wharf 02 and the old engine works';
  const solid=(x0,x1,y0,y1,z0,z1,extra={})=>solids.push({x0,x1,y0,h:y1,z0,z1,...extra});
  const wall=(mat,c,...r)=>{hull.box(mat,c,...r);solid(...r);};
  let seed=202615;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const hi=7.65;
  // Apron and interior wear surface over the existing street slab, clear of
  // the sloping driveway. The drains sit flush with the concrete.
  hull.box(m.cast,0xcec6b8,-.2,33.22,-.035,.004,-3,15.1);
  if(!city){
   const road=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
   hull.box(m.cast,0xc4bdb3,-28,58,-.18,-.001,-4.73,46);
   hull.box(road,0x494849,-28,58,-.26,-.14,-42,-6.93);
   // Keep the exhibition's dropped kerb clear at the same centre as the
   // street driveway. The live terrain and car contacts belong to roads.js.
   for(const [a,b] of [[-28,7.65],[14.35,58]]){
    hull.box(m.cast,0xc4bdb3,a,b,-.18,-.001,-6.93,-4.73);
    trim.box(m.cast,0xada799,a,b,-.146,0,-7.05,-6.87);
   }
   hull.box(m.cast,0xbbb6ab,7.65,14.35,-.221,-.078,-6.98,-4.719,[-.061,0,0]);
   for(let x=-20;x<50;x+=6)trim.box(m.cast,white,x,x+2.28,-.141,-.134,-10.18,-10.047);
  }
  for(const x of [8.67,13.33]){
   for(let i=0;i<52;i++){
    const z=.46+i*.26;
    trim.box(m.paint,rand()<.17?0xc1a77a:0xe1b451,x-.052,x+.052,.004,.008,z,z+.259);
   }
  }
  for(const x of [0,4,8.19,13.81,17.2,20,24,28,31,33])
   trim.box(m.paint,0x84796e,x,x+.016,.004,.008,-3,x>20?-1:0);
  trim.box(m.metal,black,8.18,13.82,.004,.01,-.41,-.21);
  for(let i=0;i<99;i++){
   const x=8.19+i*.057;
   detail.box(m.metal,0x777269,x,x+.027,.01,.013,-.41,-.21);
  }
  for(const z of [-.41,-.235])trim.box(m.metal,steel,8.16,13.84,.01,.015,z,z+.024);
  // Working shed. The gate travels inside the header. Its full sweep has
  // its own clear pocket between the jambs and the first pair of rafters.
  const skin=(x0,x1,z0,z1,top)=>{
   wall(m.cast,0xcfc3ae,x0,x1,0,1.87,z0,z1);
   wall(m.siding,sea,x0,x1,1.87,top,z0,z1);
  };
  for(const [l,r] of [[0,2.89],[4.11,8.19],[13.81,20]])skin(l,r,0,.237,5.57);
  for(const [l,r,h] of [[2.89,4.11,2.21],[8.19,13.81,3.43]])wall(m.siding,sea,l,r,h,5.57,0,.237);
  skin(0,20,14.76,15,5.57);
  skin(0,.24,.237,14.76,5.57);skin(19.76,20,.237,14.76,5.57);
  // A single outer ribbon per face. The high panes are solid, darkly tinted glass.
  for(const [side,at,length] of [[false,0,20],[false,15,20],[true,0,15],[true,20,15]]){
   const s=at?1:-1;
   function rect(a,b,y0,y1,inset,out){
    const p=at+s*inset,q=at+s*out;
    return side?[Math.min(p,q),Math.max(p,q),y0,y1,a,b]:[a,b,y0,y1,Math.min(p,q),Math.max(p,q)];
   }
   const n=Math.floor(length-2);
   for(const [a,b] of [[0,1],[length-1,length]])hull.box(m.siding,sea,...rect(a,b,5.57,6.84,-.23,0));
   hull.box(m.siding,sea,...rect(0,length,6.84,7.36,-.23,0));
   solid(...rect(0,length,5.57,7.36,-.23,0));
   for(let i=0;i<n;i++)hull.box(m.glass,rand()<.25?0x596672:0x687780,...rect(1+i,2+i,5.57,6.84,-.142,-.122));
   for(const y of [5.57,6.84])trim.box(m.metal,steel,...rect(.91,length-.91,y-.049,y+.049,-.254,.064));
   for(let k=1;k<=n+1;k++)trim.box(m.metal,0xa9a699,...rect(k-.023,k+.023,5.6,6.8,-.174,-.073));
   hull.box(m.paint,0x738682,...rect(-.12,length+.12,7.36,hi,-.27,.118));
   trim.box(m.metal,chrome,...rect(-.14,length+.14,hi-.018,hi+.034,-.30,.14));
   for(let k=0;k<length;k++){
    const t=k+rand()*.84;if(!side&&!at&&(t>2.8&&t<4.2||t>8.12&&t<13.88))continue;
    const stain=rand()<.38?0xb29477:0xbfb196;
    detail.box(m.cast,stain,...rect(t,t+.012+rand()*.07,0,.17+rand()*.5,0,.005));
    if(rand()<.6)detail.box(m.cast,stain,...rect(t+.012,t+.027,1.46-rand()*.9,1.87,0,.006));
   }
  }
  hull.box(m.roof,0xf0efeb,0,20,7.36,7.49,0,15);
  solid(0,20,7.36,7.49,0,15,{walkIgnore:true});deck.push({x0:0,x1:20,z0:0,z1:15,y:7.49});
  for(const [x,z] of [[4.51,11.34],[11.53,8.04]]){
   wall(m.paint,0x908d81,x-.71,x+.71,7.49,8.04,z-.53,z+.53);
   trim.box(m.metal,chrome,x-.78,x+.78,8.04,8.125,z-.60,z+.60);
   for(let i=1;i<6;i++)trim.box(m.metal,steel,x-.65,x+.65,7.49+i*.08,7.52+i*.08,z-.573,z-.53);
  }
  for(const x of [8.11,13.89]){
   wall(m.paint,ochre,x-.075,x+.075,0,3.5,-.075,.25);
   if(review){
    // Channel returns keep the 5.6 m jamb clearance while exposing the
    // pocket on either side of the moving leaf. Cast to the same envelope.
    solid(x-.09,x+.09,0,7.12,.25,.54);
    const web=x+(x>11?.033:-.033);
    hull.box(m.metal,iron,web-.057,web+.057,0,7.12,.305,.485);
    for(const z of [.25,.485])hull.box(m.metal,steel,x-.09,x+.09,0,7.12,z,z+.055);
   }else wall(m.metal,steel,x-.09,x+.09,0,7.12,.25,.54);
   trim.box(m.metal,steel,x-.145,x+.145,0,.03,-.141,.54);
   for(let i=0;i<6;i++)detail.tube(m.metal,iron,[x,.12+.63*i,-.075],[x,.12+.63*i,-.094],.021,6);
   const px=x+(x>11?.24:-.24);
   trim.tube(m.paint,ochre,[px,0,-.49],[px,1.19,-.49],.105,16);
   solid(px-.105,px+.105,0,1.19,-.595,-.385,{radius:.105});
   trim.tube(m.metal,iron,[px,0,-.49],[px,.08,-.49],.128,16);
   for(const y of [.74,.81])trim.tube(m.metal,chrome,[px,y,-.49],[px,y+.028,-.49],.106,16);
   for(let k=0;k<8;k++)detail.box(m.paint,oxide,px-.028+rand()*.019,px+.018,.07+k*.048,.088+k*.048,-.596,-.594);
  }
  trim.box(m.paint,ochre,8.031,13.969,3.43,3.59,-.079,0);
  trim.box(m.metal,iron,8.19,13.81,3.407,3.439,-.074,.248);
  for(const x of [2.858,4.142])trim.box(m.metal,iron,x-.037,x+.037,0,2.22,-.052,.247);
  trim.box(m.metal,iron,2.815,4.185,2.18,2.26,-.074,.247);
  trim.add(m.sign,new T.PlaneGeometry(6.08,.968),[4.25,4.22,-.022],white,[0,pi,0]);
  trim.tube(m.metal,steel,[3.5,2.87,-.01],[3.5,2.87,-.52],.028);
  trim.tube(m.metal,steel,[3.5,2.72,-.52],[3.5,2.87,-.52],.028);
  trim.add(m.paint,new T.CylinderGeometry(.068,.21,.153,16),[3.5,2.68,-.52],0x727470);
  trim.tube(m.lamp,white,[3.5,2.58,-.52],[3.5,2.61,-.52],.145,16);
  // Capped ribs stand proud enough to catch the grazing sun on the first
  // and last folds of the cladding. Short ribs stop at the door heads.
  for(let k=0;k<75;k++){
   const x=.11+k*.26667;
   const y=x>8.17&&x<13.83?3.59:x>2.86&&x<4.14?2.26:1.87;
   detail.box(m.paint,k%4?0x849b8f:0x91a79c,x,x+.026,y,5.53,-.017,0);
   if(k%4===0)detail.tube(m.metal,iron,[x+.013,y+.033,-.026],[x+.013,y+.033,-.017],.009,6);
  }
  for(const [a,b] of [[0,2.87],[4.13,8.15],[13.85,20]])trim.box(m.metal,steel,a,b,1.848,1.88,-.045,.006);
  // The portal steel carries roof purlins and the chain-hung battens.
  for(const z of [.82,4.83,9.26,14.54]){
   for(const x of [.36,19.64]){
    wall(m.metal,steel,x-.095,x+.095,0,7.14,z-.117,z+.117);
    trim.box(m.metal,iron,x-.131,x+.131,0,.13,z-.14,z+.14);
   }
   trim.box(m.metal,steel,.24,19.76,6.83,7.15,z-.042,z+.042);
   for(const y of [6.8,7.14])trim.box(m.metal,iron,.24,19.76,y,y+.034,z-.164,z+.164);
  }
  for(let i=1;i<16;i++)trim.box(m.metal,0x686762,i*1.25-.044,i*1.25+.044,7.17,7.36,.24,14.76);
  for(const x of [4,13])for(const y of [.38,5.25]){
   trim.bar(m.metal,steel,[x,y,14.69],[x+3.14,5.63-y,14.69],.082,.072);
  }
  for(const [x,y,z] of lamps){
   if(x>18)continue;
   for(const u of [x-.68,x+.68]){
    trim.tube(m.metal,iron,[u,y+.135,z],[u,7.32,z],.013,6);
    trim.box(m.metal,steel,u-.13,u+.13,7.32,7.36,z-.078,z+.078);
   }
   trim.box(m.metal,chrome,x-1,x+1,y+.067,y+.14,z-.156,z+.156);
   for(const a of [-.07,.07])trim.tube(m.lamp,white,[x-.94,y+.045,z+a],[x+.94,y+.045,z+a],.027);
  }
  equipment(m,trim,detail,solid);
  backWall(m,trim,detail,solid);
  review?.fit(m,trim,detail,solid);
  const knob=new Batch('Bay light selector',3);
  knob.box(m.metal,0x17191c,-.02,.012,-.08,.08,-.032,.032);
  knob.box(m.metal,white,-.021,-.02,.024,.075,-.009,.009);
  const selector=knob.finish(m);
  selector.position.set(19.385,1.34,4.56);
  detail.root.add(selector);
  ruin(m,hull,trim,detail,solid,rand);
  root.add(hull.finish(m),trim.finish(m),detail.finish(m));
  const [shutter,egress]=leaves(m);
  root.userData={solids,deck,lamp:m.lamp,shutter,egress,selector};
  if(review)root.userData.signal=m.signal;
  return root;
 }
 function bayStencil(){
  if(typeof document==='undefined')return new T.MeshStandardMaterial();
  const c=document.createElement('canvas');c.width=1024;c.height=384;
  const g=c.getContext('2d');
  g.fillStyle='#18383c';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#eee1bf';g.lineWidth=5;g.strokeRect(13,13,998,358);
  g.fillStyle='#f6e6c1';g.textAlign='center';g.font='900 216px Arial';g.fillText('BAY 02',512,222,951);
  g.fillStyle='#e8b75b';g.font='bold 68px Arial';g.fillText(review?'FRONT WHEELS ON PLATES':'FLEET SERVICE',512,326,962);
  for(let i=1;i<4430;i++){
   g.fillStyle=i%2?'#403d32':'#6c6249';g.globalAlpha=(i%13)*.035;
   g.fillRect(i*579.23%1024,i*i*5.753%384,i%9,1+i%4);
  }
  const t=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);t.encoding=T.sRGBEncoding;t.anisotropy=8;
  return new T.MeshStandardMaterial({map:t,metalness:.16,roughness:.76});
 }
 // Backstop, labelled parts drawers and hose reel all sit behind the last
 // parking tick. Neither fitting occupies the turnaround or the exit.
 function backWall(m,trim,detail,solid){
  const steelPart=(color,...bounds)=>trim.box(m.metal,color,...bounds);
  const mount=(color,...bounds)=>{trim.box(m.paint,color,...bounds);solid(...bounds);};
  steelPart(iron,8.85,12.77,2.62,4.16,14.639,14.756);
  trim.add(m.bay,new T.PlaneGeometry(3.87,1.49),[10.81,3.39,14.632],white,[0,pi,0]);
  solid(8.85,12.77,2.62,4.16,14.63,14.76);
  for(const x of [8.93,12.67])for(const y of [2.72,4.06])
   detail.tube(m.metal,chrome,[x,y,14.612],[x,y,14.64],.029,8);
  for(const x of [7.53,12.96]){
   mount(0x545753,x-.082,x+.082,0,5.52,14.573,14.75);
   steelPart(0x857d70,x-.115,x+.115,0,.21,14.548,14.75);
  }
  steelPart(steel,.45,19.55,1.799,1.905,14.54,14.608);
  steelPart(steel,.45,19.55,5.32,5.46,14.54,14.608);
  // Service cabinet against the concrete blockwork.
  mount(0x384344,7.88,9.93,0,1.15,14.091,14.735);
  steelPart(0xb7b2a7,7.84,9.97,1.15,1.222,14.045,14.746);
  for(const x of [7.94,8.93])for(let k=0;k<5;k++){
   const y=.132+.195*k;
   trim.box(m.paint,k<3?0x96392b:0xb74536,x,x+.933,y,y+.179,14.065,14.093);
   detail.box(m.metal,chrome,x+.139,x+.795,y+.11,y+.14,14.043,14.066);
   detail.box(m.paint,white,x+.08,x+.22,y+.045,y+.088,14.062,14.065);
  }
  // Rolled pressure hose and riser, with a steel mounting plate.
  mount(0x364348,11.69,12.72,.89,1.91,14.347,14.75);
  trim.tube(m.metal,0xba4629,[12.2,1.41,14.25],[12.2,1.41,14.367],.467,24);
  for(const r of [.162,.244,.326,.408])
   trim.add(m.metal,new T.TorusGeometry(r,.039,5,24),[12.2,1.41,14.221],iron);
  trim.tube(m.paint,0xf09743,[12.2,1.41,14.141],[12.2,1.41,14.312],.126,16);
  solid(11.728,12.672,.938,1.881,14.141,14.347);
  trim.tube(m.paint,0x985339,[12.61,0,14.495],[12.61,1.12,14.495],.051);
  solid(12.559,12.661,0,.89,14.444,14.546,{radius:.051});
  steelPart(iron,10.21,11.43,.35,.64,14.608,14.75);
  for(let i=0;i<5;i++){
   const x=10.35+i*.229;
   detail.bar(m.paint,ochre,[x-.053,.38,14.60],[x+.053,.61,14.60],.101,.016);
  }
 }
 function equipment(m,trim,detail,solid){
  // Permanently fixed bench, braked trolley and tyre stand on the east wall.
  const B=(c,...r)=>trim.box(m.paint,c,...r),part=(c,...r)=>detail.box(m.metal,c,...r);
  B(0xd8d2bb,19.68,19.76,1.87,2.93,4.98,9.08);
  B(steel,19.58,19.68,1.21,2.19,5.37,8.53);
  B(iron,18.95,19.67,.85,.94,5.25,8.65);
  trim.box(m.wood,0xffdb9d,18.91,19.68,.94,1.036,5.21,8.69);
  trim.box(m.wood,0xf3d594,19.55,19.68,1.036,1.155,5.21,8.69);
  B(steel,18.96,19.68,.19,.242,5.25,8.65);
  solid(18.91,19.68,0,1.036,5.21,8.69);
  for(const x of [18.97,19.59])for(const z of [5.28,6.94,8.62])B(steel,x,x+.063,0,.86,z-.032,z+.032);
  for(const z of [5.7,review?6.93:6.33,7.48,8.06]){
   B(0x5f6061,19.08,19.55,.242,.563,z-.239,z+.239);
   part(iron,19.057,19.565,.55,.58,z-.247,z+.247);
   part(chrome,19.044,19.068,.385,.433,z-.081,z+.085);
  }
  for(let i=0;i<22;i++){
   const z=5.52+i*.137,y=i<10?2.08:1.92,b=y-.18-(i%10)*.031;
   if(review&&i===6){review.job(m,detail,solid,z,y,b);continue;}
   const handle=i<10?chrome:i%3?ochre:red;
   part(chrome,19.51,19.55,b,y,z-.015,z+.015);
   part(iron,19.54,19.59,y-.029,y-.006,z-.038,z+.038);
   if(i>=10)part(handle,19.49,19.55,y-.055,y+.089,z-.027,z+.027);
   else for(const u of [y,b])detail.add(m.metal,new T.TorusGeometry(.033,.009,4,10),[19.519,u,z],chrome,[0,half,0]);
  }
  for(const z of [5.42,8.45])for(const y of [1.24,2.136])detail.tube(m.metal,chrome,[19.555,y,z],[19.59,y,z],.013,6);
  B(steel,19.04,19.7,2.47,2.55,5.28,8.57);
  B(white,19.1,19.69,2.436,2.47,5.28,8.57);
  for(const x of [19.18,19.32])trim.tube(m.lamp,white,[x,2.411,5.34],[x,2.411,8.5],.028);
  for(const [a,b] of [[[19.672,1.48,4.57],[19.672,2.513,4.57]],[[19.672,2.513,4.57],[19.672,2.513,5.38]],
   [[19.672,2.513,8.49],[19.672,2.513,9.11]],[[19.67,2.52,9.09],[19.67,6.96,9.09]]])
   trim.tube(m.metal,steel,a,b,.026);
  B(0x2c5c52,19.473,19.76,1.13,1.55,4.39,4.74);
  solid(19.47,19.76,1.13,1.55,4.39,4.74);
  trim.tube(m.metal,black,[19.392,1.34,4.56],[19.477,1.34,4.56],.094,14);
  for(const y of [1.154,1.51])for(const z of [4.42,4.702])detail.tube(m.metal,chrome,[19.458,y,z],[19.49,y,z],.013,6);
  B(red,18.98,19.63,.135,1.081,9.52,10.7);
  solid(18.955,19.63,0,1.104,9.52,10.7);
  B(iron,18.955,19.64,1.081,1.104,9.503,10.71);
  for(let i=0;i<7;i++){
   const y=.98-i*.109;
   part(iron,18.964,18.982,y-.054,y-.04,9.57,10.65);
   part(chrome,18.944,18.986,y-.037,y-.007,9.612,10.613);
  }
  for(const x of [19.08,19.55])for(const z of [9.66,10.57])trim.tube(m.metal,black,[x-.024,.075,z],[x+.024,.075,z],.075);
  for(const x of [18.82,19.62])for(const z of [11.17,13.28])B(steel,x-.023,x+.023,0,2.565,z-.023,z+.023);
  solid(18.785,19.65,0,2.565,11.14,13.31);
  for(let row=0;row<3;row++){
   const y=.128+.807*row;
   B(steel,18.79,19.65,y-.062,y,11.14,13.31);
   for(let i=0;i<6;i++){
    const z=11.419+i*.321;
    trim.add(m.metal,new T.TorusGeometry(.237,.107,8,20),[19.22,y+.344,z],black);
    for(const s of [-1,1]){
     detail.add(m.metal,new T.CylinderGeometry(.344,.344,.052,20,1,true),[19.22,y+.344,z+s*.038],0x323232,[half,0,0]);
    }
   }
  }
 }
 function ruin(m,hull,trim,detail,solid,rand){
  const brick=0xe9d9ca;
  // The old shutters are boarded from outside. Keep the recess and sill of
  // each sash, punched-out panes and a real void behind the failed roof.
  function face(side,rear,panels){
   const at=side?33:rear?15:-1,s=rear||side?1:-1;
   function rect(a,b,y0,y1,i=-.32,o=0){
    const u=at+s*i,v=at+s*o;
    return side?[Math.min(u,v),Math.max(u,v),y0,y1,a,b]:[a,b,y0,y1,Math.min(u,v),Math.max(u,v)];
   }
   let start=side?-.68:20;
   const lay=(a,b,y0,y1)=>{
    const bounds=rect(a,b,y0,y1);
    hull.box(m.brick,brick,...bounds);solid(...bounds);
   };
   for(const [a,b,shut] of panels){
    lay(start,a,0,5.25);start=b;
    const base=shut?0:1.76;
    lay(a,b,4.91,5.25);
    trim.box(m.brick,0xe9d3bd,...rect(a-.18,b+.18,4.91,5.12,0,.048));
    if(shut){
     hull.box(m.paint,0x48403a,...rect(a,b,0,4.91,-.205,-.094));
     solid(...rect(a,b,0,4.91,-.205,-.074));
     for(let i=0;i<39;i++)trim.box(m.metal,i%3?0x3a332c:0x554b43,...rect(a,b,i*.125,i*.125+.04,-.094,-.074));
     continue;
    }
    lay(a,b,0,base);
    trim.box(m.brick,0xd4b597,...rect(a-.125,b+.125,base-.16,base,-.12,.104));
    const w=(b-a)/3,h=(4.91-base)/4;
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
     const u=a+w*i,y=base+j*h;
     const c=[0x34393c,0x454648,0x5d5c59,0x45494e][Math.floor(rand()*4)];
     if(rand()>.32){
      const pane=rect(u,u+w,y,y+h,-.133,-.121);
      hull.box(m.glass,c,...pane);solid(...pane,{glass:true});
     }
     else{
      // Most of the pane is gone, a jagged corner still sits in the putty.
      solid(...rect(u,u+w,y,y+h*.19,-.133,-.121),{glass:true});
      const pts=[[u,y],[u+w,y],[u+w,y+h*.44],[u+w*.78,y+h*.19],[u+w*.3,y+h*.27],[u,y+h*.9]];
      const g=new T.ShapeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))));
      if(side)g.rotateY(-half);
      detail.add(m.glass,g,side?[at-.126,0,0]:[0,0,at-s*.126],c);
     }
    }
    for(let i=0;i<4;i++){
     const upright=rect(a+w*i-.03,a+w*i+.03,base,4.91,-.176,-.061);
     trim.box(m.paint,0x684b3a,...upright);solid(...upright);
    }
    for(let i=0;i<5;i++){
     const rail=rect(a,b,base+i*h-.025,base+i*h+.025,-.176,-.048);
     trim.box(m.metal,0x674939,...rail);solid(...rail);
    }
   }
   lay(start,side?14.68:33,0,5.25);
   if(side||rear){
    lay(side?-.68:20,side?14.68:33,5.25,6.47);
   }
  }
  face(false,false,[[20.91,22.97],[23.75,28.29,true],[29.21,31.35]]);
  face(false,true,[[22.33,24.91],[27.52,30.15]]);
  face(true,false,[[.53,2.72],[4.1,6.33],[7.62,9.83],[11.09,13.48]]);
  hull.box(m.brick,brick,20,20.28,0,6.47,-.68,14.68);
  solid(20,20.28,0,6.47,-.68,14.68);
  // Irregular stepped loss across the street gable. A few whole courses
  // remain at the east end, with separate header bricks at the break.
  const height=[6.53,6.03,5.72,5.50,5.38,5.45,5.88,6.02,6.51,6.72,6.79,6.91,6.98,
   7.08,7.09,7.29,7.18,7.41,7.58,7.59,7.72,7.81,7.71,7.77,7.84,8.04];
  height.forEach((y,i)=>{
   const x=20+i*.5;
   hull.box(m.brick,brick,x,x+.5,5.25,y,-1,-.68);solid(x,x+.5,5.25,y,-1,-.68);
   for(let j=0;j<2;j++)if(rand()>.26){
    trim.box(m.paint,rand()<.38?0x79513a:0x9c6449,x+.25*j,x+.25*j+.238,y,y+.095,-1.012,-.688,[0,.07*rand(),.04*rand()]);
   }
  });
  for(const [x0,x1,y] of [[20.01,20.44,6.54],[32.52,33.03,8.07]]){
   hull.box(m.brick,brick,x0,x1,0,y,-1.09,-1);
   trim.box(m.brick,0xe0c7ae,x0-.052,x1+.052,y-.19,y,-1.155,-.61);
  }
  // Through-bolted planks hug the weathered shutter instead of floating on
  // the apron. The lower foot of the diagonal sits over both uprights.
  if(review)review.boards(m,trim,detail,solid,site);
  else for(const [a,b,z,w,c] of [
   [[23.7,1.17],[28.33,1.42],-.058,.33,0xb6a58d],[[23.71,2.68],[28.42,2.39],-.058,.31,0x968775],
   [[24.23,.01],[24.55,3.35],-.139,.29,0xddc8a8],[[27.38,.03],[27.02,3.75],-.139,.35,0xbaa389],
   [[23.65,3.69],[28.44,1.48],-.22,.34,0xffdeb0]
  ]){
   trim.bar(m.wood,c,[...a,-1+z],[...b,-1+z],w,.079);
   for(const p of [.07,.91]){
    const x=a[0]+p*(b[0]-a[0]),y=a[1]+p*(b[1]-a[1]);
    detail.tube(m.metal,iron,[x,y,-1+z-.04],[x,y,-1+z-.059],.023,8);
   }
  }
  if(!review)solid(23.75,28.29,0,3.73,-1.257,-1);
  // Pitched sheet remnants land on the purlins. Each patch carries its
  // own tilted collider, leaving both holes exposed to weather and falls.
  const pitch=1.89/6.5,roofY=x=>8.43-Math.abs(x-26.5)*pitch;
  for(const z of [-.54,3.34,7.21,11.07,14.56]){
   hull.box(m.paint,oxide,20.2,32.84,6.17,6.34,z-.083,z+.083);
   solid(20.2,32.84,6.17,6.34,z-.083,z+.083);
   for(const s of [-1,1]){
    const ridge=[26.5,8.27,z],tip=[26.5+6.33*s,6.43,z];
    hull.bar(m.metal,0x634534,ridge,tip,.183,.166);
    for(let k=0;k<4;k++){
     const x=26.5+s*k*1.58,y=roofY(x)-.16;
     trim.bar(m.paint,oxide,[x,6.3,z],[x,y,z],.094,.11);
     trim.bar(m.paint,0x694333,[x,y,z],[x+s*1.58,6.3,z],.081,.112);
     trim.box(m.paint,oxide,x-.097,x+.097,6.15,6.43,z-.11,z-.082);
    }
   }
  }
  for(const s of [-1,1])for(let i=1;i<=5;i++){
   const x=26.5+s*1.26*i,y=roofY(x);
   trim.box(m.metal,0x654639,x-.05,x+.05,y-.11,y-.017,-.68,14.68);
  }
  for(const [a,b,f,r] of [[20,26.5,3.31,7.22],[20,24.03,7.22,11.09],[20,26.5,11.09,14.92],
   [27.76,32.96,-.69,3.35],[26.5,32.96,3.35,7.22],[29.01,32.96,7.22,11.09],[26.5,32.96,11.09,14.92]]){
   const tilt=Math.atan((roofY(b)-roofY(a))/(b-a)),x=(a+b)/2,y=roofY(x),z=(f+r)/2,w=(b-a)/Math.cos(tilt);
   hull.box(m.siding,rand()<.4?0x978b7b:0xada89a,x-w/2,x+w/2,y-.039,y+.039,f,r,[0,0,tilt]);
   const q=new T.Quaternion().setFromAxisAngle(new V(0,0,1),tilt),p=new V(x,y,z).add(vec(site));
   const normal=new V(0,1,0).applyQuaternion(q);
   solid(a,b,Math.min(roofY(a),roofY(b))-.05,Math.max(roofY(a),roofY(b))+.05,f,r,
    {walkIgnore:true,normal,obb:{p,q,w,h:.078,d:r-f}});
   for(let k=a+.11;k<b-.04;k+=.68){
    const yy=roofY(k);
    trim.box(m.paint,rand()>.36?0x8c8170:oxide,k-.025,k+.025,yy+.026,yy+.073,f,r,[0,0,tilt]);
   }
  }
  // Drain stack straps, overflow stains and a modest scatter at the break.
  trim.tube(m.paint,0x573f31,[32.35,0,-1.2],[32.35,6.78,-1.2],.137,16);
  solid(32.213,32.487,0,6.78,-1.337,-1.063,{radius:.137});
  for(const y of [.76,2.32,4.29,6.3]){
   trim.tube(m.metal,oxide,[32.35,y,-1.2],[32.35,y+.14,-1.2],.158,14);
   trim.box(m.metal,iron,32.16,32.54,y+.033,y+.092,-1.19,-1);
  }
  trim.add(m.paint,new T.CylinderGeometry(.27,.141,.4,12),[32.35,6.98,-1.2],0x513e35);
  trim.box(m.paint,iron,32.12,32.56,7.03,7.18,-1.16,-.98);
  for(const [x,z] of [[32.16,-1.47],[29.66,-1.35],[28.68,-1.31],[23.46,-1.34],[21.26,-1.27],[30.5,15.31],[21.9,15.21]]){
   for(let i=0;i<31;i++){
    const a=rand()*pi*2,r=.12+.42*rand(),dx=Math.cos(a)*r,dz=Math.sin(a)*r*.48;
    detail.bar(m.paint,[0x7d703f,0x746b39,0xa59352,0x7c8045][i%4],
     [x+dx*.45,.003,z+dz*.22],[x+dx+.127,.08+.53*rand(),z+dz],.021,.007);
   }
  }
  for(const [x,z,n] of [[30.93,-1.52,6],[31.48,-1.48,3],[21.4,-1.34,2],[29.4,2.57,5],[25.3,9.04,4]]){
   for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
    const a=x+(j-(n-i-1)/2)*.241,b=z+Math.sin(j*2.38+i)*.068;
    trim.box(m.paint,[0x97583e,0x674533,0xb4714f,0xc88e6d][(i+j)%4],a-.117,a+.117,.004+i*.086,.09+i*.086,b-.11,b+.11,[0,rand()*.41-.2,0]);
   }
   solid(x-n*.121,x+n*.121,0,n*.086,z-.151,z+.151);
  }
 }
 function setPower(root,value){
  const d=root.userData;
  d.powered=!!value;
  d.lamp.emissive.setHex(value?0xffefd3:0);d.lamp.emissiveIntensity=value?2.33:0;
 }
 function setGate(root,phase){
  const t=Math.max(0,Math.min(1,phase));
  root.userData.shutter.position.y=t*(gate.h+.13);
 }
 function exhibit({phase=0,powered=true}={}){
  const root=build(false);
  for(const [d,model] of [[gate,root.userData.shutter],[exit,root.userData.egress]]){
   model.position.set(d.x,0,d.z);model.rotation.y=pi;root.add(model);
  }
  root.position.copy(vec(centre)).negate();
  setGate(root,phase);setPower(root,powered);
  return root;
 }
 function roofHeight(block,x,z,referenceY,ground){
  // The seven pitched remnants share their top planes with the Cannon shapes.
  // Missing sheets stay open. A walker on the floor cannot climb onto a roof.
  if(referenceY==null||referenceY<6.3)return ground;
  for(const sheet of block.repairYard.sheets){
   if(x<sheet.x0||x>sheet.x1||z<sheet.z0||z>sheet.z1)continue;
   const {p,h}=sheet.obb,n=sheet.normal;
   const y=p.y+(h/2-n.x*(x-p.x)-n.z*(z-p.z))/n.y;
   if(y<=referenceY+.38)ground=Math.max(ground,y);
  }
  return ground;
 }
 function install(block,r){
  if(globalThis.CompactCity){
   if(block.i!==5||block.j!==6||r.x0!==332||r.x1!==372||r.z0!==396||r.z1!==415)return false;
  }else if(block.i!==6||block.j!==15||r.x0!==396||r.x1!==436||r.z0!==972||r.z1!==991)return false;
  if(block.repairYard)return true;
  const [x,y,z]=site,root=build(true),d=root.userData;
  const world=b=>({...b,x0:x+b.x0,x1:x+b.x1,z0:z+b.z0,z1:z+b.z1});
  const spans=d.solids.map(b=>({...world(b),y0:y+b.y0,h:y+b.h}));
  block.bld.push(...spans);
  (block.cargoDecks||(block.cargoDecks=[])).push(...d.deck.map(b=>({...world(b),y:y+b.y})));
  root.position.set(x,y,z);scene.add(root);root.updateMatrixWorld(true);
  for(const group of root.children)globalThis.CityView?.screen(group,new T.Box3().setFromObject(group),group.userData.range);
  function connect(spec,model){
   const matrix=new T.Matrix4().makeRotationY(pi);matrix.setPosition(x+spec.x,0,z+spec.z);
   const door=registerDoor(matrix,0,0,y,spec.w,spec.h,spec.kind);
   door.thickness=spec.d;door.model=model;scene.add(model);syncDoorMesh(door);
   const bounds=new T.Box3().setFromObject(model);
   if(spec===gate)bounds.max.y+=spec.h+.13;
   else bounds.expandByScalar(spec.w);
   globalThis.CityView?.screen(model,bounds,1);
   return door;
  }
  const yard=block.repairYard={sheets:spans.filter(b=>b.obb&&b.normal),gate:connect(gate,d.shutter),exit:connect(exit,d.egress),switched:true};
  const supply=()=>cityPowerAt(x+wallSwitch[0],z+wallSwitch[2]);
  function update(){
   d.selector.rotation.x=yard.switched?0:half;
   const on=yard.switched&&supply();
   if(d.powered!==on){
    setPower(root,on);
    if(review)INTERIORS.clock=0;
   }
   review?.power(on);
  }
  review?.connect(site,yard,d.signal,update);
  update();
  root.traverse(node=>{if(node.material===d.lamp)node.onBeforeRender=update;});
  for(const [a,b,c] of lamps)INTERIORS.emitters.push({
   x:x+a,y:y+b,z:z+c,floorY:y,colour:0xffedd6,
   get reach(){return a>18?4:review&&c===4?5.86+2.14*yard.gate.phase:8;},intensity:a>18?.9:1.38,
   get display(){return !yard.switched;}
  });
  worksPanel(x+wallSwitch[0],y,z+wallSwitch[2],
   ()=>!supply()?'BAY POWER OFF':yard.switched?'BAY LIGHTS OFF':'BAY LIGHTS ON',()=>{
    if(!supply())return toast('Wharf 02 · southwest power offline',1600);
    yard.switched=!yard.switched;update();
   },1.31);
  // This block alone formerly used the procedural twin-warehouse roll.
  // Pin the next draw at its old value so the rear container stacks, colours
  // and accessible leaves retain their survey, independent of this facade.
  SEED=1378865943;
  return true;
 }
 return {install,exhibit,setPower,setGate,layout,roofHeight};
})();
