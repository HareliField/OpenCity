/* Service passage, 103–105. Local u increases from bakery to bookstore,
 * v inward towards the lane. At u=.34,v=6.20 the bakery scupper and zinc
 * stack meet at world (237.8,15,351.66). Dimensions and rates are estimates. */
globalThis.VervePassage=(()=>{
 if(!['street','ground'].includes(globalThis.VerveSite?.revision))return null;
 const F=.158,W=.22,U=.34,V=6.2,GRATE=.56,DT=1/60,PI=Math.PI;
 const capacity=14,travel=99,store=8;
 let live;
 // Delay the actual incoming volume, including the first and last partial
 // frames of a squall. Outflow is measured at the local storm connection.
 // Never count roof water as another strip of rainfall on the roadway.
 function plumbing(){
  const delay=new Float64Array(travel);
  let cursor=0,partial=0,pending=0,received=0,leaving=0,retained=0,pond=0;
  let out=0,spill=0,evaporated=0,blockage=0,seconds=0;
  function tick(dt,lps,dry=0){
   if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(lps)||lps<0||!Number.isFinite(dry))return;
   // A paused simulation does not accrue roof or evaporation time.
   while(dt>1e-11){
    const part=Math.min(dt,DT-partial),amount=part*lps;
    dt-=part;received+=amount;partial+=part;pending+=amount;
    if(partial<DT-1e-10)break;
    const supply=delay[cursor];
    delay[cursor]=pending;pending=partial=0;cursor=(cursor+1)%travel;
    leaving=supply/DT;seconds+=DT;
    const incoming=retained+supply+pond,transfer=Math.min(incoming,capacity*(1-blockage)*DT);
    out+=transfer;retained=Math.min(store,incoming-transfer);
    const film=Math.max(0,incoming-transfer-retained);
    const loss=Math.min(film,Math.max(0,dry)*DT);
    evaporated+=loss;pond=Math.min(5,film-loss);
    spill+=film-loss-pond;
   }
  }
  function obstruct(ratio){
   if(!Number.isFinite(ratio)||ratio<0||ratio>1)throw RangeError('Choose a grate blockage from zero to one');
   blockage=ratio;
  }
  function report(){
   const pipeL=delay.reduce((a,b)=>a+b,pending);
   return {seconds,blockage,receivedL:received,pipeL,spoutLps:leaving,trapL:retained,filmL:pond,
    stormL:out,overflowL:spill,evaporatedL:evaporated,
    residualL:received-pipeL-retained-pond-out-spill-evaporated};
  }
  return {tick,obstruct,report,get stream(){return leaving;},get pond(){return pond;},get covered(){return blockage===1;},get seconds(){return seconds;}};
 }
 function makeAtlas(T,seed){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');if(!g)return null;
  const random=seed(10512);
  function fill(col,...args){g.fillStyle=col;g.fillRect(...args);}
  fill('#ffffff',0,0,1024,512);
  fill('#eddbad',8,8,665,153);fill('#ddd7cb',8,177,504,322);
  fill('#eddfc8',523,177,493,322);
  g.fillStyle='#183f38';g.font='bold 87px Georgia, serif';g.textBaseline='middle';g.textAlign='center';
  g.fillText('105   RETURNS',340,90,585);
  for(let j=0;j<7000;j++){
   const x=random()*1011,y=177+random()*317;
   fill(j%2?'#4331251a':'#ffffff32',x,y,.5+random()*2,random()*(x<512?7:2));
   if(j%4===0)fill('#48210b24',8+random()*659,8+random()**5*150,random()*3,2);
  }
  for(let j=0;j<140;j++)fill('#55341f17',527,182+random()*313,480,.6);
  const t=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;
 }
 function build(){
  const T=THREE,root=new T.Group(),solids=[],boxes=[],blank=[900,35,5,5],zinc=[19,190,470,277],kraft=[531,182,459,300];
  root.name='Paper & Pine passage';
  const {batch,cube,plane,rod,random}=ShopGeometry.create({blank,stone:kraft,width:1024,height:512});
  const map=makeAtlas(T,random);
  const mat=(name,roughness,metalness,opt={})=>new T.MeshStandardMaterial({name,vertexColors:true,map,roughness,metalness,...opt});
  const m={metal:mat('Seamed zinc, iron and steel',.5,.58),wood:mat('Return stock and signs',.83,.01),
   enamel:mat('Glazed bulkhead',.31,.09,{emissive:0xffc669})};
  // Direct warm response on the actual fittings, tied to the same
  // circuit as the lamp. The wall wash alone cannot illuminate a cart.
  const branch={value:0};
  for(const material of [m.metal,m.wood]){
   material.onBeforeCompile=shader=>{
    shader.uniforms.returnLight=branch;
    shader.vertexShader='varying vec3 servicePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n servicePoint=position;');
    shader.fragmentShader='uniform float returnLight; varying vec3 servicePoint;\n'+shader.fragmentShader.replace(
     '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 lampGap=vec3(servicePoint.x-.332,servicePoint.y-2.713,
       min(min(abs(servicePoint.z+2.96),abs(servicePoint.z+7.14)),abs(servicePoint.z+13.04)));
      float lampRadius=dot(lampGap,lampGap);
      totalEmissiveRadiance+=diffuseColor.rgb*returnLight*vec3(1.,.646,.39)*(1.06/(1.22+.37*lampRadius));`);
   };
   material.customProgramCacheKey=()=>'passage-fittings';
  }
  const b=batch(root,m,'Roof leader, iron gully and service conduit',1);
  const a=batch(root,m,'Braked returns cage and folded carton stock',2);
  const cast=0x4c4c44,steel=0x918e82,bright=0xc3bfb4,ink=0x352d24,green=0x28594f;
  const solid=(name,l,r,v0,v1,lo,hi,kg)=>solids.push({name,l,r,v0,v1,lo,hi,kg});
  // 100 mm leader, rolled socket seams, bolts and cast shoe. Each clamp
  // is attached to a masonry band, away from the glazing's working travel.
  const tube=(x,y,v,r,h,col)=>b.add(rod,'metal',col,x,y,-v,r,h,r,zinc);
  const top=15,base=.398;
  b.turn('metal',steel,U,base,-V,[[.056,0],[.056,.052],[.05,.062],[.05,top-base]],14);
  b.line(bright,[U+.05,base+.062,-V],[U+.05,top,-V],.002);
  for(const y of [.507,3.18,4.71,8.31,11.92,14.67]){
   tube(U,y,V,.057,.034,cast);tube(U,y+.023,V,.054,.012,bright);
   b.metal(steel,.266,y,-V,.092,.026,.05);
   for(const side of [-1,1]){
    const v=V+side*.073;
    b.metal(0x755142,.23,y,-v,.02,.072,.046);
    b.line(cast,[.239,y,-v],[.308,y,-V-side*.036],.01);
    for(const delta of [-.023,.023])b.line(bright,[.24,y+delta,-v],[.25,y+delta,-v],.008);
   }
  }
  b.line(cast,[U,base,-V],[.40,.32,-V],.056);
  const pipeEnd=new T.CylinderGeometry(.058,.058,.1,14,1,true);
  const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.8,-.6,0));
  b.add(pipeEnd,'metal',cast,.44,.29,-V,1,1,1,zinc,turn);
  b.add(rod,'metal',0x1a1d1c,.471,.267,-V,.056,.002,.056,blank,turn);
  solid('Leader and straps',.22,.398,V-.098,V+.098,.337,top,20.3);
  solid('Cast shoe',.28,.516,V-.06,V+.06,.214,.461,2.45);
  // Grate inset into the local paving. The drain box has its own lip.
  b.metal(0x211f1c,GRATE,F+.0007,-V,.314,.0014,.318);
  for(const sign of [-1,1]){
   b.metal(cast,GRATE+.149*sign,F+.004,-V,.016,.006,.318);
   b.metal(cast,GRATE,F+.004,-V+.151*sign,.282,.006,.016);
  }
  for(let j=-4;j<=4;j++){
   b.metal(steel,GRATE+.031*j,F+.0048,-V,.009,.005,.284);
   b.metal(cast,GRATE,F+.003,-V+.031*j,.282,.003,.009);
  }
  solid('Grating',.403,.717,V-.159,V+.159,F,F+.0073,4.4);
  // Side-by-side fireproof service panel and returns cart on 105's wall.
  const cabinet=12.42;
  b.add(cube,'metal',0x88877c,.268,1.249,-cabinet,.096,1.002,.383,zinc);
  b.metal(ink,.319,1.249,-cabinet,.006,.974,.357);
  b.add(cube,'metal',0xa9aa9f,.327,1.249,-cabinet,.011,.962,.344,zinc);
  for(const y of [1,1.47])tube(.329,y,cabinet+.17,.009,.068,steel);
  b.line(0xb99157,[.333,1.211,-cabinet+.119],[.349,1.211,-cabinet+.119],.019);
  solid('Recessed cabinet',W,.349,cabinet-.192,cabinet+.192,.748,1.75,11);
  const rail=13.04;
  b.metal(cast,.263,.961,-rail,.086,.206,.16);
  b.metal(steel,.31,.961,-rail,.008,.184,.147);
  for(const side of [-1,1])for(const sign of [-1,1])
   b.line(bright,[.314,.961+sign*.069,-rail+side*.051],[.321,.961+sign*.069,-rail+side*.051],.006);
  b.metal(ink,.32,.961,-rail,.014,.096,.06);
  solid('Branch switch',W,.36,rail-.08,rail+.08,.85,1.064,1.04);
  const rocker=new T.Mesh(new T.BoxGeometry(.016,.058,.037),new T.MeshStandardMaterial({color:0xdcd7b7}));
  rocker.name='Service toggle';rocker.position.set(.333,.961,-rail);root.add(rocker);
  tube(.258,1.813,rail,.012,1.5,steel);
  b.line(steel,[.258,.97,-cabinet-.19],[.258,.97,-rail+.08],.013);
  b.line(steel,[.258,2.661,-rail],[.258,2.661,-2.96],.012);
  for(const v of [2.96,7.14,rail]){
   b.line(steel,[.258,2.66,-v],[.258,2.75,-v],.014);
   b.metal(cast,.251,2.713,-v,.062,.322,.184);
   const bulb=new T.SphereGeometry(1,14,8);
   b.add(bulb,'enamel',0xffefbf,.282,2.713,-v,.081,.147,.083);
   for(const y of [2.643,2.783])b.metal(cast,.364,y,-v,.009,.01,.183);
   for(const side of [-1,1])b.line(cast,[.36,2.568,-v+side*.037],[.36,2.858,-v+side*.037],.005);
   solid('Bulkhead',W,.369,v-.095,v+.095,2.552,2.874,1.1);
  }
  const mark=14.07;
  a.box(0x806b48,.231,1.576,-mark,.022,.203,.86);
  a.add(plane,'wood',0xffffff,.243,1.576,-mark,.836,.19,1,[8,8,665,153],[0,PI/2,0]);
  solid('Collection sign',W,.245,mark-.43,mark+.43,1.474,1.678,1.3);
  const mid=.586;
  for(const side of [-1,1])for(const end of [-1,1]){
   const x=mid+side*.222,z=-mark+.368*end;
   a.add(rod,'metal',0x303331,x,F+.056,z,.056,.032,.056,blank,[0,0,PI/2]);
   a.add(rod,'metal',steel,x,F+.056,z,.026,.044,.026,blank,[0,0,PI/2]);
   a.metal(steel,x,F+.13,z,.021,.056,.045);
   a.metal(0x92392b,x,F+.115,z+.045,.032,.012,.058);
  }
  a.metal(green,mid,F+.18,-mark,.616,.052,.929);
  for(const side of [-1,1]){
   const z=-mark+.454*side;
   for(const dx of [-.288,.288])a.line(green,[mid+dx,F+.206,z],[mid+dx,F+1.088,z],.016);
   a.line(green,[mid-.288,F+1.088,z],[mid+.288,F+1.088,z],.016);
   for(let j=-4;j<=4;j++)a.line(green,[mid+j*.058,F+.206,z],[mid+j*.058,F+1.088,z],.004);
   for(let j=1;j<10;j++)a.metal(green,mid,F+.206+.086*j,z,.57,.006,.006);
  }
  a.line(green,[.298,F+1.088,-mark-.454],[.298,F+1.088,-mark+.454],.016);
  for(let j=-7;j<=7;j++)a.metal(green,.298,F+.647,-mark+j*.057,.007,.882,.007);
  for(let j=1;j<=9;j++)a.metal(green,.298,F+.206+.086*j,-mark,.008,.006,.908);
  const rng=random(105);
  let bed=F+.206;
  for(let i=0;i<8;i++){
   const h=.015+.006*rng(),w=.405+.103*rng(),d=.63+.157*rng(),yaw=(rng()-.5)*.051;
   const x=mid+.022+.028*(rng()-.5),z=-mark+.027*(rng()-.5);
   a.box([0xb58856,0xc79b69,0xc7a674,0xb38a59][i%4],x,bed+h*.5,z,w,h,d,kraft,[0,yaw,0]);
   boxes.push({id:'105-flat-'+i,x,z,w,d,yaw,base:bed,h,kg:w*d*.828});
   bed+=h;
  }
  solid('Braked return cage',.278,.894,mark-.47,mark+.47,F,F+1.104,18+boxes.reduce((v,b)=>v+b.kg,0));
  b.finish();a.finish();
  root.userData={solids,boxes,bulb:m.enamel,rocker,branch};
  return root;
 }
 // A short falling ribbon. The final section always terminates inside
 // the physical grille. Conserve cross-section as velocity increases.
 function streamAt(lps,t,phase=0){
  const flux=Math.max(0,Math.min(1,lps/13.02));
  const u=.48+t*(.058+.060*flux),y=.26-.094*(.6*t+.4*t*t);
  const r=.046*Math.sqrt(flux/(1+.82*t));
  return {u,y,r,v:V+.005*t*Math.sin(phase*11-4*t)};
 }
 function waterView(root){
  const T=THREE,n=9,sections=9,g=new T.BufferGeometry(),idx=[];
  const p=new T.BufferAttribute(new Float32Array((sections+1)*n*3),3).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<sections;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;
   idx.push(a,b,b+n,a,b+n,a+n);
  }
  g.setAttribute('position',p);g.setIndex(idx);
  const stream=new T.Mesh(g,new T.MeshStandardMaterial({color:0x87a6ad,metalness:.25,roughness:.09,side:T.DoubleSide,
   transparent:true,opacity:.46,depthWrite:false}));
  stream.name='Downpipe discharge';stream.frustumCulled=false;
  // Scattered impact beads follow ballistic arcs between the bars.
  const count=38,drop=new T.SphereGeometry(1,5,3),matrix=new T.Matrix4();
  const foam=new T.InstancedMesh(drop,new T.MeshStandardMaterial({color:0xb3d2da,metalness:.22,
   roughness:.10,transparent:true,opacity:.57,depthWrite:false,emissive:0x213539}),count);
  foam.name='Grate spray';foam.frustumCulled=false;
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const cover=new T.Mesh(new T.BoxGeometry(.285,.002,.287),
   new T.MeshStandardMaterial({color:0x645b4a,roughness:.56,metalness:.42}));
  cover.name='Inlet test plate';cover.position.set(GRATE,F+.0085,-V);cover.visible=false;root.add(cover);
  const film=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshStandardMaterial({color:0x536168,transparent:true,roughness:.15,
   opacity:.54,metalness:.42,depthWrite:false}));
  film.name='Runback on joint';film.rotation.x=-PI/2;
  root.add(stream,foam,film);
  let last=-1;
  return function update(d){
   cover.visible=d.covered;
   if(last===d.seconds)return;
   last=d.seconds;
   const level=Math.sqrt(d.pond/5);
   film.visible=level>.01;
   film.scale.set(.16+.34*level,.29+level*1.31,1);film.position.set(.54+.22*level,F+.0018,-V-.13*level);
   stream.visible=foam.visible=d.stream>.0001;
   if(!stream.visible)return;
   let end;
   for(let i=0;i<=sections;i++){
    const t=i/sections;
    end=streamAt(d.stream,t,last);
    for(let j=0;j<n;j++){
     const a=j*2*PI/n,r=end.r*(1+.073*t*Math.sin(3*a+last*13-5*t));
     const c=Math.cos(a)*r;
     p.setXYZ(i*n+j,end.u+c*(.60+.40*t),end.y+c*.80*(1-t),-end.v+r*Math.sin(a));
    }
   }
   p.needsUpdate=true;g.computeVertexNormals();
   const force=Math.sqrt(Math.min(1,d.stream/13.02));
   foam.count=Math.ceil(count*force);
   for(let i=0;i<foam.count;i++){
    const k=i*2.39996,vy=.39+.51*force*(.5+.5*Math.cos(i*1.211)),flight=2*vy/9.81;
    const age=(last+i*.0517)%flight,r=.016+age*(.23+.29*Math.abs(Math.sin(i*1.37)));
    const size=.0014+.0013*(1+Math.sin(i*7.83)),rise=vy*age-4.905*age*age;
    matrix.makeScale(size,size*(1.1+Math.abs(vy-9.81*age)),size);
    matrix.setPosition(end.u+r*Math.cos(k),F+.015+rise,-end.v+r*Math.sin(k));
    foam.setMatrixAt(i,matrix);
   }
   foam.instanceMatrix.needsUpdate=true;
  };
 }
 function lightView(root){
  const T=THREE,g=new T.PlaneGeometry(1,1),r=32,rgba=new Uint8Array(r*r*4);
  for(let j=0;j<r;j++)for(let i=0;i<r;i++){
   const a=Math.max(0,1-Math.hypot(i-15.5,j-15.5)/15.5);
   rgba.set([255,178,94,Math.round(255*a*a)],4*(j*r+i));
  }
  const map=new T.DataTexture(rgba,r,r);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const glow=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const pools=new T.InstancedMesh(g,glow,6),pose=new T.Object3D();
  pools.name='Passage light on wall and paving';pools.frustumCulled=false;
  let i=0;
  for(const v of [2.96,7.14,13.04]){
   pose.position.set(W+.002,2.621,-v);pose.rotation.set(0,PI/2,0);
   pose.scale.set(4.45,4.66,1);pose.updateMatrix();pools.setMatrixAt(i++,pose.matrix);
   pose.position.set(1.37,F+.001,-v);pose.rotation.set(-PI/2,0,0);
   pose.scale.set(2.29,3.35,1);pose.updateMatrix();pools.setMatrixAt(i++,pose.matrix);
  }
  root.add(pools);
  return intensity=>{pools.visible=intensity>.015;glow.opacity=.245*intensity;};
 }
 function install(M,block){
  if(live)throw Error('Duplicate passage');
  const root=build(),data=root.userData;
  root.matrixAutoUpdate=false;root.matrix.copy(M);root.matrixWorldNeedsUpdate=true;
  live={root,drain:plumbing(),show:waterView(root),spill:lightView(root),on:true,lit:false};
  scene.add(root);root.updateMatrixWorld(true);
  for(const p of data.solids)addRoomCollider(block,M,p.l,p.r,p.v0,p.v1,p.hi,p.lo);
  const toggle=lpt(M,.67,13.04),drain=lpt(M,.88,V);
  worksPanel(toggle.x,F,toggle.z,()=>live.on?'PASSAGE LIGHTS OFF':'PASSAGE LIGHTS ON',()=>{
   live.on=!live.on;step(0,weather);
  },.96);
  worksPanel(drain.x,F,drain.z,()=>live.drain.report().blockage>0?'CLEAR GRATE':'COVER GRATE',()=>{
   live.drain.obstruct(live.drain.report().blockage?0:1);
  },.85);
  step(0,weather);return root;
 }
 function step(dt,w){
  if(!live)return;
  const {drain,root}=live;
  const supply=globalThis.VerveElevations?.runoff('donuts',w)||0;
  drain.tick(dt,supply,.03*(1-(w.rain||0)));
  live.show(drain);
  live.lit=live.on&&cityPowerAt(231.0,351.8);
  const intensity=live.lit?.38+.62*Math.min(1,Math.max(0,w.lamps||0)):0;
  root.userData.bulb.emissiveIntensity=intensity*1.53;
  root.userData.branch.value=intensity;
  root.userData.rocker.rotation.z=live.on?-.26:.26;
  live.spill(intensity);
 }
 function report(){
  if(!live)return null;
  return {switchOn:live.on,lit:live.lit,cartons:live.root.userData.boxes.length,water:live.drain.report()};
 }
 return {plumbing,build,streamAt,install,step,report};
})();
