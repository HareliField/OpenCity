/* Verve, Ferris. Local +Z faces the glazing. Measurements in metres.
 * The existing receiving cartons remain the only movable delivery stock.
 * Citrus on the cart uses the same sleeping/streaming solver as street props.
 * Display pears, greens, window and shelf goods stay fitted to their trays. */
globalThis.MarketStock=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('produce')!=='review')return null;
 const T=THREE,pi=Math.PI,sides=[-1,1],white=0xffffff,oak=0xb87947,dark=0x543924;
 const grain=[5,136,499,235],blank=[971,972,22,22],stone=[520,136,240,236];
 const {random,grid,plane}=ShopGeometry.create({blank,stone});
 const views=[
  ['Greens',[-.76,1.69,-2.02],[-2.52,1.272,-3.45],43],
  ['Citrus',[-4.51,1.409,-2.48],[-3.35,1.25,-3.37],35],
  ['Back rail',[-.664,1.41,-5.303],[-2.36,.96,-3.521],48],
  ['Pantry',[-1.15,1.58,-4.649],[-.751,1.706,-6.174],48],
  ['Receiving',[2.88,1.44,-6.88],[2.88,.784,-8.32],65]
 ];

 // A hand truck's clearance under the overstock. Carry height is 1.15
 // above the .174 floor, so keep the overhead rail above the carton lid.
 // The low steel deck catches a normal two-handed set-down before the floor.
 function receiving(a,b,solids,x,carton){
  const steel=0x8f9993,green=0x4b635e,brass=0xc49858;
  const rail=(u,y,v,w,h,d,color)=>{
   a.metal(color,u,y,-v,w,h,d);
   solids.push([u-w/2,u+w/2,v-d/2,v+d/2,y-h/2,y+h/2]);
  };
  for(const s of sides){
   const u=x+s*1.022;
   rail(u,1.29,8.409,.042,2.232,.559,green);
   for(const v of [8.146,8.666]){
    b.metal(steel,u,.204,-v,.063,.06,.058);
    for(const y of [.245,1.686,2.185])b.metal(brass,u,y,-v+.026,.021,.021,.012);
   }
  }
  rail(x,.23,8.409,2.002,.112,.551,steel);
  rail(x,.352,8.668,2.002,.132,.033,green);
  for(const y of [1.696,2.199]){
   rail(x,y,8.409,2.002,.036,.551,steel);
   b.metal(brass,x,y,-8.131,2.002,.014,.005);
  }
  for(const dx of [-.73,.73]){
   carton(b,x+dx,1.714,-8.377,dx<0?0xdbb37e:0xc18d59);
   solids.push([x+dx-.233,x+dx+.233,8.208,8.546,1.714,2.029]);
  }
  // Break-bulk supplies live up high. The guide rails below are empty
  // until an actual delivery lands, including in the Workshop.
  for(let i=0;i<3;i++){
   const u=x-.372+.138*i,h=.178+i*.019;
   b.add(tin,'enamel',white,u,1.714+h/2,-8.341,.058,h,.058,[88,643,79,164],[0,i*.39-.22,0]);
   b.add(cap,'metal',steel,u,1.72+h,-8.341,.06,.012,.06);
   const v=x+.101+.129*i,t=.229+.023*(i%2);
   b.box(0xd4a66d,v,1.714+t/2,-8.326,.114,t,.139,stone);
   for(const s of sides)b.box(0xc39966,v,1.714+t+.023,-8.326+s*.033,.114,.079,.006,stone,[s*.91,0,0]);
   b.box(0xb78957,v,1.714+t+.052,-8.326,.116,.018,.009,stone);
   b.add(plane,'wood',white,v,1.813,-8.255,.082,.053,1,[773,765,246,143]);
  }
  solids.push([x-.443,x-.033,8.28,8.401,1.714,1.943],[x+.043,x+.417,8.255,8.396,1.714,2.028]);
  // Two open landing positions, with low guides outside either grip.
  for(const dx of [-.659,0,.659])rail(x+dx,.314,8.409,.022,.056,.469,green);
  for(const dx of [-.33,.33]){
   b.metal(brass,x+dx,.247,-8.13,.478,.034,.007);
   for(const s of sides)b.metal(green,x+dx+s*.234,.287,-8.36,.012,.002,.4);
  }
 }

 // The lift side takes the wear. Crop a different run of timber per
 // slat, with broken fibres at the exposed ends and hand-polished edges.
 function finish(g){
  const rand=random(381);
  for(let i=0;i<1200;i++){
   const x=6+rand()*480,y=138+rand()*224;
   g.fillStyle=i%3?'#411f1350':'#ffefc680';
   g.fillRect(x,y,.5+rand()**3*13,.55+rand()*1.6);
   g.fillStyle=i%4?'#39261c2b':'#271f1952';
   g.fillRect(i%2?6+rand()**4*31:496-rand()**4*43,y,1+rand()*5,rand()*3);
  }
  for(let i=0;i<9;i++){
   const x=i*85;
   g.fillStyle=['#8e3328','#43798a','#a76c19','#ae2e20','#4b6427','#2e6394','#ce6321','#873851','#438b78'][i];
   g.fillRect(x+16,708,53,2);
   for(let j=0;j<22;j++)g.fillRect(x+11+j*3,773,1+rand()*1.5,14);
  }
 }
 function board(i){
  return [5,136+(i*41%140),497,88];
 }
 function parcel(a,i){
  const tape=i?0x43634f:0xd4b778;
  for(const s of sides){
   a.box(tape,.166*s,.314,0,.049,.003,.334,blank);
   for(const t of sides)a.box(tape,.166*s,.28,t*.169,.049,.066,.002,blank);
  }
  a.add(plane,'wood',white,0,.16,-.169,.184,.103,1,[773,765,246,143],[0,pi,0]);
 }

 // One draw per grade of orange. A smaller orange rests on a square of
 // four larger ones. Keep the same instance index when its body streams out.
 const grades=[.053,.047],pitch=.113;
 function citrus(root,m,cx,z,heights){
  const rand=random(417),layers=[[],[]],half=pitch/2;
  const lift=Math.sqrt((grades[0]+grades[1])**2-2*half**2);
  for(const [j,y] of heights.entries()){
   for(let row=0;row<3;row++)for(let i=0;i<7;i++){
    const x=cx+(i-3)*pitch,v=z+(4-3*j-row)*pitch;
    layers[0].push([x,y+grades[0],v]);
    if(row&&i&&rand()<(j===1?.91:.54))layers[1].push([x-half,y+grades[0]+lift,v+half]);
   }
  }
  root.userData.citrus=grades.map((r,k)=>{
   const skin=new T.SphereGeometry(r,9,6);
   const uv=skin.attributes.uv,colors=[];
   for(let i=0;i<uv.count;i++){
    const t=uv.getY(i),shade=t>.998?.175:t>.885?.86:1;
    colors.push(shade,shade,shade*.92);
    uv.setXY(i,uv.getX(i)*.495,1-(1-t)*.496);
   }
   skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const mesh=new T.InstancedMesh(skin,m.fruit,layers[k].length);
   mesh.name=k?'Small navels':'Large navels';
   mesh.castShadow=mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   for(const [i,[x,y,v]] of layers[k].entries()){
    const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rand()*2-1,rand()*pi*2,rand()*4-2));
    mesh.setMatrixAt(i,mat.setPosition(x,y,v));
    mesh.setColorAt(i,new T.Color([0xff9624,0xfc8b0d,0xe87705,0xfaa420,0xffad27][Math.floor(rand()*5)]).convertSRGBToLinear());
   }
   mesh.frustumCulled=false;root.add(mesh);
   return mesh;
  });
 }
 function place(root){
  const oranges=[];
  // A sleeper has no downward velocity. Wake the fruit on a moving
  // neighbour before its support can roll clear, even at low impact speed.
  let world;
  function follow(){
   for(const {body:b} of oranges){
    if(!b||b.sleepState===CANNON.Body.SLEEPING||b.velocity.lengthSquared()<.0009)continue;
    for(const {body:other} of oranges){
     if(other?.sleepState===CANNON.Body.SLEEPING&&other.position.y>b.position.y+.015&&
        other.position.distanceSquared(b.position)<.116**2)other.wakeUp();
    }
   }
  }
  root.userData.citrus.forEach((mesh,k)=>{
   const r=grades[k],mat=new T.Matrix4(),bounds=new T.Box3();
   const geo=mesh.geometry;
   geo.computeBoundingSphere();
   // Separate local radius for the standard displaced-prop bounds updater.
   const P={off:new CV(),geo:{boundingSphere:geo.boundingSphere.clone()},mass:k?.195:.274,
    shape(){
     if(world!==PH.w){
      world?.removeEventListener('preStep',follow);
      world=PH.w;world.addEventListener('preStep',follow);
     }
     return new CANNON.Sphere(r);
    }};
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat);mat.premultiply(root.matrixWorld);mesh.setMatrixAt(i,mat);
    const pos=new T.Vector3().setFromMatrixPosition(mat),q=new T.Quaternion().setFromRotationMatrix(mat);
    bounds.expandByPoint(pos);
    const row={t:'navel-orange',P,mesh,idx:i,x:pos.x,y:pos.y,z:pos.z,body:null,
     moved:false,spray:0,renderPosition:pos,renderQuaternion:q};
    oranges.push(row);PROPS.list.push(row);
   }
   scene.add(mesh);
   bounds.expandByScalar(r);bounds.getBoundingSphere(geo.boundingSphere);
   mesh.frustumCulled=true;
   globalThis.CityView?.screen(mesh,bounds,3);
  });
 }

 // Tiny pits in peel, russet lenticels on pears, pale branching veins
 // across a crinkled blade. All marks move with their object.
 function skin(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext?.('2d');if(!g)return null;
  const rand=random(9147);
  g.fillStyle='#fff';g.fillRect(0,0,512,512);
  for(let i=0;i<6800;i++){
   const x=rand()*256,y=rand()*256;
   g.fillStyle=i%4?'#c6672c38':'#6e37234e';g.fillRect(x,y,1,1.5);
   if(i<490){
    g.fillStyle=i%4?'#71311b66':'#88492a9d';
    g.fillRect(x+256,y,1+rand()*2,1+rand()*2);
   }
  }
  const line=(w,...points)=>{
   g.lineWidth=w;g.strokeStyle='#fff7c8ce';g.beginPath();
   for(const [x,y] of points)g.lineTo(x,y);g.stroke();
  };
  g.fillStyle='#88ad81';g.fillRect(0,256,512,256);
  for(let i=0;i<11000;i++){
   g.fillStyle=i%3?'#285f2835':'#eff4d748';g.fillRect(rand()*512,256+rand()*256,2+rand()*5,1+rand()*3);
  }
  for(const s of sides)for(let j=0;j<9;j++){
   const y=497-j*25,d=s*(228-j*13);
   line(4-j*.34,[256,y],[256+.52*d,y-17],[256+d,Math.max(259,y-65)]);
   for(let k=1;k<=4;k++){
    const x=256+d*k*.146,v=y-5*k;
    line(1.7,[x,v],[x+d*.12,v-15],[x+d*.16,Math.max(259,v-27)]);
   }
  }
  line(10,[256,512],[256,381],[255,315]);line(4,[255,316],[254,259]);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;
 }
 const peel=[4,4,496,496],russet=[516,4,504,496],veins=[6,524,1012,490];
 const pear=grid(8,6,(u,v)=>{
  const a=u*2*pi,r=[0,.75,1,.815,.445,.32,0][Math.round(v*6)];
  return [r*Math.sin(a)+.18*v*v,1-Math.cos(v*pi),r*Math.cos(a)];
 });
 const head=new T.SphereGeometry(1,8,5);
 const blade=grid(7,4,(u,v)=>{
  const a=(u-.5)*2.35,t=.28+v*2.14+.071*Math.sin(27*u+4*v);
  const d=(1.06+.13*v+.049*Math.sin(24*u+6*v))*Math.sin(t);
  return [Math.sin(a)*d,1-.95*Math.cos(t)+.078*Math.cos(14*u)*v,Math.cos(a)*d];
 });
 const colors=[
  [0xf78613,0xff9514,0xffb323,0xe9700d],[0xeec764,0xcebb4f,0xe8cb4e,0xe8b93d],
  [0xc0d769,0x9abf56,0xa8c653,0xcfe473],[0xbc391a,0xc64524,0xa51b12,0xe46a32]
 ];
 function seat(b,rand,k,x,y,z,r){
  const col=colors[k][Math.floor(rand()*4)],angle=rand()*2*pi;
  if(k===2){
   const h=r*(.79+.13*rand());
   b.add(head,'fruit',col,x,y+h,z,r,h,r,veins,[0,angle,0]);
   for(let i=0;i<4;i++)
    b.add(blade,'fruit',[0x74a849,0x337147,0x4b8a48,0x559244][i],x,y,z,r,h*(.8+.25*rand()),r,veins,[0,angle+i*pi/2,0]);
  }else if(k===1){
   const h=r*(1.21+.34*rand()),tilt=(rand()-.5)*.45;
   const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,angle,0,'YXZ'));
   b.add(pear,'fruit',col,x,y,z,r,h,r,russet,q);
   const stem=new T.Vector3(.176*r,2*h+.005,0).applyQuaternion(q);
   b.box(dark,x+stem.x,y+stem.y,z+stem.z,.005,.026,.005,blank,[tilt,angle,-.22]);
  }else{
   const h=r*(.84+.16*rand());
   b.add(head,'fruit',col,x,y+h,z,r,h,r,k?russet:peel,[0,angle,0]);
  }
 }
 function bin(a,b,x,y,z,w,d,kind,nx,nz,slope){
  const rand=random(Math.abs(Math.round(x*1743))),dx=(w-.067)/nx,dz=(d-.06)/nz;
  const r=Math.min(dx,dz)*(kind===2?.375:kind===1?.436:.468);
  for(let j=0;j<nz;j++){
   const v=z+dz*((nz-1)/2-j),rise=slope*(j+.5)/nz;
   a.box(0x78502f,x,y+(rise-.029)/2,v,w-.055,rise+.029,dz,grain);
   for(let i=0;i<nx;i++){
    const u=x+dx*(i-(nx-1)/2)+(rand()-.5)*.007;
    seat(b,rand,kind,u,y+rise,v+(rand()-.5)*.006,r*(.84+.16*rand()));
   }
  }
 }
 function island(a,b,solids,root,m,x,z,deck,ticket,scale){
  const rand=random(761),heights=[1.047,1.14,1.236],cx=x-.862;
  solids.push([x-1.328,x+1.328,-z-.595,-z+.595,.174,deck]);
  // Three flat terraces support nine rows. The sides and lip rise
  // above the equator of the first fruit even on the highest terrace.
  for(let j=0;j<3;j++){
   const y=heights[j],v=z+(1-j)*.348;
   a.box(oak,cx,(deck+y)/2,v,.836,y-deck,.348,grain);
   solids.push([cx-.418,cx+.418,-v-.174,-v+.174,deck,y]);
  }
  citrus(root,m,cx,z,heights);
  for(const k of [1,2]){
   const u=x+(k-1)*.862,n=k===1?7:3,rows=k===1?8:4;
   for(let j=0;j<rows;j++){
    const dz=1.044/rows,v=z+.522-(j+.5)*dz;
    const y=deck+.018+.24*j/(rows-1);
    a.box(oak,u,(y+deck)/2,v,.836,y-deck,dz,grain);
    for(let i=0;i<n;i++){
     const px=u+.826*((i+.5)/n-.5)+(rand()-.5)*.008;
     seat(b,rand,k,px,y,v+(rand()-.5)*.009,(k===1?.051:.102)*(.83+.17*rand()));
    }
   }
   solids.push([u-.418,u+.418,-z-.522,-z+.522,deck,k===1?1.42:1.454]);
  }
  // Saw the end cheeks from a solid blank. The rising edge runs from
  // the front lip to the back rail, without a gap below the sloping face.
  const panel=new T.BoxGeometry(.026,1,1.044),pos=panel.attributes.position;
  for(let i=0;i<pos.count;i++)
   pos.setY(i,pos.getY(i)<0?deck:1.3215-.275*pos.getZ(i)/1.044);
  panel.computeVertexNormals();
  for(let i=0;i<4;i++){
   const u=x-1.293+.862*i;
   a.add(panel,'wood',0xb97845,u,0,z,1,1,1,grain);
   if(i===0||i===3){
    const dir=i===0?-1:1;
    for(const s of sides){
     b.metal(0x775635,u+dir*.017,.689,z+s*.483,.009,.662,.064);
     for(const y of [.398,.632,.966,1.113])
      b.line(0xbdac8f,[u+dir*.012,y,z+s*.483],[u+dir*.027,y,z+s*.483],.01);
    }
   }
   if(i<2)for(let j=0;j<3;j++){
    const v=z+(1-j)*.348;
    solids.push([u-.013,u+.013,-v-.174,-v+.174,deck,1.3215-.275*(v-z)/1.044]);
   }
  }
  // Pull fixed through the back boards. Caster brake tabs rest on
  // the tyres, so the display stays parked while loose fruit can roll.
  const rear=z-.654,bronze=0x765136;
  for(const s of sides){
   const u=x+s*.133;
   b.metal(bronze,u,.86,z-.565,.061,.102,.021);
   b.line(bronze,[u,.868,z-.56],[u,.817,rear],.016);
   b.line(0xb99f7f,[u,.89,z-.577],[u,.89,z-.585],.009);
   b.metal(bronze,x+s*1.136,.319,z-.482,.051,.016,.079,[-.48,0,0]);
  }
  b.line(bronze,[x-.139,.817,rear],[x+.139,.817,rear],.017);
  solids.push([x-.164,x+.164,-z+.555,-z+.671,.799,.911]);
  for(const s of sides){
   const v=z+s*.542,top=s>0?1.184:1.459;
   a.box(oak,x,(top+deck)/2,v,2.645,top-deck,.04,grain);
   solids.push([x-1.322,x+1.322,-v-.02,-v+.02,deck,top]);
   for(const u of [-1.292,-.431,.431,1.292])for(const y of [deck+.03,top-.031])
    b.metal(0x958173,x+u,y,v+s*.022,.017,.017,.006);
  }
  const scaleX=x-1.022;
  a.box(0x825535,scaleX,1.503,z-.578,.487,.088,.41,grain);
  scale(b,scaleX,1.8065,z-.61,false);
  solids.push([scaleX-.244,scaleX+.244,-z+.373,-z+.838,1.459,2.149]);
  for(let k=0;k<3;k++){
   const u=x+[-.54,0,.695][k],y=1.593+(rand()-.5)*.017;
   ticket(b,k,u,y,z-.541);
   b.metal(0xa19175,u,1.452,z-.518,.055,.038,.012);
   b.line(0xa19175,[u,1.458,z-.514],[u,1.458,z-.54],.005);
  }
 }

 // One continuous paper sleeve per tin. Clamp the side seams to its
 // background colour so turning a label also turns the non-printed back.
 const tin=new T.CylinderGeometry(1,1,1,8,1,true,-pi,2*pi);
 const uv=tin.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,T.MathUtils.clamp((uv.getX(i)-.5)*2+.5,0,1));
 const cap=new T.CylinderGeometry(1,1,1,8);
 cap.setIndex(Array.from(cap.index.array).slice(0,72));
 const neck=new T.LatheGeometry([[1,0],[.42,.27],[.41,.41]].map(p=>new T.Vector2(...p)),8);
 function products(b,rand,x,y,z,w,n,kind,counts,chilled){
  const pitch=w/n;
  let left=0,j=0;
  for(let i=0;i<n;i++){
   if(!left){
    j=chilled?5+kind%4:kind%5;
    left=2+Math.floor(rand()*4);kind+=1+Math.floor(rand()*2);
   }
   left--;
   const sold=rand()<.105;
   if(sold&&rand()<.49)continue;
   const u=x+(i+.5-n/2)*pitch+(rand()-.5)*.011;
   const v=z+.007+rand()*.034-(sold?.132:0);
   const label=[j*85+3,643,79,164];
   const h=[.179,.138,.256,.162,.192,.23,.192,.109,.183][j]*(.94+.12*rand());
   if(j===0||j===2||j===5||j===8){
    const width=pitch*(.64+.094*rand()),depth=.094;
    const angle=(rand()-.5)*.346,r=[0,angle,0];
    const color=j>=5?0xe8e8d7:j===2?0xbe873f:0x89371e;
    b.box(color,u,y+h/2,v,width,h,depth,blank,r);
    b.add(plane,'wood',white,u+.0476*Math.sin(angle),y+h/2,v+.0476*Math.cos(angle),width,h,1,label,r);
   }else{
    const r=pitch*(.333+.073*rand()),oil=j===4;
    b.add(tin,'enamel',white,u,y+h/2,v,r,h,r,label,[0,(rand()-.5)*(rand()<.12?3.78:1.23),0]);
    if(oil)b.add(neck,'enamel',0x494b1d,u,y+h,v,r,h,r);
    const radius=r*(oil?.465:1.026),height=oil?.028:.01;
    b.add(cap,'metal',oil?0xc9a356:0xc7c3b8,u,y+h*(oil?1.41:1)+height/2,v,radius,height,radius);
   }
   counts.products++;
  }
 }
 return {skin,finish,board,parcel,products,receiving,bin,island,place,views};
})();
