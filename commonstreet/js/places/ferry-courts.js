/* The two Ferry Street courts in the compact preview. The cottages,
 * sash plans, meters, roofs and entrance paths stay with garden-cottages.
 * X and Y are world metres. Local Z is measured from the court midpoint. */
if(globalThis.CompactCity)globalThis.FerryCourts=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,E=pi/2,F=.161;
 const paper=0xfff2d4,honey=0xc8844b,walnut=0x88512e,brass=0xbb8a49,steel=0xb5c1bf,
  slate=0x34454a,mint=0x4d8072,sea=0x28707b,black=0x243334,clay=0xc16d4a,red=0xb64436;
 const blank=[978,978,12,12],oak=[4,5,492,155],slats=[512,5,505,153];
 const north=[5,176,502,124],south=[518,176,500,124],bricks=[3,318,493,182],
  striped=[519,314,476,192],plaid=[8,522,472,241],linen=[494,522,517,242],cells=[7,779,388,235];
 const note=i=>[416+(i%2)*286,786+Math.floor(i/2)*77,265,64];
 const {batch,rod,grid,plane,cube,random,up}=ShopGeometry.create({blank,stone:oak});
 const circle=new T.CircleGeometry(1,18),sphere=new T.SphereGeometry(1,10,7);
 const pipe=new T.CylinderGeometry(1,1,1,7,1,true);
 const bud=new T.IcosahedronGeometry(1,0);
 if(!bud.index)bud.setIndex(Array.from({length:bud.attributes.position.count},(_,i)=>i));
 const sites=[];
 const places=()=>[
  ['herbs','Ferry gardens · Herb beds',158.15,222.34,-E],
  ['terrace','Ferry gardens · Breakfast tables',161.16,225.99,E],
  ['laundry-line','Ferry gardens · Drying line',157.28,350.23,-E],
  ['wash-bench','Ferry gardens · Wash bench',163.77,354.99,pi]
 ].map(([id,name,x,z,yaw])=>({id:'town-'+id,name,kind:'site',x,z,yaw}));
 let base;
 function materials(){
  if(base)return base;
  const [card,g]=cvs(1024,1024),rand=random(1938);
  const fill=(c,...q)=>{g.fillStyle=c;g.fillRect(...q);};
  const write=(uv,title,c,size)=>{
   const [x,y,w,h]=uv;
   fill(c,x-2,y-2,w+4,h+4);
   g.strokeStyle='#e4c994';g.lineWidth=2;g.strokeRect(x+6,y+6,w-12,h-12);
   g.fillStyle='#fff0cd';g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+size+'px Georgia, serif';g.fillText(title,x+w/2,y+h*.524,w-31);
  };
  fill('#fff',0,0,1024,1024);
  for(let i=0;i<1600;i++){
   const x=rand()*446,y=rand()*160;
   fill(i%3?'#764a3531':'#32160020',x,y,.6+rand()*56,.31+rand()*1.2);
  }
  for(let i=0;i<17;i++){
   fill('#737569',510,2+i*9.3,512,9);
   fill('#c5c4b2',510,2+i*9.3,512,6);
   fill('#fff6e2',510,2+i*9.3,512,2);
  }
  write(north,'NORTH GARDEN','#385644',47);write(south,'SOUTH COURT','#284855',53);
  fill('#eee0bf',0,316,500,190);
  for(let j=0;j<9;j++)for(let i=0;i<10;i++){
   const x=i*54-27*(j%2);
   fill(['#a6634c','#b66c53','#c38361','#b2674a'][Math.floor(rand()*4)],x,317+j*21,52,19);
  }
  for(let i=0;i<18;i++){
   fill(i%2?'#d67a5e':'#fff7e3',518+i*26.66,310,26.9,198);
   for(const j of [0,1])fill('#975b482f',518+i*26.66+j*22,310,1.2,198);
  }
  fill('#f3ebd7',3,518,476,250);fill('#faf0df',490,518,527,249);
  for(let i=0;i<15;i++){
   fill('#38657477',i*31.8+4,522,13.4,240);
   if(i<8)fill('#38657477',5,i*31.8+523,472,13.4);
  }
  for(let k=0;k<1800;k++){
   fill('#66562b17',rand()*1007,524+rand()*233,9*rand(),.6);
   fill('#39251a1b',rand()*474,321+rand()*165,12*rand(),1.1);
  }
  for(const y of [545,551,736,742])fill('#bb7159',490,y,527,3);
  fill('#9bb5c3',4,777,395,242);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   fill(['#1e394d','#243d54','#203e54'][i%3],7+65*i,778+j*59,63,57);
   for(let k=0;k<5;k++)fill('#8fa5bd',7+65*i,783+j*59+k*11,63,.86);
  }
  for(const [i,label] of ['THYME','MINT','CHIVES','SAGE','RINSE','LINE'].entries())
   write(note(i),label,i<4?'#345245':'#264950',36);
  const map=ctex(card);
  const make=(name,roughness,metalness,other={})=>new T.MeshStandardMaterial({
   name,roughness,metalness,vertexColors:true,...other});
  base={wood:make('Stained boards and painted trim',.74,.02,{map}),
   metal:make('Galvanized fittings',.44,.53),
   leaves:make('Cottage planting',.78,0,{side:T.DoubleSide}),
   fabric:make('Dyed linen',.91,0,{side:T.DoubleSide,map})};
  return base;
 }
 function box(a,col,x,y,z,w,h,d,texture=blank,q=null){a.box(col,x,y,z,w,h,d,texture,q);}
 function disk(a,col,x,y,z,r){a.add(circle,'wood',col,x,y,z,r,r,1,blank,[-E,0,0]);}
 function label(a,uv,x,y,z,w,h,angle=0){
  a.add(plane,'wood',0xffffff,x,y,z,w,h,1,uv,[0,angle,0]);
 }
 function beam(a,col,start,end,r,finish='metal'){
  const p=new V(...start),v=new V(...end).sub(p),len=v.length();
  if(len<.00001)return;
  p.addScaledVector(v,.5);
  a.add(pipe,finish,col,p.x,p.y,p.z,r,len,r,blank,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function hoop(a,x,y,z,r,t,col,yaw=E,n=20){
  a.add(new T.TorusGeometry(r,t,6,n),'metal',col,x,y,z,1,1,1,blank,[0,yaw,0]);
 }
 function solid(d,x,z,w,l,h,y0=F,extra={}){
  const r={x0:x-w/2,x1:x+w/2,z0:d.z+z-l/2,z1:d.z+z+l/2,h,y0,...extra};
  d.B.bld.push(r);return r;
 }
 function strut(a,c,start,end,w,h=w){
  const p=new V(...start),v=new V(...end).sub(p),len=v.length();
  p.addScaledVector(v,.5);
  a.add(cube,'wood',c,...p.toArray(),w,len,h,oak,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function canopy(d,x,z,w,l,y,slope,col,texture){
  const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),slope);
  const p=new V(x,y,z+d.z),normal=up.clone().applyQuaternion(q),depth=l/Math.cos(slope);
  box(d.outer,col,x,y,z,w,.075,depth,texture,q);
  solid(d,x,z,w,l,y+Math.abs(l*Math.tan(slope))*.5+.047,y-.047-Math.abs(l*Math.tan(slope))*.5,
   {walkIgnore:true,normal,obb:{p,q,w,h:.075,d:depth}});
 }
 // Plant leaves have their own curved centre line. Instances reuse a
 // sprig, a trailing fuchsia and a small rosemary plant per neighbourhood.
 const stems=[];
 function plant(d,x,y,z,s,kind=0){
  const a=d.plants[kind],turn=new T.Quaternion().setFromAxisAngle(up,d.rand()*pi*2);
  a.push(new T.Matrix4().compose(new V(x,y,z),turn,new V(s,s*(.83+.28*d.rand()),s)));
 }
 function template(i){
  if(stems[i])return stems[i];
  const a=batch(new T.Group(),base,'Garden botanical master',1),rnd=random(1+i*143);
  const colors=i===2?[0x668158,0x78946d,0x52683f]:[0x426038,0x5e823a,0x77984f];
  for(let j=0;j<12;j++){
   const phi=j*2.399,dx=Math.sin(phi),dz=Math.cos(phi);
   const len=.18+rnd()*.226,h=.56-j*.019+.16*rnd(),spread=i===2?.022:.077;
   a.add(grid(2,4,(u,v)=>{
    const blade=(2*u-1)*spread*Math.sin(v*pi)**.71;
    const r=len*v+.042*Math.sin(v*3),height=h*v-(i===1?.542:.25)*v**3;
    return [dx*r-dz*blade,height+Math.abs(blade)*.32,dz*r+dx*blade];
   }),'leaves',colors[j%3],0,0,0);
   if(i===1&&j%3===0){
    const p=[dx*len*.72,h*.72-.225,dz*len*.72];
    a.add(bud,'leaves',j%2?0xd96869:0xf1a379,...p,.039,.044,.034);
   }
  }
  return stems[i]=a.finish().children[0].geometry;
 }
 function plantings(d){
  for(const [i,list] of d.plants.entries()){
   if(!list.length)continue;
   const mesh=new T.InstancedMesh(template(i),d.m.leaves,list.length);
   mesh.name=['Broad leaves','Fuchsia','Rosemary'][i];
   mesh.receiveShadow=true;
   for(const [j,matrix] of list.entries())mesh.setMatrixAt(j,matrix);
   d.green.add(mesh);
  }
 }
 function pot(d,x,y,z,s,kind=0){
  const r=.219*s;
  d.outer.turn('wood',kind===1?0xa8553a:0xbd7b56,x,y,z,[[0,0],[.148,0],[.194,.314],
   [.214,.327],[.213,.374],[.188,.377],[.18,.335],[0,.335]].map(([x,h])=>[x*s,h*s]),12);
  disk(d.near,0x483627,x,y+.35*s,z,.186*s);
  plant(d,x,y+.348*s,z,.796*s,kind);
  if(y<.2)solid(d,x,z,2*r,2*r,y+.37*s,y,{radius:r});
 }
 function streetFace(d){
  const {outer:a,near:b,north:n}=d;
  for(const side of [-1,1]){
   const z=19.585*side;
   for(const end of [-1,1]){
    const x=160+end*1.594;
    const height=n?1.41:1.222;
    box(a,n?0xe9d7ba:paper,x,(height+.68)/2,z,.331,height-.68,.328,n?oak:bricks);
    box(a,paper,x,height+.046,z,.41,.096,.41);
    a.add(rod,'metal',slate,x,height+.123,z,.113,.066,.113);
    a.add(sphere,'glow',0xffe4ae,x,height+.245,z,.111,.14,.111);
    box(a,n?mint:sea,x,height+.39,z,.137,.025,.137);
    solid(d,x,z,.412,.41,height+.415,.68);
    const plaque=x+end*1.17;
    a.metal(brass,plaque,.467,z+.092*side,1.775,.424,.038);
    label(a,n?north:south,plaque,.467,z+.113*side,1.734,.392,side===1?0:pi);
    // Keep the ends that face a gable low enough to see the sill.
    for(let k=0;k<18;k++){
     const u=160+end*(1.81+.96*k);
     if(k%3===0){
      const c=n?0x7d9077:slate;
      box(a,c,u,.902,z,.087,.386,.086);
      box(b,brass,u,1.096,z,.1,.029,.097);
     }
    }
    a.metal(n?mint:slate,160+end*10.493,1.035,z,17.311,.036,.04);
    solid(d,160+end*10.493,z,17.311,.081,1.056,.716);
   }
  }
  // Gaps line up with the two passages between cottages. Leave the
  // western utility pole outside a gate opening and clear of the rail.
  for(const s of [-1,1]){
   const x=160+s*19.608;
   for(const [k,[lo,hi]] of [[-19.46,-8.014],[-5.36,5.18],[8.34,19.46]].entries()){
    const span=hi-lo,z=(lo+hi)*.5;
    const postCount=Math.ceil(span/2.94);
    if(n){
     for(const h of [.409,.816])box(a,0x567563,x,h,z,.088,.091,span);
     const count=Math.round(span/.224);
     for(let i=0;i<count;i++){
      const t=(i+.5)/count,height=.955+.067*Math.cos(t*2*pi*postCount);
      const v=lo+t*span;
      box(a,i%4?paper:0xe6dbbb,x+.042*s,(height+F)/2,v,.047,height-F,.136);
      b.add(new T.CylinderGeometry(.019,.071,.117,4),'wood',paper,x+.042*s,height+.045,v);
     }
    }else{
     box(a,0xe0b298,x,.354,z,.179,.388,span,bricks);
     box(a,paper,x,.576,z,.216,.068,span);
     a.metal(slate,x,1.003,z,.066,.042,span);
     const steps=Math.round(span/.32);
     for(let j=0;j<steps;j++)a.metal(slate,x,.79,lo+(j+.5)*span/steps,.023,.422,.025);
    }
    for(let i=0;i<=postCount;i++){
     const v=lo+span*i/postCount;
     box(a,n?mint:sea,x,.649,v,.166,.977,.172);
     box(a,paper,x,1.16,v,.222,.071,.222);
     if(!n&&i%2===0)box(b,clay,x,1.218,v,.193,.062,.19);
    }
    solid(d,x,z,.225,span+.186,1.218);
    // Hand-planted, broken borders leave the lateral paths unobstructed.
    const border=x-s*.522;
    for(let j=0;j<13;j++){
     const u=(j+.5)/13;
     if((j+k)%5===1)continue;
     plant(d,border,F,lo+span*u,.64+d.rand()*.499,j%4===0?1:0);
    }
   }
  }
 }
 function dressHouses(d){
  const {outer:a,near:b,north:n}=d;
  const colours=n?[0x466a59,0x637970,0x91664d]:[0x446981,0xac624b,0x536979];
  for(const [j,h] of d.houses.entries()){
   const col=j<3?-1:1,k=j%3,cz=h.cz-d.z;
   const back=col<0?h.x0:h.x1,paint=colours[(k+(col>0?1:0))%3];
   // The living-room windows along the street are offset differently
   // on the east and west houses. Flank them in the original face frame.
   for(const u of [-2.65,2.39]){
    const z=cz-col*u,w=u<0?1.15:1.31;
    for(const sign of [-1,1]){
     const v=z+sign*(w/2+.334);
     box(a,paint,back+.106*col,1.676,v,.074,1.289,.478,slats);
     for(const y of [1.083,1.62,2.248])box(b,paint,back+.148*col,y,v,.035,.073,.476);
     for(const t of [-1,1])box(b,black,back+.173*col,1.646+.422*t,v-sign*.151,.018,.039,.157);
    }
    if(k!==1&&u<0||k===1&&u>0){
     const x=back+.222*col;
     box(a,n?walnut:paint,x,.972,z,.296,.196,1.511,oak);
     box(b,brass,x,1.068,z,.308,.043,1.554);
     for(const side of [-1,1]){
      b.metal(slate,x-.077*col,.847,z+.58*side,.357,.047,.042);
      plant(d,x,1.064,z+.326*side,.74,1);
     }
     solid(d,x,z,.312,1.55,1.102,.824);
    }
   }
   if(k!==1){
    const sign=k===0?-1:1,facade=(k===0?h.z0:h.z1)-d.z;
    for(const off of [-1.66,1.61]){
     const x=h.cx+sign*off;
     for(const edge of [-1,1]){
      const u=x+.963*edge;
      box(a,paint,u,1.668,facade+sign*.089,.388,1.285,.073,slats);
      for(const y of [1.145,2.187])b.metal(brass,u,y,facade+sign*.137,.344,.039,.022);
     }
    }
    const y=h.eave+.016,z=facade+sign*.11;
    box(a,paper,h.cx,y,z,h.run*1.93,.138,.092);
    for(let i=-5;i<=5;i++)box(b,paint,h.cx+i*.623,y-.094,z,.117,.065,.113);
   }
   const x=h.cx-col*1.817;
   // Only a few former flues reach the ridge. Newer south-court
   // homes use solar thermal collectors flush to the outer roof pitch.
   if((n&&j%2===1)||(!n&&(j===0||j===2))){
    const z=cz-2.217,top=h.eave+h.rise+.46;
    box(a,0xecc49f,x,(h.eave+top)/2,z,.635,top-h.eave,.46,bricks);
    box(a,paper,x,top,z,.734,.13,.553);
    for(const s of [-1,1]){
     const u=x+.166*s;
     b.turn('wood',0xb36548,u,top+.064,z,[[.135,0],[.101,.19],[.122,.204],[.122,.279],[.093,.28],[.093,.18]],16);
     disk(b,black,u,top+.263,z,.092);
    }
    solid(d,x,z,.716,.546,top+.331,h.eave);
   }else if(!n&&col>0){
    const tilt=-Math.atan2(h.rise,h.run),q=new T.Quaternion().setFromAxisAngle(new V(0,0,1),tilt);
    const normal=up.clone().applyQuaternion(q),p=new V(h.cx+1.934,h.eave+h.rise*(1-1.934/h.run),cz-2.314).addScaledVector(normal,.113);
    const panel=grid(1,1,(u,v)=>[(u-.5)*2.14,.054,(.5-v)*3.064]);
    box(a,slate,p.x,p.y,p.z,2.21,.084,3.139,blank,q);
    a.add(panel,'wood',paper,p.x,p.y,p.z,1,1,1,cells,q);
    for(const s of [-1,1]){
     const rim=new V(s*1.092,.044,0).applyQuaternion(q).add(p);
     b.metal(steel,rim.x,rim.y,rim.z,.035,.053,3.144,q);
     for(const j of [-1,1]){
      const foot=new V(s*.995,-.084,j*1.38).applyQuaternion(q).add(p);
      b.metal(slate,...foot.toArray(),.083,.122,.136,q);
     }
    }
    solid(d,p.x,p.z,2.131,3.138,p.y+.576,p.y-.564,
     {walkIgnore:true,normal,obb:{p:new V(p.x,p.y,p.z+d.z),q,w:2.21,h:.101,d:3.139}});
   }
  }
 }
 function seat(d,x,z,sign){
  const {outer:a,near:b}=d;
  const tone=d.north?mint:sea;
  for(const s of [-1,1]){
   const v=z+.712*s;
   for(const side of [-1,1]){
    const u=x+.202*side;
    box(a,walnut,u,.363,v,.076,.404,.083,oak);
   }
   strut(a,tone,[x+.196*sign,.44,v],[x+.336*sign,1.111,v],.066);
  }
  for(let j=0;j<5;j++)box(a,honey,x+(j-2)*.12,.597,z,.111,.075,1.747,oak);
  for(let i=0;i<3;i++)box(a,tone,x+sign*(.18+.035*i),.761+i*.133,z,.062,.114,1.757,oak,[0,0,-sign*.21]);
  for(let i=0;i<2;i++)box(b,i?paper:0xe9cc98,x,.676,z+(i-.5)*.713,.509,.084,.699,i?plaid:striped);
  solid(d,x,z,.669,1.762,1.127);
 }
 function table(d,x,z){
  const {outer:a,near:b}=d;
  a.turn('metal',slate,x,F,z,[[.33,0],[.285,.077],[.075,.129],[.054,.581],[.191,.717]],12);
  a.add(rod,'wood',paper,x,.906,z,.568,.069,.568);
  a.add(circle,'fabric',paper,x,.942,z,.556,.556,1,plaid,[-E,0,0]);
  solid(d,x,z,1.145,1.145,.943,F,{radius:.568});
  for(const side of [-1,1]){
   const xx=x+.222*side,v=z+.177*side;
   b.turn('wood',side>0?paper:mint,xx,.945,v,[[.035,0],[.051,.096],[.045,.097],[.041,.043],[0,.043]],15);
   disk(b,0x5f3a21,xx,1.029,v,.043);
   hoop(b,xx+.056,1.003,v,.024,.005,paper,0,12);
  }
  b.turn('wood',clay,x,.944,z,[[.049,0],[.064,.116],[.03,.174],[.034,.192],[.024,.188]],14);
  plant(d,x,1.127,z,.254,1);
 }
 function garden(d){
  const {outer:a,near:b}=d,x=156.061,z=-2.538;
  // Four beds with a common copper feed. The valve and branch nozzles
  // use an ordinary timed municipal fixture and its service pressure.
  for(const side of [-1,1]){
   box(a,walnut,x+side*1.126,.398,z,.115,.474,3.346,oak);
   box(a,walnut,x,.398,z+side*1.62,2.204,.474,.112,oak);
   box(a,honey,x+side*1.126,.643,z,.154,.047,3.385,oak);
   box(a,honey,x,.643,z+side*1.62,2.128,.047,.154,oak);
   for(const end of [-1,1]){
    const u=x+side*1.134,v=z+end*1.619;
    b.metal(slate,u,.409,v,.127,.496,.129);
    b.metal(brass,u,.678,v,.134,.024,.136);
   }
   for(const v of [-.91,0,.978])b.line(brass,[x+side*1.186,.433,z+v],[x+side*1.197,.433,z+v],.018);
  }
  solid(d,x,z,2.391,3.391,.68);
  const soil=new T.Mesh(new T.BoxGeometry(2.143,.105,3.137),
   new T.MeshStandardMaterial({color:lin(0x765138),roughness:.95}));
  soil.name='Herb beds · loam';soil.position.set(x,.536,z);d.root.add(soil);
  box(b,walnut,x,.585,z,.051,.105,3.121,oak);box(b,walnut,x,.585,z,2.187,.105,.059,oak);
  const stream=new T.Group();stream.name='Irrigation · water from the main';stream.visible=false;d.root.add(stream);
  const jets=[];
  for(let j=0;j<4;j++){
   const xx=x+(j%2?.531:-.531),zz=z+(j<2?-.796:.796);
   for(let i=0;i<9;i++){
    const u=xx+(i%3-1)*.317+d.rand()*.073,v=zz+(Math.floor(i/3)-1)*.44;
    plant(d,u,.585,v,.388+.241*d.rand(),j===2?2:j%2?0:1);
   }
   const post=zz+.533;
   b.line(walnut,[xx,.54,post],[xx,.973,post],.019,'wood');
   box(b,paper,xx,.951,post+.022,.365,.123,.023);
   label(b,note(j),xx,.951,post+.035,.358,.107);
   a.line(brass,[xx,.498,zz],[xx,1.074,zz],.016);
   b.add(rod,'metal',mint,xx,1.064,zz,.045,.058,.045);
   for(let k=0;k<6;k++)jets.push([xx,1.071,zz,k*pi/3+.412*j]);
  }
  // A small instanced spray. Travel is bounded to the planted trough.
  const water=new T.InstancedMesh(new T.SphereGeometry(1,5,4),
   new T.MeshStandardMaterial({color:lin(0x9ecfe4),transparent:true,opacity:.72,
    roughness:.12,depthWrite:false}),jets.length*7);
  water.frustumCulled=false;water.instanceMatrix.setUsage(T.DynamicDrawUsage);stream.add(water);
  const u=157.365,v=-1.664;
  a.line(brass,[u,.172,v],[u,1.112,v],.036);
  a.line(brass,[u,.427,v],[u-.271,.427,v],.028);
  a.line(brass,[u,1.067,v],[u+.083,1.067,v],.032);
  a.add(rod,'metal',slate,u,.219,v,.091,.116,.091);
  const tap=batch(d.root,d.m,'Garden stopcock',1);
  hoop(tap,0,0,0,.098,.014,red);
  for(let j=0;j<3;j++)tap.line(red,[0,0,0],[0,.097*Math.sin(j*2*pi/3),.097*Math.cos(j*2*pi/3)],.008);
  const handle=tap.finish();handle.position.set(u+.093,1.067,v);
  solid(d,u+.033,v,.231,.222,1.19);
  const fixture={x:u,y:F,z:v+d.z,time:0,stream,flow:.124};
  CITY_WORKS.fixtures.push(fixture);
  worksPanel(158.15,F,v+d.z,()=>fixture.time>0?'CLOSE VALVE':'WATER HERBS',()=>{
   if(fixture.time<=0&&pressureAtFixture(fixture)<.12)return toast('No water pressure',1400);
   fixture.time=fixture.time>0?0:7;
   globalThis.commonstreetAgentEvent?.('garden',{action:fixture.time?'irrigate':'close'});
  },.833);
  const m=new T.Matrix4(),dry=lin(0x765138),damp=lin(0x34291e);
  let wet=0,age=0;
  d.advance=(dt,close)=>{
   const flow=fixture.stream.visible?Math.min(1,pressureAtFixture(fixture)):0;
   wet=clamp(wet+dt*(flow*.197+.05*weather.rain-.002-.004*weather.daylight),0,1);
   if(!close)return;
   soil.material.color.copy(dry).lerp(damp,wet);soil.material.roughness=.95-.29*wet;
   handle.rotation.x+=(Number(fixture.time>0)*pi*.77-handle.rotation.x)*(1-Math.exp(-9*dt));
   if(!flow)return;
   age+=dt;
   let idx=0;
   for(const [x,y,z,angle] of jets){
    const dx=.398*Math.cos(angle)*flow,dz=.491*Math.sin(angle)*flow;
    for(let j=0;j<7;j++){
     const t=(age*2.352+angle*.38+j/7)%1;
     m.makeScale(.0047,.011,.0047);
     m.setPosition(x+dx*t,y+(.171*flow)*t*(1-t)-.478*t*t,z+dz*t);
     water.setMatrixAt(idx++,m);
    }
   }
   water.instanceMatrix.needsUpdate=true;
  };
 }
 function playCorner(d){
  // Faded pavement chalk and a parked three-wheel cycle. Everything
  // lies in the side yard, outside the kitchen step and its approach.
  const {outer:a,near:b}=d,x=156.152,z=8.805;
  box(a,0x9d9e92,x,.171,z,3.399,.021,4.78);
  const track=x+.818;
  for(let j=0;j<7;j++){
   const count=j===2||j===5?2:1;
   for(let i=0;i<count;i++){
    const u=track+(i-(count-1)*.5)*.467,v=z+1.824-j*.572,color=[paper,0xf3bd73,0x9dd8de][j%3];
    for(const s of [-1,1]){
     box(b,color,u,.183,v+s*.235,.44,.002,.012);
     box(b,color,u+s*.221,.183,v,.012,.002,.46);
    }
    for(let k=0;k<=j;k++)disk(b,color,u+(k%3-1)*.082,.185,v-.066+Math.floor(k/3)*.081,.018);
   }
  }
  const bx=x-.624,bz=z+.644;
  function wheel(x,z,r){
   const y=.181+r;
   hoop(a,x,y,z,r-.022,.025,black);
   hoop(b,x,y,z,r-.05,.009,paper);
   b.line(steel,[x-.043,y,z],[x+.043,y,z],.031);
   for(let i=0;i<6;i++){
    const theta=i*pi/6;
    beam(b,steel,[x,y+(r-.054)*Math.cos(theta),z+(r-.054)*Math.sin(theta)],
     [x,y-(r-.054)*Math.cos(theta),z-(r-.054)*Math.sin(theta)],.004);
   }
  }
  for(const s of [-1,1]){
   wheel(bx+.24*s,bz,.147);
   beam(a,red,[bx+.056*s,.395,bz-.636],[bx+.056*s,.821,bz-.565],.017);
   b.line(steel,[bx+.058*s,.397,bz-.64],[bx+s*.146,.397+s*.074,bz-.64],.009);
   b.add(rod,'wood',honey,bx+s*.146,.397+s*.074,bz-.64,.031,.081,.031,blank,[0,0,E]);
  }
  wheel(bx,bz-.636,.217);
  a.line(red,[bx-.235,.327,bz],[bx+.235,.327,bz],.041);
  a.line(red,[bx,.326,bz],[bx,.632,bz-.107],.034);
  a.line(red,[bx,.438,bz-.03],[bx,.681,bz-.56],.04);
  a.add(sphere,'wood',0x76412c,bx,.649,bz-.107,.149,.048,.124);
  a.line(steel,[bx-.227,.845,bz-.555],[bx+.227,.845,bz-.555],.016);
  for(const s of [-1,1])a.line(paper,[bx+.139*s,.845,bz-.555],[bx+.245*s,.845,bz-.555],.022,'wood');
  solid(d,bx,bz-.35,.568,1.018,.876);
  const ball=sphere.clone();ball.scale(.144,.144,.144);
  b.add(ball,'wood',0xd69a41,x-.485,.326,z-1.372);
  for(const tilt of [-.75,.75])b.add(new T.TorusGeometry(.144,.004,4,20),'wood',paper,x-.485,.326,z-1.372,1,1,1,blank,[tilt,0,0]);
  solid(d,x-.485,z-1.372,.29,.29,.469,F,{radius:.145});
 }
 function northCourt(d){
  const {outer:a,near:b}=d;
  garden(d);playCorner(d);
  // Freestanding grape arbor, covered with a pitched striped sail.
  for(const x of [161.711,165.319])for(const z of [.268,3.866]){
   box(a,mint,x,1.294,z,.119,2.26,.118,oak);
   box(b,brass,x,.247,z,.157,.174,.155);
   strut(a,mint,[x,1.966,z],[x+(x<163?1:-1)*.537,2.406,z],.078);
   solid(d,x,z,.16,.16,2.464);
   plant(d,x,.246,z,.512);
  }
  for(const z of [.268,3.866])box(a,walnut,163.515,2.418,z,3.889,.124,.115,oak);
  for(let k=0;k<7;k++){
   const x=161.684+k*.608;
   box(a,honey,x,2.541,2.067,.107,.138,3.96,oak);
   if(k%2===0)plant(d,x,2.544,3.849,.61,1);
  }
  canopy(d,163.515,2.067,3.985,3.974,2.743,.045,paper,striped);
  for(const side of [-1,1])box(b,walnut,163.53,2.651-side*.04,2.067+side*1.792,3.849,.153-side*.08,.091);
  seat(d,164.892,2.13,1);table(d,163.721,2.15);
  pot(d,161.802,F,3.374,1,1);
  seat(d,154.494,-15.627,-1);table(d,155.823,-15.762);
  for(const s of [-1,1])pot(d,154.698,F,-15.621+s*1.167,1.095,2);
  seat(d,165.592,-10.103,1);
  seat(d,165.674,16.243,1);
  for(const z of [-8.794,14.956,17.654])pot(d,165.373,F,z,1.23,1);
  for(let j=0;j<3;j++){
   const x=162.267+j*1.114,z=9.688;
   box(a,honey,x,.438,z,1.02,.549,1.017,oak);
   box(a,walnut,x,.711,z,.961,.074,.938);
   for(const s of [-1,1]){
    plant(d,x+.253*s,.723,z,.753,j);
    b.metal(slate,x,.413,z+.51*s,1.04,.052,.026);
   }
   solid(d,x,z,1.04,1.066,.751);
  }
 }
 // Continuous loop around two pulleys. The garment tops and their pins
 // use the same sag function as the lower carrier. The drive can stop
 // between the two ends, including during a loss of power.
 function dryingLine(d){
  const {outer:a,near:b}=d,x=155.928,z0=-9.164,z1=-1.732,span=z1-z0;
  const y=2.202,r=.172;
  const sag=z=>.056*Math.sin(pi*(z-z0)/span);
  const lower=z=>y-r-sag(z);
  const wheels=[];
  for(const v of [z0,z1]){
   box(a,sea,x-.213,1.29,v,.154,2.26,.171,oak);
   box(a,black,x-.213,.361,v,.266,.409,.261);
   a.metal(steel,x-.213,2.434,v,.183,.056,.205);
   beam(a,steel,[x-.238,y,v],[x+.075,y,v],.027);
   const hoopKit=batch(d.root,d.m,'Six-spoke pulley',1);
   hoop(hoopKit,0,0,0,r,.017,steel);
   for(let k=0;k<6;k++)beam(hoopKit,sea,[0,0,0],[0,r*Math.cos(k*pi/3),r*Math.sin(k*pi/3)],.009);
   hoopKit.line(brass,[-.042,0,0],[.051,0,0],.044);
   const wheel=hoopKit.finish();wheel.position.set(x,y,v);wheels.push(wheel);
   solid(d,x-.135,v,.471,.361,2.49);
  }
  for(const side of [-1,1])for(let k=0;k<28;k++){
   const at=i=>{
    const z=z0+i*span/28;
    return [x,y+side*r-sag(z),z];
   };
   beam(a,0xe8dfc1,at(k),at(k+1),.008,'wood');
  }
  // Gravel strip and low curb keep the moving wash off the footpath.
  const z=(z1+z0)/2;
  box(a,0xc1bba7,x,.271,z,.936,.213,span+.385,bricks);
  box(a,0x726a54,x,.378,z,.806,.019,span+.31);
  for(const s of [-1,1])box(a,walnut,x+s*.47,.33,z,.072,.329,span+.44,oak);
  for(let i=0;i<65;i++){
   const v=z0+d.rand()*span;
   b.add(sphere,'wood',i%2?0xaaa18a:0x706d60,x+(d.rand()-.5)*.683,.397,v,.079,.028,.056);
  }
  solid(d,x,z,1.017,span+.44,.494);
  // Motor output, belt loop, guarded push switch and protected feed.
  box(a,slate,x-.047,1.278,z1,.483,.539,.394);
  for(const sign of [-1,1]){
   b.line(black,[x-.091,1.388,z1+sign*.088],[x-.091,y,z1+sign*.112],.009);
  }
  hoop(b,x-.091,y,z1,.112,.009,brass);
  hoop(b,x-.091,1.388,z1,.088,.009,brass);
  b.line(slate,[x-.283,.192,z1+.114],[x-.283,1.166,z1+.114],.018);
  box(b,paper,x+.211,1.259,z1,.048,.465,.319);
  label(b,note(5),x+.237,1.411,z1,.268,.086,E);
  b.line(slate,[x+.234,1.248,z1],[x+.273,1.248,z1],.077);
  b.line(red,[x+.26,1.248,z1],[x+.306,1.248,z1],.06);
  const lamp=new T.Mesh(new T.SphereGeometry(.024,9,6),new T.MeshBasicMaterial());
  lamp.name='Line pilot light';lamp.position.set(x+.253,1.105,z1);d.root.add(lamp);
  solid(d,x+.128,z1,.383,.407,1.574,.989);
  const garments=[];
  for(const [i,[width,length,uv,col]] of [
   [.721,.965,striped,0xf6e8cf],[1.162,.886,linen,0xfbf7e7],[.719,.802,plaid,0xefdfcc],[.562,.622,linen,0x8ab4b3]
  ].entries()){
   const shirt=i===1,offset=[.641,1.709,2.795,3.552][i];
   // Keep a garment's creases and the pinching at its top edge in
   // local coordinates. Sleeves share their shoulder vertices.
   const cols=shirt?20:14,rows=11;
   const geo=grid(cols,rows,(u,v)=>{
    const a=u-.5,edge=Math.abs(a),q=shirt?Math.max(0,(edge-.284)/.216):0;
    const fall=shirt?length*(1-.616*q):length;
    const shoulder=shirt?.153*q+.075*Math.exp(-a*a*217):.055*v*v*Math.cos(a*pi);
    const fold=.036*Math.sin(8*pi*u+.27*i+1.3*v)+.012*Math.cos(14*pi*u-.34*v);
    return [fold*(1.27-.97*v),-(1-v)*fall-shoulder+.017*Math.cos((u+i)*10)*(1-v),a*width];
   });
   const coords=geo.attributes.uv;
   for(let k=0;k<coords.count;k++)coords.setXY(k,(uv[0]+coords.getX(k)*uv[2])/1024,
    1-(uv[1]+(1-coords.getY(k))*uv[3])/1024);
   const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map:d.m.fabric.map,color:lin(col),
    side:T.DoubleSide,roughness:.91}));
   cloth.name=shirt?'Linen shirt':'Towel '+(i+1);cloth.receiveShadow=true;cloth.castShadow=true;
   const pins=batch(d.root,d.m,'Laundry pegs',2);
   for(const side of [-1,1]){
    const v=width*side*(shirt?.264:.429);
    for(const face of [-1,1])box(pins,honey,face*.014,-.008,v,.011,.101,.019,oak,[0,0,face*.099]);
    pins.line(steel,[0,-.016,v-.014],[0,-.016,v+.014],.009);
   }
   const root=pins.finish();root.name='Carrier '+i;root.add(cloth);
   garments.push({root,cloth,offset,original:geo.attributes.position.array.slice(),dye:lin(col)});
  }
  const max=span-4.119;
  let travel=0,target=0,speed=0,elapsed=0,moisture=.35,stopped=false;
  const online=()=>cityPowerAt(x,d.z+z1);
  const moving=()=>Math.abs(target-travel)>.001||speed>.01;
  worksPanel(157.28,F,d.z+z1,()=>!online()?'LINE OFFLINE':moving()?'STOP LINE':stopped?
    'RESUME LINE':travel<max/2?'BRING WASH IN':'SEND WASH OUT',()=>{
   if(!online())return toast('Drying line has no power',1500);
   if(stopped){stopped=false;target=d.resume;}
   else if(moving()){stopped=true;d.resume=target;target=travel;speed=0;}
   else target=travel<max/2?max:0;
   globalThis.commonstreetAgentEvent?.('garden',{action:stopped?'pause':'line',position:travel,target});
  },.996);
  d.advance=(dt,close)=>{
   const powered=online(),rem=target-travel;
   if(powered&&Math.abs(rem)>.00001){
    speed=Math.min(.689,speed+dt*.853,Math.sqrt(1.81*Math.abs(rem)));
    travel+=Math.sign(rem)*Math.min(Math.abs(rem),speed*dt);
    if(Math.abs(travel-target)<.0001){speed=0;travel=target;}
   }else speed=0;
   elapsed+=dt;
   const wind=Math.min(1,weather.gust*.069);
   moisture=clamp(moisture+dt*(weather.rain*.113-.0021*(.33+weather.daylight+wind)),0,1);
   if(!close)return;
   for(const wheel of wheels)wheel.rotation.x=-travel/r;
   lamp.material.color.setHex(!powered?0x303233:stopped?0xe58928:moving()?0xc5ee6c:0x388c74);
   for(const {root,cloth,original,dye,offset} of garments){
    const z=z0+offset+travel,p=cloth.geometry.attributes.position;
    root.position.set(x,lower(z),z);
    if(!d.detail.visible)continue;
    cloth.material.color.copy(dye).multiplyScalar(1-.243*moisture);
    for(let k=0;k<p.count;k++){
     const localZ=original[3*k+2],h=original[3*k+1],weight=clamp(-h,0,1);
     const gust=Math.sin(elapsed*3.18+z*.69+localZ*4+h*1.83);
     const sway=(.027+.146*wind)*gust*weight+.069*Math.sin(1.37*elapsed-z)*weight;
     p.setXYZ(k,original[3*k]+sway,h+lower(z+localZ)-lower(z)+sway*sway*.37,localZ);
    }
    p.needsUpdate=true;cloth.geometry.computeVertexNormals();
   }
  };
 }
 function washShelter(d){
  const {outer:a,near:b}=d,x=163.77,z=2.228;
  for(const s of [-1,1])for(const v of [-1,1]){
   const u=x+2.057*s,w=z+1.393*v,top=2.556+.168*v;
   box(a,sea,u,(top+F)/2,w,.137,top-F,.137,oak);
   a.metal(slate,u,.263,w,.162,.222,.167);
   strut(a,sea,[u,top-.576,w],[u-.69*s,top-.045,w],.094);
   solid(d,u,w,.173,.175,top);
  }
  for(const s of [-1,1])box(a,honey,x,2.556+.168*s,z+1.393*s,4.492,.151,.154,oak);
  const slope=-Math.atan(.168/1.393);
  canopy(d,x,z,4.667,3.19,2.674,slope,0x71868b,blank);
  for(let j=-12;j<=12;j++){
   const u=x+j*.186;
   beam(b,steel,[u,2.527,z-1.591],[u,2.909,z+1.591],.017);
  }
  // Timber screen and slatted workbench. The stock sink supplies the
  // spout, tray, timed tap panel, pressure and water return registration.
  for(let j=0;j<20;j++)box(b,j%2?0x50857a:0x517a79,x+(j-9.5)*.196,1.279,z-1.341,.18,2.21,.038,oak);
  solid(d,x,z-1.332,3.924,.062,2.402);
  for(const h of [.399,1.97])box(a,sea,x,h,z-1.37,4.176,.128,.123);
  for(const s of [-1,1]){
   box(a,walnut,x+s*1.655,.566,z,.114,.806,.628,oak);
   box(a,paper,x+s*.937,1.001,z,1.113,.073,.728);
  }
  box(a,sea,x,.62,z,.767,.914,.558);
  box(a,paper,x,1.092,z,.776,.027,.561);
  a.metal(steel,x,.972,z- .19,3.447,.044,.093);
  solid(d,x,z,3.447,.749,1.112);
  buildBasin(x,.15,d.z+z);
  box(a,walnut,x,1.679,z-1.16,3.214,.076,.331,oak);
  label(b,note(4),x,1.956,z-1.314,.521,.151,0);
  for(const side of [-1,1]){
   b.metal(brass,x+side*1.379,1.603,z-1.171,.046,.144,.374);
   for(let i=0;i<3;i++){
    const u=x+side*(.648+i*.265);
    b.turn('wood',i%2?paper:0xb2c4b2,u,1.718,z-1.186,[[0,0],[.085,0],[.085,.203],[.051,.222],[.05,.27],[0,.27]],14);
    b.add(rod,'metal',steel,u,1.988,z-1.186,.053,.023,.053);
   }
   for(let i=0;i<4;i++)box(b,paper,x+side*1.069,1.065+i*.058,z,.576,.057,.398,i%2?plaid:linen,[0,side*.031*i,0]);
  }
  // Reeding and lid flange of a tall oval willow hamper.
  const hx=x+1.699,hz=z+.792;
  for(let j=0;j<16;j++)b.add(new T.TorusGeometry(.336+j*.003,.018,4,20),'wood',j%3?honey:walnut,hx,.195+.038*j,hz,1,.79,1,blank,[E,0,0]);
  for(let j=0;j<16;j++){
   const dx=Math.cos(j*pi/8),dz=Math.sin(j*pi/8);
   beam(b,honey,[hx+.32*dx,.164,hz+.26*dz],[hx+.39*dx,.786,hz+.304*dz],.012,'wood');
  }
  b.add(sphere,'fabric',paper,hx,.731,hz,.377,.112,.269,linen);
  solid(d,hx,hz,.796,.623,.821);
 }
 function southCourt(d){
  dryingLine(d);washShelter(d);
  seat(d,154.613,-15.62,-1);pot(d,155.961,F,-15.733,1.04,0);
  seat(d,165.485,-9.93,1);table(d,164.394,-9.89);
  for(const x of [154.914,156.105,157.293]){
   const z=5.756-.05*(x-155);
   pot(d,x,F,z,1.367,2);pot(d,x,F,z+1.194,.911,1);
  }
  seat(d,154.397,10.661,-1);table(d,155.598,10.84);
  seat(d,165.392,16.46,1);pot(d,165.394,F,15.225,.911,1);
 }
 function build(B){
  if(B.i!==2||![3,5].includes(B.j)||sites.some(d=>d.B===B))return;
  const houses=GARDENS.blocks.get(B.i*N+B.j);
  if(houses?.length!==6)return;
  const north=B.j===3,root=new T.Group(),green=new T.Group();
  root.position.z=(B.z0+B.z1)/2;root.name=north?'Ferry Street · North garden':'Ferry Street · South court';
  const m={...materials(),glow:new T.MeshStandardMaterial({vertexColors:true,emissive:lin(0xffc56d),
   emissiveIntensity:.18,roughness:.32,name:'Gate globes'})};
  const d={root,m,green,plants:[[],[],[]],B,north,houses,z:root.position.z,
   rand:random(north?318:761),outer:batch(root,m,'Garden walls and buildings',1),
   near:batch(root,m,'Garden furniture and tools',3)};
  root.add(green);streetFace(d);dressHouses(d);
  if(north)northCourt(d);else southCourt(d);
  d.outer.finish();d.detail=d.near.finish();plantings(d);
  for(const child of d.detail.children)child.castShadow=false;
  scene.add(root);root.updateMatrixWorld(true);root.visible=false;
  sites.push({root,m,green,detail:d.detail,B,z:d.z,advance:d.advance});return root;
 }
 function tick(dt,p){
  if(!p?.pos)return;
  const eye=typeof camera!=='undefined'?camera.position:p.pos;
  for(const d of sites){
   const dist=v=>(v.x-160)**2+(v.z-d.z)**2;
   const range=Math.min(dist(eye),dist(p.pos));
   d.root.visible=range<107**2;
   d.detail.visible=range<(QUALITY.level===2?43:32)**2;
   d.green.visible=range<61**2;
   if(d.root.visible)d.m.glow.emissiveIntensity=cityPowerAt(160,d.z)?.04+1.38*(1-weather.daylight):0;
   d.advance(dt,d.root.visible);
  }
 }
 return {build,tick,places};
})();
