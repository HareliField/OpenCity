/* Promenade furniture. Original metre-scale masters, after Coastal Renewal/References.
 * Each direct child is one detachable assembly. Geometry, UV atlas and materials are
 * shared, while transformations and physics records belong to the returned instance.
 * +Z faces the street. Collider centres and XYZ rotations are in model space.
 * Masses in kg and impact thresholds in joules are gameplay estimates. */
globalThis.Esplanade=(()=>{
 const T=THREE,PI=Math.PI,half=PI/2,sides=[-1,1];
 const items={
  bench:{title:'Iroko promenade bench',mass:45,size:[2,.91,.57]},
  bin:{title:'Ribbed litter bin',mass:22,size:[.52,.96,.52]},
  news:{title:'Marina Gazette dispenser',mass:28,size:[.41,1.20,.37]},
  menu:{title:'Folding pavement sign',mass:8,size:[.59,1.04,.42]}
 };
 const cache=new Map(),white=[1460,940,44,44],enamel=[1540,4,248,717],marine=[1796,4,248,1016];
 const wood=i=>[3,(i%7)*64+2,1530,60],chalk=i=>[i*300+2,451,296,570];
 const print=[904,452,342,532],pictogram=[1254,452,212,212],receipt=[1254,684,172,252];
 const rubbed=[1540,730,248,99],hoodPaint=[1540,839,248,178];
 const steel=0xcfc7b6,iron=0x4a5652,brass=0x958069,black=0x262929;
 let finish,glass;

 // One painted sheet for the whole family. Use fixed local randomness so loading an
 // object cannot advance city generation. Light streaks follow cut or runoff direction.
 function paint(c){
  let seed=31039;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function line(color,width,points){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();
   for(const [x,y] of points)c.lineTo(x,y);
   c.stroke();
  }
  function oval(color,x,y,a,b,width=0){
   c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);
   if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
   else{c.fillStyle=color;c.fill();}
  }
  function text(label,x,y,font,color,w){
   c.fillStyle=color;c.textAlign='center';c.font=font;c.fillText(label,x,y,w);
  }
  function region(x,y,w,h,draw){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
  }
  fill('#fff',0,0,2048,1024);
  for(let i=0;i<7;i++)region(0,i*64,1536,64,()=>{
   fill(['#8a593c','#7b5239','#856343','#925f37','#805639','#905e40','#805438'][i],0,0,1536,64);
   const knot=120+rand()*1270,ky=12+rand()*38;
   for(let j=0;j<470;j++){
    const x=rand()*1650-130,y=rand()*67,len=10+rand()**2*370;
    const path=[];
    for(let k=0;k<=14;k++){
     const u=x+len*k/14,r=(u-knot)/45;
     const bend=(y-ky)*.66*Math.exp(-r*r-((y-ky)**2)/480);
     path.push([u,y+bend+Math.sin(u*.019+i+y*.05)*1.8+.45*rand()]);
    }
    line(j%2?'rgba(51,22,9,.27)':'rgba(238,179,118,.18)',.3+rand()*1.3,path);
   }
   for(let k=1;k<7;k++)oval('rgba(76,40,23,.28)',knot,ky,k*3,k*1.1,.75);
   for(let k=0;k<5100;k++){
    const edge=k%3===0,y=edge?(k%2?64:0)+(k%2?-1:1)*rand()**2*9:rand()*64;
    fill(edge?'rgba(240,216,181,.39)':k%2?'rgba(78,45,30,.25)':'rgba(218,176,128,.34)',rand()*1536,y,rand()*(edge?10:5),rand()*1.45);
   }
   // Bleached streaks follow the raised grain, especially near exposed edges.
   for(let j=0;j<45;j++){
    const x=1536*rand(),cy=j%3?(j%2?61:2):64*rand();
    const reach=12+rand()*94;
    for(let k=0;k<35;k++){
     const u=rand(),y=cy+(rand()-.5)*(1-u)*21;
     fill(j%3?'#ddcaa442':'#c8b99421',x+u*reach,y,rand()*14,.4+rand()*1.2);
    }
   }
   for(const x of [16,1490]){
    for(let k=0;k<185;k++)fill('#b4a58f35',x+rand()*66,64*rand(),1+rand()*20,rand()*1.5);
   }
   // End grain, blackened bolt seats and fibres exposed by salt.
   for(const x of [41,1495]){
    for(let d=19;d>9;d--)oval('#351b0c0c',x,32,d,d*.82);
    for(let j=0;j<90;j++){
     const angle=rand()*2*PI,r=8+rand()*14;
     fill(j%2?'#491d1175':'#e6c48b72',x+Math.sin(angle)*r,32+Math.cos(angle)*r*.84,rand()*3,rand()*2);
    }
   }
   for(let j=0;j<240;j++){
    const x=rand()*1536,y=rand()*64;
    fill(j%5?'#421b1060':'#fce8c59f',x,y,1+rand()*5,.5+rand());
   }
  });
  region(1536,0,256,1024,()=>{
   fill('#cacac8',0,0,256,1024);
   for(let i=0;i<700;i++)fill(i%2?'#00000006':'#ffffff19',rand()*256,rand()*820-100,rand()*7,rand()**2*85);
   for(let i=0;i<22000;i++){
    const x=rand()*256,y=i%4?rand()*723:723-rand()**3*110;
    fill(i%3?'#ffffff65':'#3b281b40',x,y,.5+rand()*2,.6+rand()*3.1);
    if(!(i%67))fill('#68483250',x,y,rand()*3,rand()*11);
   }
   for(const y of [0,718])for(let j=0;j<350;j++)fill('#ffffffb0',rand()*512,y-rand()*3,rand()*12,rand()*8);
  });
  // Salt pitting on rolled edges and splash at the base. The broad faces
  // retain their coating. Reserve this small strip for the high-contact lips.
  for(const [top,h,base] of [[726,107,'#454947'],[834,190,'#3b3e3e']])region(1536,top,256,h,()=>{
   fill(base,0,0,256,h);
   for(let j=0;j<6700;j++){
    const x=256*rand(),y=h*rand();
    fill(j%2?'#c6c8bb39':'#0b121b45',x,y,rand()*.98,rand()*2.8);
   }
   for(let j=0;j<440;j++){
    const x=256*rand(),y=rand()*h;
    if(j%4===0)fill('#b8ac9a30',x,y,.4+rand(),rand()*h*.43);
    if(j%6===0)oval('#e3d9c18a',x,y,.18+rand()*.45,.25+rand()*.82);
   }
   if(top===726)for(let j=0;j<190;j++){
    const x=rand()*256,y=j%2?23+rand()*9:76+rand()*10;
    for(let k=0;k<18;k++)fill(k%3?'#d3c7ad68':'#89613c65',x+rand()*3,y+rand()**2*14,rand()*.85,rand()*4);
   }
  });
  // Maritime blue: long runoff over powder coat. Restrict exposed metal and
  // rust bloom to the rolled seams, screw heads and splash zone.
  region(1792,0,256,1024,()=>{
   fill('#304f69',0,0,256,1024);
   for(let k=0;k<870;k++){
    const x=rand()*256,y=rand()*1200-180;
    fill(k%2?'#0f21390a':'#b3cbdf09',x,y,.5+rand()*6,5+rand()**2*292);
   }
   for(let k=0;k<300;k++){
    const x=rand()*256,y=k%2?rand()**3*156:1024-rand()**3*180;
    fill(k%2?'#2a181035':'#b188603c',x,y,.8+rand()*2,rand()*76);
   }
   for(let k=0;k<19000;k++){
    const x=rand()*256,y=rand()*1024;
    fill(k%2?'#0c171831':'#e2d6b525',x,y,rand()*1.6,rand()*3.1);
   }
   for(let k=0;k<750;k++){
    const x=k%2?rand()*256:(k%4?256:0)+(k%4?-1:1)*rand()**3*22;
    const y=k%2?((k%4===1?1024:0)+(k%4===1?-1:1)*rand()**3*60):rand()*1024;
    const r=.2+rand()**3*3;
    if(k%9===0)fill('#7f482974',x,y,r*1.7,r*17);
    oval(k%3?'#bdab8890':'#9b592fc0',x,y,r,r*1.75);
    if(k%2===0)oval('#e0dbcca0',x+.2,y,r*.45,r);
   }
  });
  region(1440,680,90,240,()=>{
   fill('#56646c',0,0,90,240);
   for(let j=0;j<8;j++)line('#cadce306',8,[[4*j,0],[-100+4*j,240]]);
   line('#bed1df3b',12,[[107,0],[-3,240]]);line('#c4d6e632',3,[[116,0],[6,240]]);
   for(let k=0;k<140;k++)oval('#eefaff80',rand()*90,rand()*240,.14+rand()*.52,.3+rand()*.76);
  });
  for(let i=0;i<3;i++)region(i*300,448,300,576,()=>{
   const cream='#dbd2bd',orange='#d65317';
   fill('#29292b',0,0,300,576);
   for(let j=0;j<420;j++)fill(j%3?'#ffffff04':'#090a0b09',rand()*300,rand()*576-50,rand()*14,rand()*165);
   c.lineCap='round';c.lineJoin='round';
   // The six letters follow a shallow arc like the hand-lettered fascia.
   if(i===0){
    const A=[[[0,0],[15,-67],[34,0]],[[6,-23],[27,-24]]];
    const letters=[
     [[[0,0],[4,-70],[18,-28],[32,-66],[36,1]]],A,
     [[[1,1],[0,-66],[16,-66],[27,-60],[30,-46],[23,-35],[3,-32],[32,0]]],
     [[[5,-68],[4,-1]]],[[[0,0],[1,-67],[33,1],[32,-68]]],A];
    for(let n=0;n<6;n++){
     c.save();c.translate([27,74,118,161,183,228][n],121+2.2*(n-2.5)**2);c.rotate((n-2.5)*.069);
     for(const path of letters[n]){
      line(cream,6.5,path);
      for(let j=0;j<4;j++)line('#f4e7cb5c',1,path.map(([x,y])=>[x+rand()*8-4,y+rand()*5-2]));
     }
     c.restore();
    }
   }else if(i===1){
    text('PAPER',150,93,'bold 60px Georgia,serif',cream,247);
    text('& PINE',150,155,'bold 60px Georgia,serif',cream,247);
   }else text('CAFÉ',150,135,'bold 85px Georgia,serif',cream,230);
   c.beginPath();c.moveTo(62,194);c.quadraticCurveTo(150,157,238,194);
   c.lineWidth=4;c.strokeStyle=cream;c.stroke();
   if(i===1){
    for(const s of sides){
     line(orange,6,[[150,296],[150+s*47,274],[150+s*104,263],[150+s*104,401],[150+s*47,412],[150,434],[150,296]]);
     for(let k=0;k<5;k++)line(cream,3,[[150+s*12,315+k*17],[150+s*46,300+k*17],[150+s*87,292+k*17]]);
    }
    text('BOOKS',150,502,'30px Georgia,serif',cream,210);
   }else{
    for(let j=0;j<3;j++){
     const p=[];
     for(let k=0;k<36;k++)p.push([109+33*j+Math.sin(k*.26)*5,312-k*(j===1?2.8:2.2)]);
     line(orange,6,p);
    }
    oval(orange,145,433,100,13,7);oval(orange,227,370,20,23,6);
    c.beginPath();c.moveTo(73,343);c.bezierCurveTo(84,452,198,452,211,343);
    c.fillStyle='#343030';c.fill();c.stroke();
    oval(orange,142,343,69,14,7);oval(orange,142,348,58,7);
    line(orange,3,[[100,457],[148,461],[191,457]]);
   }
   for(let k=0;k<13000;k++)fill(k%4?'#24232750':'#f8ebd728',rand()*300,rand()*576,rand()*2,rand()*3);
  });
  region(900,448,350,540,()=>{
   fill('#b2a790',0,0,350,540);fill('#464036',20,22,310,2);
   text('COMMONSTREET    •    MORNING EDITION',175,42,'13px serif','#443d35',310);
   text('Marina',175,123,'bold 89px Georgia,serif','#342f2c',309);
   text('Gazette',175,199,'bold 89px Georgia,serif','#342f2c',309);
   fill('#554d42',20,212,310,3);
   // Two-colour harbour engraving.
   fill('#b4bbbb',20,225,310,190);fill('#879496',20,353,310,62);
   for(let j=0;j<40;j++)fill('#747475',20+rand()*298,349-rand()*23,11,24);
   for(let j=0;j<8;j++){
    const x=45+rand()*247,y=354+rand()*46;
    line('#504f4d',2,[[x,y],[x,y-43-rand()*82]]);
    line('#eee7d7',8,[[x-17,y-3],[x-12,y+3],[x+16,y+3],[x+22,y-4]]);
    fill('#474846',x-14,y+7,30,3);
   }
   for(let j=0;j<950;j++)fill('#d1d3c04f',20+rand()*300,356+rand()*58,2+rand()*7,1);
   text('New slips open on the quay',175,445,'bold 24px serif','#443d35',306);
   for(let j=0;j<3;j++)for(let k=0;k<11;k++)fill('#594d449c',21+j*105,455+k*6,79+rand()*18,2);
   for(let j=0;j<40;j++){fill('#5946330a',0,0,j*.5,540);fill('#4e3e3309',350-j*.5,0,j*.5,540);fill('#331a120a',0,0,350,j);}
   for(let j=0;j<8000;j++)fill(j%2?'#6a61521a':'#fff6da2a',rand()*350,rand()*540,1.3,2);
  });
  region(1250,448,220,220,()=>{
   const color='#f2d9ad';
   fill('#243c34',0,0,220,220);oval(color,136,41,13,13);
   line(color,23,[[125,69],[133,114]]);line(color,10,[[125,68],[85,61],[69,84]]);
   line(color,9,[[133,67],[158,83],[169,115]]);
   for(const x of [122,143])line(color,12,[[x,115],[x-7,178]]);
   line(color,5,[[42,116],[97,116],[86,176],[53,176],[42,116]]);
   for(let k=1;k<=3;k++){
    line(color,3,[[42+3*k,116+15*k],[97-3*k,116+15*k]]);
    line(color,3,[[42+14*k,116],[53+8*k,176]]);
   }
   line(color,5,[[71,94],[82,99],[76,109],[66,104],[71,94]]);
  });
  region(1250,680,180,260,()=>{
   fill('#e8e2d2',0,0,180,260);text('MARINA',90,35,'bold 21px monospace','#554c43',160);
   for(let j=0;j<12;j++){fill('#584e48',20,54+j*12,25+rand()*64,3);fill('#584e48',129,54+j*12,30,3);}
   for(let j=0;j<46;j++)fill('#35332e',22+j*3,208,rand()*3,24);
  });
 }
 function materials(){
  if(finish)return;
  const make=(w,h)=>{
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
  };
  const opts={vertexColors:true,roughness:.65,metalness:.12};
  if(typeof document!=='undefined'&&document.createElement){
   const sheet=make(2048,1024),c=sheet.getContext?.('2d');
   if(c){
    paint(c);
    const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);
    map.encoding=T.sRGBEncoding;map.anisotropy=4;
    // Shared microrelief, plus a smaller data map (green roughness, blue metalness).
    const mask=make(256,128),m=mask.getContext('2d');
    m.fillStyle='#00bd00';m.fillRect(0,0,256,128);
    m.fillStyle='#008961';m.fillRect(192,0,64,128);
    m.fillStyle='#00689e';m.fillRect(181,114,10,14);
    const rm=new T.CanvasTexture(globalThis.CityTextures?.fit?.(mask)??mask);
    Object.assign(opts,{map,bumpMap:map,bumpScale:.0009,roughness:1,metalness:1,roughnessMap:rm,metalnessMap:rm});
   }
  }
  finish=new T.MeshStandardMaterial(opts);finish.name='Salt air • iroko, enamel & print';
  glass=new T.MeshStandardMaterial({color:0xffffff,map:opts.map||null,transparent:true,opacity:.34,roughness:.105,metalness:.47,envMapIntensity:1.45,depthWrite:false});
  glass.name='Wired cabinet glass';
 }

 const box=(center,size,rotation)=>rotation?{center,size,rotation}:{center,size};
 const pose=([x,y,z],[a=0,b=0,c=0]=[])=>new T.Matrix4().makeRotationFromEuler(new T.Euler(a,b,c)).setPosition(x,y,z);
 const point=(M,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(M).toArray();
 // Bake all the solid details of a part to a single indexed surface. Preserve the
 // seam UVs and normals of the turned, swept and milled profiles.
 class Assembly{
  constructor(group,name,mass,strength,boxes,lod){
   this.node=new T.Group();this.node.name=name;this.node.userData.physics={mass,strength,boxes};
   group.add(this.node);this.lod=lod;this.matrix=new T.Matrix4();
   this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];
  }
  add(g,xyz,color,uv=white,rot,vertical=false){
   const base=this.p.length/3,tint=new T.Color(color).convertSRGBToLinear();
   g.applyMatrix4(pose(xyz,rot).premultiply(this.matrix));
   const {position:p,normal:n,uv:t}=g.attributes;
   for(let i=0;i<p.count;i++){
    this.p.push(p.getX(i),p.getY(i),p.getZ(i));
    this.n.push(n.getX(i),n.getY(i),n.getZ(i));
    const a=vertical?t.getY(i):t.getX(i),b=vertical?t.getX(i):t.getY(i);
    this.u.push((uv[0]+uv[2]*a)/2048,1-(uv[1]+uv[3]*(1-b))/1024);
    this.c.push(tint.r,tint.g,tint.b);
   }
   if(g.index)for(const i of g.index.array)this.i.push(base+i);
   else for(let i=0;i<p.count;i++)this.i.push(base+i);
  }
  slab(xyz,size,color,uv=white,r=0,rot,vertical=false){
   const steps=!this.lod&&r>0?3:1;
   const g=new T.BoxBufferGeometry(...size,steps,steps,steps);
   if(steps>1){
    // Project the outer rows of the face grids onto a radiused edge.
    const {position:p,normal:n,uv:t}=g.attributes,q=new T.Vector3(),dir=new T.Vector3();
    const halfSize=size.map(x=>.5*x);
    r=Math.min(r,...halfSize.map(x=>x*.83));
    for(let i=0;i<p.count;i++){
     q.fromBufferAttribute(p,i);dir.set(0,0,0);
     const axes=[0,1,2].filter(k=>Math.abs(n.array[3*i+k])<.5);
     if(axes[1]===2&&axes[0]===1)axes.reverse();
     const bevelUV=(a,k)=>a<.01||a>.99?a:a<.5?r/size[k]:1-r/size[k];
     t.setXY(i,bevelUV(t.getX(i),axes[0]),bevelUV(t.getY(i),axes[1]));
     for(let k=0;k<3;k++){
      const a=q.getComponent(k),s=Math.sign(a);
      if(Math.abs(a)>halfSize[k]*.8)dir.setComponent(k,s);
      q.setComponent(k,s*(halfSize[k]-r));
     }
     dir.normalize();q.addScaledVector(dir,r);p.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,dir.x,dir.y,dir.z);
    }
   }
   this.add(g,xyz,color,uv,rot,vertical);
  }
  drum(xyz,top,bottom,h,color,rot,uv=white,steps=12,open=false){
   this.add(new T.CylinderBufferGeometry(top,bottom,h,steps,1,open),xyz,color,uv,rot);
  }
  panel(xyz,w,h,uv,rot){
   this.add(new T.PlaneBufferGeometry(w,h),xyz,0xffffff,uv,rot);
  }
  extrude(shape,xyz,depth,bevel,color,uv,rot,segments){
   const r=this.lod===2?0:bevel;
   // r128 only normalizes holes when it also reverses the outline. Explicitly
   // wind the internal walls towards the void for a clockwise foundry outline.
   shape.holes=shape.holes.map(h=>{
    const p=h.getPoints(segments);
    return T.ShapeUtils.isClockWise(p)?new T.Path(p.reverse()):h;
   });
   const g=new T.ExtrudeBufferGeometry(shape,{depth:depth-2*r,bevelEnabled:!!r,bevelThickness:r,
    bevelSize:r,bevelSegments:this.lod?1:2,curveSegments:segments});
   g.translate(0,0,r-depth/2);g.computeBoundingBox();
   const {min,max}=g.boundingBox,{position:p,uv:t,normal:n}=g.attributes;
   // Project each face onto its widest plane. A single XY projection stretched
   // one column of pixels across the full depth of the cast legs and canopy.
   for(let i=0;i<p.count;i++){
    const x=(p.getX(i)-min.x)/(max.x-min.x),y=(p.getY(i)-min.y)/(max.y-min.y);
    const z=(p.getZ(i)-min.z)/(max.z-min.z);
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    if(az>=ax&&az>=ay)t.setXY(i,x,y);
    else if(ax>=ay)t.setXY(i,.17+z*.59,y);
    else t.setXY(i,x,uv===marine?z:.22+.46*z);
   }
   // ExtrudeGeometry duplicates vertices. Average the curved normals across
   // coincident edges without merging UV islands or hard internal corners.
   const sets=new Map(),tmp=new T.Vector3();
   for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*1e6)).join();
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(i);
   }
   for(const indices of sets.values()){
    const original=indices.map(i=>new T.Vector3().fromBufferAttribute(n,i));
    indices.forEach((i,k)=>{
     tmp.set(0,0,0);
     for(const other of original)if(original[k].dot(other)>.59)tmp.add(other);
     tmp.normalize();n.setXYZ(i,tmp.x,tmp.y,tmp.z);
    });
   }
   this.add(g,xyz,color,uv,rot);
  }
  finish(){
   const g=new T.BufferGeometry();
   for(const [key,a,width] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(a,width));
   g.setIndex(this.i);g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,finish);mesh.name=this.node.name+' • finish';
   mesh.castShadow=mesh.receiveShadow=true;this.node.add(mesh);
  }
 }

 // Planar foundry pattern in (forward, height), including the three through-holes.
 function casting(lod){
  const s=new T.Shape();
  s.moveTo(-.259,.883);
  s.bezierCurveTo(-.26,.915,-.211,.908,-.205,.882);
  s.bezierCurveTo(-.175,.753,-.176,.663,-.076,.656);
  s.bezierCurveTo(.103,.645,.268,.743,.240,.448);
  s.bezierCurveTo(.275,.432,.261,.388,.232,.387);
  s.bezierCurveTo(.193,.278,.221,.126,.250,.018);
  s.lineTo(.188,.018);
  s.bezierCurveTo(.16,.411,-.135,.44,-.195,.018);
  s.lineTo(-.251,.018);
  s.bezierCurveTo(-.143,.363,-.198,.636,-.259,.883);
  const arm=new T.Path();
  arm.moveTo(-.108,.621);
  arm.bezierCurveTo(.06,.597,.224,.705,.196,.461);
  arm.lineTo(.176,.441);arm.lineTo(-.10,.425);
  arm.bezierCurveTo(-.133,.424,-.147,.524,-.147,.598);
  arm.quadraticCurveTo(-.147,.628,-.108,.621);s.holes.push(arm);
  if(lod<2)for(const sign of sides){
   const leg=new T.Path();
   leg.moveTo(.066*sign,.373);
   leg.quadraticCurveTo(.135*sign,.327,.157*sign,.279);
   leg.lineTo(.167*sign,.368);leg.closePath();s.holes.push(leg);
  }
  return s;
 }
 function bench(group,lod,v){
  const tint=[0xd4d2cd,0xd1cabe,0xdecfb8][v];
  const frame=[iron,0x394a4b,0x414941][v];
  const cast=casting(lod);
  for(const side of sides){
   const x=.965*side;
   const a=new Assembly(group,side<0?'Port casting':'Starboard casting',10,900,[
    box([x,.20,0],[.043,.40,.523]),box([x,.522,.028],[.04,.27,.43]),
    box([x,.671,-.186],[.04,.47,.062],[-.232,0,0])],lod);
   a.extrude(cast,[x,0,0],.055,.007,frame,enamel,[0,-half,0],[13,7,4][lod]);
   // Cast gusset returns behind the three planks and runs below the seat.
   a.slab([.932*side,.636,-.191],[.044,.452,.029],frame,enamel,.004,[-.239]);
   a.slab([.914*side,.403,.034],[.073,.035,.429],frame,enamel,.004);
   for(const z of [-.222,.222]){
    a.slab([x,.01,z],[.07,.02,.126],0xffffff,rubbed,.003);
    if(!lod)for(const d of sides){
     a.drum([x,.024,z+.045*d],.011,.012,.009,steel,[],white,6);
     a.drum([x,.021,z+.045*d],.015,.015,.003,brass);
    }
   }
   if(!lod)for(const [y,z] of [[.874,-.233],[.418,.228]])
    a.drum([x,y,z],.031,.031,.059,frame,[0,half,0],enamel,24);
   a.finish();
  }
  // Keep all seven full-length planks independent. Domed bolts above the side
  // supports and tempered edge highlights stay attached to a released board.
  for(let i=0;i<7;i++){
   const back=i>3,j=back?i-4:i;
   const angle=back?-.239:.038-j*.025;
   const y=back?.571+.129*j:.441+Math.abs(j-1)*.003;
   const z=back?-.143-.0315*j:-.132+.112*j;
   const size=back?[1.89,.104,.039]:[1.89,.042,.092],rot=[angle,0,0];
   const a=new Assembly(group,(back?'Back rail ':'Seat plank ')+(j+1),back?3:4,back?260:310,[box([0,y,z],size,rot)],lod);
   a.matrix=pose([0,y,z],rot);
   a.slab([0,0,0],size,tint,wood(i+v*2),.009);
   // Recessed seat edges should stay distinct even with flat sky lighting.
   if(!back)for(let k=0;k<a.p.length;k+=3){
    const dark=a.n[k+1]<.2?.44:a.n[k+1]<.9?.75:1;
    a.c[k]*=dark;a.c[k+1]*=dark;a.c[k+2]*=dark;
   }
   if(lod<2)for(const x of [-.896,.896]){
    if(!lod)a.slab([x,back?0:-.031,back?-.029:0],[.063,back?.040:.023,back?.022:.046],frame,enamel,.004);
    const pos=back?[x,0,.020]:[x,.021,0];
    a.drum(pos,.012,.014,.003,lod?steel:brass,back?[half]:[],white,lod?6:12);
    if(lod)continue;
    const cap=new T.SphereBufferGeometry(.012,12,6);cap.scale(1,.29,1);
    a.add(back?cap.rotateX(half):cap,back?[x,0,.021]:[x,.022,0],steel);
   }
   a.finish();
  }
 }

 // Revolved sheet with a cut lip. A row is [radius,height,half-angle of opening].
 // Back-to-back rows around the rim give the sheet thickness without a solid lid.
 function turned(a,rows,N,color,wrinkle=0,patch=enamel){
  const g=new T.PlaneBufferGeometry(1,1,N,rows.length-1),p=g.attributes.position;
  for(let i=0;i<rows.length;i++){
   const [r,y,hole=0]=rows[rows.length-1-i];
   for(let j=0;j<=N;j++){
    const t=hole+j*(2*PI-2*hole)/N;
    const radius=r+wrinkle*(Math.sin(15*t+y*11)+.5*Math.cos(11*t-y*5)+.42*Math.sin(23*t+y*18));
    const fold=Math.sin(6*t+y*7)+.23*Math.sin(11*t+.4)+.39*Math.sin(3*t-.48);
    const index=i*(N+1)+j,x=radius*Math.sin(t),z=radius*Math.cos(t);
    p.setXYZ(index,x,y+wrinkle*.52*fold,z);
    if(patch===hoodPaint&&!hole)g.attributes.uv.setXY(index,.5+x/.61,.5+z/.61);
   }
  }
  g.computeVertexNormals();
  // Keep two UV endpoints around each closed ring but share their normal.
  // A cap additionally uses planar UVs so reflections cross the meridian.
  const n=g.attributes.normal;
  for(let i=0;i<rows.length;i++){
   if(rows[rows.length-1-i][2])continue;
   const start=i*(N+1),end=start+N;
   const normal=new T.Vector3().fromBufferAttribute(n,start).add(new T.Vector3().fromBufferAttribute(n,end)).normalize();
   for(const k of [start,end])n.setXYZ(k,normal.x,normal.y,normal.z);
  }
  a.add(g,[0,0,0],color,patch);
 }
 function litter(group,lod){
  const cup=new Assembly(group,'Cup',.006,1,[box([-.147,.0375,.337],[.075,.106,.076],[0,-.28,-half])],lod);
  cup.node.userData.litter=true;
  cup.matrix=pose([-.147,.0375,.337],[0,-.28,-1.48]);
  const count=[24,12,7][lod];
  turned(cup,[[.029,-.053],[.042,.048],[.043,.054],[.04,.054],[.039,.049],[.028,-.051]],count,0xfff2dc,.0007);
  cup.drum([0,-.051,0],.029,.029,.002,0xe2d3bb,[],white,count);
  if(lod<2)cup.drum([0,-.013,0],.0375,.033,.029,0xc58e63,[],enamel,count,true);
  cup.finish();
  const slip=new Assembly(group,'Receipt',.001,.1,[box([-.026,.001,.389],[.068,.002,.112],[0,.38,0])],lod);
  slip.node.userData.litter=true;
  const g=new T.PlaneBufferGeometry(.068,.112,3,5),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.max(0,Math.abs(x+y)-.052)**2*5);
  }
  g.computeVertexNormals();
  slip.add(g,[-.026,.001,.389],0xffffff,receipt,[-half,0,.38]);
  slip.finish();
 }
 function bin(group,lod,v){
  const N=[56,24,12][lod],green=[0x3c584b,0x3b514b,0x42594f][v],charcoal=0x414444;
  const a=new Assembly(group,'Fluted drum',16,670,[box([0,.32,0],[.556,.64,.556])],lod);
  turned(a,[[.25,.03],[.282,.059],[.282,.645],[.270,.661],[.258,.653],[.258,.043]],N,green);
  a.drum([0,.038,0],.285,.285,.033,black,[],enamel,N);
  turned(a,[[.285,0],[.313,.003],[.315,.051],[.308,.063],[.284,.072]],N,0xffffff,0,rubbed);
  if(lod<2)for(let i=0;i<36;i++){
   const t=i*PI/18;
   const begin=a.p.length;
   a.slab([Math.sin(t)*.287,.35,Math.cos(t)*.287],[.019,.568,.019],green,[1540+i*5,4,53,716],.004,[0,t,0]);
   if(!lod)for(let j=begin;j<a.p.length;j+=3)if(a.p[j+1]<.0705){
    const worn=.05+.14*Math.abs(Math.sin(i*7+j*31));
    a.c[j]+=worn;a.c[j+1]+=worn*.86;a.c[j+2]+=worn*.69;
   }
  }
  if(!lod)for(let i=0;i<12;i++){
   const t=i*PI/6;
   a.drum([Math.sin(t)*.314,.031,Math.cos(t)*.314],.008,.009,.006,brass,[half,0,-t],white,6);
  }
  a.slab([0,.469,.294],[.181,.187,.009],0x253f36,white,.004);
  a.panel([0,.469,.299],.179,.183,pictogram);
  // Keep the folded bag in the drum if an impact dislodges the hood.
  turned(a,[[.272,.645],[.269,.692],[.251,.70],[.241,.694],[.22,.633],[.203,.428],[.15,.389]],N,0x353939,.006);
  a.drum([0,.388,0],.215,.215,.005,0x151714,[],white,N);
  a.finish();
  const b=new Assembly(group,'Rolled hood',6,175,[
   box([0,.67,0],[.56,.06,.56]),box([0,.78,-.122],[.522,.16,.316]),
   ...sides.map(s=>box([s*.247,.78,.111],[.069,.16,.155])),box([0,.904,0],[.51,.088,.51])],lod);
  turned(b,[[.279,.626],[.308,.63],[.314,.638],[.314,.673],[.308,.683],[.286,.686],[.254,.677],[.252,.657]],N,0xffffff,0,rubbed);
  const wall=lod===2?[[.294,.68,.87],[.294,.864,.87]]:
    [[.295,.679,.75],[.294,.688,.862],[.294,.703,.923],[.294,.727,.947],
     [.294,.813,.947],[.294,.84,.918],[.294,.854,.86],[.294,.861,.746]];
  turned(b,wall,N,0xffffff,0,hoodPaint);
  turned(b,wall.slice().reverse().map(([r,y,h])=>[r-.009,y,h]),N,black);
  for(const s of sides){
   const curve=new T.CatmullRomCurve3(wall.map(([r,y,h])=>new T.Vector3(Math.sin(h)*s*(r-.004),y,Math.cos(h)*(r-.004))));
   b.add(new T.TubeBufferGeometry(curve,[12,8,2][lod],.006,lod?4:6,false),[0,0,0],0x555550,enamel);
  }
  turned(b,[[.003,.846],[.285,.846],[.295,.862],[.291,.883],[.277,.896],[.219,.925],[.145,.949],[.073,.958],[.003,.96]],N,0xffffff,0,hoodPaint);
  if(!lod)for(let i=0;i<12;i++){
   const t=i*PI/6;
   b.drum([Math.sin(t)*.314,.655,Math.cos(t)*.314],.009,.01,.006,steel,[half,0,-t],white,8);
   b.drum([Math.sin(t)*.318,.655,Math.cos(t)*.318],.004,.004,.002,brass,[half,0,-t],white,6);
  }
  b.drum([0,.95,0],.009,.009,.02,charcoal);
  b.finish();
  if(!v)litter(group,lod);
 }

 function news(group,lod,v){
  const blue=[0xffffff,0xe0eeec,0xfff6ee][v],dark=0x2c4354;
  const post=new Assembly(group,'Anchored pedestal',12,760,[
   box([0,.015,0],[.40,.03,.339]),box([0,.28,0],[.16,.514,.175])],lod);
  post.slab([0,.015,0],[.40,.03,.339],blue,marine,.006);
  post.slab([0,.276,0],[.16,.502,.175],blue,[1994,92,-171,930],.012);
  post.slab([0,.512,0],[.207,.042,.217],dark,enamel,.006);
  if(lod<2)for(const x of [-.157,.157])for(const z of [-.134,.134]){
   post.drum([x,.032,z],.019,.019,.005,brass);
   post.drum([x,.041,z],.014,.014,.014,0xb69a76,[],white,6);
   post.drum([x,.049,z],.008,.008,.005,0x69573c);
  }
  if(lod<2){
   post.slab([0,.039,0],[.178,.018,.194],dark,enamel,.003);
   for(const s of sides)for(const x of [-.064,.069]){
    post.slab([x,.064,.088*s],[.004,.042,.002],0x925231,enamel);
    if(!lod)post.slab([x-.002,.091,.088*s],[.002,.073,.001],0x643f2d,enamel);
   }
  }
  post.finish();

  // Folded sheet sides and a recessed sill surround a real display cavity.
  // Open shell collider prevents an ejected stack from spawning inside a solid box.
  const shell=new Assembly(group,'Arched cabinet',11,470,[
   box([0,.55,-.015],[.471,.047,.39]),box([0,1.122,-.005],[.483,.118,.43]),
   box([0,.819,-.203],[.417,.49,.025]),
   ...sides.map(s=>box([.221*s,.819,-.011],[.031,.49,.376]))],lod);
  shell.slab([0,.827,-.205],[.451,.593,.024],blue,marine,.004);
  shell.slab([0,.551,-.015],[.467,.047,.395],blue,marine,.005);
  for(const s of sides){
   const panel=s>0?[2036,34,-185,977]:[1800,79,201,938];
   shell.slab([s*.222,.822,-.015],[.032,.587,.409],blue,panel,.005);
   shell.slab([s*.197,.844,.156],[.021,.531,.052],dark,enamel,.003);
   if(lod<2)for(const y of [.558,1.089]){
    shell.drum([s*.217,y,-.218],.007,.008,.006,brass,[-half],white,8);
    shell.drum([s*.228,y,.196],.005,.006,.008,steel,[half],white,8);
   }
   if(lod<2)for(const y of [.603,1.047])
    shell.drum([s*.207,y,-.218],.006,.007,.007,steel,[-half],white,8);
  }
  const top=new T.Shape();
  top.moveTo(-.244,1.104);top.lineTo(-.244,1.114);
  top.bezierCurveTo(-.109,1.221,.109,1.221,.244,1.114);
  top.lineTo(.244,1.104);top.closePath();
  shell.extrude(top,[0,0,-.005],.44,.005,blue,marine,[],[18,10,5][lod]);
  shell.slab([0,1.091,-.005],[.494,.043,.44],blue,marine,.006);
  for(const s of sides){
   shell.slab([0,1.10,s*.210-.005],[.491,.019,.018],dark,enamel,.004);
   if(lod<2){
    const e=new T.CubicBezierCurve3(new T.Vector3(-.242,1.115,0),new T.Vector3(-.109,1.222,0),
     new T.Vector3(.109,1.222,0),new T.Vector3(.242,1.115,0));
    shell.add(new T.TubeBufferGeometry(e,lod?9:22,.009,6,false),[0,0,s*.216-.001],blue,[1798,960,243,61]);
    if(!lod)for(let i=0;i<28;i++){
     const u=(i+.35+.29*Math.sin(23*i+s))/28;
     const at=e.getPoint(u);at.z=s*.225-.001;
     const size=.001+Math.abs(Math.sin(24*i))* .005;
     shell.slab(at.toArray(),[size,.0018,.0008],i%3?0xa7926e:0xe6dcc5,white,0,[0,0,.68*(.5-u)]);
    }
   }
  }
  shell.finish();
  const papers=new Assembly(group,'Morning edition',1.5,24,[box([0,.618,.025],[.326,.087,.24]),
   box([0,.83,.136],[.311,.35,.017])],lod);
  const count=lod===2?1:12;
  for(let i=0;i<count;i++){
   const h=.084/count;
   papers.slab([.004*Math.sin(i),.575+h*(i+.5),.015+.005*Math.cos(i)],[.32,h*.9,.247],
    [0x918776,0xc7baa8,0xbfb4a1,0xb2a486][i%4],white,.002,[0,.028*Math.sin(i),.009*Math.cos(i)]);
  }
  papers.slab([0,.825,.134],[.308,.355,.017],0xb4a890,white,.003);
  papers.panel([0,.825,.143],.304,.35,print);
  papers.finish();

  const door=new Assembly(group,'Glazed front door',3.5,110,[box([0,.821,.188],[.408,.539,.037])],lod);
  door.node.userData.hinge={point:[.211,.819,.204],axis:[0,1,0]};
  for(const s of sides){
   door.slab([.185*s,.819,.185],[.038,.516,.041],blue,marine,.005);
   door.slab([0,.819+s*.239,.185],[.334,.038,.041],blue,marine,.004);
   if(lod<2){
    door.slab([.209,.819+s*.155,.206],[.046,.051,.004],0x928165,enamel,.001);
    if(!lod)for(const x of [.192,.226])door.drum([x,.819+s*.155,.211],.004,.005,.005,steel,[half],white,6);
    door.slab([.163*s,.819,.179],[.008,.44,.017],black,white,.002);
    door.drum([.211,.819+s*.155,.204],.011,.011,.069,brass);
    for(const end of sides)door.drum([.211,.819+s*.155+end*.027,.204],.012,.012,.012,steel);
   }
  }
  door.drum([-.186,.819,.207],.018,.02,.017,steel,[half]);
  if(!lod){
   door.drum([-.186,.819,.216],.011,.011,.004,brass,[half]);
   door.slab([-.186,.819,.219],[.004,.013,.003],black);
  }
  if(lod<2){
   const pane=new T.Mesh(new T.PlaneBufferGeometry(.342,.45),glass);
   const uv=pane.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(1443+83*uv.getX(i))/2048,1-(684+232*(1-uv.getY(i)))/1024);
   pane.name='Glass';pane.position.set(0,.819,.183);door.node.add(pane);
  }
  door.finish();
 }

 function menu(group,lod,v){
  const pitch=Math.atan(.163/1.015),boardColor=[0xd4d0c7,0xc6bfb2,0xe1d8c7][v];
  const cut=i=>[20,wood(i+v)[1],Math.round(830+i*49),59];
  for(const side of sides){
   const rot=[-side*pitch,0,0],M=pose([0,.004,.186*side],rot);
   const leaf=new Assembly(group,side>0?'Chalk leaf':'Planked rear leaf',4,54,[
    box(point(M,0,.593,0),[.576,.896,.043],rot),
    ...sides.map(s=>box(point(M,.257*s,.074,0),[.061,.148,.043],rot))],lod);
   leaf.matrix.copy(M);leaf.node.userData.hinge={point:[0,1.025,0],axis:[1,0,0]};
   for(const s of sides){
    const x=.257*s;
    leaf.slab([x,.525,0],[.059,1.035,.041],boardColor,cut(s+2),.005,[],true);
    // Rubber tips sit flush on the paving even though the stiles rake.
    leaf.matrix.identity();
    leaf.slab([x,.016,.184*side],[.065,.032,.047],black,white,.004);
    leaf.matrix.copy(M);
    if(lod<2){
     leaf.drum([s*.286,.335,0],.011,.014,.009,brass,[0,0,half],white,8);
     leaf.add(new T.TorusBufferGeometry(.009,.0025,4,10),[s*.294,.335,0],steel,white,[0,half]);
    }
    if(lod<2)for(const y of [.176,1.013]){
     leaf.drum([x,y,.0215*side],.008,.008,.003,steel,[half]);
     if(!lod)leaf.slab([x,y,.0235*side],[.002,.011,.001],black,white,0,[0,0,.45]);
    }
   }
   for(const y of [.176,1.012])leaf.slab([0,y,0],[.456,.061,.04],boardColor,cut(y>1?4:3),.004);
   if(side>0){
    leaf.slab([0,.594,0],[.46,.78,.021],0x3b3935,white,.003);
    leaf.panel([0,.594,.011],.456,.778,chalk(v));
   }else{
    const count=lod===2?1:6;
    for(let i=0;i<count;i++)leaf.slab([-.228+.456*(i+.5)/count,.594,0],[.456/count-.001,.778,.019],0xcbc9bf,cut(i),.003,[],true);
    leaf.slab([0,.529,-.015],[.456,.055,.02],boardColor,cut(1),.004);
   }
   if(lod<2)for(const x of [-.19,.19]){
    leaf.slab([x,1.018,.021*side],[.074,.037,.005],0xa09482,[1541,554,220,160],.001);
    for(const dx of [-.023,.023])leaf.drum([x+dx,1.018,.025*side],.005,.006,.004,steel,[half],white,8);
    leaf.slab([x,1.043,0],[.074,.004,.046],brass,white,.001);
   }
   leaf.matrix.identity();
   if(side>0&&lod<2)for(const x of [-.19,.19]){
    for(let j=-1;j<2;j++)leaf.drum([x+j*.024,1.033,0],.009,.009,.023,j?brass:steel,[0,0,half]);
   }
   if(side>0&&lod<2)for(const x of [-.294,.294]){
    const chain=[],links=15;
    for(let i=0;i<=links;i++){
     const t=i/links;
     chain.push(new T.Vector3(x,.335-.039*Math.sin(PI*t),-.133+.266*t));
    }
    if(lod)leaf.add(new T.TubeBufferGeometry(new T.CatmullRomCurve3(chain),8,.003,4,false),[0,0,0],steel);
    else for(let i=0;i<links;i++){
     const start=chain[i],end=chain[i+1],link=new T.TorusBufferGeometry(.0065,.0025,4,10);
     link.scale(1.86,.84,1);link.rotateY(-half);
     link.rotateZ(i%2?.83:-.83);link.rotateX(-Math.atan2(end.y-start.y,end.z-start.z));
     leaf.add(link,start.clone().lerp(end,.5).toArray(),steel);
    }
   }
   leaf.finish();
  }
 }
 // Scale the ground plan of vertical fixtures together with their collider and
 // hinge records. The cup and receipt are independent, full-sized objects.
 function footprint(group,factor){
  for(const part of group.children){
   if(part.userData.litter){
    const shift=[-.012,0,-.046];
    part.children[0].geometry.translate(...shift);
    const b=part.userData.physics.boxes[0];
    b.center=b.center.map((x,k)=>x+shift[k]);
    continue;
   }
   for(const m of part.children){
    m.geometry.scale(factor,1,factor);
    m.position.x*=factor;m.position.z*=factor;
   }
   const resize=xyz=>[xyz[0]*factor,xyz[1],xyz[2]*factor];
   for(const box of part.userData.physics.boxes){
    box.center=resize(box.center);box.size=resize(box.size);
   }
   const hinge=part.userData.hinge;
   if(hinge)hinge.point=resize(hinge.point);
  }
 }
 const models={bench,bin,news,menu};
 function build(id,{lod=0,variant=0}={}){
  if(!Object.prototype.hasOwnProperty.call(models,id))throw new RangeError('Unknown esplanade fixture '+id);
  if(![0,1,2].includes(lod)||!Number.isInteger(variant))throw new RangeError('Invalid detail level or variant');
  const v=(variant%3+3)%3,key=id+'/'+lod+'/'+v;
  if(!cache.has(key)){
   materials();
   const group=new T.Group();
   group.name=items[id].title;
   group.userData={id,lod,variant:v};
   models[id](group,lod,v);
   if(id==='bin'||id==='news')footprint(group,.82);
   cache.set(key,group);
  }
  return cache.get(key).clone();
 }
 return {items,build};
})();
