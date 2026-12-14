/* Garden spade for the Verve soil bed. One stroke in metres and seconds.
 * The bed owns the cut and deposit. This overlay only carries the visible load. */
globalThis.VerveDigMotion=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,clamp=THREE.MathUtils.clamp;
 const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
 const world=o=>o.getWorldPosition(new V()),rotation=o=>o.getWorldQuaternion(new Q());
 const color=h=>new THREE.Color(h).convertSRGBToLinear();
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 const CUT=.805,FULL=1.14,TIP=1.64,END=2.4,TOP=1.095,OFFSET=.058;

 // One small, repeatable finish map for the metal, painted fork and ash.
 // Panel UVs use local metres so the wear stays on the tool during a stroke.
 let finishMap;
 function surfaceMap(){
  if(finishMap)return finishMap;
  const pixels=new Uint8Array(256*512*4),{sin,cos,min,imul}=Math,{lerp}=THREE.MathUtils;
  let seed=733;
  const random=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<512;j++)for(let i=0;i<256;i++){
   const k=4*(j*256+i),u=i/256,v=j/512;
   let r,g,b;
   if(j>=384){
    const grain=107*u+.98*sin(v*19+3*sin(6.283*u))+.9*sin(25.133*u-9*v);
    const light=.92+.064*sin(grain)+.042*sin(3.16*grain)+.13*random();
    r=218*light;g=156*light;b=88*light;
   }else{
    const teal=j>=256;
    const fleck=random(),field=sin(u*31+v*58)*cos(v*159-u*65);
    const rust=teal?.015:.024+.19*(1-2*v)**4;
    const wear=ease((fleck+rust*(.84+.81*field)-1)/.015+.16);
    const light=.85+.25*random()+.06*field;
    r=light*lerp(teal?25:101,174,wear);
    g=light*lerp(teal?84:113,120,wear);
    b=light*lerp(teal?84:125,72,wear);
   }
   pixels[k]=min(255,r);pixels[k+1]=g;pixels[k+2]=b;pixels[k+3]=255;
  }
  // Reserve one unpainted corner for polished pins, grip and bevel.
  for(let row=0;row<12;row++)pixels.fill(255,row*1024,row*1024+48);
  finishMap=new THREE.DataTexture(pixels,256,512,THREE.RGBAFormat);
  finishMap.encoding=THREE.sRGBEncoding;finishMap.generateMipmaps=true;
  finishMap.magFilter=THREE.LinearFilter;finishMap.minFilter=THREE.LinearMipmapLinearFilter;
  finishMap.needsUpdate=true;
  return finishMap;
 }
 // One instanced draw. The source shape is a torn wedge with a folded
 // ridge, an undercut lip and two broken edges. Use its actual signed
 // volume to size the pieces instead of treating each clod as a ball.
 function wedge(){
  const rim=[[-.95,-.48],[-.71,-.79],[-.28,-.75],[.27,-1.02],[.79,-.67],
   [.70,-.24],[1.04,.15],[.92,.63],[.39,.70],[-.15,1.01],[-.44,.68],[-.91,.60],[-.79,.09]];
  const pos=[],uv=[],faces=[],n=rim.length;
  function point(x,y,z){
   pos.push(x,y,z);
   uv.push(.5+.34*x+.12*z,.5+.32*y-.09*z);
  }
  for(let level=0;level<4;level++){
   rim.forEach(([x,y],i)=>{
    const r=[.61,.98,.91,.58][level]+.10*Math.sin(i*4.35+level);
    const lip=.25*Math.cos(2.9*x-y)+.16*Math.sin(1.8*y+1.2*x);
    const z=[-.69,-.42,.31,.55][level]+lip+.13*Math.sin(i*2.7+level);
    point(x*r+.15*z,y*r-.11*z,z);
    const a=n*level+i,b=n*level+(i+1)%n;
    if(level)faces.push(a-n,b-n,a,b-n,b,a);
    if(!level)faces.push(b,a,4*n);
    if(level===3)faces.push(a,b,4*n+1);
   });
  }
  point(-.19,-.11,-.88);point(.06,.23,1.06);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(faces);
  geo.computeVertexNormals();
  const a=new V(),b=new V(),c=new V();
  let volume=0;
  for(let i=0;i<faces.length;i+=3){
   a.fromArray(pos,3*faces[i]);b.fromArray(pos,3*faces[i+1]);c.fromArray(pos,3*faces[i+2]);
   volume+=a.dot(b.cross(c))/6;
  }
  return {geo,volume};
 }
 function payload(volume,geo,rows){
  // A normal 4.11 litre cut of this bed weighs about 7.15 kg. The bed
  // controls actual totals. These shares apportion it at impact.
  const pieces=[];
  let seed=13241,total=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<64;i++){
   const flake=i>=22,crumb=i>=38;
   const a=2.4*i+random()*.56;
   const dist=flake?.62+random()*.38:Math.sqrt((i%11+.36)/11);
   const x=.058*dist*Math.cos(a),y=.147+.093*dist*Math.sin(a);
   const z=(i<11?-.014:i<22?.036:.065)-.022*dist*dist+.022*random()+.10*(.18-y);
   const size=crumb?7+8*random():flake?14+10*random():28+11*random();
   const aspect=crumb?.62+.56*random():.88+.77*random();
   const flat=flake?.23+.30*random():.42+.37*random();
   const spin=new Q().setFromEuler(new THREE.Euler(.63*(random()-.5),.76*(random()-.5),1.55+.78*Math.sin(a*3.7)+.58*Math.cos(a*.85)));
   const weight=size**3;
   total+=weight;
   pieces.push({home:new V(x,y,z),spin,shape:new V(aspect,1,flat),weight,
    release:1.545+.292*((i*17)%64+random()*.75)/64,angle:a,tone:.73+.41*random()});
  }
  const vertices=geo.attributes.position,vtx=new V();
  for(const p of pieces){
   p.weight/=total;
   const v=.00411*p.weight,{x,y,z}=p.shape;
   p.r=Math.cbrt(3*v/(4*Math.PI));
   p.shape.multiplyScalar(Math.cbrt(v/(volume*x*y*z)));
   // Seat the first layer in the curved dish. A flat support plane
   // leaves overhangs floating or showing through the back of the lip.
   if(p.home.z<.012){
    let support=-Infinity;
    for(let i=0;i<vertices.count;i++){
     vtx.fromBufferAttribute(vertices,i).multiply(p.shape).applyQuaternion(p.spin);
     const h=p.home.y+vtx.y,across=p.home.x+vtx.x;
     const j=rows.findIndex(r=>r[0]>=h);
     if(j<=0)continue;
     const a=rows[j-1],b=rows[j],u=(h-a[0])/(b[0]-a[0]);
     const radius=a[1]+(b[1]-a[1])*u;
     if(Math.abs(across)>radius)continue;
     const face=a[2]+(b[2]-a[2])*u+.020*across*across/(radius*.093);
     support=Math.max(support,face-vtx.z);
    }
    if(Number.isFinite(support))p.home.z=support-.001;
   }
  }
  return pieces;
 }
 // Batch the rigid parts by finish. The local origin is the cutting edge,
 // +Y runs up the shaft and +Z is the open face of the pressed blade.
 function spade(loaded=true){
  const tool=new THREE.Group();
  tool.name='Verve garden spade';
  let pos=[],norm=[],rgb=[],uv=[];
  function add(g,h,finish){
   const a=g.attributes,c=color(h);
   for(let i=0;i<(g.index||a.position).count;i++){
    const j=g.index?g.index.getX(i):i;
    pos.push(a.position.getX(j),a.position.getY(j),a.position.getZ(j));
    norm.push(a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j));
    const k=a.color?a.color.getX(j):1;
    rgb.push(c.r*k,c.g*k,c.b*k);
    const x=a.position.getX(j),y=a.position.getY(j);
    if(finish==='steel')uv.push(.5+x*4.5,.018+y*1.09);
    else if(finish==='paint')uv.push(.5+x*6,.508+(y-.924)*1.29);
    else if(finish==='ash')uv.push(a.uv.getX(j),.753+.244*a.uv.getY(j));
    else uv.push(.015,.01);
   }
  }
  function finish(name,roughness,metalness){
   const g=new THREE.BufferGeometry();
   for(const [key,a] of [['position',pos],['normal',norm],['color',rgb]])
    g.setAttribute(key,new THREE.Float32BufferAttribute(a,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   pos=[];norm=[];rgb=[];uv=[];
   const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness,metalness,map:surfaceMap()});
   const mesh=new THREE.Mesh(g,m);mesh.name=name;
   mesh.castShadow=mesh.receiveShadow=true;
   tool.add(mesh);
   return mesh;
  }
  function rod(a,b,r,s,h){
   const dir=b.clone().sub(a);
   add(new THREE.CylinderGeometry(s,r,dir.length(),16).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(
    new Q().setFromUnitVectors(Y,dir.normalize()))).translate(...a.clone().lerp(b,.5).toArray()),h);
  }
  const at=(y,x=0,z=0)=>new V(x,y,z-OFFSET);
  // Crown at the outer edges, eased shoulders, hollow centre and a narrow
  // polished bevel along the perimeter worn bright by the earth.
  const rows=[[0,.002,0],[.006,.012,-.003],[.018,.025,-.010],[.056,.047,-.027],
   [.106,.067,-.044],[.160,.081,-.055],[.209,.09,-.058],[.251,.093,-.058],
   [.283,.092,-.058],[.292,.089,-.058]];
  const blade=[],indices=[],tones=[],width=21,faces=rows.length*width;
  for(let side=0;side<2;side++)rows.forEach(([y,r,z],i)=>{
   for(let j=0;j<width;j++){
    const u=j/10-1,k=side*faces+i*width+j;
    blade.push(r*u,y,z+.020*u*u*r/.093-.0035*side);
    tones.push(i<2||!j||j===20?3.8:1+.075*Math.sin(j*.94));
    if(i&&j){
     const a=k-width-1,b=k-width,c=k-1;
     indices.push(...(side?[a,c,b,b,c,k]:[a,b,c,b,k,c]));
    }
   }
  });
  function seam(a,b){indices.push(a,a+faces,b,b,a+faces,b+faces);}
  for(let j=1;j<width;j++){seam(j-1,j);seam(faces-j,faces-j-1);}
  for(let i=width;i<faces;i+=width){seam(i,i-width);seam(i-1,i+width-1);}
  const steel=new THREE.BufferGeometry();
  steel.setAttribute('position',new THREE.Float32BufferAttribute(blade,3));
  steel.setAttribute('color',new THREE.Float32BufferAttribute(tones,1));
  steel.setIndex(indices);steel.computeVertexNormals();add(steel,0xffffff,'steel');
  // Steel socket with a flared heel, rolled steps and domed pin heads.
  function turned(points,h,finish){
   const body=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),28);
   const p=body.attributes.position;
   for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    const depth=finish==='steel'?.18+.82*ease((y-.17)/.16):1-.34*ease((y-.97)/.034);
    p.setZ(i,p.getZ(i)*depth);
   }
   body.computeVertexNormals();
   add(body.translate(0,0,-OFFSET),h,finish);
  }
  function rivet(y,r,h){
   for(const s of [-1,1]){
    add(new THREE.SphereGeometry(.006,10,6).scale(1,1,.62).translate(0,y,s*r-OFFSET),h);
   }
  }
  for(const s of [-1,1]){
   rod(at(.29,.037*s,.005),at(.29,.088*s,.016),.007,.007,0xb5b7b3);
   rod(at(.293,.037*s,.005),at(.293,.088*s,.016),.005,.005,0xddd6c5);
  }
  turned([[.002,.177],[.013,.218],[.023,.262],[.030,.286],[.029,.295],[.023,.31],[.021,.328],
   [.020,.428],[.019,.432],[.017,.432]],0xffffff,'steel');
  rivet(.334,.021,0xbab8b0);rivet(.386,.020,0xc4c2b9);
  const head=finish('Dished steel blade, folded treads and pinned socket',.50,.42);

  add(new THREE.CylinderGeometry(.018,.0185,.51,32).translate(0,.68,-OFFSET),0xffffff,'ash');
  finish('Oiled ash shaft',.55,0);
  turned([[.017,.924],[.020,.924],[.020,.966],[.022,.98],[.029,.992],[.020,.993],[.011,.990],[0,.989]],0xffffff,'paint');
  rivet(.944,.020,0xc7c1bc);rivet(.975,.021,0xc7c1bc);
  for(const s of [-1,1]){
   const arc=new THREE.CatmullRomCurve3([at(.983,.005*s),at(.991,.021*s),at(1.002,.037*s),
    at(1.029,.055*s),at(1.058,.062*s),at(TOP,.062*s)]);
   const arm=new THREE.TubeGeometry(arc,12,.0066,10);
   arm.translate(0,0,OFFSET).scale(1,1,2.44).translate(0,0,-OFFSET);
   add(arm,0xffffff,'paint');
   rod(at(TOP,.056*s),at(TOP,.068*s),.019,.018,0x155858);
   add(new THREE.SphereGeometry(.009,12,8).scale(.56,1,1).translate(.068*s,TOP,-OFFSET),0xd3ac69);
  }
  rod(at(TOP,-.057),at(TOP,.057),.018,.018,0x24272d);
  for(let i=-6;i<=6;i++){
   const r=.020-.001*(i/6)**2;
   rod(at(TOP,i*.0085-.0037),at(TOP,i*.0085+.0037),r,r,0x353639);
  }
  finish('Enamel fork and ribbed cross grip',.53,.16);
  if(!loaded)return {tool};
  const stain={value:0};
  // A film sticks to the dished face and the reverse, including the lip.
  // The actual forged edge, folded ears and wood keep their own materials.
  head.material.customProgramCacheKey=()=>'verve-spade-clay-2';
  head.material.onBeforeCompile=shader=>{
   shader.uniforms.clayPickup=stain;
   shader.vertexShader='varying vec3 bladeAt;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nbladeAt=position;');
   shader.fragmentShader=`
    varying vec3 bladeAt;
    uniform float clayPickup;
    float bladeNoise(vec2 a){
     vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));
     p+=dot(p,p.yzx+33.33);
     return fract((p.x+p.y)*p.z);
    }
    float gritAt(vec2 p){
     vec2 q=floor(p),u=fract(p);
     u=u*u*(3.-2.*u);
     return mix(mix(bladeNoise(q),bladeNoise(q+vec2(1.,0.)),u.x),
      mix(bladeNoise(q+vec2(0.,1.)),bladeNoise(q+vec2(1.)),u.x),u.y);
    }
   `+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    if(bladeAt.y<.32&&clayPickup>.001){
     vec2 a=bladeAt.xy;
     float smear=gritAt(a*vec2(85.,26.)),grain=gritAt(a*282.);
     float streak=gritAt(vec2(a.x*193.+smear*1.3,a.y*16.));
     float scrape=gritAt(a*vec2(31.,18.)+smear*.35);
     float depth=.244*clayPickup+.175*(smear-.5)+.115*(grain-.5)-bladeAt.y;
     float film=smoothstep(-.018,.031,depth)*smoothstep(.0,.18,clayPickup);
     float torn=smoothstep(.23,.52,.53*streak+.47*scrape+.26*(grain-.5));
     float paste=film*(.46+.54*torn);
     vec3 wetSoil=vec3(.058,.035,.021)*(.39+.46*smear+.35*grain+.31*scrape);
     diffuseColor.rgb=mix(diffuseColor.rgb,wetSoil,paste);
     roughnessFactor=mix(roughnessFactor,.40+.37*grain+.15*streak,paste);
     metalnessFactor*=1.-paste;
    }`);
  };
  const {geo,volume}=wedge(),pieces=payload(volume,geo,rows);
  const earth=globalThis.VerveSection?.exposedEarth();
  const mat=new THREE.MeshStandardMaterial({color:earth?.map?new THREE.Color(.122,.075,.042):color(0x493b32),
   map:earth?.map||null,bumpMap:earth?.bumpMap||null,bumpScale:.00039,roughness:.81,envMapIntensity:.30});
  const load=new THREE.InstancedMesh(geo,mat,pieces.length);
  pieces.forEach((p,i)=>{
   p.tint=new THREE.Color(p.tone,p.tone,p.tone);
   load.setColorAt(i,p.tint);
  });
  load.name='Wet earth on the blade';load.castShadow=load.receiveShadow=true;
  load.instanceMatrix.setUsage(THREE.DynamicDrawUsage);load.visible=false;
  tool.add(load);
  return {tool,load,pieces,stain};
 }
 // Start and end on the same carry pose. Guide the edge first, then set
 // the pitch from the rear hand. The shaft length never changes. A smooth
 // cubic between keys preserves velocity through the bite and the lift.
 function path(target){
  const {x,z,y,pileX:a,pileZ:b,pileY:h,depth:d}=target;
  const far=Math.max(0,z-.76),deep=Math.max(0,-y-.04);
  const lift=Math.max(-.02,.55*Math.max(0,h)+.58*Math.max(0,b-.70)+.77*(a-.53));
  // time | blade xyz | top grip xz | roll | hip drop, lean, twist | palm station
  const rest=[.19,.28,.65,-.18,.35,0,.060,.36,-.29,.715];
  return [
   [0,...rest],[.23,...rest],
   [.49,.06,.28,z-.07,-.23,.43,0,.05,.32,-.33,.715],
   [.77,x,y,z,-.23,.41,0,.16+.60*deep+.33*far,.72+.74*deep,-.44,.755],
   [.82,x,y-.57*d,z+.012,-.24,.39,0,.19+.62*deep+.39*far,.79+.75*deep,-.46,.77],
   [.94,x+.01,y-d,z+.055,-.30,.31,.02,.23+.65*deep+.55*far,.91+.76*deep,-.45,.78],
   [1.09,x+.05,y-.33*d+.06,z+.104,-.36,.24,.02,.22+.63*deep+.53*far,.93+.65*deep,-.39,.77],
   [1.36,.51*a,.29+.5*lift,z+.12,-.34,.21,.03,.135+.25*far,.68,-.21,.736],
   [1.51,.91*a,.38+lift,b+.074,-.26,.26,.23,.087+.29*far,.53,.01,.736],
   [TIP,a,.34+lift,b+.04,-.18,.32,.75,.081+.38*far,.50,.15,.732],
   [1.76,a+.024,.29+lift,b+.018,-.155,.34,.99,.091+.46*far,.48,.21,.73],
   [1.94,.8*a,.33+.7*lift,b+.05,-.19,.35,.37,.072+.39*far,.39,.04,.724],
   [2.19,...rest],[END,...rest]
  ];
 }
 function sample(keys,t){
  const i=keys.findIndex(k=>k[0]>=t);
  if(i<=0)return keys[i===0?0:keys.length-1];
  const a=keys[i-1],b=keys[i],c=keys[i-2]||a,d=keys[i+1]||b;
  const dt=b[0]-a[0],u=(t-a[0])/dt,v=1-u;
  return a.map((n,j)=>{
   const delta=b[j]-n;
   const start=(n-c[j])*delta>0?(b[j]-c[j])/(b[0]-c[0]):0;
   const end=(d[j]-b[j])*delta>0?(d[j]-n)/(d[0]-a[0]):0;
   return n+delta*ease(u)+dt*u*v*(v*start-u*end);
  });
 }
 function frame(c){
  const named={},saved=[];
  c.model.traverse(b=>{
   if(!/^Bip01($|_(Pelvis|Spine\d*|Neck|Head|[LR]_(Clavicle|UpperArm|Forearm|Hand|Finger\d+|Thigh|Calf|Foot))$)/.test(b.name))return;
   named[b.name]=b;
   saved.push({b,q:new Q(),p:new V(),after:new Q(),at:new V()});
  });
  return {c,named,saved,posed:false};
 }
 function orient(o,q){
  o.quaternion.copy(rotation(o.parent).invert().multiply(q));
 }
 function turn(o,axis,angle){
  orient(o,rotation(o).premultiply(new Q().setFromAxisAngle(axis,angle)));
 }
 // In the shipped Rocketbox hand +X points to the knuckles, +Y into the
 // palm and +Z runs across it. The grip centre is inside the curled fingers.
 function fingers(named,letter){
  const digit=i=>named['Bip01_'+letter+'_Finger'+i];
  for(let i=1;i<=4;i++){
   digit(i).quaternion.setFromAxisAngle(Z,.77+.063*i);
   digit(i+'1').quaternion.setFromAxisAngle(Z,1.21);
   digit(i+'2').quaternion.setFromAxisAngle(Z,.85);
  }
  digit(0).quaternion.multiply(new Q().setFromAxisAngle(Z,.33));
  digit('01').quaternion.setFromAxisAngle(Z,.84);
  digit('02').quaternion.setFromAxisAngle(Z,.72);
 }
 const palm=new V(.081,.029,0);
 function grasp(s,side,centre,axis,pole){
  const B=s.c.bones,upper=B[side+'Arm'],fore=B[side+'ForeArm'],hand=B[side+'Hand'];
  const shoulder=world(upper),l=world(fore).distanceTo(shoulder),r=world(fore).distanceTo(world(hand));
  let wrist=centre,q;
  // Predict elbow and wrist together. The palm turns around the real grip
  // axis, with thumb and fingers on opposite sides of the cylinder.
  for(let i=0;i<4;i++){
   const to=wrist.clone().sub(shoulder),length=clamp(to.length(),.06,l+r-.003);
   const along=(l*l-r*r+length*length)/(2*length);
   const bend=pole.clone().projectOnPlane(to.normalize()).normalize();
   const elbow=shoulder.clone().addScaledVector(to,along).addScaledVector(bend,Math.sqrt(l*l-along*along));
   const x=centre.clone().sub(elbow).projectOnPlane(axis);
   x.applyAxisAngle(axis,-Math.asin(palm.y/Math.max(.13,x.length()))).normalize();
   q=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,axis.clone().cross(x),axis));
   wrist=centre.clone().sub(palm.clone().applyQuaternion(q));
  }
  reachDriverLimb(upper,fore,hand,wrist,pole);
  orient(hand,q);hand.updateWorldMatrix(false,false);
  fingers(s.named,side[0]);
  return hand.localToWorld(palm.clone()).distanceTo(centre);
 }
 function pose(s,tool,key,weight,rear){
  const {c,named,saved,sign}=s,B=c.bones;
  for(const {b,q,p} of saved){q.copy(b.quaternion);p.copy(b.position);}
  s.posed=true;
  const [,x,y,z,hx,hz,roll,drop,lean,twist,station]=key;
  const yaw=rotation(c.root),left=X.clone().applyQuaternion(yaw).multiplyScalar(sign),front=Z.clone().applyQuaternion(yaw);
  const bearing=Math.atan2(x-hx,z-hz);
  if(rear===undefined){
   tool.position.set(x*sign,y,z);
   tool.quaternion.copy(attitude(key,sign));
   // Account for the renderer easing the feet onto the terrain.
   if(s.active){
    tool.position.applyQuaternion(s.facing).add(s.origin);
    c.root.worldToLocal(tool.position);
    tool.quaternion.premultiply(s.facing).premultiply(yaw.clone().invert());
   }
  }
  c.root.updateMatrixWorld(true);
  const feet=['Left','Right'].map(side=>[side,world(B[side+'Foot']),rotation(B[side+'Foot'])]);
  const hip=world(B.Root).addScaledVector(Y,-drop).addScaledVector(front,-drop*.30).addScaledVector(left,.07*twist+(rear===undefined?0:.055*(1-rear)));
  B.Root.position.copy(B.Root.parent.worldToLocal(hip));
  for(const [name,k] of [['Pelvis',.47],['Spine',.24],['Spine1',.19],['Spine2',.10]]){
   const bone=named['Bip01_'+name];
   turn(bone,left,sign*k*lean);
   turn(bone,Y,sign*twist*k);
  }
  if(rear!==undefined)turn(named.Bip01_Spine,front,-sign*.39*(1-rear));
  turn(B.Head,left,sign*(.77-lean*.76));
  turn(B.Head,Y,sign*(.55*bearing-twist));
  for(const [side,pos,q] of feet){
   const pole=front.clone().addScaledVector(left,.53*sign*(side==='Left'?1:-1));
   reachDriverLimb(B[side+'Thigh'],B[side+'Calf'],B[side+'Foot'],pos,pole);
   orient(B[side+'Foot'],q);
  }
  const toolQ=rotation(tool),shaft=Y.clone().applyQuaternion(toolQ),bar=X.clone().applyQuaternion(toolQ);
  const high=tool.localToWorld(new V(0,TOP,-OFFSET));
  // If the player collected from the other side, seat the tip first.
  // One hand stays on the shaft while the other crosses to the grip.
  function grip(direction,amount,y){
   const outward=left.clone().multiplyScalar(direction);
   const hand=direction*sign>0?'Left':'Right';
   const low=tool.localToWorld(new V(0,y,-OFFSET));
   const axis=bar.clone().lerp(shaft.clone().multiplyScalar(-sign*direction),amount).normalize();
   const pole=outward.clone().addScaledVector(front,-.73+(.87*roll-.05)*(1-amount))
    .addScaledVector(Y,-.52+(-.32+1.48*roll)*(1-amount));
   if(amount>0){
    const collar=named['Bip01_'+hand[0]+'_Clavicle'];
    const advance=low.clone().sub(world(collar)).normalize();
    turn(collar,outward.clone().cross(advance).normalize(),.54*amount);
   }
   const open=4*amount*(1-amount);
   const gripPoint=high.clone().lerp(low,amount).addScaledVector(outward,.145*open);
   const error=grasp(s,hand,gripPoint,axis,pole);
   if(open>0)for(const {b,q} of saved)if(b.name.startsWith('Bip01_'+hand[0]+'_Finger'))
    b.quaternion.slerp(q,.82*open);
   return error;
  }
  const shift=s.exchange||0;
  const lower=grip(1,1-ease((shift-.51)/.25),station);
  const upper=grip(-1,ease((shift-.24)/.25),shift ? station+.112*(1-ease((shift-.6)/.16)) : station);
  for(const {b,q,p,after,at} of saved){
   const back=rear!==undefined&&b.name.startsWith(sign>0?'Bip01_R_':'Bip01_L_')&&
    /Arm|Forearm|Hand|Finger/.test(b.name);
   const w=back?rear*weight:weight;
   if(w<1){b.quaternion.slerp(q,1-w);b.position.lerp(p,1-w);}
   after.copy(b.quaternion);at.copy(b.position);
  }
  // Blending local rotations alone would pull the boots out from under
  // a deep squat. Solve the two ankles again on the blended pelvis.
  if(rear!==undefined){
   if(weight<1)for(const [side,pos,q] of feet){
    const pole=front.clone().addScaledVector(left,.53*sign*(side==='Left'?1:-1));
    reachDriverLimb(B[side+'Thigh'],B[side+'Calf'],B[side+'Foot'],pos,pole);
    orient(B[side+'Foot'],q);
   }
   const side=sign>0?'Right':'Left',hand=B[side+'Hand'];
   const support=world(B[side+'Calf']).addScaledVector(Y,.13)
    .addScaledVector(left,-.126).addScaledVector(front,.094);
   const wrist=world(hand).lerp(support,weight*(1-rear));
   reachDriverLimb(B[side+'Arm'],B[side+'ForeArm'],hand,wrist,
    left.clone().negate().addScaledVector(front,-.52-.26*rear).addScaledVector(Y,.16-rear));
   const fingers=world(hand).sub(world(B[side+'ForeArm'])).normalize().addScaledVector(Y,-.64);
   pointBone(hand,B[side+'Knuckle'],fingers,weight*(1-rear));
  }
  c.root.updateMatrixWorld(true);
  return {lower,upper,edge:world(tool)};
 }
 function attitude(key,sign){
  const [,x,,z,hx,hz,roll]=key;
  const bearing=Math.atan2(x-hx,z-hz),pitch=Math.asin(Math.min(.95,Math.hypot(x-hx,z-hz)/TOP))-Math.atan2(OFFSET,TOP);
  return new Q().setFromEuler(new THREE.Euler(-pitch,bearing*sign,0,'YXZ')).multiply(new Q().setFromAxisAngle(Y,roll*sign));
 }
 function flight(s,p){
  // Derive release from the analytic edge path even when a frame skips it.
  const key=sample(s.keys,p.release),q=attitude(key,s.sign).premultiply(s.facing);
  const edge=new V(key[1]*s.sign,key[2],key[3]).applyQuaternion(s.facing).add(s.origin);
  const lip=new V(.61*p.home.x+.037*s.sign,.014+.36*p.home.y,.008+.31*p.home.z);
  const at=lip.clone().applyQuaternion(q).add(edge);
  const drift=.047+.088*Math.abs(Math.sin(p.angle*1.3));
  const target=new V(drift*Math.cos(p.angle),0,drift*Math.sin(p.angle)).applyQuaternion(s.facing).add(s.pile);
  const vy=-.09-.29*Math.abs(Math.cos(2.1*p.angle));
  const duration=Math.max(.1,fallTime(at.y-target.y-p.r,vy));
  const speed=target.sub(at).multiplyScalar(1/duration);speed.y=vy;
  const tumble=new V(Math.sin(1.1*p.angle),Math.cos(p.angle),Math.sin(2.3*p.angle)).normalize();
  return {at,speed,lip,q,tumble,rate:3.3+7.8*Math.cos(3*p.angle),hit:null};
 }
 function fallTime(height,vy){
  return Math.max(0,(vy+Math.sqrt(vy*vy+19.62*Math.max(0,height)))/9.81);
 }
 function carry(s,art,t,height){
  const {tool,load,pieces,stain}=art;
  const cut=ease((t-CUT)/(FULL-CUT));
  stain.value=Math.max(stain.value,ease((t-CUT)/.18));
  if(!cut||s.tip===1&&!load.visible){load.visible=false;return {cut,tip:s.tip};}
  const inverse=tool.matrixWorld.clone().invert(),matrix=new THREE.Matrix4();
  const arrivals=[],at=new V(),q=new Q(),spin=new Q(),scale=new V();
  let count=0,tip=s.tip;
  pieces.forEach((p,i)=>{
   const f=s.flights[i],age=t-p.release;
   q.copy(p.spin);
   scale.copy(p.shape);
   if(age<0){
    // A wet fold rises first at the edge, then peels away at the heel.
    const u=ease((cut-(p.home.y-.05)*2.4)/.52);
    if(!u)return;
    scale.multiplyScalar(Math.cbrt(u));
    at.copy(p.home).lerp(f.lip,ease((age+.14)/.14));
    at.y*=.55+.45*u;
    at.z-=(1-u)*.035;
    matrix.compose(at,q,scale);
   }else{
    if(f.hit&&age>=f.hit.age+.108)return;
    const {speed}=f;
    // Interpolate back to physical contact. A stalled frame must not
    // deliver the piece at the overshot end of its ballistic trajectory.
    if(!f.hit){
     let contact=age;
     for(let j=0;j<3;j++){
      at.copy(f.at).addScaledVector(speed,contact);
      const ground=height?.(at.x,at.z)??s.pile.y;
      contact=fallTime(f.at.y-ground-p.r,speed.y);
      if(contact>age)break;
     }
     if(contact<=age){
      at.copy(f.at).addScaledVector(speed,contact);
      f.hit={age:contact,x:at.x,z:at.z};
      s.landed++;
      const delta=s.landed===pieces.length?1-tip:p.weight;
      arrivals.push({id:i,x:at.x,z:at.z,radius:p.r,weight:p.weight,delta});
      tip=s.landed===pieces.length?1:tip+delta;
     }
    }
    const flight=f.hit?.age??age;
    at.copy(f.at).addScaledVector(speed,flight);
    at.y-=4.905*flight*flight;
    q.premultiply(f.q).premultiply(spin.setFromAxisAngle(f.tumble,flight*f.rate));
    matrix.compose(at,q,scale);
    if(f.hit){
     // Compress on the vertical axis into the receiving surface, keeping
     // the torn profile visible while the bed takes over its volume.
     const squash=ease((age-flight)/.108);
     if(squash>=1)return;
     // Fold the load down into the raised soil. Its irregular crown
     // remains on the bed at the same contact. Avoid a paper-thin last
     // pose and keep the transition in the world's vertical direction.
     const e=matrix.elements;
     for(const j of [1,5,9])e[j]*=1-.55*squash;
     const ground=height?.(f.hit.x,f.hit.z)??s.pile.y;
     e[13]+=(ground-.20*p.r-e[13])*squash;
    }
    matrix.premultiply(inverse);
   }
   load.setColorAt(count,p.tint);
   load.setMatrixAt(count++,matrix);
  });
  load.count=count;load.visible=count>0;
  if(count)load.instanceMatrix.needsUpdate=load.instanceColor.needsUpdate=true;
  return {cut,tip,arrivals};
 }
 const readyPose=path({x:0,y:0,z:.76,pileX:.53,pileY:0,pileZ:.70,depth:.1})[0];
 // A flat rest has two supports, the back of the socket and the lower
 // fork pin. Keep the loose tool in world coordinates when the actor leaves.
 function station(actor,sign,height){
  const facing=new Q().setFromAxisAngle(Y,actor.yaw);
  const edge=new V(1.19*sign,0,-.535).applyQuaternion(facing).add(actor.pos);
  const yaw=actor.yaw+sign*2.31;
  const at=y=>height?.(edge.x-y*Math.sin(yaw),edge.z-y*Math.cos(yaw))??actor.pos.y;
  const heel=at(.295)+.08408,grip=at(.975)+.08254;
  const slope=clamp((grip-heel)/(.975-.295),-.16,.16);
  edge.y=heel-.295*slope;
  const q=new Q().setFromEuler(new THREE.Euler(-Math.acos(slope),yaw,0,'YXZ'));
  return {edge,q,center:new V(0,.56,-OFFSET).applyQuaternion(q).add(edge),
   grasp:new V(0,.856,-OFFSET).applyQuaternion(q).add(edge)};
 }
 const MOVE=.96,EXCHANGE=1.08;
 function transfer(s,tool){
  const c=s.c,ground=s.rest;
  const u=ease((s.progress-.36)/.64),weight=ease(s.progress/.36);
  const station=.856+u*(readyPose[10]-.856);
  const anchor=new V(0,station,-OFFSET);
  const hand=ground.grasp.clone();
  c.root.updateWorldMatrix(true,false);
  c.root.worldToLocal(hand);
  const standing=attitude(readyPose,s.sign);
  const grip=new V(readyPose[1]*s.sign,readyPose[2],readyPose[3]).add(anchor.clone().applyQuaternion(standing));
  const near=clamp((.39-hand.z)/.39,0,1);
  hand.lerp(grip,u);const clear=Math.sin(Math.PI*u);
  hand.y+=.08*clear;hand.x+=(.09+.128*near)*s.sign*clear;
  hand.z+=(.204+.24*near)*clear;
  tool.quaternion.copy(rotation(c.root).invert().multiply(ground.q)).slerp(standing,u);
  tool.position.copy(hand).sub(anchor.applyQuaternion(tool.quaternion));
  const key=readyPose.slice();
  key[7]+=(1-u)*.501;
  key[8]+=(1-u)*1.04;
  key[9]+=(1-u)*.63;
  key[10]=station;
  s.contact=pose(s,tool,key,weight,ease((u-.33)/.63));
 }
 function create({height}={}){
  let s=null,art=null,loose=null;
  function unpose(){
   if(!s?.posed)return;
   for(const {b,q,p,after,at} of s.saved){
    // The mixer omits constant tracks. Preserve a newer pose if the caller
    // already resampled the skeleton, including on a zero-time frame.
    if(b.quaternion.equals(after))b.quaternion.copy(q);
    if(b.position.equals(at))b.position.copy(p);
   }
   s.posed=false;
  }
  function cancel(){
   if(!s)return;
   unpose();
   const {tool,load}=art;
   load.visible=false;
   loose=s.progress<1?s.rest:station(s.actor,s.sign,height);
   const parent=s.c.root.parent;
   tool.parent?.remove(tool);
   if(parent)parent.add(tool);
   tool.position.copy(loose.edge);tool.quaternion.copy(loose.q);
   tool.updateMatrixWorld(true);
   s=null;
  }
  function reset(){
   unpose();
   if(art){art.tool.parent?.remove(art.tool);art.stain.value=0;art.load.visible=false;}
   s=loose=null;
  }
  function local(actor,target){
   const {yaw,pos}=actor,c=Math.cos(yaw),r=Math.sin(yaw);
   const {x,z,y,pileX:a,pileY:h,pileZ:b,depth}=target;
   const sign=(a-x)*c-(b-z)*r<0?-1:1;
   return {x:sign*((x-pos.x)*c-(z-pos.z)*r),y:y-pos.y,z:(x-pos.x)*r+(z-pos.z)*c,
    pileX:sign*((a-pos.x)*c-(b-pos.z)*r),pileY:h-pos.y,pileZ:(a-pos.x)*r+(b-pos.z)*c,depth,sign};
  }
  // Keep the first hand tool at this worksite even when the operator
  // walks away without digging. A deliberate action starts the pickup.
  function place(actor){
   if(s||loose)return;
   art??=spade();
   loose=station(actor,1,height);
   scene.add(art.tool);art.tool.position.copy(loose.edge);
   art.tool.quaternion.copy(loose.q);art.tool.updateMatrixWorld(true);
  }
  function warm(){
   if(!art||!loose)return;
   const {load}=art,old=load.count;
   load.visible=true;load.count=1;
   load.setMatrixAt(0,new THREE.Matrix4().makeScale(.05,.05,.05));
   load.instanceMatrix.needsUpdate=true;
   return ()=>{load.visible=false;load.count=old;};
  }
  function canReach(actor){
   if(!loose)return true;
   const v=loose.grasp.clone().sub(actor.pos).applyAxisAngle(Y,-actor.yaw);
   return Math.abs(v.y)<.22&&v.z>-.095&&v.z<.70&&Math.hypot(v.x,v.z)<.63;
  }
  function attach(actor,sign){
   const c=actor?.c;
   if(!c?.bones?.LeftKnuckle||!c.bones.RightKnuckle||!c.model?.visible||!c.root.visible||c.body)return false;
   if(c===s?.c)return !s.lowering;
   if(!canReach(actor))return false;
   if(s)cancel();
   art??=spade();
   if(loose)sign=loose.grasp.clone().sub(actor.pos).applyAxisAngle(Y,-actor.yaw).x<0?-1:1;
   const rest=loose||station(actor,sign,height);
   s={...frame(c),sign,actor,rest,progress:0,ready:false,active:false,time:0,cut:0,tip:0};
   loose=null;
   c.root.add(art.tool);
   return true;
  }
  function collect(actor){
   if(s||!loose||!canReach(actor))return false;
   if(!attach(actor,1))return false;
   s.manual=true;
   return true;
  }
  function setDown(actor){
   if(!s||s.c!==actor?.c||s.active||s.lowering)return false;
   if(s.progress===1)s.rest=station(actor,s.sign,height);
   s.lowering=true;s.manual=false;
   return true;
  }
  function setReady(actor,ready,target){
   if(!ready){if(s)s.ready=false;return;}
   if(!loose&&attach(actor,target?local(actor,target).sign:1))s.ready=true;
  }
  function start(actor,target){
   if(s?.active||!target)return false;
   const goal=local(actor,target);
   if(!Object.values(goal).every(Number.isFinite)||!attach(actor,goal.sign))return false;
   Object.assign(s,{active:true,time:0,exchange:s.sign===goal.sign?null:0,keys:path(goal),manual:false,
    origin:new V().copy(actor.pos),facing:new Q().setFromAxisAngle(Y,actor.yaw),
    pile:new V(target.pileX,target.pileY,target.pileZ),cut:0,tip:0});
   s.landed=0;
   const stroke={...s,sign:goal.sign};
   s.flights=art.pieces.map(p=>flight(stroke,p));
   if(s.exchange!==null){
    const point=new V(0,0,.53).applyQuaternion(s.facing).add(s.origin);
    const y=(height?.(point.x,point.z)??point.y)-point.y;
    s.brace=[0,0,y,.53,0,.375,0,.15,.59,0,.728];
   }
   return true;
  }
  function step(dt,actor,events){
   if(!s)return;
   unpose();
   if(actor?.c!==s.c||s.c.body||!s.c.root.visible||!s.c.model.visible)return cancel();
   if(!s.active&&!s.ready&&!s.manual&&!s.lowering)setDown(actor);
   if(s.lowering){
    s.progress=Math.max(0,s.progress-dt/MOVE);
    if(!s.progress)return cancel();
    transfer(s,art.tool);return;
   }
   if(s.progress<1){
    const available=Math.min(dt,(1-s.progress)*MOVE);
    s.progress=clamp(s.progress+available/MOVE,0,1);
    dt-=available;
    if(s.progress<1-1e-8){transfer(s,art.tool);return;}
    s.progress=1;
   }
   if(s.exchange!=null){
    const duration=(1-s.exchange)*EXCHANGE;
    if(dt<duration){
     s.exchange+=dt/EXCHANGE;
     const u=ease(Math.min(s.exchange,1-s.exchange)/.24);
     const key=readyPose.map((a,i)=>a+(s.brace[i]-a)*u);
     if(s.exchange>.76)for(const i of [1,4,9])key[i]*=-1;
     s.contact=pose(s,art.tool,key,1);
     return;
    }
    dt-=duration;
    s.sign*=-1;s.exchange=null;
   }
   if(s.active)s.time+=dt;
   const t=s.time;
   s.contact=pose(s,art.tool,s.active?sample(s.keys,t):readyPose,1);
   if(!s.active)return;
   const {cut,tip,arrivals}=carry(s,art,t,height);
   if(cut>s.cut){s.cut=cut;events.cut(cut);}
   if(s&&tip>s.tip){s.tip=tip;events.tip(tip,arrivals);}
   if(s&&t>=END-1e-8){s.active=false;s.time=0;}
  }
  function busy(){return !!s&&(s.active||s.lowering||s.progress<1);}
  function report(){
   if(!s)return loose?{parked:loose.center.clone(),edge:loose.edge.clone(),stain:art.stain.value,busy:false}:null;
   return {busy:busy(),time:s.time,ready:s.ready,weight:ease(s.progress/.36),loaded:art.load.visible,
    exchange:s.exchange,cut:s.cut,tip:s.tip,stain:art.stain.value,progress:s.progress,lowering:!!s.lowering,...s.contact};
  }
  return {warm,place,start,setReady,step,unpose,cancel,reset,report,canReach,collect,setDown,
   get busy(){return busy();},get parked(){return loose?.center.clone()||null;},
   get held(){return !!s?.manual;}};
 }
 function tool(){
  return spade(false).tool;
 }
 return {create,tool};
})();
