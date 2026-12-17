/* Park Street, local coastal edition. Original pavilion and shell fountain.
 * Reference cues: octagonal garden kiosks (https://www.hotelalegria.pt/)
 * and Rossio's bronze tiers, stone and shell jets (https://mermaidsofearth.com/
 * mermaid-statues-mermaid-sculptures/public/mermaid-statues-fountains-rossio-square-lisbon/).
 * All geometry and lettering are generated here. Units: metres and seconds. */
globalThis.ParkPavilion=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,pi=Math.PI,E=pi/2,tau=pi*2,green=0x124339,trim=0x367463,ink=0x152d30,
  cream=0xffefc7,stone=0xe1c8a4,gold=0xc39248,bronze=0x845731,verdigris=0x477d6e,
  oak=0x9d5833,navy=0x17557a,white=0xf8faf0,terracotta=0xba5c33;
 const blank=[989,989,10,10],sign=[6,6,1012,154],ticket=[8,173,504,211],
  trimBand=[529,180,486,98],travertine=[530,296,480,206],paving=[10,513,492,492],
  cards=i=>[531+240*(i%2),519+207*Math.floor(i/2),229,195],strip=[8,403,494,96];
 const {batch,grid,cube,plane,random,rod}=ShopGeometry.create({blank,stone:travertine});
 let orb,bead;
 const KX=304.55,KZ=288,apron=.181,port={x:302.05,z:288},cost=4,capacity=8;
 const places=()=>[
  {id:'town-citron',name:'Citron · Lemon tarts',kind:'site',x:port.x,z:port.z,yaw:E},
  {id:'town-shells',name:'Shell fountain',kind:'site',x:283.16,z:292.84,yaw:pi*.75}
 ];
 let site;
 function materials(){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
  const g=sheet.getContext('2d'),rand=random(1972);
  const rect=(colour,x,y,w,h)=>{g.fillStyle=colour;g.fillRect(x,y,w,h);};
  function disc(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();}
  function text(c,x,y,size,str,max){
   g.font='bold '+size+'px Georgia,serif';g.fillStyle=c;
   g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,max);
  }
  rect('#fff',0,0,1024,1024);
  rect('#12352f',0,0,1024,164);
  for(const dy of [14,149])rect('#e3b561',17,dy,990,4);
  text('#ffebaf',512,90,135,'C I T R O N',713);
  for(const x of [87,937]){
   disc('#d9ae56',x,82,49);disc('#f7db81',x,82,42);
   disc('#9a702c',x-5,91,20);disc('#edc860',x-1,86,20);
   disc('#477454',x+14,63,8);
  }
  rect('#994528',5,169,510,219);rect('#fdebbd',12,176,496,205);
  text('#1e4538',260,235,65,'LEMON TART',456);
  text('#8c381e',260,321,86,'$4',435);
  rect('#143931',3,397,504,108);
  text('#ffe7ac',255,455,65,'P A T I S S E R I E',481);
  // Each tile has its own glaze and a four-petal compass rose.
  rect('#c9ba9e',521,171,501,113);
  for(let i=0;i<5;i++){
   const x=578+i*97;
   rect('#f5eccf',x-47,181,94,95);disc('#155c76',x,229,42);disc('#efe9cc',x,229,37);
   for(let j=0;j<4;j++)disc(j%2?'#258b85':'#146686',x+Math.cos(E*j)*17,229+Math.sin(E*j)*17,13);
   disc('#e0ad50',x,229,8);
  }
  rect('#ece7db',522,287,497,220);
  for(let i=0;i<8100;i++){
   const x=527+478*rand(),y=296+204*rand();
   rect(i%4?'rgba(71,53,37,.079)':'rgba(255,247,226,.6)',x,y,1+12*rand(),.74+rand()*1.6);
  }
  // A repeating hand-set wave in dark basalt and pale limestone.
  rect('#a69e8a',4,507,505,507);
  for(let i=0;i<24;i++)for(let j=0;j<24;j++){
   const band=(j+Math.round(2.52*Math.sin(tau*i/24))+24)%12;
   const shade=Math.round((band<3?45:222)+rand()*21);
   rect('rgb('+shade+','+(shade-2)+','+(shade-(band<3?-5:18))+')',
    10+20.5*i,513+20.5*j,19.6,19.6);
  }
  // Four little souvenir prints of places in this city.
  for(let i=0;i<4;i++){
   const [x,y,w,h]=cards(i);
   rect('#fff3cf',x-2,y-2,w+4,h+4);
   rect(['#e99f65','#73b4b7','#eec965','#d48970'][i],x+9,y+8,211,136);
   disc('#fff3c6',x+70,y+56,26);rect('#236777',x+9,y+95,211,52);
   for(let k=0;k<22;k++)rect('#a0cebf',x+10+rand()*182,y+98+rand()*42,27,2);
   if(i===0){
    rect('#2b4339',x+86,y+111,134,31);
    rect('#fff0d6',x+122,y+44,32,74);rect('#ac3e26',x+122,y+78,32,17);
    rect('#293f42',x+116,y+39,44,7);rect('#66412b',x+124,y+19,28,21);
    rect('#fff5ca',x+128,y+23,20,12);
   }else if(i===1){
    for(let k=0;k<5;k++)rect('#283b36',x+40+k*31,y+76,7,54);
    rect('#f4ce80',x+22,y+72,179,11);disc('#a04032',x+112,y+45,28);
   }else if(i===2){
    for(let k=0;k<9;k++){
     const h=17+rand()*47;
     rect(k%2?'#a4502d':'#f8e7b7',x+9+k*23,y+107-h,24,h);
    }
   }else{
    rect('#34302b',x+46,y+111,139,11);rect('#473629',x+133,y+17,4,98);
    for(let k=0;k<74;k++)rect('#fff3cf',x+128-k,y+21+k,k,1.2);
   }
   text('#31443d',x+115,y+171,27,['COVE','PIER','OLD TOWN','MARINA'][i],195);
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const mat=(name,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial(
   {name,roughness,metalness,vertexColors:true,...extra});
  const lamp=name=>mat(name,.28,.06,{emissive:0xffd39a,emissiveIntensity:0});
  return {
   wood:mat('Paint, limestone and ceramic',.73,.02,{map,side:T.DoubleSide}),
   metal:mat('Unlacquered brass and copper',.39,.57,{side:T.DoubleSide}),
   enamel:mat('Bottle green ironwork',.34,.25,{side:T.DoubleSide}),
   glass:mat('Kiosk glass',.12,.23,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}),
   food:mat('Lemon cream in shortcrust',.47,.01,{side:T.DoubleSide}),
   sun:lamp('Opal menu lamps'),pool:lamp('Basin uplights'),
   stream:mat('Moving spray',.115,.14,{emissive:0x264d58,transparent:true,opacity:.81,
     side:T.DoubleSide,depthWrite:false,envMapIntensity:1.38}),
   water:mat('Recirculating pool',.138,.23,{side:T.DoubleSide,transparent:true,opacity:.73,
     envMapIntensity:1.36,depthWrite:false})
  };
 }
 const round=(x,z,r,y0,h)=>STATIC.push({x0:x-r,x1:x+r,z0:z-r,z1:z+r,radius:r,y0,h});
 const rect=(x,z,w,d,y0,h)=>STATIC.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,h});
 function print(b,uv,x,y,z,w,h,yaw=0){
  b.add(plane,'wood',0xffffff,x,y,z,w,h,1,uv,[0,yaw,0]);
 }
 const polar=(theta,r,y)=>[Math.sin(theta)*r,y,Math.cos(theta)*r];
 function radial(b,theta){
  const cos=Math.cos(theta),sin=Math.sin(theta);
  return (m,c,u,y,d,w,h,l,rot=0,uv=blank)=>b.add(cube,m,c,u*cos+d*sin,y,d*cos-u*sin,w,h,l,uv,[0,theta,rot]);
 }
 function shellFountain(root,m,x,z){
  const group=new T.Group();group.name='Eight shells · basin';group.position.set(x,0,z);root.add(group);
  const a=batch(group,m,'Pool and bronzes'),b=batch(group,m,'Carved flutes and tile',2);
  // Swept walking edge, upper bowl and finial each have their own height.
  round(x,z,4.47,.16,.815);round(x,z,.87,.815,1.61);
  round(x,z,1.33,1.61,2.042);round(x,z,.49,2.042,2.65);
  round(x,z,.81,2.65,3.02);round(x,z,.233,3.02,3.45);
  const mould=(r,c,y,h,n=56)=>a.turn('wood',c,0,y,0,r.map(([w,v])=>[w,v*h]),n);
  // Ashlar toe, shadow line, glazed panels and an ogee seat edge.
  mould([[4.47,0],[4.47,.095],[4.386,.149],[4.326,.16],[4.304,.19],[4.286,.43],
   [4.326,.464],[4.401,.487],[4.421,.525],[4.417,.603],[4.37,.647],[4.336,.656],
   [3.934,.656],[3.878,.628],[3.853,.588],[3.853,.102],[.44,.102]],stone,.159,1,80);
  a.turn('wood',navy,0,0,0,[[4.305,.344],[4.288,.601]],80);
  for(let i=0;i<24;i++){
   const angle=i*tau/24;
   const tile=grid(6,1,(u,v)=>polar(angle+tau*(u-.5)/24,4.311-.018*v,.351+.244*v));
   b.add(tile,'wood',white,0,0,0,1,1,1,trimBand);
  }
  for(let i=0;i<48;i++){
   const p=radial(b,i*tau/48);
   p('wood',0x826f5b,0,.816,4.142,.009,.003,.399);
   p('wood',0xb5936b,0,.721,4.417,.009,.096,.008);
  }
  a.add(rod,'wood',0x2e8985,0,.292,0,3.865,.043,3.865);
  for(const [r,y] of [[4.315,.344],[4.303,.595]])a.turn('metal',gold,0,y,0,[[r,0],[r,.017]],80);
  // Two lobed cast bowls on a stepped stone plinth. The small central
  // crown returns its spill through the upper basin.
  mould([[1.129,0],[1.129,.17],[.958,.269],[.918,.355],[.92,.443],
    [.845,.505],[.849,.577],[.741,.604],[.719,.84],[.607,.926]],stone,.31,1);
  a.turn('metal',verdigris,0,0,0,[[.733,1.133],[.788,1.213],[.734,1.283],[.501,1.349],
   [.48,1.531],[.615,1.626],[.999,1.76],[1.303,1.937],[1.329,2.002],[1.288,2.045],
   [1.262,2.005],[1.165,1.96],[.419,1.904],[.384,2.09],[.332,2.139],[.275,2.374],
   [.39,2.573],[.689,2.74],[.808,2.873],[.823,2.941],[.794,2.974],[.742,2.91],[.14,2.842],
   [.158,3.075],[.076,3.252],[.011,3.309]],48);
  for(const [r,h] of [[.748,1.24],[1.328,1.975],[.362,2.122],[.822,2.911]]){
   a.turn('metal',gold,0,h,0,[[r-.016,-.038],[r+.012,-.015],[r+.012,.018],[r-.016,.037]],48);
  }
  for(let i=0;i<16;i++){
   const t=i*tau/16;
   for(const [r,h,w,tall] of [[.59,1.556,.73,.421],[.29,2.42,.499,.493]]){
    const petal=grid(6,5,(u,v)=>{
     const s=(u-.5)*Math.pow(Math.sin(pi*(v*.78+.22)),.63);
     const d=r+w*(v+.13*Math.sin(v*pi))+.046*Math.cos(s*11)*Math.sin(pi*v);
     return polar(t+s*.39,d,h+tall*(v**1.48)-.044*Math.sin(pi*v));
    });
    b.add(petal,'metal',i%3?0x387162:0x587e67,0,0,0);
   }
   const lamp=polar(t,3.607,.587);
   b.add(bead,'metal',bronze,...lamp,.102,.134,.102);
   b.add(bead,'pool',0xffe6a9,...polar(t,3.607,.668),.077,.036,.077);
  }
  for(let i=0;i<8;i++){
   const t=i*tau/8;
   // Cast scallop ribs fan out from the bronze socket.
   const shell=grid(18,6,(u,v)=>{
    const scallop=.038*Math.sin(u*pi*13);
    return polar(t+(u-.5)*(.12+.65*v),.906+(.07+scallop)*v+.059*Math.sin(v*pi),
     .796+v*(.596+.124*Math.sin(pi*u)+scallop));
   });
   b.add(shell,'metal',gold,0,0,0);
   b.add(bead,'metal',verdigris,...polar(t,.881,1.312),.225,.207,.225);
   const axis=new T.Vector3(Math.sin(t),1.26,Math.cos(t)).normalize();
   const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
   b.turn('metal',bronze,...polar(t,1.143,1.484),[[.154,-.39],[.105,-.24],[.061,-.126],[.094,-.034],
    [.084,0],[.038,0],[.035,-.08]],14,rot);
   for(const r of [-.24,.24])b.add(bead,'metal',gold,...polar(t+r,.722,1.292),.081,.126,.081);
   b.add(bead,'metal',gold,...polar(t,.804,2.925),.071,.069,.091);
  }
  a.finish();
  const carvings=b.finish();
  const water=batch(group,m,'Glazed water surface');
  const surface=grid(64,14,(u,v)=>polar(u*tau,3.883-2.821*v,.673));
  water.add(surface,'water',0x52a4a1,0,0,0);
  for(const [r,h] of [[1.264,1.996],[.763,2.932]]){
   water.add(new T.CircleGeometry(r,64),'water',0x54afab,0,h,0,1,1,1,blank,[-E,0,0]);
  }
  const wave=ripple(water.finish().children[0],surface.attributes.position.count);
  const lamp={x,y:1.17,z:z-.45,floorY:.17,reach:5.4,colour:0xb0eaff,intensity:0};
  INTERIORS.emitters.push(lamp);
  return {group,carvings,lamp,wave,...jets(group,m,x,z)};
 }
 // Wind runs across the basin even with the pump off. The smaller rings
 // start at each jet's actual landing radius. Only update the pool surface,
 // keeping the two upper bowls in the same material batch.
 function ripple(mesh,count){
  const {position:p,normal:n}=mesh.geometry.attributes;
  p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage);
  const samples=[];
  for(let j=0;j<count;j++){
   const x=p.getX(j),z=p.getZ(j),t=Math.round(Math.atan2(x,z)/(pi/4))*(pi/4);
   samples.push({x,z,a:Math.sin(t),b:Math.cos(t)});
  }
  const {sin,cos,sqrt}=Math;
  let next=0;
  return (clock,landing)=>{
   if(clock<next)return;
   next=clock+.039;
   for(let j=0;j<count;j++){
    const {x,z,a,b}=samples[j],wind=x*5.1+z*2.82-clock*1.53,chop=x*2.3-z*7.2-clock*2.82;
    const u=x-a*landing,v=z-b*landing,d=sqrt(u*u+v*v+.0025);
    const w=landing ? .012/(1+4*d*d):0,phase=18.2*d-clock*9.7;
    const f=cos(phase)*w*18.2/d,sw=.008*cos(wind),sc=.0033*cos(chop);
    const nx=-(sw*5.1+sc*2.3+f*u),nz=-(sw*2.82-sc*7.2+f*v),r=1/sqrt(1+nx*nx+nz*nz);
    p.setY(j,.673+.008*sin(wind)+.0033*sin(chop)+w*sin(phase));
    n.setXYZ(j,nx*r,r,nz*r);
   }
   p.needsUpdate=n.needsUpdate=true;
  };
 }
 // The circulating water stays in the basin. Only make-up and overflow
 // pass through the utility graph (0.014 L/s at full pressure).
 function jets(group,m,x,z){
  const stream=new T.Group();stream.name='Pressure jets';group.add(stream);
  const inlet={x,y:1.484,z,flow:.014,time:0,stream};CITY_WORKS.fixtures.push(inlet);
  const sides=5,steps=19,rows=steps+1,positions=[],normals=[],colors=[],indices=[];
  for(let j=0;j<16;j++)for(let i=0;i<rows;i++)for(let k=0;k<sides;k++){
   const a=positions.length/3,b=a-sides,offset=k===0?sides-1:-1;
   positions.push(0,0,0);normals.push(0,1,0);
   const shade=k===4?1:k===1?.34:.64;
   colors.push(shade,shade+.16,shade+.22);
   if(i)indices.push(a,b,b+offset,a,b+offset,a+offset);
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  for(const [key,array] of [['position',positions],['normal',normals],['color',colors]])
   g.setAttribute(key,new T.Float32BufferAttribute(array,3));
  const pos=g.attributes.position,norm=g.attributes.normal;
  pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.74,0),4.31);
  const tube=new T.Mesh(g,m.stream);
  tube.name='Parabolic flow';tube.receiveShadow=true;stream.add(tube);
  const glint=new T.MeshStandardMaterial({color:0xcce6e3,emissive:0x2c4b52,roughness:.17,transparent:true,opacity:.73,
   depthWrite:false});
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),glint,16*13);
  const rings=new T.InstancedMesh(new T.RingGeometry(.91,1,21).rotateX(-E),glint,16*2);
  const obj=new T.Object3D();
  for(const mesh of [spray,rings]){
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);stream.add(mesh);
  }
  function put(mesh,i,x,y,z,r,h,w){
   obj.position.set(x,y,z);obj.scale.set(r,h,w);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
  }
  let next=-1,last=-1,landing=0;
  function refresh(now,power,near){
   const pressure=power?pressureAtFixture(inlet):0;
   inlet.time=pressure>.10?1:0;stream.visible=inlet.time>0&&near;
   if(!stream.visible){landing=0;return;}
   if(now<next&&Math.abs(pressure-last)<.002)return;
   last=pressure;next=now+1/40;
   const gain=Math.sqrt(pressure);
   for(let j=0;j<16;j++){
    const top=j>=8,theta=j*pi/4,dx=Math.sin(theta),dz=Math.cos(theta);
    const r0=top?.841:1.143,y0=top?2.933:1.484,water=top?1.996:.673;
    const vx=gain*(top?.688:2.68),vy=gain*(top?.36:3.38);
    // Solve the intersection with the water plane before placing the
    // splash particles, even when pressure changes during a visit.
    const flight=(vy+Math.sqrt(vy*vy+19.62*(y0-water)))/9.81,end=r0+vx*flight;
    if(!j)landing=end;
    for(let i=0;i<rows;i++){
     const u=i/steps,t=flight*u,r=r0+vx*t,y=y0+t*(vy-4.905*t);
     const vertical=vy-9.81*t,speed=Math.hypot(vx,vertical);
     const radius=(top?.021:.034)*gain*Math.sqrt(Math.hypot(vx,vy)/speed)*
      (1+.112*Math.sin((t-now)*31+j)+.055*Math.sin(2.4*i+j+now*17));
     for(let k=0;k<sides;k++){
      const angle=k*tau/sides+.52*u;
      const f=Math.cos(angle),p=Math.sin(angle),nx=f*dz-p*dx*vertical/speed,
       ny=p*vx/speed,nz=-f*dx-p*dz*vertical/speed,at=(j*rows+i)*sides+k;
      pos.setXYZ(at,r*dx+nx*radius,y+ny*radius,r*dz+nz*radius);
      norm.setXYZ(at,nx,ny,nz);
     }
    }
    for(let i=0;i<13;i++){
     const phase=(now/(i<4?flight:.231+.013*i)+i*.347+j*.271)%1;
     const r=(top?.009:.016)*(1+.38*Math.sin(i*1.6))*gain;
     if(i<4){
      const t=phase*flight,s=r0+vx*t,l=.041*Math.sin(i*12.26+j)*phase;
      put(spray,j*13+i,s*dx+l*dz,y0+t*(vy-4.905*t),s*dz-l*dx,r,1.58*r,r);
     }else{
      const dir=i*2.4+j*.44,h=(.231+.013*i)*gain,t=phase*h,w=t*(top?.454:.91);
      put(spray,j*13+i,end*dx+w*Math.sin(dir),water+4.905*t*(h-t),end*dz+w*Math.cos(dir),r,r*1.42,r);
     }
    }
    for(let i=0;i<2;i++){
     const t=(now*1.52+i*.5+j*.34)%1,r=(top?.22:.428)*(.17+t);
     put(rings,j*2+i,end*dx,water+.007,end*dz,r,1,r*.93);
    }
   }
   pos.needsUpdate=norm.needsUpdate=spray.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
  }
  return {refresh,get landing(){return landing;}};
 }
 // Each face is framed in its own local tangent plane. The
 // broad face toward the pool has a projecting stone serving counter.
 function kiosk(root,m){
  const house=new T.Group();house.name='Citron · Octagonal kiosk';
  house.position.set(KX,0,KZ);house.rotation.y=-E;root.add(house);
  const a=batch(house,m,'Roof and shop shell'),b=batch(house,m,'Scrolls and glazing',2);
  const eave=2.17;
  round(KX,KZ,1.54,apron,2.78);round(KX,KZ,eave,2.78,3.34);
  round(KX,KZ,1.245,3.34,4.57);round(KX,KZ,.287,4.57,5.195);
  rect(KX-1.731,KZ,.685,1.563,apron,1.746);
  weatherCeilings.push({x0:KX-1.97,x1:KX+1.97,z0:KZ-1.97,z1:KZ+1.97,h:2.82});
  function eight(mat,c,profile){
   a.turn(mat,c,0,0,0,profile,8,[0,pi/8,0]);
  }
  eight('wood',stone,[[1.587,.173],[1.587,.263],[1.529,.307],[1.513,.402]]);
  eight('enamel',green,[[1.551,.324],[1.54,.88],[1.559,.919],[1.591,.942],[1.591,.986]]);
  eight('wood',cream,[[1.496,2.355],[1.511,2.405],[1.576,2.46],[1.576,2.835]]);
  eight('metal',gold,[[1.586,2.47],[1.604,2.49],[1.596,2.514]]);
  eight('wood',cream,[[1.593,2.804],[eave,2.84],[eave,2.929],[2.128,2.968]]);
  const roof=[[2.183,2.92],[2.196,2.976],[1.954,3.023],[1.641,3.111],[1.40,3.267],
   [1.176,3.513],[1.018,3.804],[.922,4.024],[.814,4.075],[.799,4.109]];
  eight('metal',verdigris,roof);
  eight('enamel',ink,[[.815,4.062],[.818,4.138],[.684,4.162],[.684,4.421],[.812,4.453]]);
  eight('metal',green,[[.86,4.41],[.89,4.474],[.564,4.525],[.31,4.66],[.096,4.81],[0,4.81]]);
  a.turn('metal',gold,0,4.766,0,[[.152,0],[.17,.038],[.078,.099],[.039,.242],[0,.433]],12);
  a.add(orb,'metal',gold,0,4.979,0,.095,.127,.095);
  for(let i=0;i<8;i++){
   const t=i*pi/4,edge=t+pi/8,p=radial(a,t),q=radial(b,t);
   const [x,,z]=polar(edge,1.518,0);
   a.turn('enamel',green,x,0,z,[[.118,.285],[.114,.94],[.077,1.04],[.077,2.233],[.122,2.375],[.119,2.811]],8);
   for(const y of [.43,.969,1.109,2.167,2.321,2.572])b.turn('metal',gold,x,y,z,[[.079,-.024],[.122,0],[.106,.028]],8);
   const printPanel=(uv,y,d,w,h)=>print(b,uv,d*Math.sin(t),y,d*Math.cos(t),w,h,t);
   p('enamel',trim,0,.634,1.435,.981,.436,.047);
   q('wood',cream,0,.638,1.464,.871,.344,.013);
   q('enamel',green,0,.639,1.474,.832,.304,.011);
   q('metal',gold,0,.64,1.49,.161,.161,.017,pi/4);
   p('wood',oak,0,.964,1.433,1.201,.077,.31,0,travertine);
   p('enamel',green,0,2.294,1.419,1.132,.161,.134);
   p('enamel',green,0,2.652,1.468,1.203,.247,.06);
   if(i%2===0)printPanel(sign,2.65,1.501,1.142,.207);
   else printPanel(trimBand,2.651,1.501,1.135,.202);
   p('sun',0xffe3a1,0,4.295,.652,.451,.198,.031);
   for(const u of [-.174,0,.174])q('metal',bronze,u,4.295,.671,.016,.219,.015);
   if(i){
    p('glass',0xc5ece5,0,1.607,1.415,1.073,1.21,.013);
    q('enamel',green,0,1.918,1.433,1.07,.038,.047);
    for(const u of [-.275,.275])q('metal',gold,u,2.082,1.426,.019,.318,.031);
    if(i===2||i===4||i===6){
     q('wood',cream,0,1.47,1.346,.999,.938,.051);
     for(const u of [-1,1])for(const v of [-1,1])q('wood',white,u*.222,1.49+v*.19,1.383,.403,.343,.02,0,cards((u+1)+(v>0?1:0)));
    }else{
     for(const y of [1.012,1.314,1.62]){
      q('wood',oak,0,y,1.214,.982,.032,.349,0,travertine);
      for(let j=0;j<5;j++){
       const r=j*.172-.344;
       q('enamel',[0xa8592d,0xd0a544,0x7c412c][(j+i)%3],r,y+.117,1.257,.141,.205,.148);
       q('wood',cream,r,y+.123,1.334,.117,.105,.006);
       q('metal',gold,r,y+.224,1.257,.152,.025,.156);
      }
     }
    }
   }
   // Swept copper seams anchored at the octagon corners. A cast
   // scroll follows the brace from the column into the soffit.
   for(let j=0;j<roof.length-1;j++){
    const [r,y]=roof[j],[R,Y]=roof[j+1];
    b.line(j%2?0x75907b:0x607965,polar(edge,r+.005,y+.008),polar(edge,R+.005,Y+.008),.024);
   }
   b.line(gold,polar(edge,1.535,2.395),polar(edge,2.082,2.839),.022);
   const curl=grid(23,1,(u,v)=>{
    const a=u*tau*1.31-.37,r=.184-.152*u;
    return polar(edge,1.75+Math.cos(a)*(r+.025*v),2.669+Math.sin(a)*(r+.025*v));
   });
   b.add(curl,'metal',gold,0,0,0);
   const val=grid(24,1,(u,v)=>{
    const h=.062+.083*Math.abs(Math.sin(6*pi*u));
    return [(u-.5)*1.653,2.848-v*h,2.016];
   });
   b.add(val,'enamel',green,...polar(t,0,0),1,1,1,blank,[0,t,0]);
  }
  a.add(rod,'wood',cream,0,2.751,0,1.458,.061,1.458);
  b.turn('metal',gold,0,2.359,0,[[.193,0],[.176,.048],[.062,.118],[.034,.375]],10);
  b.add(orb,'sun',white,0,2.325,0,.141,.081,.141);
  INTERIORS.emitters.push({x:KX-1.29,y:2.218,z:KZ,floorY:apron,intensity:1.53,reach:4.85,colour:0xffe4b4});
  const service=counter(b.node,b,m);
  a.finish();
  return {house,ornament:b.finish(),service};
 }
 // The eight servings share a single mesh. Index zero is sold last.
 // The glass rises first; only the centred saucer can pass the opening.
 function tart(m){
  const group=new T.Group(),a=batch(group,m,'Lemon tart');
  a.turn('food',white,0,0,0,[[0,0],[.059,0],[.078,.013],[.081,.017],[.078,.02],[.06,.008],[0,.008]],24);
  const crust=grid(56,4,(u,v,i,j)=>{
   const d=[.052,.063,.066,.061,.055][j]+(i%2?.0027:-.0012);
   return polar(tau*u,d,[.007,.013,.038,.043,.026][j]);
  });
  a.add(crust,'food',0xad5520,0,0,0);
  a.turn('food',0xf7bd36,0,.027,0,[[.058,0],[.06,.007],[.057,.013],[.033,.016],[0,.016]],24);
  const creamPeak=grid(24,7,(u,v)=>{
   const r=.035*Math.pow(1-v,.8)*(1+.133*Math.sin(tau*(u*6+v*.94)));
   return [r*Math.cos(tau*u)+.01*v*v,.042+.046*v,r*Math.sin(tau*u)];
  });
  a.add(creamPeak,'food',0xffedd1,0,0,0);
  const peel=grid(14,1,(u,v)=>[.018+.016*Math.sin(tau*u),.058+.012*u+v*.004,.015*Math.cos(tau*u)]);
  a.add(peel,'food',0xffbc06,0,0,0);
  return a.finish().children[0].geometry;
 }
 function counter(house,b,m){
  b.box(green,0,.543,1.693,1.395,.725,.531);
  for(let j=0;j<21;j++)b.box(j%5===0?green:trim,(j-10)*.063,.592,1.966,.059,.609,.02,blank);
  b.metal(gold,0,.272,1.968,1.388,.072,.023);
  b.box(cream,0,.968,1.513,1.476,.126,1.14);
  b.metal(bronze,0,1.007,2.086,1.469,.029,.018);
  b.box(ink,0,1.074,1.356,.881,.082,.866);
  b.turn('metal',gold,0,1.112,1.358,[[0,0],[.374,0],[.377,.014],[.352,.029],[0,.029]],32);
  b.metal(ink,0,1.13,1.894,.236,.018,.463);
  for(const t of [-1,1]){
   b.metal(gold,.113*t,1.152,1.894,.009,.022,.46);
   b.add(cube,'glass',0xc0e0d5,.45*t,1.396,1.364,.021,.562,.852);
   b.metal(green,.45*t,1.396,.964,.033,.562,.05);
   b.add(cube,'glass',0xc0e0d5,.26*t,1.396,1.804,.242,.549,.015);
   b.metal(gold,.398*t,1.39,1.804,.023,.547,.039);
   b.metal(gold,.133*t,1.39,1.805,.016,.54,.027);
  }
  b.box(green,0,1.687,1.368,.963,.069,.958);
  b.box(trim,0,1.382,.953,.892,.548,.029);
  b.add(cube,'sun',white,0,1.64,1.448,.746,.027,.049);
  b.add(cube,'glass',0xc6dad7,0,1.544,1.804,.257,.204,.015);
  b.metal(gold,0,1.718,1.847,.946,.026,.012);
  b.metal(gold,0,1.99,1.448,.974,.426,.036);
  print(b,ticket,0,1.99,1.469,.936,.394);
  for(const side of [-1,1])b.line(gold,[side*.317,2.211,1.455],[side*.317,2.169,1.455],.008);
  print(b,strip,0,.659,1.985,1.158,.241);
  b.metal(ink,-.596,1.067,1.734,.206,.072,.264);
  b.metal(green,-.596,1.176,1.724,.066,.146,.064);
  b.metal(ink,-.596,1.24,1.765,.219,.195,.046,[-.726,0,0]);
  b.add(plane,'sun',0xcaf4cb,-.596,1.261,1.787,.155,.091,1,blank,[-.726,0,0]);
  for(let j=0;j<9;j++)b.box(j%2?cream:0xeed4a3,.583,1.038+j*.012,1.714,.201,.012,.283,blank,[0,.047*Math.sin(j),0]);
  const glass=batch(house,m,'Sliding shutter');
  glass.add(cube,'glass',0xdafaf3,0,1.275,1.822,.249,.315,.014);
  glass.metal(gold,0,1.119,1.822,.259,.019,.024);
  const door=glass.finish();
  const tray=new T.InstancedMesh(tart(m),m.food,capacity),o=new T.Object3D();
  tray.name='Lemon tart carousel';tray.receiveShadow=true;tray.frustumCulled=false;
  house.add(tray);
  let left=capacity,day=delivery(),phase='idle',progress=0;
  function delivery(){return weather.day-(weather.hour<6?1:0);}
  function pose(){
   const forward=phase==='return'?1-progress:phase==='opening'?progress:phase==='ready'?1:0;
   door.position.y=.226*T.MathUtils.smoothstep(forward,0,.37);
   const slide=.36*T.MathUtils.smoothstep(forward,.37,1);
   const turn=phase==='return'?T.MathUtils.smoothstep(progress,.63,1):1;
   tray.count=left;
   for(let k=0;k<left;k++){
    const angle=(k-left+turn)*tau/capacity;
    o.position.set(.271*Math.sin(angle),1.142,1.358+.271*Math.cos(angle)+(k===left-1&&phase!=='return'?slide:0));
    o.rotation.y=angle;o.updateMatrix();tray.setMatrixAt(k,o.matrix);
   }
   tray.instanceMatrix.needsUpdate=true;
  }
  function replenish(){
   if(day<delivery()&&phase==='idle'&&cityPowerAt(KX,KZ)){
    left=capacity;day=delivery();pose();
   }
  }
  function label(){
   replenish();
   if(phase==='ready')return 'TAKE LEMON TART';
   if(!cityPowerAt(KX,KZ))return 'CITRON · NO POWER';
   if(phase!=='idle')return phase==='return'?'TURNING TRAY':'SERVING';
   return left?'LEMON TART · $'+cost+' · '+left+' LEFT':'SOLD OUT · 06:00';
  }
  function buy(){
   replenish();
   if(phase==='ready'){
    left--;player.hp=Math.min(100,player.hp+6);
    phase='return'; progress=0;pose();
    toast('Lemon tart · Citron',1450);return;
   }
   if(phase!=='idle'||!left)return toast(label(),1250);
   if(payAtCounter(KX,KZ,'CITRON','Lemon tart',cost,0)){
    phase='opening';progress=0;pose();
   }
  }
  worksPanel(port.x,apron,port.z,label,buy,1.07);
  pose();
  return dt=>{
   replenish();
   if((phase!=='opening'&&phase!=='return')||!cityPowerAt(KX,KZ))return;
   progress=Math.min(1,progress+dt/(phase==='opening'?1.3:1.08));
   if(progress===1)phase=phase==='opening'?'ready':'idle';
   pose();
  };
 }
 // A bolted table parasol above the southern corner. Each paired spoke
 // runs from the slider on the pole to the crown or a canvas seam.
 function parasol(b,x,z){
  b.line(oak,[x,.91,z],[x,2.992,z],.023);
  b.turn('metal',gold,x,2.862,z,[[.063,0],[.071,.043],[.039,.118],[0,.164]],12);
  b.turn('metal',bronze,x,2.194,z,[[.041,0],[.061,.064],[.036,.131]],10);
  for(let i=0;i<10;i++){
   const t=i*tau/10,r=1.391,tint=i%2?0xc15a2e:cream;
   const canopy=grid(6,4,(u,v)=>{
    const s=(u-.5)*.617,span=(.021+v*(r-.021))*.9511/Math.cos(s);
    return polar(t+s,span,2.891-.485*v-.076*Math.sin(pi*u)*v);
   });
   b.add(canopy,'wood',tint,x,0,z);
   const hem=grid(6,1,(u,v)=>{
    const s=(u-.5)*.617;
    return polar(t+s,r*.9511/Math.cos(s),2.406-.076*Math.sin(pi*u)-v*(.074+.042*Math.sin(pi*u)));
   });
   b.add(hem,'wood',tint,x,0,z);
   const a=t-.309;
   const pt=(d,y)=>[x+d*Math.sin(a),y,z+d*Math.cos(a)];
   b.line(bronze,pt(0,2.864),pt(r,2.394),.011);
   b.line(gold,pt(0,2.28),pt(.72,2.62),.009);
  }
  round(KX+x,KZ+z,.034,.92,2.886);
  round(KX+x,KZ+z,1.395,2.204,3.026);
 }
 function terrace(root,m){
  const group=new T.Group();group.name='Park Street · limestone terrace';
  group.position.set(KX,0,KZ);root.add(group);
  const a=batch(group,m,'Wave paving'),b=batch(group,m,'Fixed garden furniture',2);
  const x0=301.14,z0=282.39,x1=307.87,z1=294.24;
  STREET.steps.push({x0,x1,z0,z1,y:apron});
  const w=(x1-x0)/3,d=(z1-z0)/5;
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
   a.add(plane,'wood',white,x0+(i+.5)*w-KX,apron,z0+(j+.5)*d-KZ,w,d,1,paving,[-E,0,0]);
  }
  for(const z of [z0,z1])a.box(stone,(x0+x1)/2-KX,.169,z-KZ,x1-x0,.03,.071);
  for(const x of [x0,x1])a.box(stone,x-KX,.169,(z0+z1)/2-KZ,.069,.03,z1-z0);
  function chair(x,z,t){
   const greenSeat=0x30604e;
   const pt=(u,y,v)=>[x+u*Math.cos(t)+v*Math.sin(t),y,z+v*Math.cos(t)-u*Math.sin(t)];
   b.add(rod,'enamel',greenSeat,x,.634,z,.228,.043,.228);
   for(const s of [-1,1]){
    for(const h of [-1,1]){
     b.line(greenSeat,pt(s*.157,.182,h*.156),pt(s*.11,.623,h*.122),.017);
     b.add(rod,'metal',bronze,...pt(s*.157,.191,h*.156),.035,.018,.035);
    }
    b.line(greenSeat,pt(.162*s,.591,-.139),pt(.182*s,.997,-.225),.016);
   }
   const arc=u=>pt(.182*Math.cos(u*pi),.998+.185*Math.sin(u*pi),-.225);
   for(let j=0;j<10;j++)b.line(greenSeat,arc(j/10),arc((j+1)/10),.016);
   for(const y of [.876,.958])b.add(cube,'wood',oak,...pt(0,y,-.211),.383,.052,.019,travertine,[0,t,0]);
   round(x+KX,z+KZ,.272,apron,1.189);
  }
  for(const [x,z,t] of [[-.83,-3.627,.33],[-1.616,3.519,-.52],[1.161,3.984,.515]]){
   b.turn('enamel',ink,x,apron,z,[[.275,0],[.27,.04],[.135,.079],[.079,.152],[.054,.211],
    [.043,.54],[.11,.637],[.281,.692]],14);
   b.turn('wood',cream,x,.851,z,[[0,0],[.414,0],[.431,.025],[.43,.056],[.408,.065],[0,.065]],24);
   b.turn('metal',gold,x,.899,z,[[.432,-.012],[.432,.009]],24);
   if(x>0)parasol(b,x,z);
   else{
    b.turn('enamel',trim,x,.916,z,[[.044,0],[.075,.028],[.063,.091],[.024,.123],[.034,.162]],10);
    for(let i=0;i<4;i++){
     const dx=.08*Math.sin(i*3.78),dz=.086*Math.cos(i*3.78),y=1.168+.019*i;
     b.line(green,[x,1.052,z],[x+dx,y,z+dz],.004);
     b.add(bead,'wood',i%2?0xf6b243:0xad482d,x+dx,y,z+dz,.036,.039,.04);
    }
   }
   round(KX+x,KZ+z,.431,apron,1.29);
   for(const s of [-1,1])chair(x+.807*s*Math.sin(t),z+.807*s*Math.cos(t),t+(s===1?pi:0));
  }
  // Drained terracotta tubs mark the two street-facing corners.
  const leaf=grid(5,2,(u,v)=>[u,.43*Math.sin(u*pi)+.11*Math.sin(2*pi*u)-.24*Math.abs(v-.5),(.5-v)*Math.sin(u*pi)]);
  for(const [x,z] of [[2.689,-4.939],[2.649,5.48],[-2.873,-5.06],[-2.91,5.525],[2.711,-2.25],[2.72,2.21]]){
   b.turn('wood',terracotta,x,apron,z,[[0,0],[.196,0],[.281,.393],[.301,.405],[.312,.478],[.267,.486],[.252,.435],[0,.435]],14);
   b.add(rod,'wood',0x342914,x,.63,z,.264,.021,.264);
   for(let j=0;j<22;j++){
    b.add(leaf,'enamel',j%3?0x3c6a36:0x72943d,x,.646,z,.441,.413,.107,blank,[0,j*2.38+x,.011+j*.048]);
   }
   for(let j=0;j<9;j++){
    const a=j*2.4,u=x+.221*Math.cos(a),v=z+.232*Math.sin(a),y=.906+.154*Math.sin(j*4.21);
    b.line(trim,[x,.643,z],[u,y,v],.005);
    b.add(bead,'wood',j%3?0xd55736:0xffae3b,u,y,v,.065,.046,.066);
   }
   round(KX+x,KZ+z,.316,apron,.923);
  }
  a.finish();return b.finish();
 }
 function build(B,x,z){
  if(B.i!==4||B.j!==4)return false;
  if(site)return true;
  orb=new T.SphereGeometry(1,10,6);bead=new T.SphereGeometry(1,7,4);
  const root=new T.Group(),m=materials();
  root.name='Park Street · Citron and shell fountain';
  const well=shellFountain(root,m,x,z),shop=kiosk(root,m),seating=terrace(root,m);
  site={well,shop,seating,m,x,z,clock:0};
  scene.add(root);root.updateMatrixWorld(true);
  tick(0,{pos:globalThis.DistrictTest?.start||port});
  return true;
 }
 function tick(dt,p){
  if(!site||!p)return;
  const {well,shop,m,x,z,seating}=site,q=p.car?.pos||p.pos;
  site.clock+=dt;
  const distance=Math.hypot(q.x-x,q.z-z),near=Math.hypot(q.x-KX,q.z-KZ);
  const gardenOn=cityPowerAt(x,z)&&CITY_WORKS.grid,shopOn=cityPowerAt(KX,KZ);
  const reach=QUALITY.level===2?40:28;
  well.carvings.visible=distance<reach+(well.carvings.visible?3:0);
  shop.ornament.visible=seating.visible=near<reach+(shop.ornament.visible?3:0);
  shop.house.visible=seating.parent.visible=near<121;well.group.visible=distance<126;
  m.sun.emissiveIntensity=shopOn?.31+weather.lamps*1.32:0;
  m.pool.emissiveIntensity=gardenOn?.17+weather.lamps*1.93:0;
  well.lamp.intensity=gardenOn?weather.lamps*1.83:0;
  well.refresh(site.clock,gardenOn,distance<65);
  if(distance<reach)well.wave(site.clock,well.landing);
  shop.service(dt);
 }
 return {build,places,tick};
})();
