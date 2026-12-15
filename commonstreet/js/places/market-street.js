/* Market Street. Two live addresses in the compact city. Keep the
 * original shop stock, door hinges, lift and Tidewater equipment.
 * All additions use world metres; +Z is the bakery frontage. */
if(globalThis.CompactCity)globalThis.MarketStreet=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,E=pi/2,F=.15;
 const cream=0xffedc8,stone=0xe0d1ba,clay=0xb3603e,gunmetal=0x24383e,
  steel=0x829899,iron=0x365455,blue=0x205367,mint=0x47887e,rust=0x9e5034,
  gold=0xc8964b,oak=0xb67540,walnut=0x663c27,leaf=0x4d8040;
 const blank=[1000,984,12,12],grain=[4,5,494,140],cloth=[522,5,491,140];
 const mural=[6,160,1010,227],dial=[6,402,341,341],tower=[362,407,650,128];
 const orange=[362,549,311,119],bread=[686,549,328,119],plant=[361,681,653,90],
  hours=[7,775,337,130],cafe=[8,922,340,75],market=[363,787,639,131],seal=[365,935,617,70];
 const {grid,cube,plane,batch,rod,random,up}=ShopGeometry.create({blank,stone:grain});
 const pipe=new T.CylinderGeometry(1,1,1,6,1,true),ball=new T.SphereGeometry(1,8,5);
 const circle=new T.CircleGeometry(1,48),sites=[];
 const pos={x:333.08,z:288-12/7};
 function places(){
  return [
   {id:'town-water-dial',name:'Tidewater · Street gauge',kind:'site',...pos,yaw:E},
   {id:'town-bakery',name:'Harbour Bakery · Loaves',kind:'site',x:364,z:361.98,yaw:pi},
   {id:'town-tideline',name:'Tideline · South entrance',kind:'site',x:340,z:374.57,yaw:pi}
  ];
 }
 let shared;
 function atlas(){
  if(shared)return shared;
  const [c,g]=cvs(1024,1024),rand=random(182);
  const rect=(color,...args)=>{g.fillStyle=color;g.fillRect(...args);};
  const dot=(color,x,y,r)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill();};
  function label(uv,bg,fg,name,font){
   const [x,y,w,h]=uv;
   rect(bg,x-2,y-2,w+4,h+4);
   g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(x+6,y+6,w-12,h-12);
   g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=font;
   g.fillText(name,x+w/2,y+h*.53,w-33);
  }
  rect('#fff',0,0,1024,1024);
  for(let j=0;j<1150;j++)rect(j%3?'#a66c3120':'#2a1a0d21',441*rand(),146*rand(),62*rand(),.31+rand()*1.17);
  for(let i=0;i<14;i++)rect(i%2?'#b76f4b':'#ffe8bd',519+35.37*i,4,35.4,144);
  // Painted citrus, sails and wheat on a jointed tile field. Artwork is
  // drawn here, including the individual differences in the kiln glaze.
  g.save();g.beginPath();g.rect(...mural);g.clip();
  rect('#f7ddb2',0,152,1024,240);
  dot('#df7934',137,237,78);
  rect('#499486',0,283,1024,122);
  for(let i=0;i<15;i++){
   g.strokeStyle=i%2?'#194f60':'#e2d3a5';g.lineWidth=3;g.beginPath();
   for(let x=0;x<1028;x+=5)g.lineTo(x,292+i*7+7*Math.sin(x*.067+i*.37));g.stroke();
  }
  for(const [x,size] of [[73,64],[173,131],[280,77]]){
   g.fillStyle='#fff0cd';g.beginPath();g.moveTo(x,302-size);g.lineTo(x-6,301);
   g.lineTo(x-size*.43,301);g.fill();
   g.beginPath();g.moveTo(x+5,320-size);g.lineTo(x+5,301);g.lineTo(x+size*.21,301);g.fill();
   rect('#21424c',x-size*.48,307,size*.76,7);
  }
  for(let j=0;j<8;j++){
   const x=760+(j%4)*76+(j>3?14:0),y=j<4?216:308;
   dot(j%3?'#b75329':'#d88b36',x,y,42);dot(j%3?'#e28235':'#eab24b',x-5,y-2,35);
   g.fillStyle='#325b46';g.beginPath();g.ellipse(x+20,y-36,26,9,-.4,0,2*pi);g.fill();
  }
  rect('#143e45',319,198,387,158);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffefca';
  g.font='bold 61px Georgia';g.fillText('TIDELINE',512,253,353);
  g.font='600 25px Arial';g.fillText('M A R K E T   &   B A K E R Y',512,311,342);
  for(let i=0;i<40;i++)for(let j=0;j<9;j++){
   const x=6+i*25.25,y=160+j*25.2;
   rect(i%3?'rgba(58,32,18,'+(rand()*.17)+')':'#fff4bc15',x,y,25,25);
   g.strokeStyle='#ffecbd79';g.lineWidth=.85;g.strokeRect(x,y,25.1,25.1);
  }
  g.restore();
  const cx=176.5,cy=572.5;
  dot('#fff0d1',cx,cy,170);
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=40;i++){
   const angle=-.75*pi+i*1.5*pi/40;
   g.save();g.translate(cx,cy);g.rotate(angle);
   rect(i<5?'#bf5437':'#234b53',i%5?-1:-2.5,-158,i%5?2:5,i%5?11:23);g.restore();
   if(i%5===0){
    g.font='bold 21px Arial';g.fillStyle='#173f45';
    g.fillText(String(i*10),cx+114*Math.sin(angle),cy-114*Math.cos(angle));
   }
  }
  g.font='bold 24px Arial';g.fillText('kPa',cx,cy+63);
  g.font='18px Georgia';g.fillText('Tidewater',cx,cy-54);
  label(tower,'#154d59','#f6dda4','T I D E W A T E R','bold 66px Georgia');
  label(orange,'#2f5943','#ffedcb','FRUIT   $3','bold 47px Georgia');
  label(bread,'#92432f','#ffe7c9','BREAD   $5','bold 47px Georgia');
  label(plant,'#1a4249','#f7e7bf','M U N I C I P A L    W A T E R','bold 40px Arial');
  label(hours,'#1f464b','#eee4b9','MARKET ST','bold 43px Arial');
  label(cafe,'#8a4230','#ffefd4','HARBOUR BAKERY','bold 29px Georgia');
  label(market,'#1b4642','#ffdfa7','M A R K E T   F L A T S','bold 56px Georgia');
  label(seal,'#f3e3b9','#244952','M A I N   P R E S S U R E','600 35px Arial');
  const map=ctex(c);
  const mat=(name,roughness,metalness,other={})=>new T.MeshStandardMaterial({
   name,vertexColors:true,roughness,metalness,...other});
  shared={wood:mat('Paint, lettering and warm wood',.75,.028,{map}),
   metal:mat('Oxidised steel and bronze',.406,.5),
   fabric:mat('Canopy fabric',.81,.03,{map,side:T.DoubleSide}),
   leaves:mat('Market greenery',.66,0,{side:T.DoubleSide}),
   glass:mat('Ribbed roof light',.16,.21,{transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide})};
  return shared;
 }
 function box(a,c,x,y,z,w,h,d,uv=blank,q=null){a.box(c,x,y,z,w,h,d,uv,q);}
 function sign(a,uv,x,y,z,w,h,yaw=0,mat='wood'){
  a.add(plane,mat,0xffffff,x,y,z,w,h,1,uv,[0,yaw,0]);
 }
 function solid(d,x,z,w,l,top,base=F,extra={}){
  d.B.bld.push({x0:x-w*.5,x1:x+w*.5,z0:z-l*.5,z1:z+l*.5,y0:base,h:top,...extra});
 }
 function rail(a,c,start,end,r,width=0){
  const p=new V(...start),v=new V(...end).sub(p),l=v.length();
  if(l<.0001)return;
  p.addScaledVector(v,.5);a.add(width?cube:pipe,'metal',c,...p.toArray(),
   r,l,width||r,blank,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function screen(d,x,y,z,w,l,angle,color,uv=cloth){
  const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),angle);
  const normal=up.clone().applyQuaternion(q),h=Math.abs(Math.sin(angle)*l*.5)+.035;
  box(d.a,color,x,y,z,w,.068,l,uv,q);
  solid(d,x,z,w,l*Math.cos(angle),y+h,y-h,{walkIgnore:true,normal,
   obb:{p:new V(x,y,z),q,w,h:.068,d:l}});
 }
 function lamp(d,x,y,z){
  const {a,b}=d;
  b.line(gunmetal,[x,y,z],[x,y+.291,z],.021);
  a.turn('metal',blue,x,y-.066,z,[[0,0],[.166,0],[.161,.056],[.047,.156],[0,.156]],12);
  a.add(ball,'glow',cream,x,y-.123,z,.096,.103,.096);
 }
 function planter(d,x,z,w,l,y,qty){
  const {a,b}=d;
  box(a,stone,x,y+.194,z,w,.388,l);
  box(a,cream,x,y+.399,z,w+.074,.058,l+.074);
  box(a,0x483723,x,y+.433,z,w-.083,.036,l-.083);
  solid(d,x,z,w+.074,l+.074,y+.45,y);
  const horizontal=w>l;
  for(let j=0;j<qty;j++){
   const t=(j+.5)/qty-.5,u=horizontal?x+t*w:x,v=horizontal?z:z+t*l;
   const size=.8+d.rand()*.44;
   d.plants.push(new T.Matrix4().compose(new V(u,y+.447,v),
    new T.Quaternion().setFromAxisAngle(up,j*2.38),new V(size,size,size)));
   if(j%3===1)for(let k=-1;k<=1;k++)b.add(ball,k?'wood':'leaves',k?0xd98c36:cream,u+k*.074,y+.714+size*.072,v,.061,.069,.052);
  }
 }
 function plantings(d){
  const b=batch(new T.Group(),d.m,'Garden sedges',3);
  for(let k=0;k<13;k++){
   const theta=2.398*k,h=.53-.022*k;
   b.add(grid(2,4,(u,v)=>{
    const r=.309*v,t=(u-.5)*Math.sin(v*pi)*.118;
    return [Math.sin(theta)*r+Math.cos(theta)*t,h*(v*1.5-.814*v**4)+.44*Math.abs(t),Math.cos(theta)*r-Math.sin(theta)*t];
   }),'leaves',[0x3f6836,0x689355,0x40805e][k%3],0,0,0);
  }
  const geo=b.finish().children[0].geometry,mesh=new T.InstancedMesh(geo,d.m.leaves,d.plants.length);
  d.plants.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;mesh.name='Tidewater planting';
  d.root.add(mesh);
 }
 function streetMeter(d){
  const {a,b}=d,x=334.126,y=1.509,z=pos.z;
  // An outside repeater, connected to the existing indicated pressure.
  // This station reads the same 385 kPa scale as the pump hall.
  box(a,stone,x,.278,z,.731,.238,1.943);
  a.metal(blue,x,.449,z,.606,.101,1.785);
  for(const s of [-1,1]){
   const v=z+s*.396;
   a.line(iron,[x,.49,v],[x,1.25,v],.092);
   a.add(rod,'metal',gold,x,.514,v,.165,.071,.165);
   b.add(rod,'metal',gold,x,.937,v,.121,.051,.121);
  }
  a.line(blue,[x+.056,.357,z],[x+.056,1.44,z],.058);
  a.add(rod,'metal',blue,x,y,z,.704,.329,.704,blank,[0,0,E]);
  b.add(rod,'metal',gold,x-.163,y,z,.68,.064,.68,blank,[0,0,E]);
  a.add(circle,'wood',0xffffff,x-.196,y,z,.631,.631,1,dial,[0,-E,0]);
  a.metal(blue,x,.691,z,.316,.182,1.468);
  sign(a,seal,x-.161,.691,z,1.42,.158,-E);
  for(let i=0;i<16;i++){
   const ang=i*pi/8;
   b.add(rod,'metal',steel,x-.209,y+.659*Math.cos(ang),z+.659*Math.sin(ang),.013,.028,.013,blank,[0,0,E]);
  }
  const hand=new T.Mesh(new T.BoxGeometry(.025,.628,.017).translate(0,.167,0),
   new T.MeshStandardMaterial({color:lin(0xb73c27)}));
  const hub=new T.Group();hub.position.set(x-.218,y,z);hub.rotation.y=-E;hub.add(hand);
  d.root.add(hub);hand.name='Tidewater · street pressure';d.hand=hand;
  b.add(rod,'metal',gunmetal,x-.247,y,z,.058,.061,.058,blank,[0,0,E]);
  solid(d,x,z,.731,1.944,.497);
  solid(d,x,z,.464,1.483,2.212,.491);
  worksPanel(pos.x,F,pos.z,()=>'READ PRESSURE',()=>{
   const kPa=Math.round(385*CITY_WORKS.pressure);
   toast('Tidewater main · '+kPa+' kPa',1900);
   globalThis.commonstreetAgentEvent?.('tidewater',{action:'pressure',kPa});
  },.821);
 }
 function drum(d){
  const {a,b}=d,x=368.85,z=280.5;
  // Riveted landmark above the clear east approach. It does not add
  // another water source or change the plant's storage or load.
  const ring=(r,h,t,c,parts=40)=>a.add(new T.TorusGeometry(r,t,5,parts),'metal',c,x,h,z,1,1,1,blank,[E,0,0]);
  const at=(j,r,y)=>[x+r*Math.sin(j*pi/4),y,z+r*Math.cos(j*pi/4)];
  a.add(rod,'wood',stone,x,.421,z,3.122,.535,3.122);
  a.add(rod,'wood',0x847263,x,.709,z,2.98,.056,2.98);
  solid(d,x,z,6.244,6.244,.738,F,{radius:3.122});
  a.line(blue,[x,.672,z],[x,7.015,z],.411);
  for(let j=0;j<8;j++){
   const p=at(j,2.566,.718);
   a.add(rod,'wood',cream,p[0],.962,p[2],.371,.493,.371);
   rail(a,blue,at(j,2.566,1.101),at(j,2.112,6.269),.216,.219);
   for(const k of [0,1]){
    const lo=1.287+2.39*k,hi=lo+2.389;
    const reach=y=>2.566-.454*(y-1.101)/5.168;
    rail(a,iron,at(j,reach(lo),lo),at(j+1,reach(lo),lo),.108,.156);
    rail(a,steel,at(j,reach(lo),lo),at(j+1,reach(hi),hi),.03);
    rail(a,steel,at(j,reach(hi),hi),at(j+1,reach(lo),lo),.03);
   }
   for(const t of [1.31,3.69,6.079]){
    const q=at(j,2.566-.454*(t-1.101)/5.168,t);
    b.metal(blue,...q,.337,.269,.332,[0,j*pi/4,0]);
   }
  }
  solid(d,x,z,5.543,5.543,6.24,.728,{radius:2.772});
  a.turn('metal',blue,x,6.12,z,[[0,0],[1.94,0],[2.54,.696],[2.54,4.568],[2.64,4.681],[2.46,4.742],[0,4.742]],48);
  for(const h of [6.854,7.09,8.152,9.76,10.691])ring(2.555,h,.045,h===7.09?gold:iron);
  // Curved vitreous enamel panels are anchored to the vertical tank
  // seams. The text follows the circumference on all four approaches.
  for(let side=0;side<4;side++){
   const face=grid(20,1,(u,v)=>{
    const t=side*E+(u-.5)*1.48;
    return [x+2.564*Math.sin(t),8.464+v*.893,z+2.564*Math.cos(t)];
   });
   a.add(face,'wood',0xffffff,0,0,0,1,1,1,tower);
  }
  for(let k=0;k<32;k++){
   const start=at(k/4,2.54,6.954),end=at(k/4,2.54,10.751);
   for(const [l,h] of [[7.16,8.116],[9.818,10.617]])rail(b,mint,[start[0],l,start[2]],[end[0],h,end[2]],.019);
   const p=at(k/4,2.894,6.15);
   a.line(iron,p,at(k/4,2.894,7.145),.026);
   b.add(ball,'metal',gold,...at(k/4,2.566,7.514),.023,.023,.023);
  }
  a.add(rod,'metal',iron,x,6.109,z,3.012,.141,3.012);
  ring(2.892,7.126,.037,iron);ring(2.892,6.647,.024,steel);
  a.add(new T.ConeGeometry(2.772,1.116,48),'metal',0x438279,x,11.32,z);
  for(let k=0;k<16;k++)rail(b,iron,at(k/2,2.77,10.773),[x,11.88,z],.027);
  ring(2.751,10.804,.074,iron);
  a.add(rod,'metal',gold,x,11.9,z,.179,.273,.179);
  a.line(iron,[x,12,z],[x,13.264,z],.031);
  solid(d,x,z,6.024,6.024,7.157,6.025,{radius:3.012});
  solid(d,x,z,5.522,5.522,11.631,7.105,{radius:2.761});
  const vane=batch(d.root,d.m,'Tidewater weather vane',0);
  vane.line(gold,[-.85,0,0],[.941,0,0],.039);
  vane.add(new T.ConeGeometry(.23,.41,4),'metal',gold,.852,0,0,1,1,1,blank,[0,0,-E]);
  vane.metal(gold,-.69,0,0,.426,.376,.031);
  d.vane=vane.finish();d.vane.position.set(x,13.054,z);
 }
 function hall(d){
  const {a,b}=d;
  // The west glazed wall faces the park. Its seven bays and the two
  // four-bay runs to either side of the entrance are owned by worksWall.
  for(let j=0;j<=7;j++){
   const z=276+24*j/7;
   box(a,stone,334.87,2.182,z,.291,4.042,.413);
   a.metal(blue,334.699,2.235,z,.094,3.196,.164);
   box(a,cream,334.804,.498,z,.424,.677,.591);
   b.metal(gold,334.756,3.711,z,.429,.089,.571);
  }
  for(const sign of [-1,1])for(let j=0;j<=4;j++){
   const x=349+sign*(.86+j*13.14/4);
   box(a,stone,x,2.163,275.916,.334,3.99,.24);
   box(a,cream,x,.394,275.839,.436,.482,.311);
   if(Math.abs(x-349)>5.151)a.metal(blue,x,2.232,275.781,.094,3.177,.053);
  }
  for(const y of [.598,3.608])a.metal(mint,334.744,y,288,.147,.096,23.874);
  for(const h of [4.098,4.393]){
   for(const z of [275.938,300.05])a.metal(blue,349,h,z,28.57,.133,.469);
   for(const x of [334.882,363.117])a.metal(blue,x,h,288,.447,.128,24.35);
  }
  // North door loading canopy. Carry the weight back to the two jambs.
  screen(d,349,2.955,274.826,5.638,2.278,-.074,blue,blank);
  a.metal(gold,349,2.824,273.701,5.731,.123,.096);
  for(const s of [-1,1]){
   rail(a,iron,[349+2.506*s,3.937,275.933],[349+2.506*s,2.858,273.76],.027);
   lamp(d,349+1.675*s,2.611,274.36);
  }
  // Blank south wall over the service gap: vent cowls, ducts and
  // glazed tile, with no new floor contacts in the service passage.
  for(const u of [338.134,343.72,354.447,360.011]){
   a.metal(iron,u,2.29,300.109,3.291,1.89,.148);
   for(let j=0;j<13;j++)b.metal(j%3?steel:mint,u,1.504+j*.132,300.207,3.11,.084,.108,[.34,0,0]);
   b.metal(cream,u,3.352,300.172,3.364,.128,.36);
   solid(d,u,300.128,3.372,.254,3.41,1.326);
  }
  box(a,blue,349,2.386,300.105,6.996,1.717,.153);
  sign(a,tower,349,2.666,300.184,6.71,.935);
  sign(a,plant,349,1.889,300.184,6.69,.441);
  // The east service door at z292 opens onto a continuous apron.
  for(const z of [277,280.5,284,287.5,290,294,297.8,299.7]){
   a.metal(iron,363.137,2.212,z,.228,4.111,.148);
   solid(d,363.13,z,.248,.153,4.281);
  }
  for(const z of [280.5,287.5,297.8]){
   rail(b,blue,[363.147,2.99,z],[363.716,2.912,z],.056);lamp(d,363.71,2.67,z);
  }
  screen(d,363.812,2.873,292,1.711,3.165,0,blue,blank);
  box(a,blue,363.075,3.467,292,.079,.794,5.732);
  sign(a,plant,363.117,3.467,292,5.612,.722,E);
  // Roof lantern leaves the condenser at (341.6,292.5) clear.
  const x=351,z=286.416;
  box(a,iron,x,4.742,z,13.48,.648,8.58);
  box(a,gunmetal,x,5.221,z,13.037,1.157,8.179);
  for(const s of [-1,1]){
   const v=z+s*4.144;
   for(const h of [5.111,5.442,5.789])a.metal(mint,x,h,v,13.26,.056,.122);
   for(let i=-4;i<=4;i++){
    a.metal(steel,x+i*1.61,5.385,v,.067,.937,.14);
    if(i!==4)b.add(plane,'glass',0x92ada4,x+.805+i*1.61,5.373,v+s*.009,1.57,.876,1);
   }
   screen(d,x,6.58,z+s*2.211,13.781,4.694,s*.349,0x4e817c,blank);
   for(let j=-8;j<=8;j++)rail(b,iron,[x+.821*j,7.423,z],[x+.821*j,5.81,z+s*4.424],.016);
   const g=grid(2,1,(u,v)=>[x+6.515*s,5.73+v*(1-Math.abs(2*u-1))*1.62,z+(u-.5)*8.31]);
   a.add(g,'fabric',blue,0,0,0);
  }
  a.metal(gold,x,7.386,z,13.8,.127,.119);
  solid(d,x,z,13.49,8.58,5.826,4.42);
 }
 function bench(d,x,z,east=false){
  const {a,b}=d,w=2.224;
  const at=(u,v)=>[x+(east?v:u),z+(east?-u:v)];
  function bar(color,u,y,v,l,h,depth){
   const [px,pz]=at(u,v);
   box(a,color,px,y,pz,l,h,depth,grain,east?[0,E,0]:null);
  }
  for(const side of [-1,1]){
   bar(iron,.868*side,.361,0,.131,.412,.547);
   bar(iron,.868*side,.758,-.222,.096,.628,.086);
  }
  for(let i=0;i<5;i++)bar(oak,0,.597,(i-2)*.117,w,.074,.111);
  for(let i=0;i<3;i++)bar(oak,0,.762+.13*i,-.154,w,.108,.058);
  solid(d,x,z,east?.614:w,east?w:.614,1.096);
  for(const sign of [-1,1]){
   const [u,v]=at(.863*sign,0);
   b.metal(steel,u,.172,v,east?.582:.209,.033,east?.209:.582);
  }
 }
 function apron(d){
  topQuad(STREET.materials.wornSlab,347.67,350.33,.157,267.83,275.977,2.775,null,false);
  topQuad(MAT.plaza,363.051,372.374,.158,290.68,293.32,2.775,null,false);
  topQuad(STREET.materials.wornSlab,331.408,334.96,.158,284.056,288.264,2.13,null,false);
  const {a,b}=d;
  for(const x of [337.255,360.11]){
   planter(d,x,269.17,9.461,1.693,F,21);
   for(const s of [-1,1])bench(d,x+2.135*s,270.729);
   for(let j=0;j<3;j++){
    const u=x-3.471+j*3.471;
    a.metal(blue,u,.781,269.15,.139,1.255,.147);
    b.add(ball,'metal',gold,u,1.417,269.15,.089,.089,.089);
   }
   for(const h of [1.096,1.377])a.metal(blue,x,h,269.15,7.033,.058,.053);
   solid(d,x,269.15,7.088,.151,1.478,.598);
  }
  for(const z of [279.68,293.36]){
   planter(d,332.11,z,1.126,5.982,F,13);
   bench(d,333.154,z,true);
  }
  planter(d,368.93,297.96,5.939,1.433,F,16);
  bench(d,368.93,299.447);
  // Ramp and gate approaches remain open at both ends of the yard.
  for(const x of [344.49,353.135]){
   box(a,blue,x,.809,309.765,2.877,.801,.083);
   sign(a,hours,x,.812,309.81,2.745,.748);
   for(const s of [-1,1])a.metal(gold,x+1.394*s,.805,309.684,.081,.803,.157);
  }
 }
 function marketRoof(d){
  const {a,b}=d,y=CITY_WORKS.levels[3],x=357.2,z=365.8;
  // The original terrace table is the centre of the new shade structure.
  // No post sits on a lift, staircase, tank, chair or planted window box.
  for(const sign of [-1,1]){
   for(const edge of [-1,1]){
    const u=x+sign*2.436,v=z+edge*2.137;
    box(a,walnut,u,y+1.395,v,.177,2.791,.177,grain);
    a.metal(iron,u,y+.183,v,.223,.361,.223);
    rail(a,oak,[u,y+1.918,v],[u-.871*sign,y+2.683,v],.109,.121);
    rail(a,oak,[u,y+2.264,v],[u,y+2.763,v-edge*.74],.084,.092);
    solid(d,u,v,.227,.227,y+2.808,y);
   }
   box(a,walnut,x,y+2.72,z+sign*2.137,5.417,.183,.173,grain);
   box(a,walnut,x+sign*2.436,y+2.72,z,.179,.181,4.687,grain);
  }
  for(let k=-5;k<=5;k++)box(a,oak,x+k*.496,y+2.856,z,.085,.114,4.992,grain);
  for(let k=0;k<4;k++){
   const u=x+(k-1.5)*1.216;
   const clothMesh=grid(6,18,(s,v)=>[u+(s-.5)*1.149,y+2.934+.02*Math.sin(v*pi*8),z+(v-.5)*4.621]);
   a.add(clothMesh,'fabric',k%2?0xe8bb85:cream,0,0,0,1,1,1,blank);
  }
  solid(d,x,z,4.84,4.63,y+2.971,y+2.81);
  lamp(d,x,y+2.532,z);
  planter(d,343.951,371.794,6.158,.875,y,12);
  planter(d,369.176,371.71,5.794,.852,y,10);
  // Parapet frame at the north end. Main lettering faces the pump yard.
  const sx=350.042,sz=334.114;
  box(a,iron,sx,y+1.844,sz,12.414,2.114,.191);
  sign(a,market,sx,y+1.845,sz-.098,12.278,2.012,pi);
  for(let j=-2;j<=2;j++){
   const u=sx+j*2.961;
   a.metal(blue,u,y+1.449,sz+.136,.098,2.882,.103);
   rail(b,steel,[u,y+2.414,sz+.157],[u,y+.671,sz+.816],.046);
   solid(d,u,sz+.459,.118,.836,y+2.49,y+.59);
  }
  solid(d,sx,sz,12.445,.417,y+2.934,y+.77);
  for(const z of [334.042,372.926])a.metal(iron,352,y+.952,z,44.24,.117,.369);
  for(const x of [330.048,373.942])a.metal(iron,x,y+.952,353.5,.364,.117,39.254);
 }
 function apartments(d){
  const {a,b}=d,y=CITY_WORKS.levels[2],sill=y+.86,lintel=CITY_WORKS.levels[3]-.75;
  for(const side of ['S','N','E','W']){
   const across=side==='S'||side==='N',normal=side==='S'||side==='E'?1:-1;
   const half=across?22:19.5,pitch=half*2/(across?13:12),facade=across?(normal>0?373:334):(normal>0?374:330);
   const pt=(u,v)=>across?[352+u,facade+normal*v]:[facade+normal*v,353.5+u];
   const part=(q,c,u,h,v,w,size,depth)=>{
    const [x,z]=pt(u,v);
    q.metal(c,x,h,z,across?w:depth,size,across?depth:w);
   };
   part(a,iron,0,4.024,.222,half*2,.088,.115);
   part(a,cream,0,lintel+.163,.211,half*2,.142,.414);
   part(a,iron,0,8.144,.18,half*2,.122,.329);
   for(let j=0;j<(across?13:12);j++){
    const u=-half+(j+.5)*pitch;
    part(a,stone,u,sill-.145,.122,pitch-.121,.128,.284);
    part(b,gold,u-pitch/2,lintel+.035,.186,.207,.424,.332);
    // Pilasters sit over the solid 44 cm returns between the real windows.
    part(a,cream,u-pitch/2,y+1.974,.069,.271,3.746,.144);
    if((j+(normal>0?1:0))%3===0){
     const width=pitch-.465;
     part(a,iron,u,sill-.079,.241,width,.049,.452);
     part(a,mint,u,sill+.052,.432,width,.231,.066);
     for(const sign of [-1,1])part(b,iron,u+sign*width*.486,sill+.034,.258,.063,.281,.393);
     const [x,z]=pt(u,.282);
     solid(d,x,z,across?width:.436,across?.436:width,sill+.18,sill-.121);
     for(let n=0;n<6;n++){
      const [px,pz]=pt(u+(n-2.5)*.43,.267);
      d.plants.push(new T.Matrix4().compose(new V(px,sill+.076,pz),new T.Quaternion().setFromAxisAngle(up,n*.981),new V(.892,.769,.863)));
     }
    }else{
     // French guard at the sill, attached to both return reveals.
     part(a,iron,u,sill+.519,.231,pitch-.142,.05,.073);
     part(b,iron,u,sill+.102,.231,pitch-.142,.035,.051);
     for(const edge of [-1,1])part(b,iron,u+edge*(pitch/2-.104),sill+.519,.141,.094,.073,.223);
     for(let k=-6;k<=6;k++)part(b,iron,u+k*(pitch-.284)/12,sill+.279,.231,.024,.52,.029);
    }
   }
  }
 }
 function receiving(d){
  const {a,b}=d;
  // Mural and a pair of green bays face the loading street. Leave the
  // actual unloading lane (x365.2 to x374.5) unobstructed.
  const x=349.62;
  box(a,iron,x,2.137,333.925,19.57,3.148,.158);
  sign(a,mural,x,2.136,333.844,19.363,2.982,pi);
  solid(d,x,333.918,19.581,.166,3.711,.541);
  for(let j=-2;j<=2;j++){
   const u=x+4.239*j;
   rail(b,iron,[u,3.78,333.941],[u,3.661,333.34],.026);
   lamp(d,u,3.381,333.334);
  }
  for(const u of [335.03,362.34]){
   planter(d,u,332.679,3.184,.782,F,7);
   bench(d,u,331.558,false);
  }
  for(const u of [342.61,356.477])planter(d,u,333.22,3.989,.623,F,9);
  for(const u of [339.49,359.767,365.99,370.112]){
   a.metal(iron,u,2.077,333.853,.191,3.85,.26);
   for(const h of [.479,3.16])b.metal(gold,u,h,333.832,.223,.107,.324);
   solid(d,u,333.831,.224,.316,3.901);
  }
  // Vent grilles above the marked lane with a continuous lintel drip.
  for(const u of [367.97,372.061]){
   box(a,blue,u,2.486,333.86,3.378,1.654,.166);
   for(let j=0;j<10;j++)b.metal(steel,u,1.786+j*.151,333.762,3.234,.11,.095,[-.42,0,0]);
   solid(d,u,333.847,3.413,.291,3.371,1.62);
  }
 }
 function display(d,x,bakery){
  const {a,b}=d,z=373.31,w=2.474;
  // A 44 cm deep produce apron fits behind the pedestrian line.
  // These samples advertise the two actual counters, which own payment.
  for(const side of [-1,1]){
   const u=x+side*1.039;
   box(a,walnut,u,.527,z,.086,.752,.312,grain);
   box(b,oak,u,1.033,z,.079,.371,.382,grain);
  }
  for(const h of [.35,.942]){
   box(a,oak,x,h,z,w,.076,.374,grain);
   box(a,walnut,x,h+.058,z+.185,w,.097,.034,grain);
  }
  if(bakery){
   for(let j=0;j<4;j++){
    const u=x+.557*(j-1.5);
    // Curved bottoms and a braided rim contain the scored bâtards.
    for(const h of [.408,.996]){
     b.add(ball,'wood',0xb47643,u,h,z,.271,.075,.173);
     b.add(new T.TorusGeometry(.243,.014,5,17),'wood',oak,u,h+.041,z,1,.643,1,blank,[E,0,0]);
     for(const side of [-1,1]){
      const v=z+.072*side,roll=(j%3-1)*.078;
      b.add(ball,'wood',side>0?0xd49442:0xc17c2c,u,h+.119,v,.216,.089,.075,blank,[0,roll,0]);
      for(const k of [-1,0,1])b.add(ball,'wood',0xffcf82,u+k*.089,h+.2-.014*Math.abs(k),v,.019,.008,.058,blank,[0,.312,0]);
     }
    }
   }
  }else{
   for(let j=0;j<3;j++){
    const u=x+(j-1)*.746;
    for(const y of [.417,1.011]){
     box(b,oak,u,y,z,.686,.128,.343,grain);
     for(const side of [-1,1])box(a,walnut,u+.343*side,y+.104,z,.023,.159,.35);
     for(let k=0;k<8;k++){
      const px=u+(k%4-1.5)*.151,pz=z+(k>3?.074:-.072);
      const tone=[0xea8925,0x99ad48,0xc3472f][j];
      const top=y+.123+.021*d.rand();
      b.add(ball,'wood',tone,px,top,pz,.076,.081,.077);
      if(k%3===0)b.add(ball,'leaves',leaf,px+.021,top+.076,pz,.046,.009,.018);
     }
    }
   }
  }
  box(a,cream,x,.876,z+.219,1.094,.297,.032);
  sign(a,bakery?bread:orange,x,.876,z+.237,1.042,.259);
  solid(d,x,z,w,.491,1.283);
 }
 function shops(d){
  const {a,b}=d;
  for(const [x,bakery] of [[334.166,false],[345.457,false],[354.331,true],[366.21,true]]){
   display(d,x,bakery);
   const color=bakery?0xe9b478:0xa7cab3;
   screen(d,x,2.88,373.556,3.041,1.037,.207,color);
   box(a,color,x,2.707,374.057,3.078,.205,.046,cloth);
   for(const sign of [-1,1]){
    const u=x+1.41*sign;
    rail(a,iron,[u,2.333,373.057],[u,2.774,374.048],.033);
    rail(b,gold,[u,3.069,373.052],[u,2.806,374.048],.021);
   }
  }
  for(const [u,color] of [[340,mint],[360,rust]]){
   for(const sign of [-1,1]){
    const px=u+sign*1.059;
    box(a,color,px,1.521,373.094,.177,2.704,.14);
    a.metal(gold,px,.437,373.11,.184,.517,.233);
    lamp(d,u+sign*2.358,2.507,373.967);
   }
   // The existing shop shades retain their fabric and support rods.
   a.metal(gold,u,2.638,374.271,8.142,.048,.058);
   solid(d,u,373.651,8.085,1.259,3.072,2.643);
  }
  for(const x of [331.135,348.076,351.806,370.212]){
   a.metal(iron,x,2.114,373.083,.096,3.874,.163);
   for(const h of [.513,2.915])b.metal(gold,x,h,373.107,.149,.084,.224);
   solid(d,x,373.103,.154,.215,4.019);
  }
  // A small projecting bakery blade is fixed beside the original fascia.
  const x=364.442;
  rail(a,iron,[x,3.719,373.033],[x,3.719,374.634],.054,.067);
  box(a,walnut,x,3.262,373.916,.113,.566,1.241);
  for(const s of [-1,1]){
   sign(a,cafe,x+s*.059,3.262,373.916,1.217,.443,E*s);
   b.line(gold,[x,3.541,373.916+s*.51],[x,3.737,373.916+s*.51],.013);
  }
  solid(d,x,373.916,.144,1.479,3.754,2.97);
  // West-facing sign above the entrance to the flats; no obstruction
  // at foot level on this much narrower return pavement.
  for(const side of [-1,1]){
   const x=352+22.1*side;
   for(const z of [337.491,347.611,357.612,369.721]){
    a.metal(blue,x,3.758,z,.234,.101,2.672);
    a.metal(iron,x+.072*side,3.601,z,.121,.31,2.615);
    for(let j=0;j<6;j++)b.metal(gold,x+.095*side,3.484,z+(j-2.5)*.451,.218,.278,.043);
   }
  }
 }
 function build(B){
  if(B.i!==5||![4,5].includes(B.j)||sites.some(d=>d.B===B))return;
  const pump=B.j===4,root=new T.Group();
  root.name=pump?'Tidewater · street works':'Tideline · Market Street';
  const m={...atlas(),glow:new T.MeshStandardMaterial({name:'Market Street lamps',
   emissive:lin(0xffc173),vertexColors:true,emissiveIntensity:.14,roughness:.26})};
  const d={B,pump,root,m,plants:[],rand:random(443+B.j),x:352,z:pump?288:352,
   a:batch(root,m,'Exterior structure',1),b:batch(root,m,'Market Street hardware',3)};
  if(pump){hall(d);drum(d);streetMeter(d);apron(d);}
  else{apartments(d);shops(d);receiving(d);marketRoof(d);}
  plantings(d);d.a.finish();d.detail=d.b.finish();
  for(const child of d.detail.children)child.castShadow=false;
  scene.add(root);root.updateMatrixWorld(true);root.visible=false;sites.push(d);return root;
 }
 function tick(dt,p){
  if(!p?.pos)return;
  const eye=typeof camera!=='undefined'?camera.position:p.pos;
  for(const d of sites){
   const sq=v=>(v.x-d.x)**2+(v.z-d.z)**2,r=Math.min(sq(p.pos),sq(eye));
   d.root.visible=r<169**2;
   if(!d.root.visible)continue;
   d.detail.visible=r<(QUALITY.level===2?49:37)**2;
   const w=CITY_WORKS,at=d.pump?w.station:w.market;
   d.m.glow.emissiveIntensity=w.grid&&cityPowerAt(at.x0,at.z0)?.063+(1-weather.daylight)*1.75:0;
   if(d.hand){
    d.hand.rotation.z=.75*pi-1.5*pi*clamp(w.pressure*385/400,0,1);
    if(weather.gust>.16){
     const delta=Math.atan2(-weather.windZ,weather.windX)-d.vane.rotation.y;
     d.vane.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-3*dt));
    }
   }
  }
 }
 return {build,places,tick};
})();
