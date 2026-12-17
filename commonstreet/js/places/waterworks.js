/* Tidewater Pump House. Reference sheets in Blender Sources/Coastal Renewal/
 * References/waterworks{,-skid}.png. The two bolted sets share a header. The separate
 * storm pump still belongs to the gallery. Dimensions in m, pressure in kPa,
 * rates in L/s. Head, load curve, shaft inertia and bleed rates are game estimates. */
globalThis.Waterworks=(()=>{
 const T=THREE,pi=Math.PI,tau=2*pi,H=pi/2,nominal=385;
 const clamp01=v=>Math.max(0,Math.min(1,v));
 function plant(powered,valve,pressure,head=8){
  return {powered,valve,pressure,sourceHead:head,inlet:0,rpm:powered&&valve&&head>1?1440:0,
   angle:0,sampleFlow:0,baseReturn:0,returnFlow:0,leaks:new Set(),units:[]};
 }
 // An inlet check valve holds the supply upstream of a stopped booster.
 // Service demand is sampled by city-services.js every 200 ms. A restricted
 // feed and line losses reduce head under load without reversing the main.
 function solve(s,dt,demand){
  const head=Number.isFinite(s.sourceHead)?Math.max(0,Math.min(24,s.sourceHead)):0;
  s.inlet=9.81*head/(1+.0015*demand*demand);
  const run=s.powered&&s.valve&&s.inlet>9.81;
  const target=run?1440:0,old=s.rpm,rate=run?3.6:2.2;
  s.rpm=target+(old-target)*Math.exp(-rate*dt);
  if(s.rpm<.01)s.rpm=0;
  // Integrate the exponential shaft response. The slow visual shutter makes
  // the stripes legible at low frame rates without changing pump head.
  s.angle=(s.angle+(target*dt+(old-s.rpm)/rate)*tau/600)%tau;
  const boost=(nominal-8*9.81)*(s.rpm/1440)**2;
  const pressure=run?clamp01((s.inlet+boost)/(nominal+.56*demand*demand)):0;
  s.pressure=pressure+(s.pressure-pressure)*Math.exp(-dt*(run?1.1:.84));
  if(!run&&s.pressure<.01)s.pressure=0;
  s.sampleFlow=0;
  for(const u of s.units){
   u.flow=u.open&&s.pressure>.01 ? .24*Math.sqrt(s.pressure) : 0;
   s.sampleFlow+=u.flow;
  }
 }
 function breakHydrant(p){
  const s=CITY_WORKS.plant;
  if(s&&!s.leaks.has(p)){s.leaks.add(p);CITY_SERVICES.next=0;}
 }
 function hydrantHead(p){
  const pressure=supplyAt(p.x,p.z)?.pressure??CITY_WORKS.pressure*nominal;
  return pressure>4?Math.sqrt(clamp01(pressure/nominal)):0;
 }
 function leakRate(p){return p.spray>0?14*hydrantHead(p):0;}
 function tick(w,dt,pos,power){
  const s=w.plant;
  s.powered=power;s.valve=w.valve;
  for(const p of s.leaks){
   p.spray=Math.max(0,p.spray-dt);
   if(!p.spray){s.leaks.delete(p);CITY_SERVICES.next=0;}
  }
  solve(s,dt,CITY_SERVICES.root?.draw??0);
  w.pressure=s.pressure;
  s.baseReturn=w.pressure>.10 ? .14*w.pressure : 0;
  s.returnFlow=s.baseReturn+s.sampleFlow;
  for(const machine of CITY_MACHINES.washers)s.returnFlow+=machine.discharge;
  // Keep the circuits alive when the interior is out of view.
  s.header.visible=(pos.x-343)**2+(pos.z-281)**2<60**2;
  s.battens.emissiveIntensity=power?1.72:0;
  if(s.skirt&&s.header.visible){
   const wet=clamp01(typeof weather==='undefined'?0:weather.wetness??0);
   s.skirt.roughness=.83-.39*wet;
   s.skirt.color.setScalar(1-.32*wet);
  }
  for(const u of s.units){
   const near=(pos.x-u.root.position.x)**2+(pos.z-u.root.position.z)**2<55**2;
   u.root.visible=near;
   if(near)pose(u,s,dt);
  }
 }

 const blue=0x335885,green=0x344f43,edge=0x516959,iron=0x454542,black=0x171d20,
       silver=0xb1b1a9,gold=0xbd8d46,yellow=0xe5a52e,red=0xcd3929,ivory=0xf2e9d0;
 const origin=[0,0,0],X=[0,0,-H],Z=[H,0,0],vec=p=>new T.Vector3(...p);
 function mesh(parent,name,geometry,material,p=origin){
  const m=new T.Mesh(geometry,material);
  m.name=name;m.position.fromArray(p);parent.add(m);
  m.castShadow=m.receiveShadow=!material.transparent;return m;
 }
 // One atlas for baked enamel, bright machined metal, oxidised iron and rubber.
 // Fine casting pits and mottled wear remain in material space as the sun moves.
 function finish(service){
  const n=128,pixels=new Uint8Array(n*n*4*4),mask=new Uint8Array(pixels.length);
  let seed=32491;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let j=0;j<n;j++)for(let i=0;i<n*4;i++){
   const k=i>>7,u=i%128,offset=4*(j*n*4+i),r=rand();
   const v=Math.floor(230+25*r-(k===1?8*Math.sin(j*4):k===2?18*rand():0));
   pixels.set([v,v,v,255],offset);
   mask.set([0,[106,55+u*.63,154,205][k]+r*26,[65,198,126,0][k],255],offset);
  }
  // Concentrate chips near the two end collars. The edges of V are the
  // wrapped seam of a curved tube, so never draw a line of wear along V.
  // A cylindrical header stretches a full atlas tile over its length. The
  // service study uses plain enamel and physical wear at the joint instead.
  if(!service)for(const k of [0,2])for(let i=0;i<105;i++){
   const x=rand()>.47?(rand()>.5?5:122)+8*(rand()-.5):4+rand()*119;
   const y=4+rand()*119,radius=.55+rand()*1.58;
   for(let j=0;j<14;j++){
    const a=rand()*tau,r=rand()*radius;
    const o=4*(Math.round(y+r*Math.sin(a))*4*n+k*n+Math.round(x+r*Math.cos(a)));
    if(rand()<.26)continue;
    const v=rand()>.65?215:108;
    pixels.set([v,v*.68,v*.43,255],o);mask.set([0,182,110,255],o);
   }
  }
  function texture(data){
   const t=new T.DataTexture(data,4*n,n,T.RGBAFormat);
   t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
   t.needsUpdate=true;return t;
  }
  const map=texture(pixels),data=texture(mask);map.encoding=T.sRGBEncoding;
  return new T.MeshStandardMaterial({vertexColors:true,map,metalness:1,roughness:1,
   roughnessMap:data,metalnessMap:data,bumpMap:map,bumpScale:.00022});
 }
 // Static castings and hardware are batched per subassembly in local space.
 function casting(parent,name,material,pivot=origin){
  const shapes=[];
  function add(g,p,c,rotation){
   if(rotation)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
   g.translate(...p);
   const k=c===gold||c===silver?1:c===iron?2:c===black?3:0;
   const uv=g.attributes.uv,color=new T.Color(c).convertSRGBToLinear(),a=new Float32Array(uv.count*3);
   // Individual hex heads sample different areas of brushed or tarnished steel.
   const bolt=c===silver&&g.parameters?.radialSegments===6;
   const patina=bolt ? .5+.5*Math.sin(117*p[0]+147*p[1]+73*p[2]):0;
   if(bolt)color.lerp(new T.Color(0x936643).convertSRGBToLinear(),.58*patina);
   for(let i=0;i<uv.count;i++){
    const u=bolt ? .74*patina+.24*uv.getX(i):uv.getX(i);
    uv.setXY(i,(k+.012+.976*u)*.25,.012+.976*uv.getY(i));color.toArray(a,i*3);
   }
   g.setAttribute('color',new T.BufferAttribute(a,3));shapes.push(g);
  }
  function box(p,d,c,r){add(new T.BoxGeometry(...d),p,c,r);}
  function rod(p,r,l,c,rotation,n=24,top=r){add(new T.CylinderGeometry(top,r,l,n),p,c,rotation);}
  function ring(p,r,t,c,rotation,n=28){add(new T.TorusGeometry(r,t,6,n),p,c,rotation);}
  function pipe(points,r,c,n=18){
   add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),n,r,r>.05?16:8),origin,c);
  }
  function seal(){
   const g=new T.BufferGeometry(),index=[];
   let count=0;
   for(const shape of shapes){
    for(const i of shape.index.array)index.push(i+count);
    count+=shape.attributes.position.count;
   }
   for(const key of ['position','normal','uv','color']){
    const size=key==='uv'?2:3,attr=new Float32Array(count*size);
    let offset=0;
    for(const shape of shapes){
     const a=shape.attributes[key].array;
     attr.set(a,offset);offset+=a.length;
    }
    g.setAttribute(key,new T.BufferAttribute(attr,size));
   }
   g.setIndex(index);shapes.forEach(g=>g.dispose());return mesh(parent,name,g,material,pivot);
  }
  return {box,rod,ring,pipe,seal};
 }

 function flange(b,p,r,axis,color=blue){
  const rot=axis===0?X:axis===2?Z:null;
  const at=(x,y,z)=>p.map((v,i)=>v+[x,y,z][(i+3-axis)%3]);
  b.rod(at(0,0,0),r*.94,.016,black,rot);
  for(const sign of [-1,1]){
   b.rod(at(sign*.021,0,0),r,.029,color,rot);
   for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8;
    b.rod(at(sign*.044,.84*r*Math.sin(a),.84*r*Math.cos(a)),.011,.018,silver,rot,6);
   }
  }
 }
 function dialArtwork(kind){
  const material=new T.MeshStandardMaterial({color:new T.Color(ivory).convertSRGBToLinear(),roughness:.48});
  if(typeof document==='undefined')return material;
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  const plate=kind==='plate',h=plate?112:512;
  canvas.width=512;canvas.height=h;
  g.fillStyle='#f4ebce';g.fillRect(0,0,512,h);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#212527';
  if(plate){
   g.font='bold 66px Georgia, serif';g.fillText('TIDEWATER',256,58,428);
   g.lineWidth=5;g.strokeRect(5,5,502,h-10);
   for(const x of [26,486]){g.beginPath();g.arc(x,h/2,10,0,tau);g.fill();}
  }else{
   const inlet=kind==='Inlet';
   for(let i=0;i<=50;i++){
    const a=(-.75+1.5*i/50)*pi,major=i%5===0;
    g.save();g.translate(256,256);g.rotate(a);
    g.fillStyle=i>44?'#9a361b':'#243530';g.fillRect(major?-4:-2,-226,major?8:4,major?32:18);g.restore();
    if(major){
     g.font='bold 32px Georgia, serif';g.fillText(i*(inlet?5:10),256+164*Math.sin(a),256-164*Math.cos(a));
    }
   }
   g.font='bold 34px Georgia, serif';g.fillText('kPa',256,335);
   g.font='bold 26px Arial, sans-serif';g.fillText(kind.toUpperCase(),256,401);
  }
  const t=material.map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);t.encoding=T.sRGBEncoding;
  return material;
 }
 function gauge(parent,b,mat,kind,x,y,z,base){
  b.rod([x,(y+base)/2,z],.013,y-base,gold,null,12);
  b.rod([x,base+.028,z],.022,.037,gold,null,6);
  b.rod([x,y-.078,z],.021,.04,silver,null,6);
  b.rod([x,y,z],.083,.05,gold,Z,40);
  b.ring([x,y,z+.025],.078,.006,gold,null,40);
  b.ring([x,y,z+.026],.071,.002,iron,null,40);
  mesh(parent,kind+' dial',new T.CircleGeometry(.073,40),dialArtwork(kind),[x,y,z+.026]);
  const hand=casting(parent,kind+' needle',mat,[x,y,z+.029]);
  hand.box([0,.019,0],[.004,.086,.002],red);
  hand.box([0,-.012,0],[.009,.022,.0025],iron);
  hand.rod(origin,.006,.006,gold,Z,12);hand.seal();
 }
 function frame(parent,mat){
  const b=casting(parent,'Anchor rails, bedplate and drain grate',mat);
  b.box([0,.116,0],[2.21,.16,.815],iron);
  for(const y of [.042,.201])b.box([0,y,0],[2.222,.018,.831],iron);
  for(const x of [-1.048,1.048])for(const z of [-.365,.365]){
   b.box([x,.018,z],[.165,.036,.176],iron);
   b.rod([x,.215,z],.032,.012,silver);
   b.rod([x,.234,z],.022,.032,silver,null,6);
  }
  b.box([.977,.213,.13],[.184,.008,.31],black);
  for(let k=-3;k<=3;k++)b.box([.977+k*.027,.22,.13],[.007,.009,.305],silver);
  for(let k=-6;k<=6;k++)b.box([.977,.22,.13+k*.025],[.18,.008,.005],silver);
  for(const x of [-.755,-.365,.296]){
   const fx=x>0;
   for(const sign of [-1,1]){
    b.box([x,.241,sign*.196],[fx?.209:.151,.06,.13],green);
    b.box([x,.34,sign*.156],[fx?.103:.086,.216,.08],green,[sign*-.39,0,0]);
    for(const dx of [-1,1])b.rod([x+dx*(fx?.075:.055),.278,sign*.212],.017,.025,silver,null,6);
   }
  }
  b.box([0,.126,.411],[.375,.091,.016],gold);
  b.seal();
  mesh(parent,'Pump nameplate',new T.PlaneGeometry(.361,.079),dialArtwork('plate'),[0,.126,.420]);
 }
 function motor(parent,mat){
  const b=casting(parent,'Finned stator and cooling guard',mat);
  b.rod([-.56,.57,0],.241,.624,green,X,40);
  for(let i=0;i<34;i++){
   const a=tau*i/34;
   b.box([-.56,.57+.252*Math.cos(a),.252*Math.sin(a)],[.579,.052,.009],green,[a,0,0]);
  }
  for(const x of [-.866,-.253]){
   b.rod([x,.57,0],.274,.032,green,X,40);
   b.ring([x,.57,0],.266,.01,edge,[0,H,0],40);
  }
  b.rod([-.215,.57,0],.241,.059,green,X,32,.178);
  b.rod([-.953,.57,0],.258,.161,green,X,40,.28);
  b.rod([-1.037,.57,0],.21,.012,black,X,32);
  for(let i=1;i<=9;i++)b.ring([-1.065,.57,0],.023*i,.0027,silver,[0,H,0],40);
  for(let i=0;i<4;i++)b.box([-1.069,.57,0],[.006,.459,.007],silver,[i*pi/4,0,0]);
  for(let i=0;i<8;i++){
   const a=tau*i/8;
   b.rod([-1.054,.57+.23*Math.cos(a),.23*Math.sin(a)],.012,.04,silver,X,6);
  }
  for(const x of [-.82,-.292]){
   b.box([x,.841,0],[.04,.052,.035],green);
   b.ring([x,.894,0],.03,.009,edge);
  }
  b.box([-.594,.853,0],[.22,.092,.145],green);
  b.box([-.594,.929,0],[.328,.119,.242],green);
  b.box([-.594,.995,0],[.337,.018,.25],edge);
  for(const dx of [-.137,.137])for(const dz of [-.095,.095])b.rod([-.594+dx,1.009,dz],.009,.013,silver,null,6);
  for(const x of [-.7,-.642]){
   b.rod([x,.916,.141],.025,.043,silver,Z,6);
   b.pipe([[x,.916,.155],[x,.882,.222],[x,.77,.301],[x,.54,.323],[x,.218,.334]],.019,black);
   b.rod([x,.228,.334],.029,.033,silver,null,6);
  }
  b.box([-.67,.551,.343],[.118,.022,.012],silver);b.seal();
  const rotor=casting(parent,'Fan and drive shaft',mat,[0,.57,0]);
  rotor.rod([-.026,0,0],.063,.38,silver,X);
  rotor.rod([-.058,0,0],.115,.202,iron,X);
  rotor.rod([-1.052,0,0],.038,.012,silver,X);
  for(let i=0;i<7;i++){
   const a=tau*i/7;
   rotor.box([-1.052,.119*Math.cos(a),.119*Math.sin(a)],[.008,.153,.046],i===0?yellow:silver,[a,0,0]);
   rotor.box([-.058,.116*Math.cos(a),.116*Math.sin(a)],[.187,.005,.029],silver,[a,0,0]);
  }
  rotor.seal();
  const cage=casting(parent,'Vented coupling guard',mat);
  for(const z of [-.157,.157]){
   cage.box([-.065,.229,z],[.22,.038,.061],iron);
   for(const x of [-.166,.036])cage.box([x,.409,z],[.014,.332,.013],yellow);
   for(let i=0;i<13;i++)cage.box([-.065,.255+.025*i,z],[.208,.011,.01],yellow);
  }
  for(let i=0;i<16;i++){
   const a=pi*(i+.5)/16;
   cage.box([-.065,.57+.157*Math.sin(a),.157*Math.cos(a)],[.208,.015,.01],yellow,[-a,0,0]);
  }
  for(let i=0;i<=10;i++){
   const x=-.166+i*.0202;
   for(const z of [-.157,.157])cage.box([x,.409,z],[.007,.332,.009],yellow);
   cage.ring([x,.57,0],.157,.005,yellow,[0,H,0],24);
  }
  cage.seal();
 }
 function pump(parent,mat){
  const b=casting(parent,'Cast volute and bearing block',mat);
  b.rod([.112,.57,0],.16,.16,green,X,36);
  b.rod([.294,.57,0],.291,.205,green,X,48);
  b.ring([.294,.57,0],.238,.095,green,[0,H,0],48);
  b.ring([.294,.57,0],.328,.009,edge,[0,H,0],48);
  b.rod([.406,.57,0],.226,.041,green,X,40);
  b.rod([.457,.57,0],.184,.083,green,X,40,.096);
  for(const x of [.189,.431])for(let i=0;i<12;i++){
   const a=tau*i/12;
   b.rod([x,.57+.202*Math.cos(a),.202*Math.sin(a)],.015,.026,silver,X,6);
  }
  b.rod([.291,.858,0],.105,.19,green);
  b.rod([.093,.827,0],.013,.212,gold);
  b.rod([.093,.919,0],.04,.083,gold);
  b.ring([.093,.958,0],.042,.007,gold);
  b.pipe([[.09,.792,0],[.152,.8,0],[.217,.79,0]],.008,gold);
  b.pipe([[.171,.584,.206],[.175,.587,.331],[.408,.587,.334],[.423,.57,.208]],.008,gold);
  b.seal();
  const line=casting(parent,'Suction elbow and discharge spool',mat);
  line.pipe([[.474,.57,0],[.587,.57,0],[.67,.564,0],[.744,.502,0],[.768,.431,0],[.768,.211,0]],.089,blue);
  flange(line,[.512,.57,0],.124,0);flange(line,[.768,.264,0],.132,1);
  line.pipe([[.291,.922,0],[.291,.989,0],[.319,1.086,0],[.394,1.153,0],[.486,1.17,0],[.61,1.17,0],[1.11,1.17,0]],.081,blue,26);
  flange(line,[.291,.94,0],.135,1);flange(line,[.59,1.17,0],.123,0);
  flange(line,[1.071,1.17,0],.124,0);line.rod([1.108,1.17,0],.064,.005,black,X);
  line.rod([.652,.653,-.139],.023,.88,iron);
  line.box([.652,1.079,-.079],[.084,.031,.21],iron);
  line.box([.652,.23,-.139],[.12,.04,.106],iron);
  gauge(parent,line,mat,'Inlet',.62,.795,0,.638);
  gauge(parent,line,mat,'Delivery',.773,1.385,0,1.24);
  line.seal();
  const tap=casting(parent,'Sampling cock and tundish',mat);
  tap.rod([.903,1.031,0],.023,.141,gold);
  tap.rod([.903,1.067,0],.035,.046,gold,null,6);
  tap.pipe([[.903,.966,0],[.92,.966,.08],[.974,.946,.13],[.977,.882,.13]],.015,gold);
  tap.rod([.977,.885,.13],.021,.026,gold);
  tap.rod([.903,1.021,.03],.012,.063,gold,Z);
  tap.rod([.977,.283,.13],.033,.131,gold);
  tap.rod([.977,.398,.13],.033,.119,iron,null,28,.099);
  for(let i=0;i<6;i++)tap.ring([.977,.345+i*.022,.13],.04+i*.012,.003,silver,[H,0,0]);
  tap.ring([.977,.459,.13],.099,.007,gold,[H,0,0]);
  tap.rod([.977,.459,.13],.091,.003,black);
  tap.seal();
  const lever=casting(parent,'Test valve',mat,[.903,1.021,.063]);
  lever.box([.055,0,0],[.112,.011,.015],red);lever.rod(origin,.015,.021,gold,Z,6);lever.seal();
  const water=new T.MeshStandardMaterial({color:0xd4eef7,roughness:.09,metalness:.18,transparent:true,opacity:.46,depthWrite:false});
  const ripples=new Uint8Array(8*64*4);
  for(let i=0;i<512;i++){
   const y=i>>3,x=i%8;
   const glint=Math.sin(x*2.36+Math.sin(y*.589))+Math.cos(y*1.27+x*.54);
   ripples.set([224,245,255,144+54*glint],4*i);
  }
  const t=water.map=new T.DataTexture(ripples,8,64,T.RGBAFormat);
  t.magFilter=t.minFilter=T.LinearFilter;t.wrapT=T.RepeatWrapping;t.needsUpdate=true;
  mesh(parent,'Sample stream',new T.CylinderGeometry(.008,.0048,.416,10),water,[.977,.666,.13]);
  mesh(parent,'Splash ring',new T.TorusGeometry(.048,.0026,6,20),water,[.977,.464,.13]).rotation.x=H;
 }
 function skid(service=false){
  const root=new T.Group(),mat=finish(service);
  root.name='Tidewater booster';
  frame(root,mat);motor(root,mat);pump(root,mat);return root;
 }
 function attach(root,s,open){
  const get=name=>root.getObjectByName(name);
  const u={root,open,flow:0,phase:0,shaft:get('Fan and drive shaft'),lever:get('Test valve'),
   stream:get('Sample stream'),splash:get('Splash ring'),inlet:get('Inlet needle'),outlet:get('Delivery needle')};
  s.units.push(u);return u;
 }
 function pose(u,s,dt){
  u.shaft.rotation.x=s.angle;u.lever.rotation.z=u.open?0:H;
  u.inlet.rotation.z=(.5-s.inlet/250)*pi*1.5;
  u.outlet.rotation.z=(.5-s.pressure*nominal/500)*pi*1.5;
  u.stream.visible=u.splash.visible=u.flow>0;
  u.phase=(u.phase+dt*3)%1;
  u.stream.material.map.offset.y=u.phase;
  u.stream.scale.x=u.stream.scale.z=Math.sqrt(u.flow/.24)*(1+.07*Math.sin(tau*u.phase));
  u.splash.scale.setScalar(.4+1.25*u.phase);
 }
 // A local workshop instance never writes to the running city's circuits.
 const exhibits=new WeakMap();
 function exhibit({powered=true,valve=true,sourceHead=8}={}){
  const root=skid(),s=plant(powered,valve,powered&&valve&&sourceHead>1?1:0,sourceHead);
  attach(root,s,valve);exhibits.set(root,s);
  advance(root,0);return root;
 }
 function setPower(root,on){exhibits.get(root).powered=!!on;}
 function setValve(root,on){
  const s=exhibits.get(root);s.valve=s.units[0].open=!!on;
  advance(root,0);
 }
 function advance(root,dt){
  const s=exhibits.get(root),u=s.units[0];
  solve(s,dt,s.sampleFlow);pose(u,s,dt);
  return {inlet:s.inlet,delivery:s.pressure*nominal,rpm:s.rpm,flow:u.flow};
 }

 // Recessed trench grates and paint are flush with the existing walkable slab.
 // Narrow covers on the window piers stay inside the wall's 27 cm clearance.
 function hall(s,ground,mat){
  const b=casting(s.header,'Window liners, cable trays and channel drains',mat);
  const trim=0x596455,plaster=0xc5b699;
  for(const [lo,hi] of [[335.27,348.14],[349.86,362.73]]){
   const x=(lo+hi)/2;
   b.box([x,.405,276.264],[hi-lo,.47,.011],trim);
   b.box([x,.607,276.266],[hi-lo,.027,.013],gold);
  }
  b.box([335.264,.405,288],[.011,.47,23.46],trim);
  b.box([335.266,.607,288],[.013,.027,23.46],gold);
  b.box([349,3.92,276.264],[27.46,.68,.011],plaster);
  b.box([335.264,3.92,288],[.011,.68,23.46],plaster);
  for(let i=1;i<=3;i++){
   for(const x of [335+i*3.285,349.86+i*3.285])
    b.box([x,2.10,276.264],[.39,2.92,.011],plaster);
  }
  for(let i=1;i<7;i++)b.box([335.264,2.1,276+i*24/7],[.011,2.92,.39],plaster);
  for(const z of [278.1,283.2,288.3,293.4,298.5]){
   b.box([349,4.159,z],[27.46,.202,.081],trim);
   b.box([349,4.06,z],[27.46,.028,.184],trim);
  }
  for(const x of [339.4,343.4]){
   const z=281.185;
   b.box([x,ground+.002,z],[2.29,.004,.155],black);
   for(const dz of [-.08,.08])b.box([x,ground+.003,z+dz],[2.32,.006,.019],iron);
   for(let k=-24;k<=24;k++)b.box([x+.046*k,ground+.005,z],[.024,.004,.148],silver);
   for(const dx of [-1.095,1.095])b.box([x+dx,.453,280.987],[.086,.049,.013],yellow);
  }
  // Fluorescent fixtures use the three pooled interior lights, with municipal
  // breaker and floor selection shared with shops. No new scene lights.
  s.battens=new T.MeshStandardMaterial({color:0xa29e95,emissive:0xffe1a8,emissiveIntensity:s.powered?1.72:0});
  const diffusers=casting(s.header,'Tidewater strip lights',s.battens);
  for(const [z,xs] of [[280.88,[339.4,343.4,355.85]],[295.7,[339.5,349,357.8]]]){
   b.box([349,4.179,z],[27.46,.139,.103],iron);
   for(const x of xs){
    for(const dx of [-.55,.55])b.rod([x+dx,3.871,z],.013,.49,iron,null,8);
    b.box([x,3.607,z],[1.53,.072,.24],trim);
    for(const dz of [-.052,.052])diffusers.box([x,3.549,z+dz],[1.437,.057,.068],ivory);
    INTERIORS.emitters.push({x,y:3.34,z,municipal:true,floorY:ground,colour:0xffe9c4,intensity:1.42,reach:7.5});
   }
  }
  diffusers.seal();
  // Painted backing boards for the hall name, header flow and gallery route.
  b.box([341.52,3.88,276.282],[4.86,.49,.02],green);
  b.box([343.1,1.65,279.416],[.94,.171,.018],green);
  b.box([349,3.101,276.282],[1.53,.352,.02],green);
  b.box([356.65,3.833,276.282],[3.12,.407,.02],green);
  b.seal();
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const g=canvas.getContext('2d'),labels=new T.BufferGeometry(),p=[],uv=[],indices=[];
  const rows=[
   ['T I D E W A T E R    /    P U M P   H A L L',341.52,3.88,276.296,4.71,.448],
   ['CLEAN WATER   ➜',343.1,1.65,279.429,.901,.154],
   ['EXIT',349,3.101,276.296,1.39,.317],
   ['GALLERY   ▾',356.65,3.833,276.296,2.95,.366],
   ['P - 01',338.8,.316,280.984,.78,.192],
   ['P - 02',342.8,.316,280.984,.78,.192],
   ['TEST TAP',340.16,.316,280.984,.62,.136],
   ['TEST TAP',344.16,.316,280.984,.62,.136]
  ];
  g.textAlign='center';g.textBaseline='middle';g.font='bold 93px Arial, sans-serif';
  for(const [i,[text,x,y,z,w,h]] of rows.entries()){
   g.fillStyle=i<4?'#f7edd2':'#2c423c';
   const width=Math.min(1000,g.measureText(text).width+18),u=width/2048;
   g.fillText(text,512,i*128+66,width-16);
   const top=1-i/8,base=4*i;
   p.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);
   uv.push(.5-u,top-.125,.5+u,top-.125,.5+u,top,.5-u,top);
   indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  labels.setAttribute('position',new T.Float32BufferAttribute(p,3));
  labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2));labels.setIndex(indices);labels.computeVertexNormals();
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;
  mesh(s.header,'Painted station lettering',labels,new T.MeshStandardMaterial({map,transparent:true,depthWrite:false}));
  // Broken paint and traces of repeated wash-downs at the two concrete feet.
  const slab=document.createElement('canvas');slab.width=1024;slab.height=512;
  const c=slab.getContext('2d');let seed=1904;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.scale(80,80);c.translate(-335.3,-276.3);
  for(const x of [339.4,343.4]){
   for(let i=0;i<168;i++){
    const u=x+3*(rand()-.5),v=280.4+1.58*(rand()-.5),r=.15+rand()*.75;
    const fade=c.createRadialGradient(u,v,0,u,v,r);
    fade.addColorStop(0,i%3?'#45342220':'#84552318');fade.addColorStop(1,'#57463800');
    c.fillStyle=fade;c.fillRect(u-r,v-r,2*r,2*r);
   }
   c.lineWidth=.043;c.strokeStyle='#c69538cf';c.strokeRect(x-1.402,279.57,2.804,1.889);
   c.fillStyle='#4e403d60';
   for(let i=0;i<750;i++)c.fillRect(x+3.25*(rand()-.5),280.42+2.23*(rand()-.5),.006+.028*rand(),.009+.018*rand());
  }
  const grime=new T.CanvasTexture(globalThis.CityTextures?.fit?.(slab)??slab);grime.encoding=T.sRGBEncoding;grime.anisotropy=4;
  const floor=new T.PlaneGeometry(12.8,6.4);floor.rotateX(-H);
  const wear=new T.MeshStandardMaterial({map:grime,transparent:true,depthWrite:false,roughness:.52});
  mesh(s.header,'Worn pump bay outlines',floor,wear,[341.7,ground+.001,279.5]).receiveShadow=true;
 }

 // Pump records face the service side of the existing sump cabinet. Keep the
 // actual level indicator and the panel approach clear. All cards are fixed.
 function serviceBay(s,ground,mat){
  const b=casting(s.header,'Service desk, pump seats and gallery route',mat);
  const x=340.725;
  b.box([x,1.348,284.675],[.85,.016,.75],edge);
  b.box([x,.216,284.675],[.852,.092,.752],iron);
  // Field books are secured on a stepped steel desk with two spring clips.
  // Lower edge 1.356 m, rear height 1.63 m. The front bears on the cap.
  const angle=-1.02,h=.532,dy=Math.cos(angle),dz=Math.sin(angle);
  const y=1.356+h*dy/2,z=284.696;
  const normal=(x,v,d)=>[x,y+v*dy-d*dz,z+v*dz+d*dy];
  b.box(normal(x,0,-.008),[.804,h,.016],green,[angle,0,0]);
  const back=normal(x,.226,-.016);
  b.box([x,(1.356+back[1])/2,back[2]],[.772,back[1]-1.356,.017],edge);
  for(const q of [-1,1]){
   const u=x+q*.19;
   b.box(normal(u,0,.008),[.346,.486,.016],iron,[angle,0,0]);
   b.box(normal(u,0,.02),[.316,.44,.008],ivory,[angle,0,0]);
   b.box(normal(u,.207,.029),[.13,.043,.011],silver,[angle,0,0]);
   b.box([x+q*.321,.802,285.056],[.038,.994,.012],edge);
   for(const a of [.338,1.263])b.rod([x+q*.321,a,285.065],.01,.009,silver,Z,6);
  }
  STATIC.push({x0:x-.425,x1:x+.425,z0:284.30,z1:285.05,y0:1.34,h:1.65});
  b.box([x,1.193,285.056],[.48,.135,.012],green);
  b.box([340.72,.856,285.054],[.158,.50,.008],black);
  for(let i=0;i<9;i++)b.box([340.85,.63+i*.06,285.057],[i%4?.033:.056,.006,.014],ivory);

  // The stair comes up at its south end. Paint a flush route to the taps.
  const stripe=(x,z,w,d)=>b.box([x,ground+.0006,z],[w,.0012,d],0xb28d4e);
  stripe(349.07,291.32,13.86,.046);stripe(342.163,287.12,.046,8.354);
  stripe(342.34,282.92,4.046,.046);
  stripe(341.54,285.52,1.20,.046);
  for(const u of [340.34,344.34])stripe(u,282.20,.046,1.394);
  // Carry the existing WATER MAIN board from the delivery bend.
  b.box([345.2,2.22,282.351],[2.42,.42,.03],iron);
  b.box([345.58,1.666,282.34],[.045,.7,.044],iron);
  b.box([346.29,1.638,282.356],[.045,.754,.044],iron);
  STATIC.push({x0:344.87,x1:345.53,z0:282.667,z1:282.753,y0:.82,h:1.48});
  for(const u of [339.4,343.4]){
   // Existing 36 mm shims under each corner, flange underside at +33 mm.
   b.box([u,.4965,280.4],[1.931,.033,.787],0x70695b);
   for(const sign of [-1,1]){
    b.box([u+sign*1.03,.4965,280.4],[.129,.033,.551],0x70695b);
    b.box([u+sign*1.142,ground+.003,281.185],[.024,.006,.147],iron);
    for(const side of [-1,1])b.rod([u+sign*1.142,ground+.006,281.185+side*.053],.006,.002,silver,null,6);
   }
  }
  // Tiny worn washer seats coincide with actual bolt axes, not the tube UVs.
  for(const [x,i,side] of [[340.55,0,1],[341.96,2,-1],[344.36,7,1],[344.36,1,-1]]){
   const a=tau*(i+.5)/8;
   b.rod([x+side*.0355,1.65+.15624*Math.sin(a),279.27+.15624*Math.cos(a)],.016,.0018,0x967355,X,9);
  }
  // The yard rail is fixed into an 80 mm concrete curb. End shoes remain
  // entirely on it. Close the last, shorter bay under the existing top rail.
  for(const z of [302.6,309.7]){
   for(let i=0;i<=16;i++){
    const x=i===16?360.76:335.1+i*1.65;
    if(i===16)b.rod([x,1.01,z],.024,1.18,edge,null,10);
    b.box([i===0?x+.04:x,.429,z],[.079,.018,.077],iron);
    if(i>0)b.rod([x,.46,z],.033,.044,edge,null,10);
   }
  }
  // A folded splash guard at the foot of the south corrugated wall. The
  // street drain has no plumbing here, so do not fake a discharge point.
  s.skirt=new T.MeshStandardMaterial({vertexColors:true});
  const apron=casting(s.header,'Yard flashing',s.skirt);
  for(let i=0;i<10;i++){
   const u=336.4+i*2.8;
   apron.box([u,.288,300.046],[2.792,.280,.014],i%3?0x727778:0x76797a);
   apron.box([u,.44,300.053],[2.798,.027,.043],0x778182,[.32,0,0]);
   for(const dx of [-1.31,0,1.31])b.rod([u+dx,.382,300.056],.012,.008,silver,Z,6);
  }
  apron.seal();
  b.seal();
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');sheet.width=768;sheet.height=640;
  const g=sheet.getContext('2d');
  for(let i=0;i<2;i++){
   const left=i*384;
   g.fillStyle='#eee6cc';g.fillRect(left,0,384,526);
   g.fillStyle='#344b41';g.font='bold 54px Arial';g.fillText('P-0'+(i+1),left+28,108);
   g.font='bold 23px Arial';g.fillText('TEST TAP     /     kPa',left+28,155);
   g.font='19px Arial';g.fillText('TIME        INLET        DELIVERY',left+28,202);
   g.fillStyle='#847661';
   for(let j=0;j<8;j++)g.fillRect(left+27,216+j*39,330,2);
   for(const x of [108,208])g.fillRect(left+x,216,2,274);
  }
  g.fillStyle='#304943';g.fillRect(0,528,768,112);
  g.fillStyle='#f1e6cb';g.font='bold 83px Arial';g.textAlign='center';g.fillText('SUMP',384,616);
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const stock=new T.MeshStandardMaterial({map,roughness:.79});
  function label(name,p,w,h,u,v,du,dv,tilt){
   const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(u+du*uv.getX(i))/768,1-(v+dv*(1-uv.getY(i)))/640);
   mesh(s.header,name,g,stock,p).rotation.x=tilt;
  }
  for(let i=0;i<2;i++)label('P-0'+(i+1)+' service card',normal(x-.19+i*.38,0,.025),.31,.433,4+384*i,4,376,515,angle);
  label('Storm sump level',[x,1.193,285.063],.468,.122,148,530,472,108,0);
 }

 function install(w,ground){
  const s=w.plant=plant(w.grid&&cityPowerAt(w.station.x0,w.station.z0),w.valve,w.pressure);
  const first=skid(!!globalThis.SupplyReview),second=first.clone();
  const header=s.header=new T.Group();header.name='Tidewater distribution header';scene.add(header);
  const mat=first.getObjectByName('Cast volute and bearing block').material;
  hall(s,ground,mat);
  if(globalThis.SupplyReview)serviceBay(s,ground,mat);
  const b=casting(header,'Supported delivery manifold',mat);
  const solid=(x0,x1,z0,z1,y0,h)=>STATIC.push({x0,x1,z0,z1,y0,h});
  for(const [i,root] of [first,second].entries()){
   const x=339.4+i*4;
   root.name+=' '+(i+1);root.position.set(x,.48,280.4);scene.add(root);
   const u=attach(root,s,false);
   if(globalThis.SupplyReview)u.stream.material.opacity=.68;
   worksSolid(worksRect(x-1.14,x+1.14,279.82,280.98),ground,.48,w.m.service);
   solid(x-1.09,x+1.12,279.99,280.82,.48,1.43);
   solid(x+.17,x+1.43,279.24,280.54,1.35,1.95);
   b.pipe([[x+1.1,1.65,280.4],[x+1.24,1.65,280.39],[x+1.33,1.65,280.29],[x+1.34,1.65,279.27]],.081,blue);
   flange(b,[x+1.34,1.65,279.65],.124,2);
   // Suction from the feed through the north wall. Separate gravity sample
   // branches descend to the buried sanitary trunk below the cellar slab.
   const sx=x+.768,dx=x+.977;
   worksBeam(w.m.pipe,[sx,-.32,280.4],[sx,.48,280.4],.09);
   worksBeam(w.m.pipe,[sx,-.32,280.4],[sx,-.32,276],.09);
   worksBeam(w.m.iron,[dx,.48,280.53],[dx,-.64,280.53],.037);
   worksBeam(w.m.iron,[dx,-.64,280.53],[dx,-.68,277],.037);
   worksBeam(w.m.iron,[dx,-.68,277],[dx,-7.21,277],.037);
   worksBeam(w.m.iron,[dx,-7.21,277],[i?350.42:344.377,-7.22,277],.037);
   solid(dx-.04,dx+.04,276.96,277.04,w.levels[0],-.68);
   worksPanel(x+.94,ground,281.6,()=>u.open?'CLOSE TEST TAP':'OPEN TEST TAP',()=>{
    u.open=!u.open;CITY_SERVICES.next=0;
    toast((u.open?'Test tap open':'Test tap closed')+' · '+Math.round(w.pressure*nominal)+' kPa',1300);
   },.87);
  }
  b.rod([342.95,1.65,279.27],.139,4.9,blue,X);
  for(const x of [340.55,341.96,344.36]){
   flange(b,[x,1.65,279.27],.186,0);
   b.box([x,.214,279.27],[.25,.088,.29],iron);
   b.box([x,.85,279.27],[.104,1.28,.128],iron);
   solid(x-.125,x+.125,279.125,279.415,ground,1.55);
  }
  solid(340.45,345.42,279.11,279.43,1.48,1.84);
  b.pipe([[345.22,1.65,279.27],[345.44,1.65,279.3],[345.58,1.65,279.48],
   [345.58,1.65,280.02],[345.58,1.17,281.44],[345.58,1.15,282.14],
   [345.72,1.15,282.36],[346,1.15,282.4],[348.1,1.15,282.4]],.139,blue,40);
  flange(b,[345.58,1.15,281.74],.183,2);flange(b,[347.4,1.15,282.4],.183,0);
  b.rod([345.58,1.15,282.21],.175,.38,yellow,Z);
  b.rod([345.39,1.15,282.38],.052,.49,gold,[H,-.65,0]);
  b.rod([345.2,1.15,282.64],.046,.22,gold,Z);
  b.rod([348.1,.71,282.4],.173,.99,blue);
  flange(b,[348.1,.29,282.4],.227,1);
  b.seal();
  solid(345.39,345.77,279.15,282.42,.97,1.86);
  solid(345.49,348.28,282.21,282.58,.97,1.36);
  solid(347.91,348.29,282.2,282.6,w.levels[0],1.36);
  const wheel=casting(header,'Main isolation handwheel',mat,[345.2,1.15,282.71]);
  wheel.ring(origin,.30,.029,yellow,null,40);
  wheel.rod(origin,.068,.086,gold,Z);
  for(let k=0;k<3;k++)wheel.box(origin,[.583,.028,.029],yellow,[0,0,k*pi/3]);
  w.handwheel=wheel.seal();
  solve(s,0,0);for(const u of s.units)pose(u,s,0);
 }
 const views=[
  ['Booster',[-1.98,1.29,3.72],[0,.697,0],30],
  ['Fan',[-2.29,1.07,.84],[-.48,.62,0],42],
  ['Manifold',[1.66,1.91,2.47],[.24,.78,.04],40],
  ['Gauges',[.784,1.17,1.20],[.79,1,0],50],
  ['Drive',[-.06,.731,1.18],[-.07,.55,0],37]
 ];
 const size=[2.26,1.47,.906];
 function build(){
  const root=exhibit(),floor=new T.PlaneGeometry(60,60);floor.rotateX(-H);
  mesh(root,'Workshop slab',floor,new T.MeshStandardMaterial({color:0x736d63,roughness:.84})).castShadow=false;
  return root;
 }
 const layout={title:'Tidewater booster pump',size,span:2.6,views,proof:[0,1,2,3],
  build,lamps:[[-1,2.1,1.65],[1.3,2.55,-.67]]};
 return {exhibit,advance,setPower,setValve,layout,views,size,install,tick,breakHydrant,hydrantHead,leakRate};
})();
