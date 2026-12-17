/* Seabright Court, block (14,5), ground floor, north-west slab corner as
 * origin. See Coastal Renewal/References/seabright-{gym,court}.png.
 * X east, Z south, metres. Fixed fitted furniture. Portable reading
 * material, linens and weights stay with their racks. The exercise machines,
 * hours and actions are owned by Fitness. The coffee till stays in city-works. */
globalThis.SeabrightHall=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,W=38.25,D=36,base=.17,soffit=3.92;
 const sides=[-1,1],teal=0x23524f,green=0x3e6965,blue=0x334857,ink=0x232a2d,
  steel=0xb1b6b3,ochre=0xc88e4d,oak=0xc08a52,walnut=0x885439,cream=0xf2e4c9,
  clay=0xa75c44,white=0xffffff,linen=0xeee4d4;
 const shades=[teal,blue,ochre,clay,green,cream];
 const site={root:null},locker=6,lockerX=34-.43*(locker-4.5);
 const lamps=[[4,3,20],[4,3,28],[14,3,21],[21,3,21],[21,3,30],[34.75,3,26.5],
  [14,3.28,11],[19,3.25,5],[26.5,3.35,7.7],[34,3.35,7.7],[31.5,3.22,16.6],[9,3.18,32.8]];
 const piers=[[8.68,17.71],[18,17.71],[25.91,17.71],[31.02,21.42],
   [8.68,29.33],[18,29.33],[25.91,29.33],[31.02,29.33]];
 const panels={locker:[lockerX,7.81],fan:[22.44,6.45],notice:[15.64,10.73]};
 const exercises=[['treadmill',23.8,3.37],['spin-bike',26.6,3.37],['press-bench',33.6,3.37]];
 function layout(){
  const fixed=[];
  function put(kind,x,z,w,h,d,yaw=0,n=0){
   const turn=Math.abs(Math.sin(yaw))>.5,u=(turn?d:w)/2,v=(turn?w:d)/2;
   fixed.push({kind,x,z,w,h,d,yaw,n,x0:x-u,x1:x+u,z0:z-v,z1:z+v});
  }
  // Fitness station run-offs are to the south. Keep the entire centre stripe
  // x 28.30..30.70 and the cross aisle at z 6.50 free of raised equipment.
  put('lockers',34,9.02,4.38,2.19,.98,pi);
  put('towels',22.39,9.155,1.66,1.94,.57,pi);
  put('slat-bench',25.45,9.06,2.64,.48,.52,pi);
  put('divider',21.44,4.35,7.24,2.49,.18,H);
  put('stretch',21.68,4.32,5.45,1.43,.24,H);
  put('rack',37.42,2.09,1.91,1.07,.69,-H,0);
  put('rack',37.42,4.5,1.91,1.07,.69,-H,1);
  put('roller-cart',37.39,7.72,1.3,1.15,.66,-H);
  put('fern',31.42,8.91,.66,1.65,.66);
  put('fern',27.62,9,.62,1.7,.62);
  put('fern',36.52,.876,.69,1.67,.69);
  // Apartment entry and mail. Original stairs [1.25,7.52] x [4.35,12.51],
  // shaft [10,13.20] x [5,8.30]. Retain a full lift landing & cross aisle.
  put('mail',16.01,4.8,4.57,2.01,.59,0);
  put('notice',15.7,9.74,3.3,2.22,.34);
  put('slat-bench',16.06,6.94,2.62,.48,.52,pi);
  put('divider',18.92,6.72,4.87,2.49,.17,-H);
  put('fern',18.77,9.77,.75,1.58,.75);
  put('slat-bench',11.65,1.15,2.64,.48,.52);
  put('fern',9.65,1.21,.75,1.73,.75);
  put('fern',6.04,13.62,.86,1.78,.86);
  // An enclosed end for reading groups, a quiet work bar and two coffee bays.
  for(const [n,z] of [19.86,26.21].entries()){
   put('lounge',3.81,z-1.85,3.61,1.235,.89,0,n);
   put('lounge',3.81,z+1.85,3.61,1.235,.89,pi,n+1);
   put('low-table',3.81,z,1.56,.56,.68,0,n);
   put('library',7.58,z,4.27,1.38,.79,-H,n);
   put('fern',1.2,z,.82,1.75,.82);
  }
  for(const [i,x] of [14.55,21.26].entries()){
   for(const [j,z] of [20.1,26.1].entries()){
    put('table',x,z,4.09,.85,1.17,0,i+2*j);
    for(const s of sides)for(const u of [-1.42,-.46,.46,1.42])
     put('chair',x+u,z+s*.92,.51,.839,.518,s>0?pi:0,i+j);
   }
   put('library',x,23.05,4.27,1.38,.79,pi,i+2);
  }
  for(const x of [11.12,17.96,24.43]){
   for(const z of [18.53,28.36])put('fern',x,z,.86,1.72,.86);
  }
  // East café. The order point on the south side of the till is unchanged.
  put('coffee-counter',35.03,26.50,2.50,1.51,.81);
  put('patisserie-case',32.723,26.50,2.10,1.39,.85);
  put('backbar',33.95,23.63,5.83,2.49,.71);
  put('return',31.69,25.13,1.8,1.02,.54,H);
  put('fern',36.98,26.4,.71,1.47,.71);
  put('station',33.95,18.37,4.54,1.875,.85);
  put('slat-bench',34.04,15.05,2.66,.48,.52,pi);
  put('notice',33.94,13.46,3.3,2.22,.34,0,1);
  put('fern',36.66,14.58,.82,1.64,.82);
  put('fern',31.76,14.48,.82,1.62,.82);
  // Front reading windows, inset from the two inward-opening doors.
  for(const [i,x] of [4.68,14.78,21.55,34.42].entries()){
   put('lounge',x,34.94,3.61,1.235,.89,pi,i);
   for(const delta of [-.87,.87]){
    put('bistro',x+delta,33.86,.87,.846,.71,0,i);
    put('chair',x+delta,33.1,.51,.839,.518,0,i);
   }
   put('fern',x-2.53,34.81,.8,1.65,.8);
  }
  for(const x of [4.68,14.78,21.55,34.42]){
   put('bistro',x,30.71,.87,.846,.71);
   for(const s of sides)put('chair',x+s*.811,30.71,.51,.839,.518,-s*H);
  }
  for(const x of [10.125,27.125])put('welcome',x+1.49,32.43,.72,1.465,.53);
  for(const [x,z] of piers)put('pier',x,z,.464,3.92,.464);
  return fixed;
 }
 const labels=['MARINA COFFEE','SEABRIGHT COURT','FITNESS   /   06 – 22','FOUNDRY   •   READS','DAY LOCKERS','CLEAN TOWELS',
  'RETURN USED TOWELS','SUITES   /   LIFT','COURT POST','HOUSE COFFEE   $4','COFFEE   /   PICK UP','MILK & SUGAR',
  'FOUNDRY    /    CLUB','REPAIR  /  SHARE','S T R E T C H','WALK     /     RIDE','FITNESS   ↑','←   LIFT    •    STAIRS',
  'C O U R T     N E W S','BOARDWALK  /  6 am','COMMUNITY TABLE','MARINA COFFEE    →','AIR','WIPES'];
 const swatch=[1510,1000,26,15],grain=[5,779,502,234],cloth=[523,779,485,235],
  speck=[1030,779,455,232],stripe=[1550,779,489,230],poster=n=>[n*256+3,386,250,379],
  label=i=>[i%4*512+3,Math.floor(i/4)*64+3,505,57],number=i=>[1538+i%5*100,388+Math.floor(i/5)*79,94,73];
 function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
 function sheet(w,h,draw){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d');draw(g);
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;return map;
 }
 function art(){
  return sheet(2048,1024,g=>{
   const rnd=random(1445);
   const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
   const text=(color,t,x,y,w,font)=>{g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font=font;g.fillText(t,x,y,w);};
   const bg='#214642',ivory='#f8e7cb',copper='#cc8c48',navy='#283c50';
   rect('#ffffff',0,0,2048,1024);
   labels.forEach((t,i)=>{
    const x=i%4*512,y=Math.floor(i/4)*64;
    rect(i===9||i===19?'#8e432d':bg,x,y,512,64);
    text(ivory,t,x+256,y+34,467,i<2?'bold 48px Georgia':'bold 39px Arial');
   });
   for(let i=0;i<20;i++){
    const [x,y]=number(i);rect(i===6?copper:'#dae0d7',x-1,y-1,97,76);
    text(i===6?'#fff':navy,String(i+1).padStart(2,'0'),x+47,y+38,77,'bold 58px monospace');
   }
   for(let i=0;i<6;i++){
    const x=256*i;
    rect([bg,navy,'#894e3d','#59796b','#d39b4d','#604332'][i],x,384,256,384);
    const title=['PIER BEACH','LIGHTHOUSE','RUN CLUB','COURT NOTES','MARINA','COFFEE'][i];
    text(ivory,title,x+128,426,222,'bold 37px Georgia');
    const radius=48+12*rnd();
    g.beginPath();g.arc(x+115+i*4,558,radius,0,2*pi);g.fillStyle=i===4?navy:'#f9c176';g.fill();
    for(let k=0;k<7;k++){
     g.strokeStyle=k%2?'#8abeb0':ivory;g.lineWidth=4+k%3;g.beginPath();
     for(let j=0;j<=30;j++)g.lineTo(x+16+j*7.5,593+14*k+8*Math.sin(j*.32+.48*k));
     g.stroke();
    }
    text(ivory,['NORTH STEPS','COVE PATH','06:00 SAT','READ & RETURN','FOUNDRY ST','HOUSE  /  $4'][i],x+128,727,215,'bold 20px Arial');
   }
   rect('#f1d2a2',0,773,512,250);
   for(let i=0;i<1300;i++){
    const x=rnd()*520,y=775+rnd()*247;
    rect(i%3?'#66331425':'#fdf6d644',x,y,Math.min(511-x,2+rnd()*180),.3+rnd());
   }
   for(let j=0;j<240;j++){
    rect(j%2?'#8c725664':'#d9bf9b72',520,777+j,495,1);
    rect(j%3?'#f8eedb35':'#69442228',520+j*2,777,.9,240);
   }
   rect('#e5dfd6',1025,775,465,243);
   for(let i=0;i<4500;i++)rect(i%3?'#85706063':'#fffbefab',1028+rnd()*454,778+rnd()*232,rnd()*3+1,rnd()*2+1);
   for(let i=0;i<14;i++)rect(i%2?bg:'#e4d9c8',1544+36*i,775,36,245);
  });
 }

 // Store close details last in each instance buffer. Detail changes share
 // instance matrices and tint. The walking plan stays independent of either.
 function workshop(root){
  const map=art(),groups=new Map(),materials={},loc=new T.Matrix4(),out=new T.Matrix4();
  const shapes={
   box:new T.BoxBufferGeometry(),face:new T.PlaneBufferGeometry(),
   tube:new T.CylinderBufferGeometry(.5,.5,1,7,1,true),disc:new T.CylinderBufferGeometry(.5,.5,1,12),
   bulb:new T.SphereBufferGeometry(.5,10,6),knob:new T.SphereBufferGeometry(.5,7,5),
   pot:new T.CylinderBufferGeometry(.5,.355,1,15),ring:new T.TorusBufferGeometry(.46,.04,4,12),
   cup:new T.CylinderBufferGeometry(.5,.392,1,10),leaf:new T.PlaneBufferGeometry(1,1,2,5)
  };
  const distant={
   disc:new T.CylinderBufferGeometry(.5,.5,1,6),
   tube:new T.CylinderBufferGeometry(.5,.5,1,4,1,true),
   pad:new T.BoxBufferGeometry(),
   bulb:new T.SphereBufferGeometry(.5,6,4),
   leaf:new T.PlaneBufferGeometry(.67,.8).translate(0,.36,.13)
  };
  // Rounded, stitched upholstery. Keep the seat's contact plane horizontal.
  const cushion=shapes.pad=new T.BoxBufferGeometry(1,1,1,3,3,3);
  const {position:cp,normal:cn}=cushion.attributes;
  for(let i=0;i<cp.count;i++){
   const p=new T.Vector3().fromBufferAttribute(cp,i),n=new T.Vector3();
   for(let k=0;k<3;k++){
    const q=p.getComponent(k);
    if(Math.abs(q)>.45)n.setComponent(k,Math.sign(q));
    p.setComponent(k,Math.sign(q)*(k===1?.318:.46));
   }
   n.normalize();cp.setXYZ(i,p.x+.04*n.x,p.y+.182*n.y,p.z+.04*n.z);
   cn.setXYZ(i,n.x,n.y,n.z);
  }
  const leaf=shapes.leaf,point=leaf.attributes.position;
  for(let i=0;i<point.count;i++){
   const x=point.getX(i),t=point.getY(i)+.5;
   point.setXYZ(i,x*(.05+.93*Math.sin(t*pi)**.72),t-.31*t*t,.34*t*t+.045*Math.abs(x));
  }
  leaf.computeVertexNormals();
  for(const [key,roughness,metalness] of [['satin',.646,.046],['brass',.34,.655],['lamp',.43,.08],['foliage',.67,0]]){
   const m=materials[key]=new T.MeshStandardMaterial({map,roughness,metalness});
   m.name='Seabright '+key;
   if(key==='foliage')m.side=T.DoubleSide;
   if(key==='lamp'){m.emissive.setHex(0xffda9f);m.emissiveMap=map;}
   m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 hallRegion;')
     .replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\n vUv=hallRegion.xy+vUv*hallRegion.zw;\n#endif');
   };
  }
  root.userData.light=materials.lamp;
  function frame(x,z,yaw=0,parent=root,y=0){
   const transform=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z);
   function add(shape,mat,tint,u,v,w,a,b,c,uv=swatch,tier=1,rx=0,ry=0,rz=0){
    const key=shape+mat+parent.id;
    if(!groups.has(key))groups.set(key,{shape,mat,parent,levels:[[],[],[]]});
    const batch=groups.get(key);
    loc.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(new T.Vector3(a,b,c)).setPosition(u,v,w);
    const matrix=out.multiplyMatrices(transform,loc).toArray();
    batch.levels[tier].push({tint,matrix,uv});
   }
   function box(c,x,y,z,w,h,d,t=0,tex=swatch,rx=0,ry=0,rz=0){add('box','satin',c,x,y,z,w,h,d,tex,t,rx,ry,rz);}
   function wood(c,x,y,z,w,h,d,t=0,rx=0,rz=0){box(c,x,y,z,w,h,d,t,grain,rx,0,rz);}
   function metal(c,x,y,z,w,h,d,t=1,rx=0,ry=0,rz=0){add('box','brass',c,x,y,z,w,h,d,swatch,t,rx,ry,rz);}
   function rod(c,x,y,z,r,h,t=1,rx=0,rz=0){add('tube','brass',c,x,y,z,r*2,h,r*2,swatch,t,rx,0,rz);}
   function cap(c,x,y,z,r,h,t=1,rx=0){add('disc','satin',c,x,y,z,r*2,h,r*2,swatch,t,rx);}
   function face(uv,x,y,z,w,h,t=1,rx=0,ry=0){add('face','satin',white,x,y,z,w,h,1,uv,t,rx,ry);}
   return {add,box,wood,metal,rod,cap,face};
  }
  function finish(){
   const tint=new T.Color();
   for(const {shape,mat,parent,levels} of groups.values()){
    const g=shapes[shape].clone(),list=levels.flat(),n=list.length;
    const mesh=new T.InstancedMesh(g,materials[mat],n),region=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
    mesh.name=mat+' '+shape;mesh.userData.counts=[levels[0].length,levels[0].length+levels[1].length,n];
    for(let i=0;i<n;i++){
     const {tint:color,matrix,uv:[x,y,w,h]}=list[i];
     mesh.instanceMatrix.array.set(matrix,i*16);mesh.setColorAt(i,tint.setHex(color).convertSRGBToLinear());
     region.setXYZW(i,x/2048,1-(y+h)/1024,w/2048,h/1024);
    }
    g.setAttribute('hallRegion',region);mesh.castShadow=mat!=='lamp'&&shape!=='face'&&levels[0].length>0;
    if(distant[shape]){
     const simple=distant[shape].clone();simple.setAttribute('hallRegion',region);
     mesh.userData.buffers=[simple,g];mesh.userData.threshold=shape==='leaf'||shape==='tube'?1:2;
    }
    mesh.receiveShadow=true;parent.add(mesh);
    root.userData.groups.push(mesh);
   }
   for(const g of [...Object.values(shapes),...Object.values(distant)])g.dispose();
  }
  return {frame,finish};
 }
 function divider(a,w){
  const {wood,metal,box}=a;
  for(const y of [.049,1.09,2.427])wood(y===1.09?oak:walnut,0,y,0,w,.091,.163);
  for(const sign of sides)wood(walnut,sign*(w/2-.05),1.236,0,.095,2.472,.17);
  const n=Math.floor(w/.134);
  for(let i=1;i<n;i++){
   const u=-w/2+w*i/n;
   wood(i%3===0?0x96633f:oak,u,1.24,0,.061,2.45,.088,0);
   if(i%3===0)metal(ochre,u,1.09,.085,.017,.017,.008,2);
  }
  for(const s of sides)box(ink,s*(w/2-.05),.029,0,.107,.058,.177,1);
 }
 function bench(a,width,z=0){
  const {metal,wood,rod}=a;
  for(const s of sides){
   const x=s*(width*.5-.195);
   metal(ink,x,.417,z,.056,.057,.418,0);
   for(const j of sides){
    metal(ink,x,.205,z+j*.174,.047,.411,.048,0);
    metal(ink,x,.017,z+j*.174,.069,.034,.07,1);
    rod(ochre,x,.48,z+j*.176,.007,.003,2);
   }
  }
  metal(ink,0,.36,z,width-.4,.047,.05,1);
  for(let i=-2;i<=2;i++)wood(i%2?oak:0xcc995d,0,.462,z+.088*i,width,.033,.08);
 }
 function folded(a,x,y,z,w,num){
  for(let i=0;i<num;i++){
   a.box(i%2?0xeee8dc:white,x,y+.039+i*.079,z,w,.075,.253,1,cloth);
   a.add("tube","satin",linen,x,y+.039+i*.079,z+.119,.07,w,.07,cloth,2,0,0,H);
   a.box(0xbdb4a5,x,y+.032+i*.079,z+.13,w-.02,.003,.009,2);
  }
 }
 function lockers(root,draw,row){
  const {x,z,yaw}=row,a=draw.frame(x,z,yaw,root,.006),{box,face,metal,wood}=a;
  // A 430 mm bay is above a 480 mm high fixed bench. Its full arc stays
  // within the bench depth. No invisible door projects into the route.
  box(ink,0,.995,-.43,4.38,1.94,.058);
  for(const y of [.102,1.037,1.99])box(green,0,y,-.219,4.38,.044,.488);
  for(let j=0;j<=10;j++)box(green,.43*(j-5),1.045,-.224,.03,1.887,.48);
  for(let i=0;i<20;i++){
   const u=(i%10-4.5)*.43,Y=i<10?1.517:.563,moving=i===locker;
   let b=a,offset=u;
   if(moving){
    const node=new T.Group();node.name='Day locker 07 · hinge';
    node.position.set(x-u-.197,.006,z-.04);node.rotation.y=pi;root.add(node);
    root.userData.leaf=node;
    b=draw.frame(0,0,0,node);offset=-.197;
    box(teal,u,1.514,-.389,.394,.898,.026,0);
    box(green,u,1.535,-.196,.398,.021,.392,0);
    folded(a,u,1.546,-.155,.328,3);folded(a,u,1.062,-.162,.32,2);
    for(const h of [1.16,1.845])metal(steel,u+.187,h,.039,.037,.088,.037,1);
   }
   const v=moving?-.021:.019;
   b.box(i%4?0x49766f:0x406a63,offset,Y,v,.392,.893,.036,0);
   b.face(number(i),offset,Y+.142,v+.019,.104,.074,1);
   b.metal(steel,offset-.111,Y-.022,v+.027,.078,.13,.021,1);
   b.box(ink,offset-.111,Y-.022,v+.039,.06,.103,.008,1);
   b.metal(steel,offset-.109,Y-.046,v+.054,.068,.015,.035,2);
   for(const s of sides)for(let j=-1;j<=1;j++)
    b.box(ink,offset,Y+s*.306+j*.027,v+.019,.243,.008,.003,2);
  }
  bench(a,4.28,.277);
  // Canvas bag on the left hand end, away from the opening test bay.
  a.add('knob','satin',0xdfc09b,1.44,.613,.265,.497,.262,.29,cloth,1);
  for(const u of [1.31,1.57]){
   a.add('ring','satin',walnut,u,.737,.27,.16,.17,.17,swatch,2,0,H);
   a.box(walnut,u,.607,.392,.02,.178,.014,2);
  }
  for(let i=0;i<50;i++)wood(i%3?oak:walnut,(i-24.5)*.079,2.147,-.495,.048,.29,.025,1);
  face(label(4),0,2.143,-.464,1.58,.195,1);
 }
 function dumbbells(a,variant){
  const {box,metal,rod,cap,face}=a;
  for(const s of sides){
   metal(ink,s*.857,.043,0,.111,.068,.66,0);
   for(const j of sides){
    metal(ink,s*.857,.481,-.062+j*.127,.064,.93,.064,0,-.144-j*.28);
    rod(steel,s*.857,.127,j*.277,.012,.049,2,H);
   }
  }
  for(let level=0;level<2;level++){
   const y=.32+.467*level,z=.096-.211*level;
   for(const s of sides)metal(ink,0,y,z+s*.114,1.79,.054,.099,0,.175);
   for(let i=0;i<7;i++){
    const x=.231*(i-3),r=.078+.005*Math.floor(i/2)+(level?0:.008)+variant*.003;
    const Y=y+.036+r;
    rod(steel,x,Y,z,.019,.334,1,H+.175);
    for(const j of sides){
     const y1=Y-j*.023,z1=z+j*.127;
     cap(ink,x,y1,z1,r,.072,1,H+.175);
     cap(0x363b3d,x,y1-j*.007,z1+j*.038,r*.81,.008,1,H+.175);
     if(j>0)face(number((1-level)*10+variant*3+Math.floor(i/2)),x,y1-.008,z1+.043,.056,.032,2,-.175);
    }
   }
  }
  box(teal,0,.128,-.081,1.74,.052,.051,1);
 }
 function towels(a){
  const {wood,box,face,cap}=a;
  box(teal,0,.961,-.24,1.62,1.91,.058);
  for(const x of [-.799,0,.799])wood(oak,x,.964,0,.043,1.92,.535);
  for(const y of [.09,.781,1.212,1.622,1.91])wood(oak,0,y,0,1.644,.054,.55);
  for(const x of [-.588,-.216,.216,.588])for(const y of [.811,1.239])folded(a,x,y,.094,.324,x>0?3:4);
  for(const x of [-.397,.397]){
   box(blue,x,.41,.015,.715,.577,.426,0,cloth);
   box(ink,x,.672,.018,.735,.049,.443);
   face(label(6),x,.422,.231,.619,.095,1);
   for(let i=0;i<5;i++)cap(linen,x-.28+i*.14,.717,.074,.054,.081,2);
  }
  if(globalThis.ExerciseRoom){
   // A continuous face rail fixed to the front of all three stiles.
   box(teal,0,1.766,.274,1.626,.232,.015);
   face(label(5),0,1.766,.283,1.54,.226,1);
   for(const x of [-.793,.793])for(const y of [1.688,1.844])cap(steel,x,y,.282,.01,.005,2,H);
  }else face(label(5),0,1.759,.009,1.51,.202,1);
  for(const i of [0,1]){
   cap(cream,.361+i*.206,2.038,0,.077,.193,1);
   cap(teal,.361+i*.206,2.15,0,.081,.036,1);
   box(linen,.361+i*.206,2.204,0,.058,.078,.006,2,cloth,.26);
  }
 }
 function cart(a){
  const {metal,cap,box}=a;
  for(const s of sides)for(const t of sides)metal(ink,s*.582,.529,t*.245,.04,1.058,.04,0);
  for(let i=0;i<3;i++){
   const y=.089+i*.339;
   metal(ink,0,y,0,1.206,.033,.51,0);
   for(const s of sides){
    const z=s*.127;
    a.add('disc','satin',shades[(i*2+(s>0))%6],0,y+.14,z, .246,1.084,.246,cloth,1,0,0,H);
    if(i===2&&s>0)box(cream,0,y+.135,z+.122,.039,.143,.007,2);
   }
  }
 }
 function rail(a){
  const {metal,box,rod,face}=a;
  for(const q of [-2.53,-1.32,0,1.32,2.53]){
   metal(ink,q,.947,-.083,.069,.178,.037,0);
   metal(ink,q,.923,0,.023,.025,.171,1);
   metal(ink,q,.994,.076,.024,.135,.021,1);
  }
  rod(oak,0,1.088,.076,.038,5.39,0,0,H);
  for(const s of sides)rod(ochre,s*2.699,1.088,.076,.042,.021,1,0,H);
  face(label(14),0,1.71,-.083,1.3,.182,1);
  box(cream,-2.18,1.49,.005,.16,.298,.154,0);
  box(teal,-2.18,1.637,.005,.17,.04,.166,0);
  box(linen,-2.18,1.276,.022,.078,.128,.009,1,cloth,.13);
  face(label(23),-2.18,1.5,.083,.143,.057,2);
 }

 function planter(a,n){
  const rnd=random(395+n),{add,rod,cap}=a;
  add('pot','satin',n%2?clay:0xb18365,0,.269,0,.528,.537,.528,speck,0);
  cap(clay,0,.508,0,.283,.092,0);cap(0x443225,0,.555,0,.244,.008,1);
  for(let i=0;i<13;i++){
   const phi=i*2.4+n*3,r=.04+.139*rnd(),h=.55+.631*rnd();
   const x=r*Math.sin(phi),z=r*Math.cos(phi);
   add('leaf','foliage',[0x395f42,0x4e7648,0x688850,0x778e5d][i%4],x,.555,z,.244,h,.71,
    speck,i<6?0:1,.21+.8*rnd(),phi,.22*rnd()-.11);
   if(i%3===0)rod(0x526c41,x,.683,z,.006,.25,2);
  }
 }
 function mug(a,x,y,z,n=0){
  const c=n%2?cream:green;
  a.cap(cream,x,y+.009,z,.086,.018,1);
  a.add('cup','satin',c,x,y+.066,z,.107,.1,.107,swatch,1);
  a.cap(0x593020,x,y+.115,z,.046,.004,2);
  a.add('ring','satin',c,x+.058,y+.076,z,.053,.067,.108,swatch,2);
 }
 function pages(a,x,y,z,n=0){
  a.box(cream,x,y+.008,z,.365,.016,.26,1);
  for(const s of sides)a.face(poster((n+(s>0))%6),x+s*.089,y+.017,z,.166,.248,2,-H);
 }
 function furniture(a,p,index){
  const {x,z,w,h,d,yaw,n,kind}=p,{metal,wood,box,cap,face,rod,add}=a;
  switch(kind){
   case 'fern':planter(a,index);break;
   case 'chair':
    for(const s of sides)for(const t of sides){
     rod(0x28332f,s*.199,.224,t*.193,.017,.458,0,t*.091);
     if(t<0)rod(ink,s*.199,.624,-.202,.017,.395,0,-.082);
    }
    add('pad','satin',n%2?clay:0x9f6741,0,.46,0,.477,.068,.447,cloth,0);
    box(n%2?teal:green,0,.738,-.211,.473,.205,.052,0,swatch,-.072);
    metal(ink,0,.414,0,.442,.026,.411,1);
    for(const s of sides)rod(ochre,s*.198,.76,-.179,.006,.012,2,H);
    break;
   case 'lounge':
    wood(walnut,0,.182,0,w,.364,.809);
    wood(oak,0,.674,-.38,w,1.114,.098);
    add('pad','satin',n%2?0x904f39:0x486662,0,.441,.036,w-.11,.152,.733,cloth,0);
    for(let i=0;i<23;i++){
     const x=w*((i+.5)/23-.5);
     box(n%2?0x984f3a:green,x,.812,-.234,w/23-.006,.7,.185,1,cloth,-.077);
    }
    for(const s of sides){
     wood(walnut,s*(w/2-.032),.551,.01,.064,1.102,.832);
     if(z<30)box(n%2?0xcc8e5b:linen,s*(w/2-.376),.72,-.037,.45,.44,.153,1,cloth,-.17,.11*s,.08*s);
    }
    break;
   case 'low-table':
   case 'table':
   case 'bistro':{
    const bistro=kind==='bistro',low=kind==='low-table',y=low?.405:.748;
    if(bistro){
     cap(ink,0,.012,0,.249,.024,0);rod(ink,0,.376,0,.043,.733,0);
     box(0xe2d8c5,0,y-.027,0,w,.054,d,0,speck);
    }else{
     for(const s of sides)for(const t of sides)wood(walnut,s*(w/2-.136),(y-.063)/2,t*(d/2-.086),.083,y-.063,.083);
     wood(oak,0,y-.032,0,w,.064,d);
     for(const s of sides)wood(walnut,0,y-.104,s*(d/2-.087),w-.262,.087,.044,1);
    }
    mug(a,bistro?-.18:low?.534:-1.63,y,bistro?.068:.144,n);
    if(!bistro)pages(a,low?-.388:1.22,y,.081,index%6);
    if(kind==='table'){
     for(const s of sides){
      const x=s*.651;
      rod(ochre,x,y+.023,0,.125,.033,1);
      rod(ochre,x,y+.214,0,.017,.408,0);
      add('bulb','brass',ochre,x,y+.415,0,.31,.142,.31,swatch,0);
      add('disc','lamp',cream,x,y+.386,0,.28,.021,.28,swatch,1);
     }
     mug(a,1.706,y,-.267,1);
    }else if(bistro){
     cap(0x779893,.141,y+.062,-.078,.036,.124,1);
     for(let i=0;i<3;i++)add('leaf','foliage',green,.141,y+.107,-.078,.053,.173,.101,speck,2,.32,i*2.09);
    }
    break;
   }
   case 'library':{
    const rnd=random(390+index);
    wood(walnut,0,.649,0,w,1.294,.059);
    for(const y of [.079,.495,.903,1.308])wood(oak,0,y,0,w,.044,.761);
    for(let i=0;i<=5;i++)wood(walnut,(i-2.5)*(w-.052)/5,.689,0,.04,1.239,.746);
    for(const s of sides)for(let j=0;j<3;j++){
     const top=.101+j*.412;
     for(let i=0;i<5;i++){
      let u=-w*.5+.067+i*.843;
      const right=u+.76;
      while(u<right-.072){
       const width=.043+.043*rnd(),height=.197+.138*rnd(),c=shades[Math.floor(rnd()*6)];
       box(c,u+width*.5,top+height*.5,.181*s,width-.003,height,.256,2);
       if(rnd()<.51)box(cream,u+width*.5,top+height*.76,.312*s,width*.79,.008,.005,2);
       u+=width;
      }
     }
    }
    face(label(3),0,1.308,.385,1.365,.142,1);
    break;
   }
   case 'mail':
    wood(oak,0,1,0,w,2,.485);
    for(let i=0;i<12;i++)for(let j=0;j<6;j++){
     const u=(i-5.5)*.361,v=.233+j*.245;
     metal(0xa49275,u,v,.252,.355,.236,.039,0);
     box(cream,u-.06,v,.275,.104,.028,.007,1);
     rod(ink,u+.108,v,.286,.015,.027,2,H);
    }
    face(label(8),0,1.767,.247,2.136,.266,0);
    for(const s of sides)metal(ochre,s*2.17,1.733,.251,.048,.516,.037);
    break;
   case 'notice':
    for(const s of sides)wood(walnut,s*1.575,1.11,0,.09,2.22,.129);
    wood(oak,0,1.327,0,w,1.682,.111);
    for(const s of sides){
     box(0xb8885c,0,1.329,s*.066,w-.138,1.526,.029,0,speck);
     face(label(n?10:18),0,1.917,s*.083,2,.262,1,0,s===1?0:pi);
     for(let i=0;i<6;i++){
      const u=.5*(i-2.5);
      face(poster((i+n)%6),u,1.251+.06*(i%2),s*.084,.382,.627,1,0,s===1?0:pi);
      rod(ochre,u,1.543+.06*(i%2),s*.09,.012,.016,2,H);
     }
    }
    break;
   case 'welcome':
    for(const s of sides)wood(walnut,s*.311,.728,0,.056,1.457,.075);
    for(const s of sides)wood(walnut,s*.311,.028,0,.076,.056,.514);
    box(teal,0,.927,0,.673,.975,.084);
    face(poster(x<15?5:2),0,1.017,.045,.481,.72,1);
    face(label(x<15?21:16),0,.54,.045,.585,.089,0);
    face(label(17),0,.744,-.045,.593,.099,1,0,pi);
    break;
   case 'station':
   case 'return':
   case 'backbar':{
    box(teal,0,.501,0,w,.989,d-.048);
    box(cream,0,1.011,0,w,.05,d,0,speck);
    const count=Math.round(w/.068);
    for(let i=0;i<count;i++)box(green,w*((i+.5)/count-.5),.509,d*.5-.021,.038,.933,.035,1);
    metal(ochre,0,.046,d*.5-.008,w,.072,.014);
    if(kind==='return'){
     for(let i=0;i<5;i++)cap(0x8d5c33,(i-2)*.203,1.125,0,.067,.178,1);
     break;
    }
    if(kind==='backbar'){
     wood(walnut,0,1.755,-.266,w,1.47,.106);
     face(label(9),0,1.95,-.199,2.612,.425,0);
     face(label(0),0,1.577,-.198,2.36,.254,1);
     for(const s of sides)for(const y of [1.476,1.96]){
      wood(oak,2.19*s,y,-.05,1.221,.042,.382);
      for(let i=0;i<6;i++){
       const u=2.19*s+(i-2.5)*.19;
       cap(i%3?cream:green,u,y+.114,-.071,.072,.185,1);
       cap(walnut,u,y+.217,-.071,.074,.025,2);
      }
     }
    }else{
     wood(walnut,0,1.478,-.198,w, .851,.101);
     face(label(11),0,1.617,-.135,2.36,.299,0);
    }
    for(let i=0;i<7;i++){
     const u=(i-3)*.37;
     add('cup','satin',cream,u,1.141,.095,.114,.209,.114,swatch,1);
     for(let j=0;j<5;j++)cap(linen,u,1.246+.019*j,.095,.06,.016,2);
    }
    for(const s of sides){
     cap(steel,1.768*s,1.18,0,.105,.289,1);
     cap(ink,1.768*s,1.342,0,.11,.038,1);
     cap(ink,1.768*s,1.401,0,.04,.087,2);
    }
    break;
   }
  }
 }
 function floor(root,plan,exhibit){
  const rnd=random(121);
  const map=sheet(512,512,g=>{
   g.fillStyle='#938779';g.fillRect(0,0,512,512);
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    g.fillStyle=['#c9b6a1','#d0bfaa','#cdbca9','#c4b1a0'][Math.floor(rnd()*4)];
    g.fillRect(i*64+.33,j*64+.33,63.34,63.34);
   }
   for(let i=0;i<6200;i++){
    g.fillStyle=i%3?'#a181602b':'#f9ead273';
    g.fillRect(512*rnd(),512*rnd(),1+6*rnd(),.3+1.6*rnd());
   }
  });
  if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,7.5);}
  const ao=sheet(512,512,g=>{
   g.fillStyle='#fff';g.fillRect(0,0,512,512);
   for(const {x0,x1,z0,z1,kind} of plan){
    if(['chair','low-table','table','bistro'].includes(kind))continue;
    for(let j=0;j<7;j++){
     const d=j*.036;g.fillStyle='#170c0315';
     g.fillRect((x0-d)*512/W,(z0-d)*512/D,(x1-x0+2*d)*512/W,(z1-z0+2*d)*512/D);
    }
   }
  });
  if(ao)ao.encoding=T.LinearEncoding;
  const m=new T.MeshStandardMaterial({map,aoMap:ao,bumpMap:map,bumpScale:.00068,roughness:.48,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const g=globalThis.ExerciseRoom?ExerciseRoom.limestone(W,D):new T.PlaneBufferGeometry(W-.54,D-.54);
  g.setAttribute('uv2',g.attributes.uv);g.rotateX(-H);
  const mesh=new T.Mesh(g,m);mesh.name='Sanded shell limestone';mesh.position.set(W*.5,.001,D*.5);
  mesh.receiveShadow=true;root.add(mesh);
  // The installed rubber floor belongs to Fitness, above this floor at +6 mm.
  if(exhibit){
   const rubber=sheet(512,512,g=>{
    g.fillStyle='#313c43';g.fillRect(0,0,512,512);
    for(let j=0;j<8000;j++){
     g.fillStyle=j%2?'#b3b6ad5a':'#0f121869';g.fillRect(512*rnd(),512*rnd(),1+rnd(),1+rnd());
    }
    for(let i=0;i<8;i++){
     g.fillStyle='#121820';g.fillRect(64*i,0,1,512);g.fillRect(0,64*i,512,1);
    }
   });
   if(rubber){rubber.wrapS=rubber.wrapT=T.RepeatWrapping;rubber.repeat.set(2,1.13);}
   const ground=new T.Mesh(new T.PlaneBufferGeometry(16.58,9.18),new T.MeshStandardMaterial({map:rubber,roughness:.91}));
   ground.rotation.x=-H;ground.position.set(29.54,.006,5.01);ground.receiveShadow=true;root.add(ground);
  }
 }
 function openings(){
  const spans=[[.02,9.265],[10.985,26.265],[27.985,W-.02]],posts=[];
  for(const [left,right] of spans){
   const count=Math.max(1,Math.round((right-left)/3.3));
   for(let j=0;j<=count;j++)posts.push(left+(right-left)*j/count);
  }
  return posts;
 }
 function shell(a){
  const {box,wood,metal,face}=a;
  box(0xcc9e75,W/2,3.993,D/2,W,.15,D,0,grain);
  // The preview surrounds the fixtures with the corresponding shell, walled
  // core and landings. The game supplies its real windows, doors and stairs.
  for(const s of sides){
   const z=s<0?.14:D-.14,x=s<0?.14:W-.14;
   for(const [y,h] of [[.245,.49],[3.58,.68]]){
    box(cream,W*.5,y,z,W,h,.26,0,speck);
    box(cream,x,y,D*.5,.26,h,D,0,speck);
   }
   for(let i=0;i<=11;i++){
    const u=D*i/11;
    box(cream,x,1.85,u,.254,2.85,.41,0,speck);
    if(i!==11)metal(ink,x,1.85,u+D/22,.085,2.72,.044,0);
   }
   for(const u of s>0?openings():Array.from({length:13},(_,i)=>W*i/12))
    box(cream,u,1.85,z,.404,2.85,.258,0,speck);
   metal(ink,x,2.78,D/2,.073,.048,D,0);
   metal(ink,W/2,2.78,z,W,.048,.073,0);
  }
  for(const u of [10.125,27.125]){
   box(cream,u,3.1,35.86,1.75,1.039,.274,0,speck);
   face(label(u<15?0:1),u,3.076,36.13,8.13,.72,0);
  }
  box(cream,11.6,1.958,6.65,3.48,3.916,3.3,0,speck);
  for(const s of sides)metal(steel,11.6+s*.558,1.19,8.343,1.111,2.38,.063,0);
  for(let i=0;i<24;i++)wood(oak,2.675,.17*i+.085,4.52+i*.34,2.85,.168,.339);
  for(let i=1;i<12;i++)metal(ink,W*i/12+W/24,1.89,.12,.042,2.8,.083,0);
  for(const [x,w] of [[24.775,7.05],[33.765,7.83]])box(teal,x,1.195,9.6,w,2.39,.14);
  for(const x of [28.3,30.7])box(ochre,x,.007,4.957,.023,.002,9.08);
  for(const [x,i] of [[25.2,15],[33.6,4]])face(label(i),x,3.538,.28,3.45,.42,0);
 }
 function architecture(draw,exhibit){
  const a=draw.frame(0,0),{box,wood,metal,face,add,rod,cap}=a;
  if(exhibit)shell(a);
  for(const [x,z] of piers){
   box(cream,x,1.96,z,.416,3.92,.416,0,speck);
   wood(walnut,x,.096,z,.464,.192,.464);
   wood(oak,x,3.63,z,.519,.206,.519);
  }
  for(const z of [17.71,29.33])wood(walnut,W/2,3.795,z,W-.52,.247,.34);
  for(const x of [8.68,18,25.91,31.02])wood(walnut,x,3.822,23.063,.28,.18,25.223);
  for(const u of [10.125,27.125]){
   box(0x896649,u,.004,34.047,1.84,.006,3.013,0,cloth);
   add('box','satin',white,u,2.694,36.645,3.52,.062,1.239,stripe,0,.235);
   box(white,u,2.468,37.225,3.52,.187,.047,0,stripe);
   for(const s of sides){
    metal(ink,u+s*1.732,2.688,36.65,.033,.057,1.272,0,.235);
    metal(ink,u+s*1.733,2.388,36.672,.03,.036,1.213,1);
    metal(ink,u+s*.846,1.26,36.051,.073,2.52,.063,0);
   }
   face(label(u<15?21:16),u,2.879,35.718,2.78,.344,0,0,pi);
   metal(ochre,u-1.962,2.875,36.56,.037,.041,1.14,1);
   metal(ochre,u-1.962,2.512,36.795,.054,.569,.645,0);
   for(const s of sides)face(label(u<15?0:1),u-1.962+s*.029,2.514,36.796,.628,.196,1,0,s*H);
  }
  for(const x of openings()){
   if(x<.32||x>W-.32)continue;
   box(0xd9cebb,x,1.78,36.056,.202,3.516,.027,0,speck);
   metal(0x596465,x,.19,36.072,.262,.378,.047,1);
  }
  for(const x of [10.125,27.125]){
   for(const s of sides)metal(teal,x+s*.881,1.27,35.71,.078,2.54,.065,0);
   metal(teal,x,2.531,35.71,1.834,.071,.072,0);
  }
  // A suspended sign marks the turn without standing over either door.
  for(const x of [27.68,30.6])rod(ink,x,3.561,10.832,.009,.72,1);
  box(teal,29.14,3.052,10.832,3.55,.413,.066);
  face(label(16),29.14,3.052,10.87,3.184,.37,0);
  face(label(17),29.14,3.052,10.794,3.184,.37,1,0,pi);
  face(label(7),11.6,2.872,8.433,2.394,.327,0);
  wood(walnut,11.6,2.873,8.374,2.502,.388,.11);
  for(const [x,y,z] of lamps){
   const height=soffit-y-.13;
   rod(ochre,x,soffit-.024,z,.095,.041,1);
   rod(ink,x,soffit-height/2,z,.009,height,1);
   cap(ochre,x,y+.142,z,.084,.083,1);
   add('bulb','lamp',cream,x,y,z,.371,.306,.371,cloth,0);
   cap(ochre,x,y-.149,z,.046,.024,1);
   for(let i=0;i<14;i++){
    const angle=i*2*pi/14;
    rod(0xbc9a6a,x+.166*Math.sin(angle),y,z+.166*Math.cos(angle),.003,.14,2);
   }
  }
 }
 // A wall circulation fan lives inside an enclosed guard. The shaft and
 // shroud are fixed, the rotor coasts under viscous drag when the relay opens.
 function movingParts(root,draw){
  const rotor=new T.Group();rotor.name='Circulation fan';
  rotor.position.set(21.796,2.052,6.45);root.add(rotor);
  const a=draw.frame(21.53,6.45,H),b=draw.frame(0,0,H,rotor);
  a.cap(ink,0,2.052,.09,.119,.176,0,H);
  for(const v of [.188,.364])a.add('ring','brass',ink,0,2.052,v,.621,.621,.413,swatch,0);
  for(let i=0;i<4;i++){
   const t=i*H;
   b.add('knob','satin',teal,.151*Math.cos(t),.151*Math.sin(t),0,.245,.103,.064,swatch,0,.276,0,t);
  }
  b.cap(ochre,0,0,0,.062,.104,0,H);
  for(let i=0;i<12;i++){
   const t=i*pi/12;
   a.metal(ink,0,2.052,.364,.585,.005,.005,1,0,0,t);
   a.rod(ink,.285*Math.sin(t*2),2.052+.285*Math.cos(t*2),.276,.004,.178,1,H);
  }
  a.cap(ink,0,2.052,.365,.059,.011,1,H);
  a.box(cream,0,1.39,.054,.146,.195,.08,0);
  a.face(label(22),0,1.433,.096,.126,.048,1);
  a.box(ink,0,1.367,.1,.043,.063,.026,1);
  root.userData.rotor=rotor;
  // Fixed espresso group, receiving cup and stream follow the existing
  // RetailFixtures nozzle. The register remains the transaction owner.
  const dispenser=draw.frame(34.938,26.618);
  dispenser.add('cup','satin',cream,0,1.19,0,.086,.067,.086,swatch,1);
  dispenser.add('ring','satin',cream,.047,1.19,0,.039,.043,.069,swatch,2);
  dispenser.cap(0x67391d,0,1.221,0,.039,.004,1);
  const stream=new T.Mesh(new T.CylinderBufferGeometry(.003,.004,.038,7),new T.MeshStandardMaterial({color:0x4b220a,roughness:.21}));
  stream.name='Espresso stream';stream.position.set(34.938,1.24,26.618);
  stream.visible=false;root.userData.flow=stream;root.add(stream);
 }
 function detail(root,tier){
  const data=root.userData;
  if(data.tier===tier)return;
  data.tier=tier;
  for(const mesh of data.groups){
   mesh.count=mesh.userData.counts[tier];mesh.visible=mesh.count>0;
   if(mesh.userData.buffers)mesh.geometry=mesh.userData.buffers[Number(tier>=mesh.userData.threshold)];
  }
  for(const model of data.shop)model.visible=tier>0;
  for(const model of data.fascia)model.visible=tier===0;
 }
 function setPower(root,powered){
  const d=root.userData;
  d.powered=!!powered;
  d.light.emissiveIntensity=powered?1.81:0;
  d.light.color.setScalar(powered?1:.21);
  for(const m of d.shop)RetailFixtures.setPower(m,powered);
  for(const m of d.exercise)if(m.userData.id==='treadmill')Fitness.preview(m,0,powered);
  if(!powered)d.flow.visible=false;
 }
 function build(plan=layout(),exhibit=false){
  const root=new T.Group();
  root.name='Seabright Court · Foundry Street';
  const d=root.userData={shop:[],fascia:[],exercise:[],groups:[]};
  const draw=workshop(root);
  for(const [i,p] of plan.entries()){
   const {kind,x,z,yaw,w}=p;
   const a=draw.frame(x,z,yaw,root,z<9.6&&x>21.25?.006:0);
   switch(kind){
    case 'lockers':lockers(root,draw,p);break;
    case 'slat-bench':bench(a,w);break;
    case 'rack':dumbbells(a,p.n);break;
    case 'towels':towels(a);break;
    case 'stretch':rail(a);break;
    case 'roller-cart':cart(a);break;
    case 'divider':divider(a,w);break;
    case 'coffee-counter':case 'patisserie-case':{
     const model=RetailFixtures.build(kind,{lod:1});
     model.position.set(x,0,z);root.add(model);d.shop.push(model);
     const proxy=new T.Mesh(new T.BoxBufferGeometry(w,1.021,p.d),new T.MeshStandardMaterial({color:0x193731}));
     proxy.name=kind+' distance silhouette';proxy.position.set(x,.511,z);root.add(proxy);d.fascia.push(proxy);
     break;
    }
    default:furniture(a,p,i);
   }
  }
  for(const x of [31.356,32.032]){
   const mat=draw.frame(x,3.39);
   mat.box(x<32?0x497f76:0xb57350,0,.012,0,.596,.012,1.86,0,cloth);
   for(const s of sides)mat.box(cream,0,.0182,s*.844,.55,.001,.024,1);
  }
  architecture(draw,exhibit);movingParts(root,draw);floor(root,plan,exhibit);
  if(exhibit)for(const [id,x,z] of exercises){
   const m=Fitness.build(id,{lod:0});m.position.set(x,.006,z);
   root.add(m);d.exercise.push(m);
  }
  draw.finish();detail(root,2);setPower(root,true);
  return root;
 }
 function state(){return {phase:0,target:0,fan:true,speed:0,angle:0,pour:0};}
 function advance(s,dt,on,clear=true,coffee=on){
  if(!Number.isFinite(dt)||dt<0)return;
  const desired=on&&s.fan?16:0,decay=Math.exp(-dt*(desired?3:1.6));
  s.angle=(s.angle+desired*dt+(s.speed-desired)*(1-decay)/(desired?3:1.6))%(2*pi);
  s.speed=desired+(s.speed-desired)*decay;
  if(s.speed<.001)s.speed=0;
  s.pour=coffee?Math.max(0,s.pour-dt):0;
  if(clear){
   const move=dt*1.26;
   s.phase+=Math.min(move,Math.max(-move,s.target-s.phase));
  }
 }
 function pose(root,s){
  const d=root.userData;
  d.leaf.rotation.y=pi+H*(s.phase*s.phase*(3-2*s.phase));
  d.rotor.rotation.x=s.angle;
  d.flow.visible=s.pour>0&&d.tier>0&&d.powered;
 }
 function install(block,r){
  if((globalThis.CompactCity?block.i!==6||block.j!==3:block.i!==14||block.j!==5)||site.plan)return;
  const plan=layout(),s=state(),X=r.x0,Z=r.z0;
  Object.assign(site,{X,Z,plan,s});
  for(const p of plan)block.bld.push({x0:X+p.x0,x1:X+p.x1,z0:Z+p.z0,z1:Z+p.z1,y0:base,h:base+p.h});

  for(const u of [10.125,27.125])weatherCeilings.push({x0:X+u-1.76,x1:X+u+1.76,z0:Z+36,z1:Z+37.25,h:base+2.59});
  for(const [x,y,z] of lamps){
   INTERIORS.emitters.push({x:X+x,y:y+base-.13,z:Z+z,floorY:base,colour:0xffd7a4,intensity:1.91,reach:8.17});
  }
  for(const [x,z] of [[14.55,20.1],[21.26,20.1],[14.55,26.1],[21.26,26.1]]){
   INTERIORS.emitters.push({x:X+x+.65,y:base+1.126,z:Z+z,floorY:base,colour:0xffc483,intensity:.52,reach:2.61});
  }
  function panel(key,label,use){
   const [x,z]=panels[key];
   worksPanel(X+x,base,Z+z,label,use,1.03);
  }
  const open=()=>weather.hour>=6&&weather.hour<22;
  panel('locker',()=>s.target?'CLOSE LOCKER 07':'OPEN LOCKER 07',()=>{
   if(!s.target&&!open())return toast('Day lockers · 06–22',1500);
   if(obstructed())return toast('Clear the locker door',1400);
   s.target=1-s.target;toast(s.target?'Locker 07 · Clean towels':'Locker 07 closed',1200);
  });
  panel('fan',()=>s.fan?'STOP FAN':'START FAN',()=>{
   if(!open())return toast('Fitness room · 06–22',1500);
   if(!cityPowerAt(X+21.8,Z+6.45))return toast('Fan offline',1400);
   s.fan=!s.fan;toast(s.fan?'Circulation on':'Circulation off',1100);
  });
  panel('notice',()=>'READ COURT NOTICES',()=>toast('Seabright · Reading tables open to all · Return books here',3400));
 }
 function obstructed(){
  const x=site.X+lockerX,z=site.Z+8.78;
  const inReach=p=>p&&Math.abs(p.y-base)<.68&&Math.abs(p.x-x)<.56&&Math.abs(p.z-z)<.59;
  if(typeof player!=='undefined'&&inReach(player?.pos))return true;
  if(typeof peds!=='undefined'&&peds.some(p=>inReach(p.pos)))return true;
  let blocked=false;
  if(typeof visitPropFootprints==='function')visitPropFootprints(x-.245,x+.245,z-.26,z+.26,base+.94,()=>{blocked=true;});
  return blocked;
 }
 function ordered(x,z){
  if(!site.s||Math.hypot(x-(site.X+35.03),z-(site.Z+27.32))>.025||!cityPowerAt(x,z))return;
  site.s.pour=2.12;
 }
 function release(root){
  scene.remove(root);
  const mats=new Set(),maps=new Set();
  for(const mesh of root.children){
   if(!mesh.isMesh||mesh.isInstancedMesh)continue;
   mats.add(mesh.material);mesh.geometry.dispose();mesh.dispose?.();
  }
  for(const mesh of root.userData.groups){
   mats.add(mesh.material);
   for(const g of mesh.userData.buffers||[mesh.geometry])g.dispose();
   mesh.dispose?.();
  }
  for(const mat of mats){
   for(const map of [mat.map,mat.aoMap])if(map)maps.add(map);
   mat.dispose();
  }
  for(const map of maps)map.dispose();
 }
 function update(dt,pos){
  if(!site.s)return;
  const {X,Z,s}=site,x=pos.x-X,z=pos.z-Z,low=QUALITY.level===0;
  const distance=Math.hypot(Math.max(0,-x,x-W),Math.max(0,-z,z-D),Math.max(0,pos.y-4.09));
  if(distance>(low?85:126)){
   if(site.root){release(site.root);site.root=null;}
   s.target=s.phase=s.speed=s.pour=0;
   return;
  }
  if(!site.root){
   if(distance>(low?49:93))return;
   site.root=build(site.plan);site.root.position.set(X,base,Z);scene.add(site.root);
  }
  const root=site.root;
  root.visible=distance<(low?58:103);
  const powered=cityPowerAt(X+35.03,Z+27.32);
  if(root.userData.powered!==powered)setPower(root,powered);
  const open=weather.hour>=6&&weather.hour<22;
  if(!open||Math.hypot(x-lockerX,z-8.78,pos.y-base)>3.7)s.target=0;
  const rotating=open&&cityPowerAt(X+21.8,Z+6.45);
  if(!powered)s.pour=0;
  advance(s,dt,rotating,s.target===s.phase||!obstructed(),powered);
  detail(root,distance<(low?5:13)?2:distance<(low?23:44)?1:0);
  pose(root,s);
 }
 const layouts={seabright:{
  title:'Seabright Court · Fitness and Marina Coffee',size:[W,4.08,D],span:39,
  build:()=>build(layout(),true),lamps:lamps.filter((_,i)=>[0,2,4,5,6,8,9].includes(i)),
  views:[
   ['Gym',[29.38,1.58,8.98],[26.67,1.157,2.37],66],
   ['Strength',[30.95,1.47,5.31],[35.14,1.193,3.95],68],
   ['Lockers',[32.91,1.64,6.63],[lockerX,1.398,9.08],53],
   ['Racks',[35.4,1.24,3.745],[37.4,.704,2.876],61],
   ['Lobby',[13.67,1.62,13.91],[13.43,1.421,7.464],64],
   ['Reading',[17.48,1.58,17.42],[14.04,1.058,21.89],63],
   ['Coffee',[32.51,1.62,29.08],[34.68,1.21,26.46],62],
   ['Windows',[11.89,1.62,32.21],[17.04,1.178,34.271],58],
   ['Street',[18.28,1.789,47.88],[18.52,1.563,36.1],70]
  ],
  proof:[1,2,5,6],
  advance(root,dt,selected){
   const d=root.userData,s=d.demo??=state();
   s.elapsed=(s.elapsed||0)+dt;
   s.target=selected===2&&s.elapsed%5<3?1:0;
   if(selected===6&&d.powered&&s.elapsed%4<2)s.pour=1.1;
   advance(s,dt,d.powered);pose(root,s);
   return selected===2||selected===6||selected===0||s.phase!==s.target;
  }
 }};
 return {layouts,layout,build,install,update,ordered,setPower,advance,state,pose,detail};
})();
