/* Compact walkups. Read the slab and its doors after buildCityWalkup.
 * Local +Z faces away from the shop. The public route stays in the
 * original door and the existing counter continues to own each sale.
 *
 * Visual references for the awnings, bent seating and painted shutters:
 * https://www.readystatements.com/literary-life-in-north-beach
 * https://www.airbnb.com/rooms/1126402043891487529
 * All signwork, ornament and fittings below are original. */
if(globalThis.CompactCity)globalThis.BayVerandas=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,E=pi/2,F=.15;
 const iron=0x263538,silver=0xaebcb8,bronze=0xa47846,ink=0x17252c,cream=0xffefd3,
  sand=0xe7ccb0,copper=0xb57649,wood=0xc38853,walnut=0x78442b,leaf=0x3e7546;
 // House colours, secondary trim, commercial valance and address enamel.
 const houses={
  arcade:[0xa4633d,0x20574b,0xead59f,0x516b5a],
  diner:[0x9c3b36,0x497a72,0xffead3,0x792e2b],
  grocer:[0x326951,0xe3b364,0xc3d0a7,0x325346],
  records:[0x2c4654,0xac633e,0xe2be81,0x243345],
  coast:[0x346d70,0xdaa544,0xf4e6cd,0x164c58]
 };
 const sites=[],blank=[997,995,12,12],grain=[8,8,489,111],linen=[515,8,490,110];
 const label=i=>[5+i%2*509,137+Math.floor(i/2)*82,500,75];
 const poster=i=>[5+i*169,641,160,184];
 const tile=[8,844,152,158],slats=[169,845,222,157],weave=[401,846,221,154],
  menu=[630,844,188,158],record=[828,844,155,155];
 const {batch,grid,cube,plane,rod,random,up}=ShopGeometry.create({blank,stone:grain});
 const hoop=new T.TorusGeometry(1,.048,4,13),ball=new T.SphereGeometry(1,9,6);
 const pipe=new T.CylinderGeometry(1,1,1,6,1,true);
 const fruit=new T.IcosahedronGeometry(1,0);
 // The city batcher combines indexed parts. Preserve individual corners at
 // the hard edges of a peeled citrus crate or rounded steel cap.
 if(!fruit.index)fruit.setIndex(Array.from({length:fruit.attributes.position.count},(_,i)=>i));
 let palette;
 function common(){
  if(palette)return palette;
  const [c,g]=cvs(1024,1024),rnd=random(864);
  const rect=(col,...q)=>{g.fillStyle=col;g.fillRect(...q);};
  const disc=(col,x,y,r)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill();};
  function text(col,s,x,y,w,font){
   g.textBaseline='middle';g.textAlign='center';g.font=font;g.fillStyle=col;g.fillText(s,x,y,w);
  }
  rect('#fff',0,0,1024,1024);
  for(let i=0;i<1080;i++){
   const y=124*rnd();
   rect(i%3?'#87502930':'#461d131e',437*rnd(),y,65*rnd(),.3+rnd()*.73);
  }
  for(let i=0;i<17;i++)rect(i%2?'#a69e84':'#faf5db',513+i*29.2,0,29.5,124);
  for(let i=0;i<550;i++)rect('#45301413',515+488*rnd(),114*rnd(),rnd()*.65,11);
  for(const [i,[bg,fg,s]] of [
   ['#214938','#f1d6a1','MARINA  •  COFFEE'],
   ['#88322c','#fff1d1','BREAKFAST   $8'],
   ['#295440','#f7ebbf','FRUIT    /    $5'],
   ['#273442','#f9bf77','VINYL    •    $14'],
   ['#1a515a','#fff0c7','SEABRIGHT COURT'],
   ['#234939','#f3db9a','ESPRESSO   •   TERRACE'],
   ['#154c52','#f5e6bc','FITNESS   06 – 22'],
   ['#25364b','#f8daa7','LISTEN   INSIDE'],
   ['#2f624f','#fff1b6','IN   SEASON'],
   ['#8f322e','#fbe5b8','24   HOURS'],
   ['#f4e5c6','#5d392b','HOUSE  COFFEE   $4'],
   ['#283541','#e8dbb6','SALT   &   BRASS']
  ].entries()){
   const [x,y,w,h]=label(i);rect(bg,x-2,y-2,w+4,h+4);
   g.strokeStyle=fg;g.lineWidth=1.4;g.strokeRect(x+5,y+5,w-10,h-10);
   text(fg,s,x+w/2,y+39,w-29,(i===0||i===5||i===10?'bold 43px Georgia':'bold 47px Arial'));
  }
  const colours=['#194550','#ecc49d','#d57950','#fbebc8','#804466','#48847e'];
  for(let j=0;j<6;j++){
   const [x,y,w,h]=poster(j);
   g.save();g.beginPath();g.rect(x-1,y-1,w+2,h+2);g.clip();
   rect(colours[j],x,y,w,h);
   disc(colours[(j+3)%6],x+37+17*j,y+68,56);
   for(let k=0;k<8;k++){
    g.beginPath();g.moveTo(x,y+69+9*k);
    g.bezierCurveTo(x+54,y+17+12*k,x+90,y+148-4*k,x+w,y+52+11*k);
    g.lineWidth=4;g.strokeStyle=colours[(j+k+2)%6];g.stroke();
   }
   rect('#192c31',x,y+143,w,41);
   text('#f8d6ac',['SALT & BRASS','DEEP BLUE','SLOW TIDE','CITRON','MIST','BAY SOUND'][j],
    x+w/2,y+165,w-11,'bold 19px Georgia');g.restore();
  }
  rect('#e5c08c',5,840,157,165);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=8+i*38,y=844+j*39;
   rect('#fce9b9',x,y,36,37);
   disc('#458581',x+18,y+18,16);disc('#eec388',x+18,y+18,10);
   disc('#a75234',x+18,y+18,6);
  }
  for(let i=0;i<16;i++){
   rect('#70776d',167,845+i*10,226,9);rect('#e9e7ce',167,845+i*10,226,6);
   rect('#f9f5dc',167,845+i*10,226,2);
  }
  for(let y=0;y<20;y++)for(let x=0;x<26;x++)
   rect((x+y)%2?'#ac8c65':'#654730',400+x*8.6,844+y*7.9,7.7,6.8);
  rect('#fff7e1',628,842,193,163);
  text('#813a2d','BAY AVENUE',724,866,159,'bold 21px Georgia');
  for(let j=0;j<9;j++)for(const x of [644,734])
   rect('#705741',x,886+11*j,(j%3?63:49),j%3?1.5:3);
  disc('#211e23',905,921,77);
  for(let i=1;i<25;i++){g.beginPath();g.arc(905,921,26+2*i,0,pi*2);g.strokeStyle='#70635e';g.lineWidth=.55;g.stroke();}
  disc('#e69453',905,921,25);disc('#efe5bc',905,921,4);
  const map=ctex(c);
  const make=(name,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({
   name,vertexColors:true,roughness,metalness,...extra});
  palette={wood:make('Enamel, print and oak',.64,0,{map}),metal:make('Painted iron and brass',.39,.48),
   fabric:make('Woven cotton',.88,0,{map,side:T.DoubleSide}),
   leaves:make('Courtyard plants',.71,0,{side:T.DoubleSide})};
  return palette;
 }
 function rect(a,x,y,z,w,h,d,col,uv=blank,angle=null){a.box(col,x,y,z,w,h,d,uv,angle);}
 function graphic(a,x,y,z,w,h,uv,rot,material='wood'){
  a.add(plane,material,0xffffff,x,y,z,w,h,1,uv,rot);
 }
 function beam(a,col,start,end,r,mat='metal'){
  const v=new V(...end).sub(new V(...start)),length=v.length();
  if(length<.00001)return;
  a.add(pipe,mat,col,...start.map((p,i)=>(p+end[i])*.5),r,length,r,blank,
   new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function bar(a,col,start,end,w,d=w){
  const v=new V(...end).sub(new V(...start)),length=v.length();
  a.add(cube,'metal',col,...start.map((p,i)=>(p+end[i])*.5),w,length,d,blank,
   new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function hoopAt(a,x,y,z,w,h,color=bronze,angle=null){
  a.add(hoop,'metal',color,x,y,z,w,h,Math.max(w,h),blank,angle);
 }
 function solid(f,x,z,w,d,lo,hi,options){
  const r=lrect(f.M,x-w/2,x+w/2,-z-d/2,-z+d/2);
  f.B.bld.push({...r,y0:lo,h:hi,...options});return r;
 }
 function center(f,x,z=0){return lpt(f.M,x,-z);}
 function occupied(f,x,z,w,d){
  if(Math.abs(x)+w/2>f.half-.15||z+d/2>f.depth)return true;
  if(f.doors.some(u=>Math.abs(u-x)<w*.5+1.27))return true;
  if(f.kind==='arcade'&&f.side==='S'&&x-w*.5<3.5&&x+w*.5> -4.63)return true;
  const p=center(f,x,z),sideways=f.side==='E'||f.side==='W';
  for(const [px,pz] of f.trees)
   if(Math.abs(px-p.x)<(sideways?d:w)*.5+.79&&Math.abs(pz-p.z)<(sideways?w:d)*.5+.79)return true;
  return f.seats.some(row=>Math.abs(row.x-x)<(row.w+w)*.5+.21&&Math.abs(row.z-z)<(row.d+d)*.5+.21);
 }
 function claim(f,x,z,w,d){
  if(occupied(f,x,z,w,d))return false;
  f.seats.push({x,z,w,d});return true;
 }
 // Match the existing construction pitches. Upper glazing stays in place
 // behind planted rails. No false entries into a private apartment.
 function courses(f,level){
  const coast=f.kind==='coast',arc=f.kind==='arcade',half=f.half;
  const count=Math.max(4,Math.round(half*2/(coast?3.3:level?(arc?4.8:3.5):5.85)));
  const pitch=half*2/count,rows=[];
  if(coast&&!level&&f.side==='S'){
   for(const [start,end] of [[-half,-9.86],[-8.14,7.14],[8.86,half]]){
    const n=Math.round((end-start)/3.3),w=(end-start)/n;
    for(let i=0;i<n;i++)rows.push({x:start+(i+.5)*w,win:w*.5-.22,pitch:w});
   }
  }else{
   const win=coast?pitch*.5-.22:level?(arc?.742:pitch*.342):f.publicSide?pitch*.436:pitch*.267;
   for(let i=0;i<count;i++)rows.push({x:-half+(i+.5)*pitch,win,pitch});
  }
  return rows;
 }
 // Instancing keeps all of a face's planters on one draw. Curve the long
 // leaves along their stems and fold the edges asymmetrically.
 let spray;
 function foliage(f,x,y,z,size){
  if(!spray){
   const root=new T.Group(),p=batch(root,common(),'Bay laurel',1),rnd=random(295);
   for(let i=0;i<16;i++){
    const a=i*2.399,h=.29+.57*rnd(),radius=.28+.41*rnd(),twist=rnd()-.5;
    const g=grid(2,4,(u,v)=>{
     const t=u*2-1,w=t*.137*Math.sin(pi*v)**.66,along=v*radius,turn=a+twist*v;
     return [along*Math.sin(turn)+w*Math.cos(turn),h*v-.59*v**3*(i%5)*.25+.35*Math.abs(w)+twist*w,
      along*Math.cos(turn)-w*Math.sin(turn)];
    });
    p.add(g,'leaves',[0x587d44,0x315f48,0x7b9847,0x458152,0x9da44a][i%5],0,0,0);
   }
   spray=p.finish().children[0].geometry;
  }
  const q=new T.Quaternion().setFromAxisAngle(up,f.rand()*2*pi);
  f.greenery.push(new T.Matrix4().compose(new V(x,y,z),q,new V(size,size*(.92+.27*f.rand()),size)));
 }
 function pot(f,x,y,z,r){
  const a=f.street;
  a.turn('wood',f.kind==='records'?iron:f.kind==='coast'?cream:0xb76442,x,y,z,
   [[0,0],[.74,0],[.81,.21],[.96,1.61],[1.03,1.64],[1.03,1.82],[.93,1.82],[.91,1.68],[0,1.68]]
    .map(q=>q.map(k=>k*r)),18);
  a.add(rod,'wood',0x3c3423,x,y+1.704*r,z,.923*r,.052*r,.923*r);
  foliage(f,x,y+1.72*r,z,r*2.84);
  solid(f,x,z,2*r,2*r,y,y+1.81*r,{radius:r});
 }
 function windowBox(f,u,y,z,w){
  const a=f.outer,c=f.paint;
  rect(a,u,y+.103,z,w,.202,.255,c[1]);
  a.metal(bronze,u,y+.198,z,w+.047,.038,.302);
  rect(a,u,y+.217,z,w-.027,.009,.239,0x423628);
  for(const s of [-1,1]){
   a.metal(iron,u+.355*w*s,y+.084,z,.036,.206,.289);
   a.metal(iron,u+.355*w*s,y-.025,z-.032,.055,.05,.357);
  }
  for(const sign of [-1,1])foliage(f,u+sign*w*.214,y+.213,z,.494+f.rand()*.177);
 }
 function rail(f,x,y,w,depth,original=false){
  const {outer:a,near:b,paint:c,kind}=f;
  const modern=kind==='diner'||kind==='coast',hr=original?.95:1.045;
  const color=original?cream:modern?silver:kind==='records'?ink:iron;
  const z=depth-.066;
  if(!original){
   const slab=solid(f,x,depth/2,w,depth,y-.164,y,{walkIgnore:true});
   STREET.steps.push({...slab,y,elevated:true,soffit:y-.164});
   rect(a,x,y-.083,depth/2,w,.166,depth,kind==='records'?0x637078:cream);
   a.metal(c[0],x,y-.097,depth,w+.032,.082,.062);
   // Two triangular brackets return the deck to the masonry.
   for(const sign of [-1,1]){
    const u=x+sign*(w/2-.163);
    if(y<5&&f.publicSide)continue;
    a.metal(c[1],u,y-.378,.057,.113,.744,.113);
    bar(a,c[1],[u,y-.684,.118],[u,y-.188,depth*.827],.104);
    b.metal(bronze,u,y-.577,.136,.139,.049,.065);
   }
   a.metal(color,x,y+hr,z,w,.066,.068);
  }
  a.metal(color,x,y+.141,z,w,.047,.052);
  solid(f,x,z,w,.073,y,y+hr+.045);
  // Return the guard into the wall on both ends of each balcony.
  for(const sign of [-1,1]){
   const u=x+sign*(w/2-.044);
   a.metal(color,u,y+hr/2,z,.072,hr,.072);
   a.metal(color,u,y+hr,z/2,.068,.064,z);
   for(let k=1;k<5;k++)b.metal(color,u,y+k*hr*.2,z/2,.023,.032,z);
   solid(f,u,z/2,.07,z,y,y+hr+.031);
  }
  const count=Math.ceil(w/(modern?1.33:1.13));
  for(let j=1;j<count;j++)a.metal(color,x-w/2+w*j/count,y+hr/2,z,.045,hr,.053);
  if(modern){
   for(let j=1;j<5;j++)a.metal(color,x,y+.134+j*(hr-.134)/5,z,w,.027,.034);
   b.metal(c[1],x,y+hr+.031,z,w,.017,.076);
  }else{
   const n=5*count;
   for(let j=1;j<n;j++)if(j%5)b.metal(color,x-w/2+w*j/n,y+(hr+.136)/2,z,.019,hr-.136,.026);
   a.metal(color,x,y+.79,z,w,.029,.042);
   for(let j=0;j<count;j++){
    const u=x-w/2+(j+.5)*w/count;
    if(kind==='records'){
     for(const sign of [-1,1])bar(b,bronze,[u-.42*w/count,y+.445,z+.019],[u,y+.447+sign*.31,z+.019],.021);
     for(const sign of [-1,1])bar(b,bronze,[u+.42*w/count,y+.445,z+.019],[u,y+.447+sign*.31,z+.019],.021);
    }else{
     for(const s of [-1,1])hoopAt(b,u+s*.102,y+.477,z+.022,.119,.167,color);
     b.add(ball,'metal',bronze,u,y+.493,z+.042,.039,.053,.034);
    }
   }
  }
 }
 function outlook(f,rows,level){
  const {outer:a,near:b,paint:c,kind,front,half}=f;
  const y=.17+level*4.08,sill=y+(kind==='coast'?.86:.79),head=y+(kind==='coast'?3.33:3.4);
  const coast=kind==='coast',arc=kind==='arcade',diner=kind==='diner';
  if(coast&&front){
   rail(f,0,y+.018,34.8,1.078,true);
   for(const u of [-13.23,-2.84,7.87,13.26])windowBox(f,u,y+.819,1.187,1.38);
  }
  if(arc&&front){
   for(const [l,r] of [[-15.69,-4.44],[4.03,15.69]]){
    rail(f,(l+r)/2,y,r-l,3.69);
    for(const u of [l+1.12,r-1.12])windowBox(f,u,y+.796,3.736,1.23);
   }
  }
  // All four elevations have an occupied belt, corner returns and a
  // recessed shadow course below the plaster apron.
  a.metal(c[0],0,y-.181,.161,half*2,.066,.295);
  if(diner||coast)rect(a,0,y+.094,.084,half*2,.129,.138,c[1]);

  for(const [i,r] of rows.entries()){
   const {x,win,pitch}=r;
   const phase=i+level+f.index;
   if(!coast){
    rect(a,x,head+.114,.079,win*2+.34,.129,.135,phase%3?cream:sand);
    rect(b,x,head+.19,.136,win*2+.411,.033,.139,cream);
   }
   const shutter=arc||kind==='grocer'&&phase%3===1;
   if(shutter){
    const w=Math.min(.486,(pitch/2-win)-.176);
    if(w>.15)for(const side of [-1,1]){
     const u=x+side*(win+w/2+.124),h=head-sill-.067;
     rect(a,u,(sill+head)/2,.105,w,h,.091,c[0],slats);
     for(const k of [-1,0,1])b.metal(c[1],u,(sill+head)/2+k*(h/2-.071),.159,w,.074,.029);
    }
   }
   if((coast||arc)&&front)continue;
   if(diner){
    // Painted horizontal speed lines wrap the outside corner, with a
    // steel nose above the windows but no obstruction of the glass.
    if(i===0)for(const n of [0,1])
     a.metal(n?cream:c[0],0,head+.195+n*.091,.117,2*half+.18,.048,.217);
   }
   if(coast){
    // Tall facing fins shade east and west without covering the bays.
    if(i>0&&i%2===0){
     rect(a,x-pitch/2,y+1.97,.334,.14,3.836,.618,cream);
     a.metal(c[0],x-pitch/2,y+1.97,.648,.085,3.69,.081);
    }
    a.metal(c[1],x,head+.028,.228,2*win+.246,.091,.469);
   }
   const cadence=f.publicSide?3:4;
   const projecting=i>0&&i<rows.length-1&&(i+f.index+(level>2?1:0))%cadence===1;
   // Keep any projecting sign's masonry bay clear.
   if(projecting&&(!f.blade||Math.abs(x-f.blade)>2.04)){
    const width=2*win+.34,depth=coast?1.18:arc?.947:1.09;
    rail(f,x,y,width,depth);
    if(phase%2===0)windowBox(f,x+.117,y+.814,depth+.044,1.104);
   }else if((phase%3===0||!f.publicSide&&phase%3===2)&&(!f.blade||Math.abs(x-f.blade)>1.68)){
    windowBox(f,x,sill-.157,.243,Math.min(1.5,1.76*win));
   }
  }
 }
 function arcade(f){
  const {outer:a,near:b}=f;
  for(const group of [[-15.48,-9.314,-4.612],[4.21,9.23,15.51]]){
   for(const u of group){
    const z=3.48;
    rect(a,u,1.95,z,.386,3.6,.421,cream);
    rect(a,u,.351,z,.518,.402,.522,sand);
    rect(a,u,3.738,z,.536,.622,.538,cream);
    for(const h of [.62,2.892,3.514])a.metal(0xb58357,u,h,z,.461,.069,.464);
    solid(f,u,z,.521,.526,F,4.11);
    for(const side of [-1,1])rect(b,u+.111*side,1.751,z+.221,.023,2.19,.03,0xcbb796);
   }
   for(let j=1;j<group.length;j++){
    const l=group[j-1],r=group[j],width=r-l;
    // A shallow true arch with plaster soffit, keystone and returning
    // edge. The front columns carry a continuous upper planted gallery.
    const point=(u,v,z)=>[l+u*width,2.718+1.134*Math.sqrt(Math.max(0,1-(2*u-1)**2))+v,z];
    for(const side of [-1,1]){
     const g=grid(24,1,(u,v)=>{
      const p=point(u,0,3.48+side*.184);p[1]+=v*(4.108-p[1]);return p;
     });
     a.add(g,'fabric',cream,0,0,0);
    }
    a.add(grid(24,1,(u,v)=>point(u,0,3.296+v*.368)),'fabric',sand,0,0,0);
    for(let k=0;k<22;k++)bar(b,0xb68862,point(k/22,.032,3.68),point((k+1)/22,.032,3.68),.046);
    rect(a,(l+r)*.5,3.879,3.682,.26,.381,.123,0xeec18e);
    solid(f,(l+r)*.5,3.48,width,.376,3.805,4.11);
   }
  }
 }
 function hood(f,x,w,reach,h=3.026){
  const {street:a,trim:b,paint:c}=f;
  const edge=h-.317,front=reach-.025;
  const cloth=grid(16,5,(u,v)=>[x+(u-.5)*w,h-.317*v-.027*Math.sin(v*pi),.087+v*(front-.087)]);
  a.add(cloth,'fabric',c[2],0,0,0,1,1,1,linen);
  const hem=grid(48,1,(u,v)=>[x+(u-.5)*w,edge-.021-v*(.116+.063*Math.abs(Math.sin(pi*u*12))),front]);
  a.add(hem,'fabric',c[2],0,0,0,1,1,1,linen);
  a.metal(c[0],x,h,.097,w+.066,.104,.19);
  a.metal(c[1],x,edge,front,w+.043,.066,.062);
  for(const sign of [-1,1]){
   const u=x+sign*(w/2-.064);
   bar(b,iron,[u,h,.089],[u,edge,front],.042);
   bar(b,iron,[u,2.213,.095],[u,edge,front],.034);
   b.line(bronze,[u-.048,edge-.016,front],[u+.048,edge-.016,front],.023);
  }
  const slope=Math.atan2(.317,front-.087),z=(front+.087)*.5;
  const p=center(f,x,z);p.y=h-.1585;
  const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),slope).premultiply(f.group.quaternion);
  solid(f,x,z,w,front-.087,edge-.029,h+.029,{walkIgnore:true,normal:up.clone().applyQuaternion(q),
   obb:{p,q,w,h:.045,d:Math.hypot(front-.087,.317)}});
 }
 function lantern(f,x,y){
  const {street:a,trim:b,paint:c}=f;
  a.metal(iron,x,y,.088,.167,.277,.139);
  beam(b,bronze,[x,y+.084,.137],[x,y+.167,.369],.019);
  beam(b,bronze,[x,y+.167,.369],[x,y+.071,.41],.016);
  a.turn('metal',c[0],x,y-.041,.41,[[0,0],[.148,0],[.132,.041],[.047,.119],[0,.119]],12);
  a.add(ball,'glow',0xffe4b4,x,y-.109,.41,.083,.115,.083);
  b.metal(bronze,x,y-.211,.41,.082,.015,.082);
  for(const s of [-1,1])b.line(bronze,[x+.079*s,y-.043,.41],[x+.062*s,y-.211,.41],.005);
 }
 // Mount a real projecting shop sign in a masonry bay, clear of the
 // existing lettering, weather canopy and moving glass door.
 function blade(f){
  const {outer:a,near:b,paint:c,kind}=f,u=f.blade;
  if(u===undefined)return;
  const diner=kind==='diner',vinyl=kind==='records';
  const z=1.004,y=diner?6.587:5.48;
  const tall=diner?3.98:1.42;
  rect(a,u,y,.105,.186,tall+.24,.19,c[1]);
  for(const s of [-1,1]){
   const h=y+s*(tall/2-.177);
   a.metal(iron,u,h,z*.55,.082,.092,z);
   a.metal(bronze,u,h,.221,.144,.134,.088);
   bar(b,c[1],[u,h,.67],[u,h-.324*s,.221],.044);
  }
  if(vinyl){
   a.add(rod,'wood',ink,u,y,z,.788,.115,.788,blank,[0,0,E]);
   for(const side of [-1,1]){
    const disc=new T.CircleGeometry(.762,40);
    a.add(disc,'wood',0xffffff,u+side*.059,y,z,1,1,1,record,[0,side*E,0]);
    hoopAt(b,u+side*.061,y,z,.764,.764,c[2],[0,E,0]);
   }
   solid(f,u,z,.155,1.58,y-.79,y+.79);
   return;
  }
  rect(a,u,y,z,.184,tall,1.162,c[0]);
  for(const s of [-1,1]){
   a.metal(silver,u,y+s*(tall/2-.055),z,.228,.073,1.182);
   a.metal(bronze,u,y,z+s*.552,.207,tall,.053);
  }
  solid(f,u,z,.23,1.18,y-tall/2,y+tall/2);
  if(!diner){
   for(const s of [-1,1]){
    graphic(a,u+.094*s,y+.142,z,1.063,.25,label(4),[0,s*E,0],'glow');
    graphic(a,u+.094*s,y-.184,z,1.063,.185,label(6),[0,s*E,0],'glow');
    for(const dy of [-.485,.485])a.metal(cream,u+.102*s,y+dy,z,.037,.066,.943);
   }
   return;
  }
  const letters=[
   [[0,0],[0,1],[.65,1],[1,.76],[1,.24],[.65,0],[0,0]],
   [[.5,0],[.5,1]],[[0,1],[0,0],[1,1],[1,0]],
   [[1,0],[0,0],[0,.5],[.81,.5],[0,.5],[0,1],[1,1]],
   [[0,1],[0,0],[.75,0],[1,.12],[1,.39],[.75,.5],[0,.5],[.41,.5],[1,1]]
  ];
  for(const s of [-1,1]){
   for(const [i,strokes] of letters.entries()){
    const at=([px,py])=>[u+s*.127,y+1.715-i*.661-py*.531,z-s*(px-.5)*.497];
    for(let k=1;k<strokes.length;k++)beam(a,0xffe3a8,at(strokes[k-1]),at(strokes[k]),.025,'glow');
   }
   graphic(a,u+.094*s,y-1.625,z,1.012,.259,label(9),[0,s*E,0],'glow');
  }
 }
 function fascia(f){
  const {outer:a,street:b,near:n,paint:c,kind,front,flank,half}=f;
  const coast=kind==='coast',rows=courses(f,0),diner=kind==='diner';
  const top=.17+4.08*f.floors;
  for(const sign of [-1,1]){
   const u=sign*(half-.164);
   rect(a,u,top*.5,.095,.246,top,.161,c[1]);
   rect(a,u,1.065,.183,.316,1.831,.086,c[0]);
   if(sign===1||f.publicSide){
    const z=.228;
    beam(a,kind==='grocer'?copper:iron,[u,.36,z],[u,top+.049,z],.046);
    for(let i=0;i<=f.floors;i++)b.metal(silver,u,.293+4.08*i,z,.114,.064,.107);
    b.metal(iron,u,.27,z,.167,.216,.177);
   }
  }
  if(kind!=='arcade'){
   rect(a,0,top+.531,.14,2*half+.384,.156,.371,c[1]);
   rect(a,0,top+.884,.152,2*half+.423,.135,.407,cream);
   for(let i=1;i<rows.length*2;i++)
    rect(n,-half+i*half/rows.length,top+.719,.233,.174,.211,.145,c[1]);
  }
  if(!f.publicSide||coast){
   for(const [i,row] of rows.entries()){
    if(front&&coast&&f.doors.some(v=>Math.abs(v-row.x)<2.6))continue;
    rect(b,row.x,.433,.078,row.win*2-.03,.384,.119,c[0],i%3===0?tile:blank);
    if(!coast||!front)rect(a,row.x,3.594,.136,2*row.win+.117,.112,.286,c[1]);
   }
   if(!front){
    for(let i=0;i<rows.length;i+=3){
     const u=rows[i].x;
     if(!f.blade||Math.abs(u-f.blade)>1.45)hood(f,u,2*rows[i].win+.13,.847);
    }
   }
  }else{
   for(const row of rows){
    const doorway=f.doors.some(u=>Math.abs(u-row.x)<.21);
    if(!doorway){
     rect(b,row.x,.357,.066,2*row.win,.38,.098,c[1],kind==='arcade'||kind==='grocer'?tile:blank);
     b.metal(iron,row.x,.186,.125,2*row.win,.075,.094);
    }
    if(row.x-row.pitch/2> -half+.02){
     const u=row.x-row.pitch/2;
     rect(a,u,1.596,.087,.318,2.886,.165,c[0]);
     b.metal(c[1],u,1.533,.187,.068,2.176,.042);
     b.metal(cream,u,.342,.136,.416,.351,.198);
    }
   }
  }
  // Keep the through-width of every entrance, and the moving leaf, clear.
  for(const [i,x] of f.doors.entries()){
   if(!coast||!globalThis.SeabrightHall){
    for(const side of [-1,1]){
     const u=x+side*.972;
     b.metal(c[1],u,1.433,.09,.087,2.526,.123);
     b.metal(bronze,u,.372,.102,.114,.412,.162);
     lantern(f,x+1.29*side,2.202);
    }
   }
   if(kind==='diner'||kind==='records'){
    const depth=front?1.527:1.052;
    rect(a,x,2.959,depth/2,3.96,.21,depth,c[0]);
    for(const dy of [-.076,.076])a.metal(silver,x,2.952+dy,depth,4.015,.036,.053);
    for(const sign of [-1,1])beam(n,bronze,[x+1.712*sign,3.066,depth-.03],[x+1.712*sign,3.661,.416],.017);
    solid(f,x,depth/2,3.96,depth,2.853,3.072);
    b.add(cube,'glow',cream,x,2.848,depth*.56,2.14,.022,.104);
   }
   if(kind==='grocer'&&front&&i===0)hood(f,x,4.163,1.38);
   if(front&&i===0&&kind==='arcade')hood(f,x,3.835,1.216);
  }
  if(flank&&coast){
   graphic(a,0,3.686,.338,7.18,.719,label(6));
   rect(a,0,3.686,.208,7.34,.816,.254,c[0]);
  }
  if(!f.publicSide)for(const i of [1,rows.length-2])lantern(f,rows[i].x-rows[i].pitch/2,2.132);
 }
 function lowBench(f,x,z=1.023,w=2.111){
  if(!claim(f,x,z,w,.73))return;
  const {street:a,trim:b,paint:c}=f;
  for(const side of [-1,1]){
   const u=x+side*w*.372;
   a.metal(iron,u,.173,z,.145,.045,.625);
   a.metal(iron,u,.375,z,.083,.425,.492);
   bar(b,iron,[u,.549,z-.212],[u,1.017,z-.317],.058);
  }
  for(let j=0;j<5;j++)rect(a,x,.609,z+(j-2)*.117,w,.064,.109,wood,grain);
  for(let j=0;j<3;j++)rect(a,x,.764+.132*j,z-.224-.029*j,w,.117,.049,c[0],grain,[-.216,0,0]);
  solid(f,x,z,w,.64,F,1.09);
 }
 function cup(a,x,y,z){
  a.turn('wood',cream,x,y,z,[[0,0],[.06,.003],[.074,.014],[.064,.017],
   [.042,.013],[.027,.012],[.041,.084],[.038,.084],[.034,.062],[0,.062]],16);
  a.add(rod,'wood',0x572f1b,x,y+.074,z,.036,.004,.036);
  a.add(rod,'wood',0xb8844b,x,y+.077,z,.032,.003,.032);
  a.add(new T.TorusGeometry(.02,.004,6,13),'wood',cream,x+.043,y+.054,z);
  beam(a,silver,[x-.04,y+.011,z+.028],[x-.081,y+.018,z-.07],.002);
 }
 function patioChair(f,x,z,s){
  const {street:a,trim:b}=f;
  // Bentwood hoop, two bent back slats and a woven pad on a braced seat.
  a.add(rod,'wood',walnut,x,.589,z,.244,.054,.244);
  b.add(new T.CircleGeometry(.223,18),'fabric',cream,x,.617,z,1,1,1,weave,[-E,0,0]);
  for(const side of [-1,1])for(const v of [-1,1]){
   beam(a,wood,[x+side*.202,F,z+v*.192],[x+side*.135,.58,z+v*.145],.023,'wood');
   if(side===s)beam(a,wood,[x+s*.136,.582,z+v*.144],[x+s*.248,1.059,z+v*.209],.022,'wood');
  }
  for(let k=1;k<=8;k++){
   const point=(j,y)=>[x+s*(.243+.063*Math.sin(j*pi/8)),y,z+.212*(j/4-1)];
   for(const y of [.939,1.047])beam(b,wood,point(k-1,y),point(k,y),.019,'wood');
  }
  for(const v of [-1,1])bar(a,wood,[x+s*.154,.612,z],[x+s*.289,.965,z+v*.082],.034,.027);
  hoopAt(b,x,.386,z,.211,.211,bronze,[E,0,0]);
  solid(f,x,z,.59,.507,F,1.068);
 }
 function table(f,x,z,umbrella=false){
  if(!claim(f,x,z,2.336,1.167))return;
  const {street:a,trim:b,paint:c}=f;
  for(const side of [-1,1])patioChair(f,x+.785*side,z+.053*side,side);
  a.turn('metal',iron,x,F,z,[[0,0],[.305,0],[.283,.052],[.117,.078],[.057,.136],
   [.036,.197],[.036,.586],[.096,.661],[.214,.703]],14);
  a.add(rod,'wood',cream,x,.883,z,.474,.066,.474);
  b.add(new T.CircleGeometry(.444,22),'wood',0xffffff,x,.917,z,1,1,1,tile,[-E,0,0]);
  hoopAt(b,x,.896,z,.468,.468,bronze,[E,0,0]);
  solid(f,x,z,.942,.942,F,.923,{radius:.472});
  cup(b,x-.195,.92,z+.12);cup(b,x+.207,.92,z-.13);
  rect(b,x+.117,.925,z+.204,.198,.011,.151,cream,blank,[0,-.22,0]);
  graphic(b,x+.117,.931,z+.204,.193,.148,menu,[-E,-.22,0]);
  if(!umbrella){
   b.turn('metal',copper,x,.917,z,[[0,0],[.051,0],[.057,.095],[.026,.135],[.026,.157]],12);
   foliage(f,x,1.065,z,.224);return;
  }
  a.line(wood,[x,.911,z],[x,3.037,z],.029,'wood');
  for(let j=0;j<8;j++){
   const at=(u,v)=>{
    const phi=(j+u)*pi/4,r=v*1.308;
    return [x+r*Math.cos(phi),2.987-v*.468-.052*Math.sin(pi*u)*v,z+r*Math.sin(phi)];
   };
   a.add(grid(3,2,at),'fabric',j%2?cream:c[0],0,0,0);
   beam(b,walnut,[x,2.867,z],at(0,1),.012);
   beam(b,walnut,[x,2.302,z],at(0,.526),.012);
  }
  a.add(ball,'metal',bronze,x,3.013,z,.052,.076,.052);
  solid(f,x,z,.058,.058,.91,3.021,{radius:.029});
  weatherCeilings.push({...lrect(f.M,x-1.276,x+1.276,-z-1.276,-z+1.276),h:2.624,radius:1.287});
 }
 function ledge(f,x,w){
  if(!claim(f,x,.834,w,1.428))return;
  const {street:a,trim:b}=f;
  rect(a,x,1.152,.428,w,.074,.641,0xeee2c5);
  a.metal(silver,x,1.149,.75,w,.062,.034);
  for(let i=0;i<3;i++){
   const u=x+(i-1)*1.018,z=1.231;
   bar(a,iron,[u,.662,.116],[u,1.12,.629],.053);
   a.line(silver,[u,F,z],[u,.817,z],.056);
   a.add(rod,'metal',silver,u,.177,z,.164,.056,.164);
   a.add(rod,'metal',silver,u,.811,z,.223,.062,.223);
   a.add(rod,'wood',0x91352f,u,.879,z,.221,.089,.221);
   hoopAt(b,u,.913,z,.216,.216,sand,[E,0,0]);
   hoopAt(b,u,.465,z,.196,.196,silver,[E,0,0]);
   for(const s of [-1,1])beam(b,silver,[u,.465,z],[u+.185*s,.465,z],.012);
   solid(f,u,z,.448,.448,F,.931,{radius:.223});
   if(i===1)cup(b,u,1.189,.478);
  }
  solid(f,x,.421,w,.669,.848,1.189);
  for(const [i,col] of [0xb63923,0xe9ad37].entries()){
   const u=x-1.34+i*.076;
   b.turn('wood',col,u,1.189,.28,[[0,0],[.034,0],[.036,.12],[.021,.147],[.009,.168]],11);
   b.line(cream,[u,1.355,.28],[u,1.385,.28],.007,'wood');
  }
 }
 function merch(f,x,vinyl){
  const width=vinyl?1.686:2.32,z=.786;
  if(!claim(f,x,z,width+.067,.955))return;
  const {street:a,trim:b,paint:c}=f;
  const n=vinyl?4:3;
  for(const s of [-1,1]){
   const u=x+s*(width/2-.061);
   rect(a,u,.491,z,.081,.676,.713,c[0]);
   rect(a,x,.318,z+s*.31,width,.091,.044,c[1]);
  }
  rect(a,x,.835,z,width,.085,.823,wood,grain);
  solid(f,x,z,width,.822,F,vinyl?1.293:1.232);
  for(let j=0;j<=n;j++){
   const u=x-width/2+j*width/n;
   rect(a,u,.963,z,.026,.239,.775,wood,grain);
  }
  for(const s of [-1,1])for(const h of [.921,1.024])
   rect(a,x,h,z+s*.38,width+.033,.085,.031,vinyl?c[0]:0xdfad72,grain);
  for(let i=0;i<n;i++){
   const u=x-width/2+(i+.5)*width/n;
   if(vinyl){
    for(let j=0;j<8;j++){
     const v=z+.219-.069*j,h=1.054+.019*j;
     const angle=-.27-.015*j;
     rect(a,u,h,v,.324,.334,.025,[cream,0x435263,c[2]][(i+j)%3],blank,[angle,0,0]);
     if(j===0||j===7)graphic(b,u,h+.002,v+.017,.318,.319,poster((i+j+(f.front?0:3))%6),[angle,0,0]);
    }
   }else{
    const colors=[0xe89923,0x9cb344,0xc63f34],col=colors[i];
    for(let j=0;j<15;j++){
     const px=u+(j%5-2)*.134+.026*f.rand(),pz=z+(Math.floor(j/5)-1)*.222+.031*f.rand();
     const py=1.006+.049*f.rand(),r=.069+f.rand()*.013;
     a.add(ball,'wood',col,px,py,pz,r,r*(i===1?1.18:1),r);
     if(j%3===0){
      beam(b,walnut,[px,py+.056,pz],[px+.01,py+.108,pz],.004);
      b.add(fruit,'leaves',leaf,px+.032,py+.094,pz,.047,.008,.023);
     }
     if(j%5!==0)b.add(fruit,'wood',col,px-.063,py+.081,pz-.081,.071,.074,.079);
    }
   }
  }
  const y=1.024;
  rect(a,x,y,z+.409,.812,.214,.022,cream);
  graphic(a,x,y,z+.421,.79,.167,label(vinyl?3:2));
 }
 function street(f){
  const {front,flank,kind,street:a,trim:b,paint:c,doors}=f;
  if(!front&&!flank){
   // Rear windows remain readable. A sheltered bench or garden fills
   // the quiet run; the service approach continues all the way around.
   if(kind!=='arcade'||f.side!=='W')lowBench(f,1.988,.919,2.44);
   for(const x of [-11.1,9.49])if(claim(f,x,.876,.984,.976))pot(f,x,F,.876,.374);
   return;
  }
  if(kind==='arcade'){
   if(front){
    arcade(f);
    for(const x of [-13.697,-11.066,11.037,13.76])table(f,x,1.746);
    for(const x of [-13.636,-10.917,10.776,13.561]){
     a.box(0x9d4f34,x,.417,3.544,2.324,.526,.594);
     rect(b,x,.686,3.544,2.398,.077,.63,cream);
     for(let i=-2;i<=2;i++)foliage(f,x+.462*i,.733,3.544,.628+.07*Math.cos(i));
     solid(f,x,3.544,2.398,.63,F,.728);
    }
   }else{
    for(const x of [-11.68,-6.34,8.94,12.07])table(f,x,1.25);
    lowBench(f,-2.18,.714);
   }
  }else if(kind==='diner'){
   if(front){
    ledge(f,2.81,3.33);ledge(f,-1.32,3.33);
    hood(f,.642,7.894,1.907);
    lowBench(f,15.68,1.02,2.487);
   }else{
    ledge(f,-6.184,3.39);lowBench(f,2.33,1.015);
    hood(f,-6.184,4.084,1.789);
   }
  }else if(kind==='coast'){
   if(front){
    for(const x of [-15.752,-4.543,-1.149])table(f,x,1.601,true);
    lowBench(f,12.793,.991);lowBench(f,15.561,.991);
   }else{
    for(const x of [-12.7,-5.6,2.81,9.62])lowBench(f,x,.917,2.49);
   }
  }else{
   const music=kind==='records';
   const spots=front?(music?[-6.03,-2.969,2.183,5.125]:[-6.12,-2.82,1.019,4.315]):
    (music?[-11.61,-6.412,5.94]:[-9.93,-5.237,5.7]);
   for(const x of spots)merch(f,x,music);
   if(front){
    hood(f,-4.53,5.69,1.393);
    if(music)hood(f,3.718,5.537,1.41);
    lowBench(f,15.44,1.12);
   }else lowBench(f,12.18,1.061);
  }
  for(const x of [-f.half+1.217,f.half-1.217,...doors.flatMap(x=>[x-1.939,x+1.939])]){
   if(claim(f,x,.78,.916,.972))pot(f,x,F,.78,.312);
  }
 }
 function buildFace(B,r,spec,side,index,m){
  const {matrix:M,width}=lotFace(r,side),inverse=M.clone().invert();
  const group=new T.Group();group.position.setFromMatrixPosition(M);group.quaternion.setFromRotationMatrix(M);
  const kind=spec.kind,front=side===(spec.front||'S'),flank=side===(spec.flank||'E');
  const half=width/2,doors=[],trees=[...TREES,...PALMS];
  group.name=spec.name+' · '+side;
  for(const d of ACCESS.doors){
   if(d.base>.5)continue;
   const p=new V(d.ox,d.base,d.oz).applyMatrix4(inverse);
   if(Math.abs(p.z)<.26&&Math.abs(p.x)<half)doors.push(p.x);
  }
  const gap={W:r.x0-B.x0,E:B.x1-r.x1,S:B.z1-r.z1,N:r.z0-B.z0}[side];
  const f={B,kind,index,front,flank,side,doors,half,M,group,publicSide:front||flank,
   floors:spec.floors,paint:houses[kind],rand:random(5312+B.i*97+B.j*371+index*823),
   seats:[],greenery:[],trees,depth:gap-PAVEMENT_CENTRE-.716,
   outer:batch(group,m,'Parapets and gallery',0),near:batch(group,m,'Balcony ironwork',2),
   street:batch(group,m,'Public frontage',1),trim:batch(group,m,'Pavement details',3)};
  const upper=courses(f,1);
  if(front&&(kind==='diner'||kind==='records'))f.blade=upper[0].x+upper[0].pitch/2;
  if(kind==='coast'&&flank)f.blade=upper[2].x+upper[2].pitch/2;
  for(let i=1;i<spec.floors;i++)outlook(f,courses(f,i),i);
  fascia(f);blade(f);street(f);
  const outer=f.outer.finish(),near=f.near.finish(),shop=f.street.finish(),trim=f.trim.finish();
  if(f.greenery.length){
   const mesh=new T.InstancedMesh(spray,m.leaves,f.greenery.length);
   f.greenery.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
   mesh.name='Laurel and terrace planting';mesh.receiveShadow=true;
   shop.add(mesh);
  }
  for(const section of [near,trim])for(const mesh of section.children)mesh.castShadow=false;
  // Store only the resulting geometry, not the assembly closures and
  // per-bay construction arrays, after the fixed batches are committed.
  return {group,outer,near,shop,trim,half,inverse,side};
 }
 function build(B,spec){
  if(!Object.hasOwn(houses,spec?.kind)||sites.some(s=>s.B===B))return;
  const r=CITY_WORKS.walkups.at(-1);
  if(!r||r.x0<B.x0||r.x1>B.x1||r.z0<B.z0||r.z1>B.z1)return;
  const root=new T.Group(),m={...common()};
  root.name=spec.name+' · Verandas';
  m.glow=new T.MeshStandardMaterial({name:'Local lighting',vertexColors:true,map:m.wood.map,
   roughness:.49,emissive:lin(0xffb468),emissiveIntensity:.05});
  const faces=['S','E','N','W'].map((side,i)=>buildFace(B,r,spec,side,i,m));
  for(const f of faces)root.add(f.group);
  root.visible=false;scene.add(root);root.updateMatrixWorld(true);
  sites.push({B,root,m,faces,x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2});
  return root;
 }
 const local=new V();
 function tick(dt,p){
  if(!p?.pos)return;
  const eye=typeof camera!=='undefined'?camera.position:p.pos;
  const level=QUALITY.level;
  for(const d of sites){
   const toLot=v=>(d.x-v.x)**2+(d.z-v.z)**2;
   const eye2=toLot(eye),person2=toLot(p.pos);
   d.root.visible=Math.min(eye2,person2)<(level===2?124:99)**2;
   if(!d.root.visible)continue;
   d.m.glow.emissiveIntensity=cityPowerAt(d.x,d.z)?.082+1.713*(1-weather.daylight):0;
   for(const f of d.faces){
    // The inner view is useful from the flats, coffee tables and booths.
    // Leave the nearest band on until the camera passes the return.
    local.copy(eye).applyMatrix4(f.inverse);
    const along=Math.max(0,Math.abs(local.x)-f.half);
    const dist=Math.hypot(along,local.z);
    const arrived=person2<34**2&&eye2>45**2;
    const inside=local.z<-1&&local.z>-16&&along<=1;
    f.group.visible=arrived||inside||local.z>=-4;
    if(!f.group.visible)continue;
    f.shop.visible=arrived||dist<(level===2?54:38);
    f.near.visible=arrived||dist<(level===2?38:23);
    f.trim.visible=arrived||dist<(level===2?23:14);
   }
  }
 }
 return {build,tick};
})();
