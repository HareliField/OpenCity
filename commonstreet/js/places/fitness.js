/* Seabright Court's ground-floor exercise room. Masters in metres, +Z faces the
 * aisle. See Blender Sources/Coastal Renewal/References/gym-{treadmill,bike,bench}.
 * Masses, joint failure energies and cadence are estimates for the game. The
 * workshop tests uninstalled machines. In the building the frames are anchored. */
globalThis.Fitness=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,tau=2*pi,sides=[-1,1],zero=[0,0,0],axis=[0,0,H];
 const items={
  treadmill:{title:'Seabright motor treadmill',mass:137,size:[.90,1.50,2.05]},
  'spin-bike':{title:'Foundry flywheel trainer',mass:54,size:[.58,1.24,1.26]},
  'press-bench':{title:'Seabright guided press',mass:178,size:[1.95,1.65,1.72]}
 };
 const vec=p=>new T.Vector3(...p),box=(center,size,rotation)=>({center,size,rotation});
 const alloy=0xc6c3ba,chrome=0xe2dfd5,bolt=0xab9170,rubber=0x242425,carbon=0x37373a,
  ink=0x17191b,red=0xc93726,yellow=0xf4b51c,steel=1,grip=2,vinyl=3;
 const cache=new Map(),unique=new WeakMap();
 let finish;
 // Four swatches share a draw. Brushing is directional on bare metal, moulded
 // vinyl is dimpled, touch surfaces are rougher, and exposed edges wear first.
 function swatches(){
  const size=256,pixels=new Uint8Array(size*size*4*4),data=new Uint8Array(pixels.length);
  let seed=0x238;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<size;y++)for(let x=0;x<size*4;x++){
   const u=x%size,i=4*(y*size*4+x),k=x>>8;
   const edge=Math.min(u,255-u,y,255-y),wear=edge<8&&rand()>.94;
   const shade=wear?158:Math.min(255,Math.floor(238+rand()*17-(k===steel?12*Math.sin(y*12):k===vinyl?12*((x+y)%2):0)));
   pixels.set([shade,shade,shade,255],i);
   data.set([0,[131,67,211,114][k]+rand()*14,[78,202,0,5][k],255],i);
  }
  function sheet(bytes){
   const map=new T.DataTexture(bytes,4*size,size,T.RGBAFormat);
   map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;
   map.needsUpdate=true;return map;
  }
  const map=sheet(pixels),mask=sheet(data);map.encoding=T.sRGBEncoding;
  return new T.MeshStandardMaterial({vertexColors:true,map,roughnessMap:mask,metalnessMap:mask,
   metalness:1,roughness:1,bumpMap:map,bumpScale:.00026});
 }
 // Batch all surfaces of each movable subassembly in its own pivot coordinates.
 class Part{
  constructor(parent,name,physics,pivot=zero){
   const node=this.node=new T.Group();node.name=name;
   if(physics)node.userData.physics=physics;
   parent.add(node);node.position.fromArray(pivot);
   this.lod=parent.userData.lod;node.userData.lod=this.lod;this.geos=[];
  }
  moving(name,pivot){return new Part(this.node,name,null,pivot);}
  add(g,p,color,k=0,r){
   if(r)g.applyMatrix4(r.isQuaternion?new T.Matrix4().makeRotationFromQuaternion(r):new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)));
   g.translate(...p);
   const uv=g.attributes.uv,c=new T.Color(color).convertSRGBToLinear(),a=new Float32Array(uv.count*3);
   for(let i=0;i<uv.count;i++){
    uv.setXY(i,(k+.006+.988*uv.getX(i))*.25,.006+.988*uv.getY(i));c.toArray(a,3*i);
   }
   g.setAttribute('color',new T.BufferAttribute(a,3));this.geos.push(g);
  }
  slab(p,dims,color,round=0,k=0,r){
   const n=round&&(!this.lod||this.lod===1&&round>=.031)?3:1,g=new T.BoxBufferGeometry(...dims,n,n,n);
   if(n>1){
    const rad=Math.min(round,.47*Math.min(...dims)),{position:P,normal:N}=g.attributes;
    const q=new T.Vector3(),d=new T.Vector3();
    for(let i=0;i<P.count;i++){
     q.fromBufferAttribute(P,i);d.set(0,0,0);
     for(let j=0;j<3;j++){
      const val=q.getComponent(j),edge=.5*dims[j];
      if(Math.abs(val)>edge*.9)d.setComponent(j,Math.sign(val));
      q.setComponent(j,Math.sign(val)*(edge-rad));
     }
     d.normalize();q.addScaledVector(d,rad);
     P.setXYZ(i,q.x,q.y,q.z);N.setXYZ(i,d.x,d.y,d.z);
    }
   }
   this.add(g,p,color,k,r);
  }
  rod(p,radius,len,color,k=steel,r,n=[20,12,7][this.lod]){
   this.add(new T.CylinderBufferGeometry(radius,radius,len,n),p,color,k,r);
  }
  bar(a,b,w,d,color,k=0){
   const dir=vec(b).sub(vec(a)),len=dir.length(),q=new T.Quaternion().setFromUnitVectors(vec([0,1,0]),dir.normalize());
   this.slab(vec(a).lerp(vec(b),.5).toArray(),[w,len,d],color,.006,k,q);
  }
  tube(points,r,color,k=grip,n=[14,8,4][this.lod]){
   const path=new T.CatmullRomCurve3(points.map(vec));
   this.add(new T.TubeBufferGeometry(path,n,r,[10,7,5][this.lod]),zero,color,k);
  }
  ring(p,r,t,color,k=steel,rotation=[0,H,0]){
   this.add(new T.TorusBufferGeometry(r,t,this.lod?4:6,[44,24,12][this.lod]),p,color,k,rotation);
  }
  finish(){
   const g=new T.BufferGeometry(),indices=[];
   let count=0;
   for(const geo of this.geos){
    for(const i of geo.index.array)indices.push(i+count);
    count+=geo.attributes.position.count;
   }
   for(const key of ['position','normal','uv','color']){
    const size=key==='uv'?2:3,all=new Float32Array(size*count);
    let offset=0;
    for(const geo of this.geos){
     const a=geo.attributes[key].array;
     all.set(a,offset);offset+=a.length;
    }
    g.setAttribute(key,new T.BufferAttribute(all,size));
   }
   g.setIndex(indices);
   const mesh=new T.Mesh(g,finish);
   mesh.name=this.node.name+' surfaces';mesh.castShadow=mesh.receiveShadow=true;
   this.node.add(mesh);this.geos.forEach(g=>g.dispose());
  }
 }
 const part=(root,name,mass,strength,...boxes)=>new Part(root,name,{mass,strength,boxes});

 // Continuous belt made from two tangents and two semicircular roller wraps.
 // UV distance is arc length so the transverse seam travels at shaft speed.
 const roller=.055,rear=.946,front=-.748,beltLength=2*(rear-front)+tau*roller;
 function belt(parent,lod){
  const path=[],n=[16,8,4][lod],p=[],u=[],index=[];
  for(const end of [0,1])for(let i=0;i<=n;i++){
   const a=pi*(end+i/n),s=rear-front;
   path.push([.176+roller*Math.cos(a),(end?front:rear)+roller*Math.sin(a),s*(1+end)+roller*a]);
  }
  path.unshift([.176+roller,front,0]);
  path.forEach(([y,z,length],i)=>{
   for(const x of [-.301,.301]){p.push(x,y,z);u.push(x<0?0:1,length/beltLength);}
   const j=2*i;if(i)index.push(j-2,j,j-1,j,j+1,j-1);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(index);g.computeVertexNormals();
  const bytes=new Uint8Array(256*1024*4);
  for(let y=0;y<1024;y++)for(let x=0;x<256;x++){
   const seam=(y+Math.floor(x/7))%1024<2;
   const b=seam?92:42+(y%2)*6+Math.sin(y*73+x*36)*4+((x*y)%19===1?11:0);
   bytes.set([b,b,b-1,255],4*(256*y+x));
  }
  const map=new T.DataTexture(bytes,256,1024,T.RGBAFormat);
  map.encoding=T.sRGBEncoding;map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.needsUpdate=true;
  const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00042,roughness:.91});
  const mesh=new T.Mesh(g,m);mesh.name='Endless tread';mesh.receiveShadow=true;parent.add(mesh);
 }
 function treadmill(root,lod,v){
  const frame=[0x999a97,0x687b7d,0x89837d][v],angle=.407;
  const deck=part(root,'Rollers and sprung deck',99,1e8,box([0,.149,0],[.83,.158,2.04]),
   box([0,.274,-.781],[.759,.116,.462]),...sides.flatMap(s=>sides.map(t=>box([s*.357,.035,t*.87],[.086,.07,.086]))));
  deck.slab([0,.092,0],[.74,.041,1.92],carbon,.012);
  deck.slab([0,.169,.102],[.602,.077,1.57],ink);
  deck.slab([0,.248,-.788],[.779,.205,.463],carbon,.094);
  for(const z of [rear,front])deck.rod([0,.176,z],roller-.001,.699,alloy,steel,axis);
  belt(deck.node,lod);
  for(const s of sides){
   deck.slab([s*.36,.15,0],[.113,.152,2.02],frame,.016,steel);
   deck.slab([s*.36,.229,.152],[.109,.022,1.49],carbon,.006,grip);
   deck.slab([s*.36,.155,.957],[.123,.176,.136],carbon,.041,grip);
   if(!lod){
    for(let j=-3;j<=3;j++)deck.slab([s*.36+j*.013,.241,.152],[.008,.004,1.45],ink,0,grip);
    for(const z of [-.91,-.64,.69,.91])for(const y of [.114,.174])deck.rod([s*.418,y,z],.009,.009,bolt,steel,axis,6);
    for(let j=0;j<4;j++)deck.slab([s*.21,.165+.023*j,-1.021],[.176,.011,.005],ink);
   }
   for(const t of sides){
    deck.rod([s*.357,.017,t*.87],.043,.034,rubber,grip);
    deck.rod([s*.357,.054,t*.87],.016,.048,alloy);
   }
  }
  deck.finish();
  const post=part(root,'Inclined standards and handrails',26,2100,...sides.flatMap(s=>[
   box([s*.415,.643,-.674],[.068,1.16,.128],[angle,0,0]),
   box([s*.377,1.175,-.116],[.085,.083,.61])]));
  for(const s of sides){
   post.slab([s*.415,.643,-.674],[.068,1.16,.128],frame,.016,steel,[angle,0,0]);
   post.tube([[s*.4,1.156,-.514],[s*.386,1.18,-.28],[s*.375,1.18,.071],[s*.367,1.151,.18]],.04,rubber);
   post.rod([s*.367,1.15,.18],.04,.012,carbon,grip,[1.83,0,0]);
   if(lod<2)post.slab([s*.381,1.219,-.067],[.026,.004,.168],chrome,.002,steel);
  }
  post.rod([0,1.18,-.305],.034,.76,carbon,grip,axis);
  for(const s of sides)post.rod([s*.192,1.18,-.305],.035,.132,chrome,steel,axis);
  post.finish();
  const panel=part(root,'Console and safety key',12,285,box([0,1.193,-.475],[.861,.127,.297]),
   box([0,1.35,-.544],[.481,.319,.117],[-.54,0,0]));
  panel.slab([0,1.193,-.475],[.861,.127,.297],carbon,.057);
  panel.slab([0,1.35,-.544],[.481,.308,.111],rubber,.035,0,[-.54,0,0]);
  panel.slab([0,1.322,-.486],[.431,.251,.036],carbon,.015,0,[-.54,0,0]);
  const screen=new T.Mesh(new T.PlaneBufferGeometry(.395,.192),new T.MeshStandardMaterial({color:0x0f1a20,roughness:.91,envMapIntensity:.045}));
  screen.name='Pace display';screen.rotation.x=-.54;screen.position.set(0,1.353,-.461);panel.node.add(screen);
  panel.rod([0,1.26,-.368],.035,.015,yellow,0);
  panel.rod([0,1.275,-.368],.03,.019,red,0);
  for(const s of sides){
   panel.rod([s*.326,1.257,-.461],.072,.003,ink,grip);
   panel.ring([s*.326,1.26,-.461],.071,.007,carbon,grip,[H,0,0]);
   if(!lod)for(const x of [.08,.202])panel.rod([s*x,1.345,-.611],.006,.013,bolt,steel,[1.03,0,0],6);
  }
  if(lod<2){
   const cord=[[0,1.263,-.343],[0,1.222,-.25]];
   for(let i=0;i<=84;i++)cord.push([.005*Math.cos(i),1.2-i*.0022,-.242+.005*Math.sin(i)]);
   panel.tube(cord,.0021,red,grip,lod?30:168);
   panel.slab([0,1,-.242],[.017,.05,.016],red,.004);
  }
  panel.finish();
 }

 const crankY=.343,crankZ=.075,throwR=.164,hubY=.37,hubZ=-.397,rim=.232;
 function bike(root,lod,v){
  const green=[0x31534f,0x60473e,0x3c535f][v],n=[60,28,12][lod];
  const frame=part(root,'Welded trainer frame and belt guard',21,1e8,
   ...sides.map(s=>box([0,.04,s*.528],[.58,.08,.09])),
   box([0,.071,0],[.065,.062,1.053]),box([0,.222,.303],[.065,.546,.065],[-.94,0,0]),
   box([0,.5,-.121],[.066,.666,.064],[-.963,0,0]),box([0,.462,-.394],[.165,.825,.064],[.258,0,0]),
   box([.066,.344,-.107],[.084,.23,.59]));
  for(const s of sides){
   frame.slab([0,.054,s*.528],[.569,.059,.081],green,.009);
   for(const t of sides){
    frame.slab([t*.263,.052,s*.528],[.054,.063,.086],rubber,.008,grip);
    frame.rod([t*.26,.013,s*.528],.029,.026,rubber,grip);
    if(!lod)frame.rod([t*.089,.087,s*.528],.009,.009,bolt,steel,[],6);
   }
   frame.bar([s*.074,.076,-.464],[s*.054,.765,-.317],.042,.056,green);
   frame.slab([s*.074,.083,-.484],[.055,.033,.121],green,.005);
   frame.rod([s*.221,.055,-.582],.048,.034,rubber,grip,axis);
   frame.rod([s*.221,.055,-.582],.014,.046,bolt,steel,axis,8);
  }
  frame.slab([0,.068,0],[.061,.063,1.04],green,.007);
  frame.bar([0,.075,.51],[0,.346,.075],.063,.061,green);
  frame.bar([0,.345,.075],[0,.699,.224],.064,.064,green);
  frame.bar([0,.345,.075],[0,.78,-.318],.063,.064,green);
  frame.bar([0,.697,-.339],[0,.884,-.281],.076,.074,green);
  frame.rod([0,hubY,hubZ],.027,.196,chrome,steel,axis);
  // Closed belt cover, inspection grille and adjustable friction shoe.
  frame.rod([.077,crankY,crankZ],.134,.064,carbon,grip,axis,n);
  frame.slab([.076,.355,-.124],[.062,.174,.469],carbon,.024,grip);
  for(const s of sides)frame.bar([.076,crankY+s*.111,.075],[.076,.356+s*.066,-.373],.062,.04,carbon);
  if(!lod)for(let j=-3;j<=3;j++)for(let i=0;i<13;i++){
   frame.rod([.108,.354+j*.018,-.054-i*.021+(j%2)*.008],.005,.002,ink,grip,axis,6);
  }
  frame.slab([0,.641,-.298],[.082,.077,.11],carbon,.008,grip,[.41,0,0]);
  frame.slab([0,.599,-.293],[.043,.018,.065],rubber,.004,grip,[.41,0,0]);
  frame.rod([0,.722,-.235],.012,.159,alloy,steel,[.33,0,0]);
  frame.rod([0,.801,-.208],.034,.03,red,0,[.33,0,0]);
  frame.finish();

  const wheel=part(root,'Machined flywheel',19,950,box([0,hubY,hubZ],[.05,rim*2,rim*2]));
  const rotor=wheel.moving('Flywheel hub',[0,hubY,hubZ]);
  const disc=new T.CylinderBufferGeometry(rim,rim,.047,n,1,false);
  // Turn the brushed alloy swatch concentrically on the spun faces.
  const face=disc.attributes;
  for(let i=0;i<face.position.count;i++)if(Math.abs(face.normal.getY(i))>.95){
   const x=face.position.getX(i)/rim,z=face.position.getZ(i)/rim;
   face.uv.setXY(i,.5+.49*x,.01+.98*Math.hypot(x,z));
  }
  rotor.add(disc,zero,chrome,steel,axis);
  for(const s of sides){
   rotor.ring([s*.024,0,0],.206,.0057,yellow,0);
   rotor.rod([s*.028,0,0],.042,.015,alloy,steel,axis);
   if(!lod)for(const radius of [.086,.128,.165,.189,.224])rotor.ring([s*.0236,0,0],radius,.0007,alloy);
   rotor.slab([s*.024,.206,0],[.002,.011,.036],carbon);
  }
  rotor.finish();
  const crank=part(root,'Bottom bracket and cranks',5,385,box([0,crankY,crankZ],[.284,.062,.065]),
   ...sides.map(s=>box([s*.198,crankY+s*throwR,crankZ],[.152,.049,.122])));
  const spider=crank.moving('Crankset',[0,crankY,crankZ]);
  spider.rod(zero,.022,.242,alloy,steel,axis);
  for(const s of sides){
   spider.slab([s*.121,s*throwR*.5,0],[.017,throwR+.018,.031],alloy,.007,steel);
   spider.rod([s*.122,0,0],.022,.027,chrome,steel,axis);
   spider.rod([s*.13,s*throwR,0],.014,.068,alloy,steel,axis);
   const pedal=spider.moving('Toe cage '+s,[s*.198,s*throwR,0]);
   pedal.slab(zero,[.152,.021,.126],carbon,.004,grip);
   for(const z of [-.05,.05])pedal.slab([0,.012,z],[.152,.006,.013],alloy,0,steel);
   if(lod<2&&!globalThis.ExerciseFit?.cage?.(pedal,s)){
    pedal.tube([[-.076,0,-.019],[-.078,.077,-.039],[0,.115,-.049],[.078,.077,-.039],[.076,0,-.019]],.007,ink);
    pedal.tube([[0,.115,-.049],[0,.057,-.127],[0,.002,-.057]],.005,ink);
   }
   pedal.finish();
  }
  spider.finish();
  const seat=part(root,'Saddle and height clamp',4,250,box([0,.88,.286],[.168,.064,.285]),box([0,.754,.245],[.047,.187,.047],[.38,0,0]));
  seat.bar([0,.675,.213],[0,.846,.281],.043,.043,alloy,steel);
  seat.slab([0,.838,.282],[.045,.024,.179],chrome,.005,steel);
  seat.rod([0,.656,.249],.025,.036,rubber,grip,[H,0,0]);
  if(!lod)for(let i=0;i<6;i++)seat.rod([0,.713+i*.018,.228+i*.0072],.005,.046,ink,grip,axis,8);
  const cushion=new T.SphereBufferGeometry(1,lod?12:28,lod?6:14);
  const pp=cushion.attributes.position;
  for(let i=0;i<pp.count;i++){
   const z=pp.getZ(i),x=pp.getX(i);
   pp.setXYZ(i,x*(.063+.036*Math.tanh(z*5)),pp.getY(i)*(.029+.009*z)+.015*z*z-.006*(1-Math.abs(x)),.146*z);
  }
  cushion.computeVertexNormals();seat.add(cushion,[0,.88,.285],rubber,vinyl);
  if(!lod)for(const s of sides)seat.tube([[s*.019,.902,.176],[s*.032,.901,.239],[s*.075,.9,.33],[s*.054,.906,.391],[s*.007,.905,.421]],.0012,bolt,grip);
  seat.finish();
  const handle=part(root,'Reach stem and bullhorns',5,285,box([0,1.059,-.236],[.498,.075,.163]),
   box([0,.965,-.251],[.055,.181,.06],[.31,0,0]),
   ...sides.map(s=>box([s*.232,1.132,-.335],[.052,.257,.055],[-.81,0,0])));
  handle.bar([0,.839,-.296],[0,1.065,-.222],.051,.046,alloy,steel);
  handle.rod([0,.857,-.233],.023,.044,carbon,grip,[H,0,0]);
  handle.rod([0,1.046,-.222],.028,.406,rubber,grip,axis);
  for(const s of sides){
   handle.tube([[s*.118,1.046,-.222],[s*.225,1.049,-.152],[s*.242,1.08,-.267],[s*.231,1.125,-.352],[s*.21,1.218,-.428]],.022,rubber);
   handle.rod([s*.21,1.217,-.428],.021,.01,carbon,grip,[-.69,0,0]);
  }
  handle.bar([0,1.046,-.222],[0,1.13,-.271],.021,.028,carbon);
  handle.slab([0,1.138,-.269],[.082,.11,.029],rubber,.01,grip,[-.64,0,0]);
  const lcd=new T.Mesh(new T.PlaneBufferGeometry(.064,.074),new T.MeshStandardMaterial({color:0x49544c,roughness:.96,envMapIntensity:.035}));
  lcd.name='Cadence';lcd.position.set(0,1.149,-.254);lcd.rotation.x=-.64;handle.node.add(lcd);
  handle.finish();
 }

 const rackZ=-.432,barY=1.171,stroke=.324;
 function press(root,lod,v){
  const fabric=[0x39486b,0x315652,0x733937][v],n=[48,24,12][lod];
  const rack=part(root,'Welded rack with stops',72,1e8,
   ...sides.flatMap(s=>[box([s*.652,.08,-.154],[.093,.102,1.335]),
    box([s*.652,.833,-.736],[.077,1.58,.083]),box([s*.515,.84,rackZ],[.05,1.512,.05]),
    ...[-.783,.477].map(z=>box([s*.652,.038,z],[.112,.076,.112]))]),
   box([0,1.611,-.736],[1.25,.078,.08]),box([0,.107,-.779],[1.31,.08,.084]));
  rack.slab([0,.107,-.779],[1.31,.08,.084],carbon,.009);
  rack.slab([0,1.611,-.736],[1.21,.078,.08],carbon,.01);
  for(const s of sides){
   const x=s*.652,r=s*.515;
   rack.slab([x,.098,-.154],[.089,.086,1.332],carbon,.019);
   for(const z of [-.783,.477]){
    rack.rod([x,.019,z],.056,.038,rubber,grip);
    rack.rod([x,.051,z],.039,.047,carbon,0);
   }
   rack.slab([x,.836,-.736],[.077,1.437,.083],carbon,.008);
   rack.tube([[x,1.51,-.736],[x,1.563,-.736],[s*.632,1.601,-.736],[s*.582,1.611,-.736]],.038,carbon,0);
   for(const y of [.105,1.603]){
    rack.bar([x,y,-.736],[r,y,rackZ],.061,.065,carbon);
    rack.rod([r,y,rackZ],.049,.074,carbon,0);
   }
   rack.rod([r,.841,rackZ],.024,1.506,chrome,steel,[],n);
   globalThis.ExerciseRoom?.stops(rack,r,rackZ,barY,stroke);
   rack.rod([r,.613,rackZ],.045,.083,carbon,0);
   rack.slab([r-s*.052,.642,rackZ],[.099,.023,.045],yellow,.005);
   rack.slab([r-s*.096,.665,rackZ],[.016,.053,.043],yellow,.004);
   rack.rod([r,.623,rackZ+.058],.015,.056,bolt,steel,[H,0,0]);
   if(!lod){
    for(const y of [.172,.233,.294,.355,.416,.477])rack.rod([x,y,-.695],.009,.003,ink,grip,[H,0,0],8);
    for(const z of [-.74,-.654,-.415,.408])rack.rod([s*.698,.1,z],.011,.01,bolt,steel,axis,6);
   }
  }
  rack.finish();
  const seat=part(root,'Split vinyl pad and frame',26,920,box([0,.441,.101],[.313,.088,1.505]),
   box([0,.335,.084],[.073,.079,1.421]),box([0,.193,.762],[.082,.386,.076]),
   box([0,.203,-.575],[.078,.338,.072]));
  seat.slab([0,.335,.084],[.073,.079,1.421],carbon,.007);
  seat.slab([0,.193,.762],[.082,.352,.076],carbon,.009);
  seat.slab([0,.014,.762],[.115,.028,.113],rubber,.005,grip);
  seat.slab([0,.224,-.575],[.078,.288,.072],carbon,.006);
  seat.slab([0,.101,-.658],[.076,.071,.27],carbon,.005);
  for(const [z,d] of [[-.18,.938],[.58,.548]]){
   seat.slab([0,.383,z],[.274,.03,d-.049],ink,.007);
   seat.slab([0,.441,z],[.313,.088,d],fabric,.032,vinyl);
   if(lod<2)for(const s of sides){
    seat.slab([s*.1565,.448,z],[.002,.002,d-.057],0x827d72);
    if(!lod)for(let k=-d/2+.035;k<d/2-.035;k+=.015)
     seat.slab([s*.157,.45,z+k],[.002,.0016,.008],0xc6b79e);
   }
  }
  seat.finish();
  const weights=part(root,'Bar, guide bearings and captive plates',80,1550,
   box([0,barY,rackZ],[1.95,.036,.036]),
   ...sides.flatMap(s=>[box([s*.515,barY,rackZ],[.094,.196,.091]),box([s*.79,barY,rackZ],[.181,.412,.412])]));
  const bar=weights.moving('Linear carriage',[0,barY,rackZ]);
  bar.rod(zero,.0175,1.95,chrome,steel,axis);
  for(const s of sides){
   const x=s*.515;
   bar.rod([s*.305,0,0],.018,.226,alloy,steel,axis);
   bar.rod([x,0,0],.047,.197,alloy,steel);
   bar.rod([s*.791,0,0],.028,.362,alloy,steel,axis);
   for(const t of sides){
    bar.rod([x,.095*t,0],.049,.021,carbon,grip);
    bar.rod([x,.068*t,.044],.012,.019,bolt,steel,[H,0,0],6);
   }
   if(globalThis.ExerciseRoom){ExerciseRoom.plates(bar,s);continue;}
   for(let i=-1;i<=1;i++){
    const a=s*(.79+i*.061);
    bar.rod([a,0,0],.205,.059,i?rubber:carbon,grip,axis,n);
    if(lod<2)bar.ring([a,0,0],.202,.004,ink,grip);
   }
   for(const t of sides){
    const a=s*(.79+.091*t);
    bar.rod([a,0,0],.092,.013,carbon,grip,axis);
    bar.ring([a,0,0],.169,.004,ink,grip);
    bar.rod([a+s*t*.014,0,0],.044,.023,alloy,steel,axis);
   }
  }
  bar.finish();
 }

 // Screen data and belt scroll belong to one machine, never to the cached master.
 function display(screen,seconds,powered){
  if(!screen.userData.ready){
   screen.userData.ready=true;
   const mat=screen.material=screen.material.clone();
   if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const tex=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);tex.encoding=T.sRGBEncoding;
    mat.map=mat.emissiveMap=tex;mat.color.setHex(0xffffff);
   }
  }
  const bike=screen.name==='Cadence';
  const key=powered?(bike?Number(seconds>0):Math.floor(seconds*10)):-1;
  if(screen.userData.key===key)return;
  screen.userData.key=key;
  const mat=screen.material;
  mat.emissive.setHex(powered&&!bike?0x84b7f4:0);mat.emissiveIntensity=powered&&!bike?.76:0;
  if(!mat.map)return;
  const g=mat.map.image.getContext('2d');
  g.fillStyle=bike?'#a2ad99':'#0d1117';g.fillRect(0,0,512,256);
  if(bike){
   g.textAlign='center';g.fillStyle='#112121';g.font='bold 138px monospace';
   g.fillText(seconds>0?'60':'00',256,148,410);g.font='bold 50px sans-serif';g.fillText('RPM',256,222);
  }else if(powered){
   const values=[seconds>0?'6.5':'0.0',Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0'),(seconds*1.8).toFixed(1)];
   g.textAlign='center';
   for(let i=0;i<3;i++){
    g.fillStyle='#79c3ff';g.font='bold 60px monospace';g.fillText(values[i],92+i*164,123,141);
    g.fillStyle='#72a4c8';g.font='20px sans-serif';g.fillText(['KM/H','TIME','METRES'][i],92+i*164,168);
   }
  }
  mat.map.needsUpdate=true;
 }
 // Clock time controls the whole drivetrain so no phase error accumulates on
 // slow frames. The press rests on the raised latch between sets.
 function preview(model,t,powered=true){
  const get=name=>model.getObjectByName(name),id=model.userData.id;
  if(id==='treadmill'){
   const tread=get('Endless tread');
   if(!tread.userData.ready){
    tread.userData.ready=true;
    const m=tread.material=tread.material.clone();
    m.bumpMap=m.map=m.map.clone();m.map.needsUpdate=true;
   }
   tread.material.map.offset.y=-((t*1.8/beltLength)%1);
   display(get('Pace display'),t,powered);
  }else if(id==='spin-bike'){
   display(get('Cadence'),t,true);
   const phase=-tau*t;
   get('Crankset').rotation.x=phase;
   for(const s of sides)get('Toe cage '+s).rotation.x=-phase;
   get('Flywheel hub').rotation.x=phase*3.5;
  }else if(id==='press-bench'){
   get('Linear carriage').position.y=barY-stroke*(.5-.5*Math.cos(pi*t));
  }
 }
 const builders={treadmill,'spin-bike':bike,'press-bench':press};
 function build(id,{lod=0,variant=0,powered=true}={}){
  if(!Object.hasOwn(builders,id))throw RangeError('Unknown exercise machine '+id);
  if(![0,1,2].includes(lod)||!Number.isInteger(variant))throw RangeError('Invalid detail level or variant');
  const v=(variant%3+3)%3,key=[id,lod,v].join('/');
  if(!cache.has(key)){
   finish??=swatches();
   const master=new T.Group();
   master.name=items[id].title;master.userData={id,lod,variant:v};
   builders[id](master,lod,v);cache.set(key,master);
  }
  const root=cache.get(key).clone();
  preview(root,0,powered);
  if(id==='treadmill'){
   const a=root.getObjectByName('Endless tread').material,b=root.getObjectByName('Pace display').material;
   unique.set(root,[a,a.map,b,b.map]);
  }else if(id==='spin-bike'){
   const m=root.getObjectByName('Cadence').material;
   unique.set(root,[m,m.map]);
  }
  return root;
 }
 function dispose(root){
  for(const item of unique.get(root)||[])item?.dispose();
  unique.delete(root);
 }

 // Installed equipment has a fixed collision plan even with every mesh culled.
 // Keep the centre aisle aligned with the east side of the coffee display.
 const floor=.17,matTop=.176,sites=[];
 let active=null,room=null;
 const sea='#204847',salt='#ebdfc4',sun='#dda455';
 function painted(width,height,draw){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return map;
 }
 // The court's rising sun above two breaks in the water, repeated on the
 // entrance mat and the fixed lintel boards. All marks are painted in place.
 function crest(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r,r);
  g.fillStyle=sun;g.beginPath();g.arc(0,-.1,.72,Math.PI,2*Math.PI);g.fill();
  g.lineWidth=.15;g.lineCap='round';g.strokeStyle=salt;
  for(const y of [.18,.53]){
   g.beginPath();g.moveTo(-.92,y);
   g.bezierCurveTo(-.38,y-.4,.23,y+.4,.92,y);g.stroke();
  }
  g.restore();
 }
 // The wall markings, stance marks, sockets and physical supports share
 // one relocation from the original Seabright Court to Park St by the sea.
 const courtX=x=>globalThis.CompactCity?x-512:x;
 const courtZ=z=>globalThis.CompactCity?z-128:z;
 function rubberTiles(west,east,north,south){
  const map=painted(1024,512,g=>{
   let seed=145;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   g.scale(1024/(east-west),512/(south-north));g.translate(-west,-north);
   g.fillStyle='#161d20';g.fillRect(west,north,east-west,south-north);
   for(let i=0;i<17;i++)for(let j=0;j<10;j++){
    g.fillStyle=['#353e40','#364041','#323b3e','#333c40'][Math.floor(rand()*4)];
    g.fillRect(west+i,north+j,.99,.99);
   }
   // Recycled rubber chips, chair scuffs and worn shoe tracks near each station.
   for(let i=0;i<19000;i++){
    g.fillStyle=i%4===0?'#e9e5cb52':i%3===0?'#659b9d85':'#131a1c75';
    g.fillRect(west+rand()*17,north+rand()*9.3,.009+rand()*.025,.01+rand()*.016);
   }
   for(const [x,z] of [[courtX(932.3),courtZ(338.9)],[courtX(935.91),courtZ(337.55)],[courtX(942.1),courtZ(338.71)],[courtX(938),courtZ(342.6)]]){
    for(let i=0;i<180;i++){
     g.strokeStyle=i%2?'#131a1c43':'#e7dab518';g.lineWidth=.005+rand()*.022;
     g.beginPath();g.arc(x+rand()-.5,z+rand()-.5,.04+rand()*.2,rand(),1.1+rand());g.stroke();
    }
   }
   g.fillStyle='#bd9458';
   for(const u of [west+.06,courtX(936.8),courtX(939.2),east-.06])g.fillRect(u,north,.027,south-north);
   for(const [x,w,id] of [[courtX(932.3),1.08,'01'],[courtX(935.1),.93,'02'],[courtX(942.1),1.55,'03']]){
    for(const s of sides)for(const t of sides){
     g.strokeStyle='#a9b6a6';g.lineWidth=.023;
     g.beginPath();g.moveTo(x+s*(w-.3),courtZ(337.37)+t*1.52);g.lineTo(x+s*w,courtZ(337.37)+t*1.52);
     g.lineTo(x+s*w,courtZ(337.37)+t*1.22);g.stroke();
    }
    g.font='bold .32px sans-serif';g.textAlign='center';g.fillStyle='#d3c7a9';g.fillText(id,x,courtZ(339.02));
   }
   // Distance ticks along the unobstructed centre aisle.
   for(let i=0;i<44;i++)for(const s of sides){
    g.fillRect(courtX(938)+s*1.15,north+.2+i*.2,-s*(i%5?.076:.19),.028);
   }
   crest(g,courtX(938),courtZ(337.4),.61);crest(g,courtX(938),courtZ(342),.61);
  });
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00055,roughness:.91});
 }
 function dressRoom(r,west,east,north,south){
  const m=CITY_WORKS.m;
  const paint=new T.MeshStandardMaterial({color:new T.Color(0x24524f).convertSRGBToLinear(),roughness:.62});
  const mat=rubberTiles(west,east,north,south);
  plainBox(mat,west,east,floor,matTop,north,south,{shadow:false});
  // Follow the opaque bays of worksWall. The visible glass stays untouched.
  const a=r.z0+.26,b=r.x1-.26;
  const pitch=(r.x1-r.x0)/Math.round((r.x1-r.x0)/3.3);
  const start=r.x0+7*pitch-.215;
  const wall=(mat,x0,x1,y0,y1,z0,z1)=>plainBox(mat,x0,x1,y0,y1,z0,z1,{shadow:false});
  for(const [low,high] of [[floor,.656],[3.415,4.08]]){
   wall(paint,start,b,low,high,a,a+.012);
   wall(paint,b-.012,b,low,high,a,south);
  }
  for(let i=7;i<12;i++){
   const x=r.x0+i*pitch;
   wall(paint,x-.215,x+.215,.656,3.415,a,a+.012);
  }
  const sidePitch=(r.z1-r.z0)/Math.round((r.z1-r.z0)/3.3);
  for(let i=1;i<=2;i++){
   const z=r.z0+i*sidePitch;
   wall(paint,b-.012,b,.656,3.415,z-.215,z+.215);
  }
  for(const [low,high,material] of [[.176,.283,m.iron],[.552,.573,m.ochre],[3.46,3.482,m.ochre],[4.005,4.08,m.iron]]){
   wall(material,start,b,low,high,a+.012,a+.028);
   wall(material,b-.028,b-.012,low,high,a+.012,south);
  }
  // Two enamel signs on the solid heads over the windows. One atlas, one draw.
  const lettering=painted(1024,256,g=>{
   g.fillStyle=sea;g.fillRect(0,0,1024,256);
   for(let i=0;i<2;i++){
    const top=i*128;
    crest(g,71,top+65,51);g.fillStyle=salt;g.font='bold 61px sans-serif';g.textAlign='left';
    g.fillText(i?'SEABRIGHT   /   STRENGTH':'SEABRIGHT   /   CARDIO',154,top+86,835);
   }
  });
  const signs=new T.MeshStandardMaterial({map:lettering,roughness:.54,metalness:.12});
  for(const [index,x] of [courtX(933.7),courtX(942.1)].entries()){
   const g=new T.PlaneBufferGeometry(3.96,.495),uv=g.attributes.uv;
   for(let k=0;k<uv.count;k++)uv.setY(k,(uv.getY(k)+1-index)*.5);
   g.translate(x,3.74,a+.019);addGeo(signs,g,false);
  }
  // A shared feeder drives the diffusers and the clock over the centre aisle.
  const diffuser=new T.MeshStandardMaterial({color:0xb5c0bd,emissive:0xfff2d4,emissiveIntensity:0,roughness:.52});
  const map=painted(256,64,()=>{});
  const clock=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffcb8e,roughness:.93});
  wall(m.iron,courtX(937.27),courtX(938.73),3.528,3.956,a+.012,a+.095);
  const face=new T.PlaneBufferGeometry(1.364,.348);face.translate(courtX(938),3.745,a+.098);addGeo(clock,face,false);
  room={diffuser,clock};
 }
 function lighting(){
  if(!room)return;
  const {clock,diffuser}=room,on=cityPowerAt(courtX(938),courtZ(337));
  const key=on?Math.floor(weather.hour*60):null;
  if(room.key===key)return;
  room.key=key;
  diffuser.emissiveIntensity=on?1.65:0;clock.emissiveIntensity=on?1.12:0;
  const g=clock.map.image.getContext('2d');
  g.fillStyle='#101618';g.fillRect(0,0,256,64);
  if(on){
   g.fillStyle='#ffbd6b';g.font='bold 57px monospace';g.textAlign='center';
   g.fillText(String(Math.floor(key/60)).padStart(2,'0')+':'+String(key%60).padStart(2,'0'),128,52);
  }
  clock.map.needsUpdate=true;
 }
 function destination(){return {name:'Seabright Court Fitness',kind:'store',x:courtX(935.625),z:courtZ(371.6),yaw:pi};}
 function install(block,r){
  if((globalThis.CompactCity?block.i!==6||block.j!==3:block.i!==14||block.j!==5)||sites.length)return;
  const m=CITY_WORKS.m;
  const solid=(x,z,w,d,h,y=floor)=>block.bld.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:y,h:y+h});
  // Seabright Court maintains this free room for residents and visitors.
  // Leave both building doors, lift lobby, stairs and shop counter unchanged.
  const west=r.x1-17,north=r.z0+.42,east=r.x1-.42,south=r.z0+9.6;
  dressRoom(r,west,east,north,south);
  for(const [a,b] of [[west,courtX(936.8)],[courtX(939.2),east]]){
   worksSolid(worksRect(a,b,south-.07,south+.07),floor,2.56,m.panel);
   plainBox(m.iron,a,b,2.56,2.59,south-.082,south+.082);
  }
  const sign=text=>worksSign(text,'#20423e','#f4ebcf');
  const title=sign('SEABRIGHT COURT FITNESS');
  worksPlacard(title,courtX(933.27),1.978,south+.075,4.54,.66);
  worksPlacard(sign('FREE  ·  DAILY  06–22'),courtX(942.7),1.978,south+.075,4.44,.66);
  worksPlacard(sign('FITNESS  ·  06–22'),(r.x0+r.x1)/2+14.35,3.72,r.z1+.124,3.46,.48);
  worksPlacard(sign('WIPE DOWN AFTER USE'),courtX(933.27),1.8,south-.075,3.36,.48,pi);
  const z=r.z0+3.37;
  function station(id,name,x,dx,dz,duration){
   sites.push({id,name,x,z,stance:{x:x+dx,z:z+dz},duration,elapsed:0,total:0,model:null});
  }
  station('treadmill','WALK',courtX(932.3),0,1.48,20);
  station('spin-bike','CYCLE',courtX(935.1),.81,.18,20);
  station('press-bench','BENCH PRESS',courtX(942.1),0,1.34,12);
  // Athlete and moving mass stay inside the guard rail / handlebar envelopes.
  solid(courtX(932.3),z,.9,2.05,.238);
  solid(courtX(932.3),z-.481,.861,.339,1.48);
  for(const s of sides)solid(courtX(932.3)+s*.38,z-.09,.085,.6,.095,matTop+1.13);
  solid(courtX(935.1),z,.44,.945,.91);
  solid(courtX(935.1),z-.285,.532,.31,.3,matTop+.945);
  solid(courtX(942.1),z+.095,.316,1.51,.49);
  solid(courtX(942.1),z-.77,1.381,.094,.176);
  for(const s of sides){
   solid(courtX(942.1)+s*.652,z-.154,.096,1.335,.148);
   solid(courtX(942.1)+s*.652,z-.736,.079,.085,1.651);
   solid(courtX(942.1)+s*.515,z+rackZ,.096,.096,1.61);
   solid(courtX(942.1)+s*.79,z+rackZ,.188,.416,.752,matTop+.639);
  }
  solid(courtX(942.1),z+rackZ,1.95,.04,.36,matTop+.829);
  // Outlet and rubber flex stay on the wall side of the machine.
  plainBox(m.enamel,courtX(932.215),courtX(932.385),.326,.478,r.z0+.26,r.z0+.31);
  if(globalThis.ExerciseRoom){
   ExerciseRoom.flex(courtX(932.3),r.z0+.31,z-1.0195,matTop);
   ExerciseRoom.install(block,r,matTop,Part);
  }else{
   const lead=[[courtX(932.3),.394,r.z0+.31],[courtX(932.3),.189,r.z0+.56],[courtX(932.322),.184,z-1.021],[courtX(932.322),.31,z-1.016]];
   for(let i=1;i<lead.length;i++)worksBeam(INTERIORS.materials.rubber,lead[i-1],lead[i],.007);
  }
  for(const x of [courtX(933.7),courtX(941.4)]){
   plainBox(m.iron,x-1.02,x+1.02,3.964,4.089,z-.09,z+.09);
   plainBox(room.diffuser,x-.987,x+.987,3.95,3.964,z-.08,z+.08);
   INTERIORS.emitters.push({x,y:3.5,z,floorY:floor,cool:true,colour:0xfff3de,intensity:1.64,reach:9.6});
  }
 }
 function stream(pos){
  if(Math.abs(pos.x-courtX(938))<62&&Math.abs(pos.z-courtZ(337))<57)lighting();
  for(const site of sites){
   const d=Math.hypot(pos.x-site.x,pos.z-site.z,2*(pos.y-floor));
   const lod=d>52?null:d>21?2:d>9?1:0;
   if(lod===null){
    if(site.model){scene.remove(site.model);site.model=null;}
    continue;
   }
   const on=site.id!=='treadmill'||cityPowerAt(site.x,site.z);
   if(site.model?.userData.lod!==lod){
    if(site.model)scene.remove(site.model);
    site.views??=[];
    const model=site.model=site.views[lod]??=build(site.id,{lod,powered:on});
    model.position.set(site.x,matTop,site.z);scene.add(model);
    preview(model,site.elapsed,on);
   }else if(on!==site.powered)preview(site.model,site.elapsed,on);
   site.powered=on;
  }
 }
 // Solve the elbow or knee in a plane containing the target and the bend pole.
 // The target is clamped to the actual segment lengths of the loaded actor.
 const world=o=>o.getWorldPosition(new T.Vector3());
 function reach(a,b,c,goal,pole){
  if(!a||!b||!c)return;
  const start=world(a),middle=world(b),end=world(c);
  const u=start.distanceTo(middle),v=middle.distanceTo(end),dir=goal.clone().sub(start);
  const dist=T.MathUtils.clamp(dir.length(),Math.abs(u-v)+.001,u+v-.001);
  dir.normalize();pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const along=(u*u-v*v+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,u*u-along*along));
  pointBone(a,b,pole.multiplyScalar(height).addScaledVector(dir,along));
  pointBone(b,c,goal.clone().sub(world(b)));
 }
 function restore(s){
  for(const [bone,q] of s.saved)bone.quaternion.copy(q);
  s.saved.length=0;
 }
 // The regular avatar packs shoe vertices and skin weights as normalized
 // integers. Three r128 boneTransform reads raw values. Decode the two feet
 // once per model without altering the GPU buffers or any shared skeleton.
 const shoeCache=new WeakMap();
 function shoes(model){
  if(!model)return null;
  if(shoeCache.has(model))return shoeCache.get(model);
  let sole=model.getObjectByName('Sole');
  if(!sole)model.traverse(m=>{
   if(sole||!m.isSkinnedMesh)return;
   const {position,skinWeight,skinIndex}=m.geometry.attributes;
   const ids=[];
   for(let i=0;i<skinIndex.count;i++){
    const joint=m.skeleton.bones[skinIndex.getX(i)];
    if(joint&&/_(Foot|Toe0)$/.test(joint.name))ids.push(i);
   }
   if(!ids.length)return;
   function attribute(a,scale){
    const out=new T.Float32BufferAttribute(new Float32Array(ids.length*a.itemSize),a.itemSize);
    for(const [i,k] of ids.entries()){
     const d=a.normalized?scale:1;
     out.setXYZ(i,a.getX(k)/d,a.getY(k)/d,a.getZ(k)/d);
     if(a.itemSize===4)out.setW(i,a.getW(k)/d);
    }
    return out;
   }
   sole={geometry:{attributes:{
    position:attribute(position,32767),skinWeight:attribute(skinWeight,255),skinIndex:attribute(skinIndex,1)
   }},skeleton:m.skeleton,bindMatrix:m.bindMatrix,bindMatrixInverse:m.bindMatrixInverse,
   matrixWorld:m.matrixWorld,boneTransform:m.boneTransform,userData:{sole:ids.map((_,i)=>i)},stock:true};
  });
  shoeCache.set(model,sole);return sole;
 }
 // The hand root is the wrist. Align the knuckle row to the shaft, then
 // close each finger over the far side, with the thumb underneath.
 function grasp(s,hand,sign,center,stock){
  const fingers=hand.children.filter(b=>/Finger\d$/.test(b.name));
  if(fingers.length!==5)return;
  const rotate=(bone,from,to)=>{
   const inv=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
   const q=new T.Quaternion().setFromUnitVectors(from.normalize().applyQuaternion(inv),to.normalize().applyQuaternion(inv));
   bone.quaternion.premultiply(q);bone.updateWorldMatrix(false,true);
  };
  const row=world(fingers[4]).sub(world(fingers[1]));
  rotate(hand,row,vec([sign,0,0]));
  for(const [index,a] of fingers.entries()){
   const b=a.children[0],c=b?.children[0];
   if(!c)continue;
   for(const bone of [a,b,c])s.saved.push([bone,bone.quaternion.clone()]);
   const finger=index!==0;
   const target=(x,y,z)=>new T.Vector3(world(a).x+sign*x,center.y+y,center.z+z);
   const first=stock?(finger?target(0,.0366,.0182):target(-.008,-.031,-.015)):
    (finger?target(0,.075,-.013):target(-.004,.009,.004));
   const second=stock?(finger?target(0,.0217,.0141):target(.005,-.027,.019)):
    (finger?target(0,.04,.027):target(.009,.013,-.003));
   pointBone(a,b,first.sub(world(a)));pointBone(b,c,second.sub(world(b)));
   const direction=world(c).sub(world(b));
   rotate(c,direction,finger?vec([0,-1,stock?.967:1.13]):vec([sign,stock?.24:1.33,stock?1.3:.72]));
  }
 }
 function ride(s,dt){
  const {site,actor:p}=s,c=p.c,t=site.elapsed,B=c.bones;
  const bike=site.id==='spin-bike',walk=site.id==='treadmill';
  restore(s);
  p.yaw=c.yaw=pi;p.pace=p.spd=p.turn=0;c.back=false;
  const location=(x,y,z)=>new T.Vector3(site.x+x,matTop+y,site.z+z);
  p.pos.copy(location(0,walk?.231:0,walk?.237:bike?.26:.03));
  c.root.position.copy(p.pos);
  if(s.fit)return ExerciseFit.ride(s,reach,dt);
  updChar(c,walk?1.8:0,dt,true);
  const sole=shoes(c.model),stock=sole?.stock;
  if(walk){
   if(sole?.userData.sole?.length){
    c.root.updateMatrixWorld(true);
    let low=Infinity;
    const point=new T.Vector3();
    for(const i of sole.userData.sole){
     sole.boneTransform(i,point);
     low=Math.min(low,point.applyMatrix4(sole.matrixWorld).y);
    }
    c.root.position.y+=p.pos.y-low;
   }
   return;
  }
  if(!B?.LeftThigh||!B.RightThigh)return;
  // Lower the rider to the saddle or roll the lifter onto the upholstered pad.
  const root=c.root;
  root.rotation.set(bike?.58:-H,bike?pi:0,0,'YXZ');
  root.updateMatrixWorld(true);
  const pelvis=world(B.LeftThigh).lerp(world(B.RightThigh),.5);
  root.position.add(location(0,bike?1.092:.677,bike?.253:.021).sub(pelvis));
  root.updateMatrixWorld(true);
  for(const side of ['Left','Right']){
   const sign=(side==='Left'?1:-1)*(bike?-1:1);
   const [thigh,knee,foot,toe,arm,elbow,hand,knuckle]=['Thigh','Calf','Foot','Toe','Arm','ForeArm','Hand','Knuckle'].map(key=>B[side+key]);
   for(const bone of [thigh,knee,foot,arm,elbow,hand])if(bone)s.saved.push([bone,bone.quaternion.clone()]);
   const angle=-tau*t;
   const pedal=location(sign*(stock?.206:.221),crankY+sign*throwR*Math.cos(angle)+.139,crankZ+sign*throwR*Math.sin(angle)+.116);
   const target=bike?pedal:location(sign*.298,.13,stock?.531:.596);
   reach(thigh,knee,foot,target,bike?vec([sign*.183,.45,-1]):vec([sign*.19,1,0]));
   if(foot&&toe)pointBone(foot,toe,bike?vec([-sign*.1,-.747,-1]):vec([sign*.08,-.73,1]));
   if(bike&&foot){
    if(sole?.userData.sole?.length){
     // Fit the loaded shoe's actual contact patch to the cleat and ribs.
     const center=location(sign*.198,crankY+sign*throwR*Math.cos(angle),crankZ+sign*throwR*Math.sin(angle));
     const point=new T.Vector3();
     let gap=Infinity;
     for(const i of sole.userData.sole){
      sole.boneTransform(i,point);point.applyMatrix4(sole.matrixWorld).sub(center);
      if(Math.abs(point.x)>.076||Math.abs(point.z)>.063)continue;
      gap=Math.min(gap,point.y-(Math.abs(Math.abs(point.z)-.05)<.0065?.015:.0105));
     }
     if(Math.abs(gap)<.03){
      const fixed=foot.getWorldQuaternion(new T.Quaternion());
      target.y-=gap;
      reach(thigh,knee,foot,target,vec([sign*.183,.45,-1]));
      foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(fixed));
      foot.updateWorldMatrix(false,true);
     }
    }
   }
   const y=site.model.getObjectByName('Linear carriage')?.position.y;
   const wrist=bike?location(sign*.224,1.091,-.151):location(sign*.304,y-(stock?.0602:.071),rackZ-(stock?.065:.053));
   reach(arm,elbow,hand,wrist,bike?vec([sign*.43,-1,.12]):vec([sign,-.55,.38]));
   if(hand&&knuckle)pointBone(hand,knuckle,bike?vec([0,-.45,-1]):vec([0,1,.33]));
   if(hand&&!bike)grasp(s,hand,sign,location(sign*.304,y,rackZ),stock);
  }
 }
 const open=()=>weather.hour>=6&&weather.hour<22;
 function blocked(site){
  const {x,z,id}=site,[w,,d]=items[id].size;
  let hit=false;
  if(typeof visitPropFootprints==='function')visitPropFootprints(x-w/2,x+w/2,z-d/2,z+d/2,floor,()=>{hit=true;});
  return hit;
 }
 function unavailable(site){
  if(!open())return 'Gym closed · daily 06–22';
  if(site.id==='treadmill'&&!cityPowerAt(site.x,site.z))return 'Treadmill offline · try the bike';
  if(blocked(site))return 'Clear the equipment first';
  return '';
 }
 function result(site){
  const t=site.elapsed;
  if(site.id==='treadmill')return (t*1.8).toFixed(1)+' m';
  const bike=site.id==='spin-bike',count=Math.floor(t/(bike?1:2));
  return count+(bike?' turn':' rep')+(count===1?'':'s');
 }
 function leave(p,reason=''){
  if(!active||active.actor!==p)return;
  const s=active,{site}=s;
  active=null;restore(s);
  if(!p.car&&!(p.down>0)){
   p.pos.copy(s.start);
   p.yaw=p.c.yaw=s.yaw;
   p.c.root.position.copy(p.pos);p.c.root.rotation.set(0,s.yaw,0);
   if(typeof collideWorld==='function')collideWorld(p.pos,.36);
  }
  site.total+=site.elapsed;
  if(reason)toast(reason+' · '+result(site),1800);
  globalThis.commonstreetAgentEvent?.('fitness',{station:site.id,seconds:site.elapsed,total:site.total,reason});
  site.elapsed=0;
  if(site.model)preview(site.model,0,site.id!=='treadmill'||cityPowerAt(site.x,site.z));
 }
 function near(p,site){
  return Math.abs(p.pos.y-floor)<.31&&Math.hypot(p.pos.x-site.stance.x,p.pos.z-site.stance.z)<.96;
 }
 function interaction(p){
  if(p.car||p.down>0)return null;
  if(active)return {label:'STOP · '+result(active.site),hot:true,
   fn:()=>active?.fit?ExerciseFit.stop(active):leave(p,'Stopped')};
  const site=sites.find(s=>near(p,s));
  if(!site)return null;
  const label=unavailable(site)||site.name+' · '+(site.id==='press-bench'?'6 REPS':'20 S');
  return {label,hot:true,fn:()=>{
   if(active||p.car||p.down>0||!near(p,site))return;
   const reason=unavailable(site);
   if(reason)return toast(reason,1600);
   active={site,actor:p,start:p.pos.clone(),yaw:p.yaw,saved:[],fit:globalThis.ExerciseFit?.prepare(p.c)};
   toast(site.name+' · Move or use Action to stop',1550);
  }};
 }
 function step(dt,p,play,jx=0,jy=0){
  stream(p.pos);
  globalThis.ExerciseRoom?.step(dt,p.pos);
  if(!active)return false;
  const {site}=active;
  const moving=Math.max(Math.abs(jx),Math.abs(jy))>.2;
  const stop=!play||p.down>0||p.car||p.hp<=0||!site.model||moving&&!active.fit?'Stopped':unavailable(site);
  if(stop){leave(p,stop);return false;}
  if(active.fit){
   if(moving)ExerciseFit.stop(active);
   return ExerciseFit.step(active,dt,preview,ride,leave);
  }
  // A fitted player may still be stepping onto the belt or reaching the
  // press. Keep the mechanism at rest and the full exercise time available.
  if(!globalThis.PlayerStudy?.entering?.(site.id))
   site.elapsed=Math.min(site.duration,site.elapsed+dt);
  if(site.elapsed>=site.duration-1e-8){site.elapsed=site.duration;leave(p,'Set complete');return false;}
  preview(site.model,site.elapsed);
  ride(active,dt);
  return true;
 }
 return {items,build,preview,dispose,install,destination,step,interaction,leave,sites,get active(){return !!active;},get currentSite(){return active?.site||null;}};
})();
