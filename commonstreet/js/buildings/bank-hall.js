/* Bank of the Coast. See Coastal Renewal / References / bank.png.
 * Plan in metres relative to the middle of the finished floor, south = +z.
 * The shell owns the step, doors, sashes, weather cover and switchback.
 * Built-ins have permanent walking and rigid-body bounds. The loose furnishings
 * use the city's shared assemblies so a moved sofa or desk is never baked in.
 */
globalThis.BankHall=(()=>{
 const T=THREE,PI=Math.PI,H=PI/2,sides=[-1,1];
 const jade=0x102e2b,ink=0x172f35,navy=0x253f4b,oak=0x875733,walnut=0x77492c,
  gold=0xae7839,cream=0xefe4cb,sand=0xd8c7a9,paper=0xfffbeb,black=0x282931;
 const names=['BANK OF THE COAST','1','2','3','ADVICE','WAITING','BUSINESS','MEETING','PRINT & POST','STAIRS  ↑','FORMS'];
 const review=globalThis.BranchDetails;
 const furnishing=f=>review&&(f.id==='advice-chair'||f.id==='workstation'&&f.variant>=3)?review.source:RoomFurniture;
 const forms=new Map(),size=1024;
 let surfaces;
 function sheets(){
  if(surfaces)return surfaces;
  const make=(n,paint)=>{
   if(typeof document==='undefined')return null;
   const c=document.createElement('canvas');c.width=c.height=n;
   const ctx=c.getContext?.('2d');if(!ctx)return null;
   paint(ctx);
   const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
   map.wrapS=map.wrapT=T.RepeatWrapping;return map;
  };
  let state=229343;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const print=make(size,c=>{
   c.fillStyle='#162d25';c.fillRect(0,0,size,size);
   c.textAlign='center';c.textBaseline='middle';
   names.forEach((s,i)=>{
    const y=i?128+Math.floor((i-1)/2)*128:0;
    const w=i?512:1024,cx=i?((i-1)%2)*512:0;
    c.fillStyle='#f1cb85';c.fillRect(cx+12,y+10,w-24,2);c.fillRect(cx+12,y+116,w-24,2);
    c.font=i===0?'73px Georgia':i<=3?'bold 106px Georgia':'bold 64px Helvetica';
    if(i>0&&i<=3){c.fillStyle='#d5a960';c.fillText(s,cx+130,y+68,216);return;}
    c.fillStyle=i?'#fbf2df':'#e2b46c';
    c.fillText(s,cx+w/2,y+68,w-50);
   });
   // A wraparound print in the meeting room, with the headland and pier at dusk.
   c.fillStyle='#e7b285';c.fillRect(0,896,1024,128);
   c.fillStyle='#f8deb0';c.beginPath();c.ellipse(704,949,32,32,0,0,2*PI);c.fill();
   c.fillStyle='#518187';c.fillRect(0,962,1024,62);
   for(let x=0;x<1024;x++){
    const h=64*Math.exp(-x/243)+8*Math.sin(x/80)+5*Math.sin(x/32);
    c.fillStyle='#365962';c.fillRect(x,965-h,1,Math.max(0,h+7));
   }
   c.fillStyle='#263c45';c.fillRect(40,948,390,6);
   for(let i=1;i<12;i++)c.fillRect(52+i*33,954,4,26+i/2);
   for(let i=0;i<540;i++){
    const x=rnd()*1024;c.fillStyle=Math.abs(x-704)<67?'#fff4c5aa':'#cee4db50';
    c.fillRect(x,971+rnd()*52,4+rnd()*24,1);
   }
  });
  const prints=make(512,c=>{
   // A pair of different letterpress studies for the consultation rooms.
   for(const i of [0,1]){
    const y=i*256;
    c.fillStyle=i?'#9e5b48':'#d3b57c';c.fillRect(0,y,512,256);
    c.fillStyle=i?'#304353':'#173744';c.fillRect(0,y+183,512,75);
    for(let n=0;n<560;n++){
     c.fillStyle='#fff5db58';c.fillRect(rnd()*510,y+180+rnd()*70,rnd()*23,1.35);
    }
    c.fillStyle='#ecdabe';c.beginPath();c.ellipse(i?311:142,y+103,49,49,0,0,2*PI);c.fill();
    for(let j=0;j<3;j++){
     const x=213+j*75-i*126;
     c.fillStyle=i?'#192a39':'#133247';
     c.fillRect(x,y+93+j*10,2,98-j*10);
     c.fillRect(x-36,y+189,57,6);
     c.fillStyle=i?'#f6bf73':'#f0e0c5';
     for(let k=0;k<76-j*10;k++)c.fillRect(x-.5*k,y+103+j*10+k,.44*k,1.1);
    }
   }
  });
  const textile=make(256,c=>{
   c.fillStyle='#fbeddb';c.fillRect(0,0,256,256);
   for(let k=0;k<256;k+=2){
    c.fillStyle=k%4?'#6e523646':'#8d704a22';c.fillRect(0,k,256,1);c.fillRect(k,0,1,256);
   }
   for(let k=0;k<5200;k++){
    c.fillStyle=k%2?'#2d1f1346':'#fbeab997';c.fillRect(256*rnd(),256*rnd(),1+5*rnd(),1);
   }
  });
  const timber=make(256,c=>{
   c.fillStyle='#f8ead3';c.fillRect(0,0,256,256);
   for(let i=0;i<780;i++){
    const a=rnd()*264-4;c.beginPath();c.strokeStyle=i%2?'#632d1230':'#fffffb52';
    c.lineWidth=.25+rnd()*1.35;
    for(let j=0;j<=32;j++)c.lineTo(j*8,a+1.7*Math.sin(j*PI/16+a/42)+.27*rnd());
    c.stroke();
   }
  });
  const stone=make(1024,c=>{
   c.fillStyle='#8e7c64';c.fillRect(0,0,1024,1024);
   for(let x=0;x<4;x++)for(let y=0;y<4;y++){
    c.fillStyle=['#fffaf0','#f7f1e4','#f9f3e8','#fff7ed'][Math.floor(rnd()*4)];
    c.fillRect(x*256+1,y*256+1,254,254);
   }
   for(let i=0;i<47000;i++){
    c.fillStyle=['#9a74556c','#483b2c5a','#ffffffdd','#6255453b'][i%4];
    c.fillRect(rnd()*1024,rnd()*1024,1+rnd()**3*4,1+rnd()**3*3);
   }
  });
  return surfaces={print,timber,stone,prints,textile};
 }
 function finishes(){
  const maps=sheets(),lit={value:1};
  const list={
   plaster:{roughness:.76},stone:{map:maps.stone,bumpMap:maps.stone,bumpScale:.00042,roughness:.35},
   textile:{map:maps.textile,roughness:.91},prints:{map:maps.prints,roughness:.64},
   timber:{map:maps.timber,roughness:.48,bumpMap:maps.timber,bumpScale:.00029},print:{map:maps.print,roughness:.51},
   metal:{metalness:.62,roughness:.31},glass:{transparent:true,opacity:.18,depthWrite:false,roughness:.16,metalness:.25}
  };
  const result={};
  for(const [name,props] of Object.entries(list)){
   const m=new T.MeshStandardMaterial({...props,vertexColors:true});
   // Soft indirect light from the repeated ceiling grid. The three existing
   // actor lights supply local highlights. No additional shadow passes.
   m.onBeforeCompile=sh=>{
    sh.uniforms.branchPower=lit;
    sh.vertexShader='varying vec3 branchAt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nbranchAt=position;');
    sh.fragmentShader='varying vec3 branchAt; uniform float branchPower;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`
     vec2 gap=mod(branchAt.xz-vec2(1.325,1.3),vec2(5.3,5.2))-vec2(2.65,2.6);
     float pool=.14+.42/(1.+.21*dot(gap,gap));
     reflectedLight.indirectDiffuse+=material.diffuseColor*pool*branchPower*vec3(1.,.89,.74);
     #include <aomap_fragment>`);
   };
   m.customProgramCacheKey=()=>'branch-coffers';m.name='Coast '+name;
   result[name]=m;
  }
  result.lamp=new T.MeshBasicMaterial({vertexColors:true});result.lamp.name='Opal diffusers and displays';
  review?.materials(result);
  return {materials:result,lit};
 }
 function setPower(root,powered){
  const f=root.userData.supply;
  f.lit.value=Number(!!powered);f.materials.lamp.color.setScalar(powered?2.6:.046);
  if(f.materials.ledger)f.materials.ledger.color.setScalar(powered?1.12:0);
  root.userData.powered=!!powered;
  for(const item of root.children)if(item.userData.id==='workstation'){
   item.userData.powered=!!powered;
   item.traverse(m=>{if(m.isMesh)m.material=RoomFurniture.powerMaterial(m.material,powered);});
  }
 }
 function form(key,create){
  if(!forms.has(key))forms.set(key,create());
  return forms.get(key);
 }
 // One indexed stream per finish. Keep the editable placement functions in
 // metres instead of creating a scene node and a draw per strip of moulding.
 function draft(){
  const root=new T.Group(),bins=new Map(),bounds=[],loose=[],lamps=[];
  root.name='Bank of the Coast';root.userData.supply=finishes();
  const matrix=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3(),tint=new T.Color();
  function add(g,x,y,z,w,h,d,col,mat,yaw=0,tilt=0,region=null,roll=0){
   matrix.makeRotationFromEuler(new T.Euler(tilt,yaw,roll,'YXZ')).scale(v.set(w,h,d)).setPosition(x,y,z);
   normal.getNormalMatrix(matrix);
   tint.setHex(col).convertSRGBToLinear();
   if(!bins.has(mat))bins.set(mat,{position:[],normal:[],uv:[],color:[],index:[]});
   const a=bins.get(mat),offset=a.position.length/3,{position:p,normal:n,uv}=g.attributes;
   for(let k=0;k<p.count;k++){
    v.fromBufferAttribute(p,k).applyMatrix4(matrix);a.position.push(v.x,v.y,v.z);
    v.fromBufferAttribute(n,k).applyNormalMatrix(normal);a.normal.push(v.x,v.y,v.z);
    a.color.push(tint.r,tint.g,tint.b);
    const u=uv.getX(k),b=uv.getY(k);
    if(region)a.uv.push((region[0]+u*region[2])/size,1-(region[1]+(1-b)*region[3])/size);
    else if(mat==='stone'){
     const width=Math.abs(n.getX(k))>.5?d:w,height=Math.abs(n.getY(k))>.5?d:h;
     a.uv.push(u*width/4.72,b*height/4.72);
    }
    else if(mat==='timber'){
     const width=Math.abs(n.getX(k))>.5?d:w,height=Math.abs(n.getY(k))>.5?d:h;
     const along=u*width+x*.273,across=b*height+z*.213;
     if(height>width)a.uv.push(across*.38,along*.87);
     else a.uv.push(along*.38,across*.87);
    }else if(mat==='textile')a.uv.push(u*w*.67,b*(Math.abs(n.getY(k))>.5?d:h)*.67);
    else a.uv.push(u,b);
   }
   if(g.index)for(const i of g.index.array)a.index.push(i+offset);
   else for(let i=0;i<p.count;i++)a.index.push(offset+i);
  }
  function box(x,y,z,w,h,d,col,mat='plaster',yaw=0,tilt=0){
   add(form('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,col,mat,yaw,tilt);
  }
  function drum(x,y,z,r,h,col,mat='metal',ratio=1){
   add(form(ratio,()=>new T.CylinderGeometry(1,ratio,1,12)),x,y,z,r,h,r,col,mat);
  }
  function plane(x,y,z,w,h,col,mat,yaw,tilt,uv){
   add(form('quad',()=>new T.PlaneGeometry()),x,y,z,w,h,1,col,mat,yaw,tilt,uv);
  }
  function rounded(x,y,z,w,h,d,col,mat,tilt=0){
   // A narrow bevel catches the window and ceiling highlights at the edge.
   const g=form('soft',()=>{
    const shape=new T.BoxGeometry(1,1,1,3,3,3);
    const {position:p,normal:n}=shape.attributes;
    const q=new T.Vector3(),r=new T.Vector3();
    for(let k=0;k<p.count;k++){
     q.fromBufferAttribute(p,k);
     for(const axis of ['x','y','z'])if(Math.abs(q[axis])<.45)q[axis]=Math.sign(q[axis])*.45;
     r.copy(q).clampScalar(-.45,.45);
     q.sub(r).normalize();n.setXYZ(k,q.x,q.y,q.z);
     r.addScaledVector(q,.05);p.setXYZ(k,r.x,r.y,r.z);
    }
    return shape;
   });
   add(g,x,y,z,w,h,d,col,mat,0,tilt);
  }
  function downlight(x,z){
   // A shallow recessed reflector and lens, with no hidden cap geometry.
   const trim=form('trim',()=>new T.RingGeometry(.094,.119,12));
   const lens=form('lens',()=>new T.CircleGeometry(.094,12));
   add(trim,x,3.12,z,1,1,1,gold,'metal',0,H);
   add(lens,x,3.12,z,1,1,1,paper,'lamp',0,H);
  }
  function sign(id,x,y,z,w,h,yaw=0){
   const rect=id===0?[6,5,1012,118]:id===-1?[7,902,1010,116]:
    id<0?[9,(-id-2)*512+8,1006,496]:id<=3?[((id-1)%2)*512+63,133+Math.floor((id-1)/2)*128,134,118]:
    [((id-1)%2)*512+6,133+Math.floor((id-1)/2)*128,500,118];
   box(x,y,z,w+.05,h+.05,.05,gold,'metal',yaw);
   plane(x+.027*Math.sin(yaw),y,z+.027*Math.cos(yaw),w,h,0xffffff,id<-1?'prints':'print',yaw,0,rect);
  }
  function beam(x,y,z,w,h,d,roll,col=gold){
   add(forms.get('box'),x,y,z,w,h,d,col,'metal',0,0,null,roll);
  }
  function bloom(x,y,z,col){
   add(form('petals',()=>new T.IcosahedronGeometry(1)),x,y,z,.049,.047,.045,col,'plaster');
  }
  function frond(x,z,yaw,height,k){
   const leaf=form('leaf',()=>new T.OctahedronGeometry(1));
   let y=.59,r=0;
   for(const [n,dr,dy] of [[0,.15,height*.61],[1,.19,height*.34],[2,.22,height*.10],[3,.19,-.16]]){
    const mid=r+dr/2;
    add(n?leaf:forms.get('box'),x+mid*Math.sin(yaw),y+dy/2,z+mid*Math.cos(yaw),
     n?.067:.016,n?.017:.016,Math.hypot(dr,dy)*(n?.71:1),[0x587044,0x466b36,0x74934c][k%3],
     'plaster',yaw,-Math.atan2(dy,dr));
    r+=dr;y+=dy;
   }
  }
  function solid(name,x,z,w,h,d,lo=0){
   bounds.push({name,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:lo,h:lo+h});
  }
  function furniture(id,x,z,yaw,variant){
   loose.push({id,x,z,yaw,variant});
  }
  // Fine keycaps and individual florets go at the end of the existing
  // plaster stream so distant halls keep their silhouette at no extra draw.
  const details=[];
  function finish(){
   const coarse=bins.get('plaster')?.index.length;
   for(const args of details)add(...args);
   for(const [key,bin] of bins){
    const g=new T.BufferGeometry();
    for(const a of ['position','normal','uv','color'])g.setAttribute(a,new T.Float32BufferAttribute(bin[a],a==='uv'?2:3));
    g.setIndex(bin.index);g.computeBoundingSphere();
    if(key==='plaster'&&details.length)g.userData.coarse=coarse;
    const mesh=new T.Mesh(g,root.userData.supply.materials[key]);
    mesh.name=mesh.material.name;mesh.receiveShadow=true;root.add(mesh);
   }
   Object.assign(root.userData,{bounds,loose,lamps});return root;
  }
  return {add,details,box,drum,plane,sign,solid,furniture,lamps,finish,frond,beam,downlight,rounded,bloom};
 }
 const clear=3.199; // 5.14 slab top less 140 mm structure and finished floor.
 function architecture(a,cutaway){
  const {box,plane,solid,lamps}=a;
  plane(0,0,0,38,27,0xc6b498,'stone',0,-H);
  for(const s of sides){
   for(const [x,color,w] of [[4.35,0x54817a,.14],[4.09,gold,.035]]){
    const z=x+3.98;
    plane(x*s,.003,z,w,6.6,color,'plaster',0,-H);
    for(const j of sides)plane(s*x/2,.003,z+j*3.3,x-w,w,color,'plaster',0,-H);
   }
   // Window ledges stop short of both the sash tracks and the door posts.
   box(9.95*s,.32,13.27,17.55,.055,.15,sand);
   box(18.79*s,.095,0,.09,.19,26.55,walnut,'timber');
   box(18.79*s,.99,0,.085,.056,26.55,gold,'metal');
   for(let j=-4;j<=4;j++){
    const z=2.94*j;
    box(18.815*s,.566,z,.048,.785,2.89,oak,'timber');
    box(18.81*s,2.03,z,.057,1.97,2.91,j%2?cream:0xe1d5c1);
   }
  }
  box(0,.5,-13.29,37.5,1,.11,oak,'timber');
  box(0,1,-13.24,37.5,.046,.077,gold,'metal');
  for(let i=-6;i<=6;i++)box(i*2.88,2.112,-13.29,2.86,2.176,.10,cream);
  for(const x of [-15.9,-5.3,5.3,15.9])for(const z of [-5.2,5.2]){
   solid('pier',x,z,.56,clear,.56);
   box(x,clear/2,z,.455,clear,.455,sand,'stone');
   box(x,.11,z,.55,.22,.55,0xb79c79);
   box(x,.24,z,.48,.04,.48,cream);
   box(x,3.03,z,.58,.19,.58,cream);
   box(x,.212,z,.56,.012,.56,gold,'metal');
   for(const dir of sides){
    box(x,1.91,z+dir*.242,.097,.50,.038,gold,'metal');
    box(x,1.91,z+dir*.28,.075,.41,.05,paper,'lamp');
   }
  }
  if(cutaway)return;
  // Interrupted ceiling grid around the opening. The two short return rails
  // land on the outside of the stair wrap, never inside a flight.
  for(let i=-7;i<=7;i++){
   const x=i*2.65;
   if(Math.abs(i)>1)box(x,3.105,0,.14,.18,26.65,cream);
   else for(const s of sides)box(x,3.105,7.492*s,.14,.18,11.68,cream);
  }
  for(let i=-5;i<=5;i++){
   const z=i*2.6;
   if(i)box(0,3.112,z,37.6,.159,.135,cream);
   else for(const s of sides)box(10.95*s,3.112,0,15.7,.159,.135,cream);
  }
  for(let i=-7;i<7;i++)for(let j=-5;j<5;j++){
   const x=(i+.5)*2.65,z=(j+.5)*2.6;
   if(Math.abs(x)<2&&Math.abs(z)<2)continue;
   box(x,3.158,z,2.46,.066,2.41,0xb5a88f,'textile');
   a.downlight(x,z);
   if(i%2===0&&j%2===0)lamps.push([x,3.05,z]);
  }
 }
 function stair(a){
  const {box,sign,solid}=a;
  for(const s of sides){
   solid('stair cheek',0,1.612*s,6.15,clear,.164);
   box(0,clear/2,1.612*s,6.15,clear,.16,jade);
   for(let k=-32;k<=32;k++)
    box(k*.093,1.618,1.713*s,.040,3.03,.051,0x364b3e);
   box(0,.069,1.734*s,6.15,.138,.039,gold,'metal');
   box(0,3.153,1.734*s,6.15,.092,.039,gold,'metal');
   for(const x of [-3.04,3.04])box(x,clear/2,1.723*s,.075,clear,.076,gold,'metal');
  }
  box(2.983,clear/2,0,.182,clear,3.06,oak,'timber');
  solid('stair end',2.983,0,.182,clear,3.06);
  sign(0,0,2.416,1.762,4.61,.59);
  sign(-1,0,1.8,-1.762,4.54,1.1,PI);
  // Fitted brass ribbon on the ribbed wall. Successive segments meet at their ends.
  const wave=x=>1.756-.233*Math.sin(x*1.28);
  for(let i=-20;i<20;i++){
   const x=.142*i,y=wave(x),dy=wave(x+.142)-y;
   a.beam(x+.071,y+dy/2,1.754,Math.hypot(.142,dy)+.001,.046,.032,Math.atan2(dy,.142));
  }
  // West landing is open across both flights. Load is carried by the east
  // landing skirt and the side walls, below the actual stone landing soffit.
  box(2.2,.76325,0,1.21,1.5265,2.61,sand,'stone');
  solid('half landing support',2.2,0,1.21,1.5265,2.61);
  // The treads rise 167.25 mm every 440 mm, first east, then west.
  // Pair of steel stringers under the return. A stepped side skirt closes
  // the view beneath the lower flight without extending past its handrails.
  for(const z of [.162,1.196])
   a.beam(-.605,2.33,z,Math.hypot(4.4,1.6725),.172,.086,-Math.atan2(1.6725,4.4),ink);
  for(let i=1;i<10;i++){
   const h=i*.16725-.081;
   box(-2.585+i*.44,h/2,-.681,.44,h,1.223,sand,'stone');
  }
  // Wall-mounted pointer outside the stair footprint, facing the approach.
  box(-3.103,1.69,1.633,.066,1.1,.102,gold,'metal');
  sign(9,-3.158,1.67,1.633,.595,.208,-H);
 }
 function chair(a,x,z,dir=1){
  const {solid,box}=a;
  solid('chair',x,z,.48,.87,.52);
  for(const dx of sides)for(const dz of sides)
   box(x+.188*dx,.214,z+.203*dz,.033,.428,.033,black,'metal');
  a.rounded(x,.446,z,.48,.104,.474,navy,'textile');
  a.rounded(x,.665,z-dir*.221,.46,.4,.072,navy,'textile',-dir*.066);
  for(const dx of sides)box(x+.188*dx,.542,z-dir*.198,.031,.25,.029,black,'metal');
 }
 function palm(a,x,z){
  const {drum,solid}=a;
  solid('planter',x,z,.65,.63,.65);
  drum(x,.31,z,.325,.56,cream,'plaster',.75);
  drum(x,.015,z,.247,.030,gold);
  drum(x,.571,z,.333,.038,gold);
  drum(x,.594,z,.311,.011,0x423729,'plaster');
  for(let k=0;k<11;k++){
   const u=2.4*k,height=.73+.136*(k%5);
   // Three folded, progressively drooping lamina segments on each petiole.
   a.frond(x,z,u,height,k);
  }
 }
 // A small bunch of cream hydrangeas in a ribbed ceramic jug.
 function flowers(a,x,y,z){
  if(review)return review.bouquet(a,x,y,z);
  const {drum,beam}=a;
  drum(x,y+.095,z,.097,.19,0x819080,'plaster',1.26);
  drum(x,y+.196,z,.104,.017,gold);
  for(let k=0;k<7;k++){
   const angle=k*2.4,dx=.137*Math.cos(angle),dz=.091*Math.sin(angle);
   const h=.176+.052*(k%3);
   beam(x+dx/2,y+.19+h/2,z+dz,Math.hypot(dx,h),.009,.011,Math.atan2(h,dx),0x466032);
   for(let j=0;j<7;j++){
    const u=j*2.4,r=.037*(j%3);
    a.bloom(x+dx+r*Math.cos(u),y+.195+h+.027*Math.sin(j*4),z+dz+r*Math.sin(u),
     [0xe7cb8d,0xf6edcc,0xfbfaee,0xd2c885][(k+j)%4]);
   }
  }
 }
 function lampTable(a,x,z){
  const {solid,drum}=a;
  solid('reading lamp',x,z,.599,1.154,.599);
  drum(x,.038,z,.199,.076,gold,'metal',1.275);
  drum(x,.31,z,.029,.467,gold);
  drum(x,.561,z,.299,.043,gold);
  drum(x,.587,z,.29,.017,sand,'stone');
  drum(x,.621,z,.132,.053,walnut,'timber');
  drum(x,.85,z,.019,.414,gold);
  drum(x,.986,z,.139,.222,cream,'lamp',1.31);
  drum(x,.875,z,.186,.014,gold);
  drum(x,1.096,z,.143,.014,gold);
  drum(x,1.122,z,.021,.052,gold);
 }
 function tellers(a,cutaway){
  const {solid,box,drum,sign}=a;
  for(const i of [-1,0,1]){
   const x=2.17*i,h=i===-1?.792:1.034;
   solid('teller '+(i+2),x,5.34,2.17,h,1.02);
   box(x,.068,5.34,2.098,.136,.9,gold,'metal');
   if(review)review.counter(a,x,h);
   else{
    box(x,(h+.086)/2,5.34,2.155,h-.186,.939,oak,'timber');
    a.rounded(x,h-.025,5.34,2.17,.05,1.02,cream,'stone');
   }
   box(x,h-.055,5.34,2.144,.012,.99,gold,'metal');
   box(x,h/2+.04,5.818,1.26,h-.212,.022,0x294437);
   for(const s of sides){
    box(x+.638*s,h/2+.04,5.827,.016,h-.212,.031,gold,'metal');
    for(let n=0;n<7;n++)box(x+s*(.68+n*.06),h/2+.04,5.825,.033,h-.212,.043,0xa67044,'timber');
   }
   sign(i+2,x,h*.59,5.854,.302,.264);
   // Each monitor faces a staff seat. The display and diffuser go dark
   // together, while the surrounding hardware keeps its original material.
   const px=x-.18;
   if(review)review.terminal(a,x,h);
   else{
    box(px,h+.015,5.222,.32,.03,.228,black);
    box(px,h+.14,5.222,.054,.262,.052,black);
    a.rounded(px,h+.28,5.237,.562,.335,.046,black,'plaster');
    box(px,h+.28,5.212,.526,.299,.005,0x428592,'lamp');
    box(px,h+.018,4.969,.405,.035,.140,black);
    for(let k=-4;k<=4;k++)box(px+k*.043,h+.036,4.969,.036,.005,.101,0x485153);
   }
   box(x+.476,h+.026,5.28,.255,.052,.322,0x9d7450,'timber');
   box(x+.476,h+.063,5.28,.225,.022,.299,paper,'plaster',.078);
   if(i===1)flowers(a,x+.812,h,5.34);
   else{
    drum(x+.79,h+.065,5.42,.042,.13,gold);
    for(const j of sides)drum(x+.79+.017*j,h+.148,5.42,.006,.121,black);
   }
   // Pen stand, calendar tent and a tucked-in note on the monitor bezel.
   drum(x-.842,h+.014,5.59,.083,.028,gold);
   a.beam(x-.821,h+.104,5.59,.172,.015,.014,1.328,ink);
   box(x-.594,h+.064,5.612,.197,.133,.016,paper,'plaster',0,-.31);
   box(x-.594,h+.106,5.608,.191,.021,.014,jade,'plaster',0,-.31);
   box(x-.594,h+.064,5.572,.197,.133,.016,paper,'plaster',0,.31);
   if(!review&&i!==0)box(px+.193,h+.191,5.259,.072,.077,.006,0xdeb961,'plaster',.041);
   chair(a,x,4.13);
   if(!cutaway){
    for(const j of sides)drum(x+.686*j,2.831,5.20,.012,.415,gold);
    box(x,2.572,5.20,1.946,.106,.105,paper,'lamp');
    for(const j of sides)box(x+.993*j,2.572,5.20,.059,.128,.132,gold,'metal');
   }
  }
  for(const s of sides){
   const x=s*2.6;
   for(const z of [7.4,8.78,10.16]){
    if(review){review.queue(a,x,z);continue;}
    solid('queue post',x,z,.32,.998,.32);
    drum(x,.026,z,.103,.052,gold,'metal',1.55);
    drum(x,.48,z,.027,.86,gold);
    drum(x,.925,z,.052,.147,gold);
    drum(x,.986,z,.055,.011,ink);
   }
   if(review)continue;
   box(x,.902,8.78,.019,.064,2.75,ink);
   solid('queue belt',x,8.78,.028,.064,2.75,.87);
  }
 }
 // Full-height sidelights and a timber return below the chair rail.
 // No door leaf across these openings. The unobstructed gaps are 1.8–2.4 m.
 function screen(a,x,z,length,across=true){
  const {solid,box}=a;
  const strip=(u,y,w,h,d,c,m)=>across?box(x+u,y,z,w,h,d,c,m):box(x,y,z+u,d,h,w,c,m);
  solid('office screen',x,z,across?length:.109,clear,across?.109:length);
  strip(0,.412,length,.824,.092,oak,'timber');
  strip(0,.077,length,.154,.108,walnut,'timber');
  strip(0,1.873,length,2.062,.022,0xa3c5bc,'glass');
  for(const y of [.822,2.45,2.905])strip(0,y,length,.055,.105,gold,'metal');
  strip(0,3.061,length,.276,.102,cream);
  for(const y of review?[.964,1.003]:[1.082,1.136])strip(0,y,length,review?.017:.026,.029,0xb8cec5);
  review?.partition(a,x,z,length,across);
  const count=Math.ceil(length/1.38);
  for(let j=0;j<=count;j++)strip((j/count-.5)*(length-.061),1.52,.056,2.95,.109,0x886139,'metal');
 }
 function cabinets(a,x,z,count,copy=false,dir=1){
  const {box,solid}=a;
  const w=count*.76;
  solid('credenza',x,z,w,.892,.633);
  box(x,.05,z,w-.119,.10,.50,walnut,'timber');
  box(x,.473,z,w-.04,.765,.555,oak,'timber');
  box(x,.87,z,w,.044,.633,cream,'stone');
  for(let j=0;j<count;j++){
   const dx=x+(j-(count-1)/2)*.747;
   for(let k=0;k<3;k++){
    const y=.228+.247*k;
    box(dx,y,z+dir*.292,.729,.236,.029,0xb7834e,'timber');
    box(dx,y+.056,z+dir*.322,.217,.023,.039,gold,'metal');
   }
   if(j===0||j===count-1){
    box(dx,.925,z,.61,.066,.29,walnut,'timber');
    for(let k=0;k<7;k++){
     const c=[ink,0x934932,navy,0xb9905f][(j+k)%4],h=.273+.013*(k%3);
     box(dx-.23+k*.075,.958+h/2,z,.067,h,.257,c);
     box(dx-.23+k*.075,1.119,z+dir*.13,.042,.079,.006,paper);
    }
   }
  }
  if(copy){
   solid('printer',x,z,.812,.57,.57,.892);
   box(x,1.082,z,.775,.38,.515,0x49565a);
   box(x,1.01,z+.225,.71,.2,.112,paper);
   box(x,1.313,z,.81,.09,.556,paper);
   box(x,1.388,z,.69,.06,.467,ink);
   box(x,1.422,z,.535,.015,.375,paper);
   box(x-.218,1.25,z+.283,.167,.089,.038,0x30799d,'lamp');
   box(x,1.118,z+.219,.364,.016,.305,paper);
  }
 }
 function offices(a,variant){
  const {box,solid,sign,plane,furniture}=a;
  // Two private appointments to the west and three open desks in the rear.
  for(const z of [1.2,6.8]){
   screen(a,-13.691,z-2.8,10.042);
   screen(a,-8.61,z-.95,3.58,false);
   if(review)review.plaque(a,4,-8.532,z-.85,1.34,.285,H);
   else sign(4,-8.532,1.75,z-.85,1.34,.285,H);
   furniture('workstation',-13,z,PI,review&&z>3?variant+3:variant);
   chair(a,-13,z-.943);
   for(const s of sides){
    if(review)furniture('advice-chair',-13+.48*s,z+(z>3&&s>0?1.135:.823),PI,s>0?1:0);
    else chair(a,-13+.48*s,z+1.127,-1);
   }
   if(review&&z<3)review.tray(a,-15.66,z-2.34);
   cabinets(a,-15.66,z-2.34,3);
   palm(a,-17.56,z+1.74);
   sign(z>3?-2:-3,-18.755,1.849,z,2.43,1.167,H);
  }
  screen(a,-13.691,9.6,10.042);
  if(review)review.plaque(a,4,-11.51,9.683,1.48,.298);
  else sign(4,-11.51,1.78,9.683,1.48,.298);
  // An end table and fresh stems beside the consultation documents.
  flowers(a,-15.66,.892,4.46);
  sign(-2,-18.755,1.903,11.54,1.97,.986,H);
  sign(-3,3.1,1.856,0,2.31,1.082,H);
  // East lounge. Keep a through aisle between each pair of grouped seats.
  screen(a,13.35,1.54,10.7);
  if(review)review.plaque(a,5,12.7,1.622,2.2,.468);
  else sign(5,12.7,1.976,1.622,2.2,.468);
  for(const x of [9.55,14.18]){
   plane(x,.004,7.95,3.625,4.86,0x907861,'plaster',0,-H);
   plane(x,.006,7.95,3.519,4.74,0xc2a986,'plaster',0,-H);
   plane(x,.008,7.95,3.407,4.627,0x92775d,'textile',0,-H);
   for(const j of sides)furniture('sofa',x,7.95+1.473*j,j>0?PI:0,variant?0:1);
   furniture('coffee-table',x,7.95,0,variant);
  }
  for(const z of [6.477,9.423])lampTable(a,8.064,z);
  lampTable(a,15.637,9.423);
  for(const z of [3.5,10])palm(a,17.43,z);
  sign(-3,18.755,1.82,7,2.85,1.34,-H);
  // Forms ledge, two brochure racks, and a stack of blank envelopes.
  const z=2.335;
  solid('forms bar',12.7,z,4.44,1.0255,.693);
  box(12.7,.502,z,4.34,1,.523,oak,'timber');
  box(12.7,.998,z,4.44,.055,.693,cream,'stone');
  for(const x of [11.34,14.06]){
   for(let i=0;i<4;i++){
    const px=x+(i-1.5)*.179;
    box(px,1.06,z,.171,.068,.19,gold,'metal');
    box(px,1.146,z,.138,.155,.027,[jade,navy,0xcd895e,0x72564b][i]);
    box(px,1.185,z+.015,.107,.018,.004,paper);
   review?.brochures(a,px,z,i);
   }
  }
  box(12.7,1.052,z,.32,.053,.225,paper);
  sign(10,12.7,.684,z+.286,.927,.223);
  // Paper store and reprographics. The full-width rear aisle connects these
  // rooms, the business team and the meeting table to the west landing.
  for(const s of sides){
   screen(a,s*12.175,-5.2,6.89);
   screen(a,s*17.44,-5.2,2.52);
   screen(a,s*8.615,-10.39,5.492,false);
   if(review)review.plaque(a,s===1?7:8,s*12.49,-5.118,1.78,.351);
   else sign(s===1?7:8,s*12.49,1.79,-5.118,1.78,.351);
   sign(s<0?-2:-1,s*12.73,1.959,-13.207,s<0?2.21:4.22,1.04);
  }
  cabinets(a,-13,-12.71,10,true);
  cabinets(a,-12.17,-8.45,6,true);
  palm(a,-17.27,-9);
  const x=12.896;
  solid('conference',x,-9.32,4.006,.754,1.369);
  a.rounded(x,.725,-9.32,4.006,.058,1.369,oak,'timber');
  for(const s of sides){
   box(x+1.369*s,.348,-9.32,.13,.696,1.027,walnut,'timber');
   for(const j of [-1,0,1]){
    chair(a,x+1.175*j,-9.32+1.297*s,-s);
    box(x+1.175*j,.772,-9.32+.413*s,.298,.036,.214,navy,'plaster',.075*s);
   }
  }
  palm(a,17.217,-11.966);
  // The business desks share a low sideboard and a document sorting point.
  cabinets(a,0,-2.194,5, false, -1);
  flowers(a,1.018,.892,-2.194);
  for(const i of [-1,0,1]){
   const x=i*4.65;
   furniture('workstation',x,-8.5,PI,(variant+1)%3);
   chair(a,x,-9.441);
   chair(a,x,-7.333,-1);
   cabinets(a,x,-12.655,4);
  }
  sign(6,0,1.981,-13.211,2.9,.628);
  for(const s of sides){
   palm(a,s*6.964,-8.52);
   palm(a,s*6.964,5.2);
  }
 }
 function hall(variant,cutaway){
  const a=draft();
  architecture(a,cutaway);stair(a);tellers(a,cutaway);offices(a,variant);
  return a;
 }
 // Stand-in for the existing game shell, never installed in the city. The
 // stair dimensions match addStairParts, including the mid and return flights.
 function shell({box,beam},cutaway){
  if(!cutaway){
   for(const s of sides){
    box(s*18.915,1.6,0,.17,3.2,27,cream);
    box(s*9.95,.174,13.42,18.1,.35,.16,sand);
    box(s*9.95,1.57,13.42,18.1,2.435,.018,0xa7c9d9,'glass');
    box(s*9.95,2.993,13.42,18.1,.406,.16,cream);
    for(let i=0;i<=12;i++)box(s*(.89+i*1.495),1.569,13.42,.057,2.445,.12,ink,'metal');
    box(s*10.903,3.239,0,16.194,.08,27,cream);
    box(0,3.239,7.4025*s,5.612,.08,12.195,cream);
   }
   box(0,2.689,13.42,1.79,1.02,.16,cream);
   box(0,1.6,-13.415,38,3.2,.17,cream);
  }
  box(2.2,1.5965,0,1.21,.14,2.61,sand);
  for(const s of sides)for(const j of sides){
   const z=s*.681+j*.589;
   beam(-.605,1.6665+s*.83625+.915,z,Math.hypot(4.4,1.6725),.054,.058,-s*Math.atan2(1.6725,4.4),ink);
   for(const i of [0,4,8,9]){
    const x=-.605+s*(1.98-.44*i),top=1.6665+(s-1)*.83625+(i+1)*.16725;
    box(x,top+.414,z,.038,.828,.038,ink,'metal');
   }
  }
  for(let i=0;i<10;i++){
   const base=i*.16725-.006;
   box(-2.585+i*.44,base+.046125,-.681,.44,.24225,1.248,sand);
   box(1.375-i*.44,base+1.718625,.681,.44,.24225,1.248,sand);
  }
 }
 function exhibit({variant=0,powered=true,cutaway=false}={}){
  const a=hall(variant,cutaway);shell(a,cutaway);
  const root=a.finish();
  for(const m of root.children)m.castShadow=!m.material.transparent&&!m.material.isMeshBasicMaterial;
  for(const p of root.userData.loose){
   const node=furnishing(p).build(p.id,{variant:p.variant,lod:1,powered});
   node.position.set(p.x,.003,p.z);node.rotation.y=p.yaw;root.add(node);
  }
  setPower(root,powered);return root;
 }
 function fits(r,settings){
  const c=settings.structure?.core;
  return !!(settings.bank&&settings.rooms!==false&&settings.selected?.[0]==='S'&&c?.alongX&&
   Math.abs(r.x1-r.x0-38)<.001&&Math.abs(r.z1-r.z0-27)<.001&&
   Math.abs(settings.ceiling-settings.base-3.345)<.001&&Math.abs(c.run-4.4)<.001&&
   globalThis.StreetFurniture&&globalThis.RoomFurniture);
 }
 function place(block,r,settings){
  if(!fits(r,settings))return false;
  const x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,y=settings.base+.006;
  const root=hall(block.i===10?1:0,false).finish(),{bounds,lamps,loose}=root.userData;
  root.position.set(x,y,z);scene.add(root);
  for(const b of bounds)block.bld.push({x0:x+b.x0,x1:x+b.x1,z0:z+b.z0,z1:z+b.z1,y0:y+b.y0,h:y+b.h});
  for(const [u,v,w] of lamps)INTERIORS.emitters.push({
   x:x+u,y:y+v,z:z+w,floorY:settings.base,colour:0xffebcf,intensity:.87,reach:7.3
  });
  for(const f of loose)StreetFurniture.furnish(furnishing(f),f.id,x+f.x,y+.003,z+f.z,f.yaw,{variant:f.variant});
  setPower(root,cityPowerAt(x,z));
  function supply(renderer,scene,camera,geometry){
   if(geometry?.userData.coarse)geometry.setDrawRange(0,
    camera.position.distanceToSquared(root.position)>28**2?geometry.userData.coarse:geometry.index.count);
   const powered=cityPowerAt(x,z);
   if(powered!==root.userData.powered)setPower(root,powered);
  }
  for(const mesh of root.children)mesh.onBeforeRender=supply;
  const extent=new T.Box3().setFromObject(root);
  globalThis.CityView?.screen(root,extent,3);
  return true;
 }
 return {exhibit,setPower,fits,place};
})();
