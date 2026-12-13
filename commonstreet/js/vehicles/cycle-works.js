/* Shop transport on Breakwater Way. Original masters in metres, +Z forward.
 * The root children are the separable parked assemblies, each with a fixed
 * compound in root space. The smaller pivots inside them are for kinematic
 * inspection or rolling after the parked body is removed. kg and J estimated. */
globalThis.CycleWorks=(()=>{
 const T=THREE, PI=Math.PI, TAU=2*PI, sides=[-1,1];
 const vec=p=>new T.Vector3(...p);
 const box=(center,size,rotation)=>rotation?{center,size,rotation}:{center,size};
 const items={
  bicycle:{title:'Seabreeze city bicycle',size:[.646,1.148,1.83],mass:18,wheelbase:1.10,radius:.35},
  motorcycle:{title:'Coastal Vinyl commuter',size:[.812,1.202,2.082],mass:132,wheelbase:1.38,radius:.33}
 };
 const cache=new Map();
 // Eleven strips share one material. Keep the relief and channel calibration
 // separate from linear vertex tints so all alloys reflect the current sky.
 const rubber=0,alloy=1,enamel=2,vinyl=3,satin=4,lens=5,cast=6,tread=7,wood=8,paint=9,coilBand=10,strips=11;
 const black=0x222325,iron=0x424447,steel=0xa5a7a7,chrome=0xdde0db,red=0xc32319,amber=0xf89014;
 let surface;
 function finish(){
  if(surface)return surface;
  const n=256,h=32*strips,bytes=new Uint8Array(n*h*4),color=new Uint8Array(n*h*4);
  let seed=981;
  const finishes=[[184,2,35],[45,236,8],[79,94,4],[161,8,110],
   [123,170,34],[40,61,5],[160,158,83],[198,1,63],[188,2,96],[48,89,3],[89,212,4]];
  for(let y=0;y<h;y++)for(let col=0;col<n;col++){
   const x=2*col,k=y>>5,v=y%32,u=x%16;
   const noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
   const [rough,metal,grain]=finishes[k];
   const groove=k===tread&&((u+Math.abs(v-16)*.65)%16<2.2||Math.abs(v-16)<1.05);
   const grainLine=k===wood?Math.sin(v*2+.5*Math.sin(x*.057)+Math.sin(x*.025+v*.4)):0;
   const scuff=v<5||v>27,patina=Math.sin(x*.041+v*.54)*Math.sin(x*.092-v*.45);
   const coil=k===coilBand&&Math.sin((v-.9)*TAU*.394+x*.012)<-.08;
   const value=coil?63:k===wood?211+25*grainLine+noise*34:groove?145:
    k===enamel?239+14*patina+noise*4:k===vinyl?(scuff?247:205)+21*patina+noise*45:
    k===tread?198+noise*78+patina*17:k===rubber||k===cast?221+noise*51:250;
   const chip=k===enamel&&(noise>.487||patina>.87&&noise>.335);
   const pitted=(k===alloy||k===satin)&&(noise>.493||patina>.71&&noise>.325);
   const oxide=k===cast&&(noise>.48||patina>.54&&noise>.23);
   const worn=k===vinyl&&scuff&&noise>.18;
   const tone=T.MathUtils.clamp(value,0,255);
   const offset=4*(y*n+col);
   color[offset]=pitted?143:oxide?159:chip?202:worn?255:tone;
   color[offset+1]=pitted?89:oxide?125:chip?132:worn?230:tone;
   color[offset+2]=pitted?47:oxide?83:chip?72:worn?208:tone;
   bytes[offset]=groove||chip||pitted||coil?0:145+noise*grain;
   bytes[offset+1]=chip||pitted?189:rough+noise*18;
   bytes[offset+2]=pitted?70:metal;
   bytes[offset+3]=color[offset+3]=255;
  }
  const channels=new T.DataTexture(bytes,n,h,T.RGBAFormat);
  const map=new T.DataTexture(color,n,h,T.RGBAFormat);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;map.encoding=T.sRGBEncoding;
  channels.magFilter=T.LinearFilter;channels.minFilter=T.LinearFilter;channels.needsUpdate=true;
  const mask=new Uint8Array(4*strips);
  mask[4*paint]=255;mask[4*enamel]=51;mask[4*lens]=148;
  const clearcoatMap=new T.DataTexture(mask,1,strips,T.RGBAFormat);
  clearcoatMap.needsUpdate=true;
  surface=new T.MeshPhysicalMaterial({map,vertexColors:true,roughness:1,metalness:1,
   clearcoatMap,clearcoat:.83,clearcoatRoughness:.135,envMapIntensity:1.27,
   metalnessMap:channels,roughnessMap:channels,bumpMap:channels,bumpScale:.0008});
  surface.name='Tyre, coach enamel, seat grain and machined alloy';
  return surface;
 }
 function group(parent,name,pivot=[0,0,0]){
  const node=new T.Group();node.name=name;node.position.fromArray(pivot);parent.add(node);
  return node;
 }
 // Points are authored in the parked pose and baked about the requested pivot.
 // One draw per independently moving mesh, including the spoke and fastener sets.
 class Skin{
  constructor(node,lod,pivot=[0,0,0]){
   this.node=node;this.lod=lod;this.pivot=pivot;
   this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];
  }
  put(geo,p,color,kind){
   const offset=this.p.length/3,tint=new T.Color(color).convertSRGBToLinear();
   const {position,normal,uv}=geo.attributes;
   const [dx,dy,dz]=p.map((a,i)=>a-this.pivot[i]);
   for(let i=0;i<position.count;i++){
    this.p.push(position.getX(i)+dx,position.getY(i)+dy,position.getZ(i)+dz);
    this.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    // Rolled rubber picks up a pale band of road dust at the shoulders.
    const band=Math.min(uv.getY(i),1-uv.getY(i)),dust=kind===tread?.062*Math.max(0,1-band*5):0;
    this.c.push(tint.r+dust,tint.g+dust*.8,tint.b+dust*.58);
    this.uv.push(T.MathUtils.clamp(uv.getX(i),0,1),(kind+.08+.84*uv.getY(i))/strips);
   }
   for(const i of geo.index.array)this.i.push(offset+i);
  }
  rod(a,b,r,color,kind=satin,r2=r,n=[10,6,4][this.lod],open=false){
   const roundFace=r>.08&&n>=20;
   n=Math.min(n,[36,roundFace?20:10,r>.04?8:6][this.lod]);
   if(this.lod===2&&r<.015||this.lod===1&&r<.022&&r2<.022)open=true;
   if(r<.009&&r2<.009)n=Math.min(n,6);
   const v=vec(b).sub(vec(a));
   const g=new T.CylinderGeometry(r2,r,v.length(),n,1,open);
   g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())));
   this.put(g,vec(a).lerp(vec(b),.5).toArray(),color,kind);
  }
  axle(y,z,x1,x2,r,color,kind=alloy,n){
   this.rod([x1,y,z],[x2,y,z],r,color,kind,r,n);
  }
  block(p,size,color,kind=satin,tilt=0){
   this.put(new T.BoxGeometry(...size).rotateX(tilt),p,color,kind);
  }
  oval(p,size,color,kind){
   const n=[12,8,6][this.lod];
   this.put(new T.SphereGeometry(1,n,n/2).scale(...size),p,color,kind);
  }
  tube(path,r,color,kind=satin,n=path.length*3,radial=6){
   if(this.lod){
    const limit=this.lod===1?Math.max(11,path.length*2):path.length+1;
    n=Math.min(n,limit);radial=4;
   }
   const curve=new T.CatmullRomCurve3(path.map(vec));
   this.put(new T.TubeGeometry(curve,n,r,radial),[0,0,0],color,kind);
  }
  ring(p,r,w,color,kind,segments=[48,24,16][this.lod],cross=[8,5,4][this.lod],width=w,start=0,arc=TAU){
   // Angle zero points forward, PI/2 up. The tyre cross-section can be oval.
   if(this.lod&&r<.20){segments=Math.min(segments,this.lod===1?14:10);cross=4;}
   const g=new T.TorusGeometry(r,w,cross,segments,arc).rotateZ(start).rotateY(-PI/2).scale(width/w,1,1);
   this.put(g,p,color,kind);
  }
  // Transverse elliptical sections [z, centre height, half width, half height].
  // Their varying widths trace the waist of a saddle or the knee pockets of a tank.
  shell(rows,color,kind,power=.74){
   const p=[],u=[],indices=[],n=[20,12,8][this.lod];
   const profile=v=>Math.sign(v)*Math.pow(Math.abs(v),power);
   rows.forEach(([z,y,w,h],j)=>{
    for(let i=0;i<n;i++){
     const angle=i*TAU/n,a=j*n+i,b=j*n+(i+1)%n;
     p.push(w*profile(Math.cos(angle)),y+h*profile(Math.sin(angle)),z);
     u.push(j/(rows.length-1),.5+.5*Math.sin(angle));
     if(j)indices.push(a-n,b-n,a,b-n,b,a);
    }
   });
   const last=p.length/3-n;
   for(let i=1;i<n-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(indices);g.computeVertexNormals();
   this.put(g,[0,0,0],color,kind);
  }
  bake(){
   const g=new T.BufferGeometry();
   for(const [key,data] of Object.entries({position:this.p,normal:this.n,color:this.c,uv:this.uv}))
    g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3));
   g.setIndex(this.i);g.computeBoundingSphere();
   const mesh=new T.Mesh(g,finish());
   mesh.name=this.node.name+' • finish';mesh.castShadow=mesh.receiveShadow=true;
   this.node.add(mesh);
  }
 }
 function part(root,name,mass,strength,boxes,pivot){
  const node=group(root,name,pivot);
  node.userData.physics={mass,strength,boxes};
  return new Skin(node,root.userData.lod,pivot);
 }
 const brass=0xb69763,ivory=0xf0deba;
 function wheels(root,motor){
  const {radius:r,wheelbase}=items[root.userData.id],lod=root.userData.lod;
  for(const direction of sides){
   const front=direction>0,z=direction*wheelbase/2,p=[0,r,z];
   const width=motor?(front?.042:.05):.021, hub=motor?.087:.023;
   // Box chords give the compound a rounded outline without a square corner
   // hanging above the road or an axle-sized contact patch at the tyre.
   const boxes=[box(p,[2*width,2*r,.10]),box(p,[2*width,.10,2*r])];
   for(const s of sides)boxes.push(box(p,[2*width,.22,2*Math.sqrt(r*r-.11*.11)],[s*PI/4,0,0]));
   const wheel=part(root,front?'Front wheel':'Rear wheel',motor?(front?11:13):2,motor?810:200,boxes,p);
   const tyre=motor?.047:.023,rim=r-2*tyre;
   wheel.ring(p,r-tyre,tyre,0x413c38,tread,undefined,[12,8,6][lod],width);
   wheel.ring(p,rim,.011,chrome,alloy,undefined,undefined,width*.72);
   if(!lod)for(const s of sides){
    wheel.ring([s*width*.71,r,z],rim,.0028,steel,satin,36,4);
    wheel.ring([s*width*.95,r,z],r-tyre*1.32,.0017,0x46413d,rubber,36,4);
   }
   const span=motor?.062:.036;
   wheel.axle(r,z,-span,span,hub,steel,satin,[24,12,8][lod]);
   for(const s of sides){
    const x=s*span;
    if(lod<2){
     wheel.axle(r,z,x*.77,x*.93,hub+.007,chrome,alloy,lod?10:20);
     wheel.axle(r,z,x,x+s*.017,motor?.03:.013,iron,satin);
     if(motor&&!lod){
      wheel.ring([x,r,z],.072,.0045,0x8e877b,cast,20,4);
      wheel.axle(r,z,x,x+s*.008,.053,0x7a776c,satin,14);
     }
    }
    const count=[18,14,5][lod];
    for(let i=0;i<count;i++){
     const a=(i+(s>0?.5:0))*TAU/count,b=a+(i%2?1:-1)*(motor?.75:1.2);
     const from=[x*.85,r+hub*Math.sin(b),z+hub*Math.cos(b)];
     const to=[0,r+rim*Math.sin(a),z+rim*Math.cos(a)];
     const w=motor?.002:.00145;
     wheel.rod(from,to,w,steel,alloy,w,4,true);
     if(!lod)wheel.rod(vec(to).lerp(vec(from),.087).toArray(),to,w*1.8,steel,satin,w*1.8,4,true);
    }
   }
   if(!front){
    const x=motor?.09:.048;
    wheel.axle(r,z,x-.006,x+.006,motor?.083:.042,0x635443,cast,lod?10:24);
   }
   wheel.bake();
  }
 }
 // Swept sheet: rolled lips are independent of the crown and clear the tyre.
 function guard(s,r,z,motor,front,paint){
  const p=[0,r,z],w=motor?.065:.034,d=r+(motor?.032:.022);
  const a=front?.96:.42,b=front?3.29:3.10,n=[30,16,8][s.lod];
  s.ring(p,d,.008,paint,paint===chrome?alloy:enamel,n,8,w,a,b-a);
  if(!s.lod)for(const side of sides)
   s.ring([side*w*.95,r,z],d,.003,paint,paint===chrome?alloy:enamel,n,4,.003,a,b-a);
  if(front||!motor)for(const side of sides){
   const t=front?2.97:2.81;
   s.rod([side*(motor?.09:.052),r,z],[side*w*.87,r+d*Math.sin(t),z+d*Math.cos(t)],motor?.005:.003,steel,alloy);
  }
 }
 function stand(root,motor){
  const p=motor?[0,.255,-.17]:[0,.26,-.15],width=motor?.162:.142;
  const s=part(root,'Centre stand',motor?3:1,motor?550:140,
   sides.flatMap(side=>[box([side*width,.009,p[2]-.05],[.036,.018,.048]),
    box([side*width*.74,p[1]/2,p[2]-.025],[.021,p[1]-.026,.021],[.20,0,side*.3])]),p);
  s.axle(p[1],p[2],-width/2,width/2,.017,iron,cast);
  for(const side of sides){
   const x=side*width,z=p[2]-.05;
   s.rod([x*.48,p[1],p[2]],[x,.01,z],motor?.012:.008,iron,cast);
   s.block([x,.009,z],[.036,.018,.048],black,rubber);
  }
  s.bake();
 }
 function handle(s,motor){
  const h=motor?.974:1.035,z=motor?.39:.36,w=motor?.386:.315;
  s.axle(h,z,-.082,.082,.014,chrome,alloy);
  const leather=motor?black:0xa46139;
  s.node.userData.grips={};s.node.userData.gripAxes={};
  for(const side of sides){
   const x=w*side,u=(w-.13)*side;
   const lift=motor?0:.046,sweep=motor?0:.064,collar=h+.045+lift,tip=h+.044+.81*lift;
   s.tube([[.078*side,h,z],[u*.73,h+.038+lift*.57,z],[u,collar,z-.044],[x,tip,z-.086-sweep]],.012,chrome,alloy,s.lod?5:10);
   const grip=vec([u,collar,z-.044]).lerp(vec([x,tip,z-.086-sweep]),.5);
   s.node.userData.gripAxes[side>0?'Left':'Right']=vec([x-u,tip-collar,-.042-sweep]).normalize().toArray();
   s.node.userData.grips[side>0?'Left':'Right']=grip.sub(s.node.position).toArray();
   s.rod([u,collar,z-.044],[x,tip,z-.086-sweep],.019,leather,motor?rubber:vinyl,.018);
   s.axle(collar,z-.044,u-side*.02,u+side*.006,.024,motor?iron:steel,alloy);
   if(s.lod===2)continue;
   s.tube([[u,collar,z-.043],[u+.008*side,collar-.009,z+.018],[x*.84,tip-.022,z+.011-sweep*.58],[x,tip-.032,z-.005-sweep]],.005,chrome,alloy,7);
   s.oval([x,tip-.032,z-.005-sweep],[.008,.008,.008],chrome,alloy);
   // Front cable ends on the fork. The rear cable returns to a stop on
   // the steering axis and continues in a fixed housing along the frame.
   const end=motor?[.093*side,.39,.661]:side>0?[.026,.754,.405]:[0,.866,.318];
   s.tube([[u,collar-.005,z-.019],[.08*side,h+.01,z+.06],[(motor?.102:-.075)*side,h-.14,z+.095],end],.0035,black,rubber,16,5);
   if(!s.lod)for(let i=0;i<7;i++){
    const t=(i+1)/8;
    s.axle(collar+(tip-collar)*t,z-.044-(.042+sweep)*t,u+(x-u)*t,u+(x-u)*t+side*.003,.0197,motor?0x303034:0x8b512d,rubber);
   }
  }
  const y=motor?.875:.829,l=motor?.568:.442,r=motor?.097:.042;
  s.rod([0,y,l-r*.93],[0,y,l+.018],r*.57,iron,satin,r,20);
  s.rod([0,y,l+.013],[0,y,l+.04],r*1.03,chrome,alloy,r*1.03,20);
  // Shallow reflector cup, black gasket and convex fluted cover. The
  // reflector is passive and picks up the workshop or street environment.
  s.rod([0,y,l+.039],[0,y,l+.044],r*.96,0x282b2a,rubber,r*.94,24);
  s.rod([0,y,l+.043],[0,y,l+.048],r*.87,steel,alloy,r*.825,24);
  s.oval([0,y,l+.046],[r*.79,r*.79,r*.28],0xc2bfb3,lens);
  if(!s.lod){
   s.oval([0,y,l+.046+r*.251],[r*.229,r*.229,r*.055],0xf1deaa,lens);
   for(let i=-5;i<=5;i++){
    const b=i*.141*r,d=Math.sqrt((r*.78)**2-b*b);
    const path=Array.from({length:7},(_,k)=>{
     const t=d*(k/3-1),depth=Math.sqrt(1-(t*t+b*b)/(r*.79)**2);
     return [b,y+t,l+.046+r*.28*depth];
    });
    s.tube(path,r*.012,chrome,alloy,5,4);
   }
  }
 }
 function chain(s,motor){
  const r=motor?.33:.35,z=motor?-.69:-.55,x=motor?.09:.048;
  const axle=motor?[x,.346,-.091]:[x,.31,-.085],rear=motor?.083:.042,driver=motor?.042:.091;
  for(const side of sides){
   const a=[x,r+side*rear,z],b=[x,axle[1]+side*driver,axle[2]];
   s.rod(a,b,.006,0x564d41,cast);
   if(!s.lod)for(let i=0;i<29;i++){
    const [_,y,u]=vec(a).lerp(vec(b),i/29).toArray();
    s.axle(y,u,x-.008,x+.008,.0033,steel,satin,5);
   }
  }
  s.ring([x,r,z],rear,.006,iron,cast,18,5,.006,PI/2,PI);
  s.ring(axle,driver,.006,iron,cast,18,5,.006,-PI/2,PI);
 }
 function crate(root){
  const p=[0,.891,-.603],s=part(root,'Produce crate',2,89,[
   box([0,.806,p[2]],[.38,.024,.452]),
   ...sides.flatMap(a=>[box([.183*a,p[1],p[2]],[.014,.19,.45]),box([0,p[1],p[2]+a*.219],[.354,.19,.014])])
  ]);
  s.block([0,.806,p[2]],[.38,.024,.452],0x895f3c,wood);
  for(const a of sides){
   if(s.lod===2){
    s.block([.183*a,.901,p[2]],[.014,.17,.45],0xb28354,wood);
    s.block([0,.901,p[2]+a*.219],[.354,.17,.014],0xb28354,wood);
    continue;
   }
   for(let i=0;i<3;i++){
    const tint=[0xb28354,0x946543,0xc39569][i],y=.843+i*.057;
    s.block([.183*a,y,p[2]],[.014,.05,.45],tint,wood);
    s.block([0,y,p[2]+a*.219],[.354,.05,.014],tint,wood);
    if(!s.lod)for(const side of sides)s.axle(y,p[2]+side*.202,a*.189,a*.192,.0037,iron,satin,6);
   }
   for(const b of sides)s.block([a*.164,p[1],p[2]+b*.202],[.022,.16,.022],0x7a573a,wood);
   const z=p[2]+a*.134;
   for(const b of sides){
    s.block([b*.194,p[1],z],[.007,.19,.025],0x392d26,vinyl);
    s.block([b*.199,p[1]-.041,z],[.006,.03,.035],brass,alloy);
    s.block([b*.202,p[1]-.041,z],[.005,.021,.026],black,vinyl);
   }
   s.block([0,.986,z],[.394,.008,.025],0x4c3725,vinyl);
   if(a<0){
    for(const x of [-.101,.101]){
     s.block([x,.893,p[2]-.229],[.022,.194,.007],0x48342b,vinyl);
     s.block([x,.846,p[2]-.234],[.029,.028,.006],brass,alloy);
     s.block([x,.846,p[2]-.238],[.019,.018,.004],0x3a2c20,vinyl);
     s.block([x,.987,p[2]],[.022,.007,.46],0x48342b,vinyl);
     s.block([x,.893,p[2]+.229],[.022,.194,.007],0x48342b,vinyl);
    }
   }
   for(const z of [-.75,-.655,-.56,-.465]){
    s.tube([[a*.191,.891,z-.045],[a*.191,.894,z-.015],[a*.191,.912,z+.014],[a*.191,.906,z+.028],[a*.191,.901,z+.014]],.005,ivory,enamel,s.lod?6:10,4);
   }
   if(a<0)for(const x of [-.13,-.043,.043,.13]){
    const back=p[2]-.226;
    s.tube([[x-.043,.892,back],[x-.014,.895,back],[x+.014,.913,back],[x+.031,.906,back],[x+.016,.901,back]],.005,ivory,enamel,s.lod?6:9,4);
   }
  }
  s.bake();
 }
 function crankset(root){
  const p=[0,.31,-.085],s=part(root,'Chainset',1,185,[box(p,[.159,.17,.18])],p);
  s.axle(.31,p[2],-.086,.086,.019,steel,alloy);
  s.ring([.048,.31,p[2]],.088,.006,steel,satin,24);
  for(let i=0;i<5;i++)s.rod([.048,.31,p[2]],[.048,.31+.086*Math.sin(i*TAU/5),p[2]+.086*Math.cos(i*TAU/5)],.008,steel);
  for(const a of sides){
   const q=[a*.082,.31,p[2]+a*.17];
   s.rod([a*.082,.31,p[2]],q,.013,chrome,alloy,.009);
   s.axle(q[1],q[2],a*.073,a*.163,.009,iron,cast);
   const pedal=group(s.node,a>0?'Left pedal':'Right pedal',vec(q).sub(vec(p)).toArray());
   const shoe=new Skin(pedal,s.lod,q);
   if(s.lod===2)shoe.block([a*.127,.31,q[2]],[.081,.024,.065],black,rubber);
   else for(const b of sides){
    shoe.block([a*.127,.31,q[2]+b*.026],[.081,.024,.015],black,rubber);
    shoe.block([a*.127,.31,q[2]+b*.034],[.055,.012,.003],amber,lens);
    shoe.block([a*.127+b*.039,.31,q[2]],[.005,.022,.065],steel,alloy);
   }
   shoe.bake();
  }
  s.bake();
 }
 function bicycle(root,v){
  const c=[0x67948c,0x65798e,0x9e5742][v],cream=[0xefe1c0,0xe2dfd5,0xedce96][v];
  const s=part(root,'Step-through frame',6,5000,[
   box([0,.37,-.301],[.125,.12,.486]),box([0,.546,-.151],[.046,.53,.046],[-.29,0,0]),
   box([0,.54,.125],[.053,.63,.068],[.69,0,0]),box([0,.769,-.545],[.265,.03,.475])
  ]);
  const bb=[0,.31,-.085],post=[0,.803,-.239],head=[0,.73,.362];
  s.rod(bb,post,.019,c,enamel);
  s.rod(bb,head,.021,c,enamel);
  s.tube([[0,.47,-.135],[0,.475,-.004],[0,.519,.09],[0,.816,.34]],.015,c,enamel,14);
  s.rod([0,.695,.373],[0,.886,.312],.027,c,enamel);
  s.rod([0,.873,.316],[0,.898,.31],.03,chrome,alloy);
  s.axle(.31,-.085,-.05,.05,.032,c,enamel);
  s.rod([0,.31,-.085],[0,.26,-.15],.015,iron,cast);
  for(const a of sides){
   const rear=[a*.062,.35,-.55];
   s.rod(rear,[a*.026,.31,-.085],.013,c,enamel);
   s.rod(rear,[a*.035,.776,-.231],.009,c,enamel);
   s.axle(.35,-.55,a*.05,a*.077,.015,steel,alloy,6);
   s.rod([a*.035,.776,-.231],[0,.765,-.227],.011,c,enamel);
   s.rod([a*.043,.775,-.227],[a*.125,.774,-.413],.006,iron);
   s.rod([a*.125,.774,-.385],[a*.125,.774,-.815],.007,iron);
   for(const z of [-.42,-.788]){
    s.rod(rear,[a*.125,.774,z],.006,iron);
    s.axle(.784,z,0,a*.128,.01,iron);
   }
   // Rear rim brake arms and shoes.
   s.rod([a*.038,.703,-.43],[a*.029,.625,-.409],.006,chrome,alloy);
   s.block([a*.022,.62,-.414],[.012,.011,.042],black,rubber,.45);
  }
  s.axle(.702,-.434,-.044,.044,.008,steel);
  s.rod([0,.7,-.434],[0,.671,-.364],.008,steel,alloy);
  if(!s.lod){
   s.tube([[0,.866,.318],[-.026,.753,.285],[-.019,.504,.075],[-.019,.447,-.11],
    [-.019,.714,-.21],[-.033,.723,-.325],[-.033,.702,-.434]],.0035,iron,rubber,26,4);
   for(const [y,z] of [[.335,-.092],[.461,-.132],[.745,-.221]]){
    s.rod([0,y,z],[0,y+.012,z-.0037],.0215,brass,alloy);
   }
   for(const a of sides){
    s.axle(.35,-.55,a*.078,a*.084,.012,chrome,alloy,6);
    s.rod([a*.063,.771,-.468],[a*.025,.726,-.48],.005,steel,alloy);
   }
  }
  guard(s,.35,-.55,false,false,cream);
  s.block([0,.504,-.892],[.054,.078,.025],iron);
  s.oval([0,.505,-.908],[.022,.032,.013],red,lens);
  chain(s,false);
  // Stamped two-piece chain guard with an open slot over the chainstay.
  s.axle(.31,-.085,.059,.069,.104,c,enamel,28);
  for(const a of sides){
   // Two tapered pressings straddle the rear stay. Rolled beads sit just
   // proud of the outside faces and clear the crank arm on its full turn.
   const panel=new T.BoxGeometry(.012,1,1),p=panel.attributes.position;
   for(let i=0;i<p.count;i++){
    const crank=p.getZ(i)>0;
    const centre=crank?.31+a*.061:.35+a*.043;
    p.setXYZ(i,p.getX(i),centre+p.getY(i)*(crank?.081:.047),crank?-.097:-.509);
   }
   panel.computeVertexNormals();s.put(panel,[.061,0,0],c,enamel);
   s.rod([.066,.31+a*.099,-.103],[.066,.35+a*.064,-.503],.0028,brass,alloy);
   s.axle(.35+a*.043,-.505,.054,.069,.022,c,enamel,12);
   if(!s.lod)s.axle(.35+a*.043,-.505,.069,.074,.005,chrome,alloy,6);
  }
  s.axle(.31,-.085,.069,.074,.033,steel,alloy);
  if(!s.lod){
   s.ring([.069,.31,-.085],.094,.0025,brass,alloy,30,4);
   s.ring([.075,.31,-.085],.028,.003,brass,alloy,20,4);
  }
  s.bake();

  const seat=part(root,'Sprung saddle',1,125,[box([0,.94,-.228],[.182,.09,.251])]);
  seat.rod(post,[0,.926,-.273],.014,chrome,alloy);
  seat.rod([0,.789,-.235],[0,.832,-.248],.021,steel,alloy);
  seat.shell([[-.37,.963,.054,.019],[-.352,.951,.091,.04],[-.304,.949,.102,.048],
   [-.246,.947,.081,.036],[-.194,.952,.044,.027],[-.11,.959,.031,.021],[-.091,.959,.015,.012]],0x995934,vinyl);
  for(const a of sides){
   seat.rod([a*.059,.875,-.321],[0,.939,-.136],.005,iron);
   if(seat.lod)seat.rod([a*.059,.875,-.321],[a*.059,.923,-.321],.016,steel,satin);
   else{
    const path=Array.from({length:32},(_,i)=>[a*.059+.019*Math.sin(i),.873+i*.00167,-.321+.019*Math.cos(i)]);
    seat.tube(path,.0035,steel,alloy,48,4);
    for(const z of [-.326,-.298])seat.axle(.95,z,a*.093,a*.104,.0045,brass);
    seat.tube([[a*.079,.958,-.359],[a*.102,.949,-.306],[a*.081,.946,-.246],[a*.044,.95,-.194],[a*.03,.952,-.11]],.0028,0xd29252,vinyl,15,4);
   }
  }
  seat.bake();
  const pivot=[0,.82,.333];
  const fork=part(root,'Steering',3,360,[
   box([0,1.104,.289],[.632,.083,.166]),box([0,.578,.469],[.123,.481,.063],[-.315,0,0])
  ],pivot);
  fork.node.userData.pivot=pivot;fork.node.userData.axis=[0,1,-.32];
  fork.rod([0,.88,.313],[0,1.018,.27],.013,chrome,alloy);
  fork.rod([0,1.013,.271],[0,1.035,.361],.016,chrome,alloy);
  fork.axle(.727,.365,-.049,.049,.019,c,enamel);
  for(const a of sides){
   fork.tube([[a*.041,.73,.365],[a*.048,.611,.41],[a*.052,.424,.499],[a*.052,.35,.55]],.013,c,enamel);
   fork.axle(.35,.55,a*.043,a*.065,.014,steel,alloy,6);
   fork.rod([a*.026,.754,.405],[a*.027,.62,.414],.006,steel,alloy);
   fork.block([a*.022,.62,.414],[.012,.011,.042],black,rubber,-.45);
  }
  fork.axle(.753,.405,-.031,.031,.006,steel,alloy);
  fork.rod([0,.728,.368],[0,.753,.405],.007,steel,alloy);
  fork.rod([0,.724,.365],[0,.69,.402],.007,steel,alloy);
  fork.rod([0,.754,.405],[0,.812,.43],.007,steel,alloy);
  guard(fork,.35,.55,false,true,cream);
  handle(fork,false);fork.bake();
  crate(root);crankset(root);
 }
 function engine(root){
  const s=part(root,'Single cylinder engine',62,5400,[
   box([0,.357,.086],[.342,.232,.349]),box([0,.568,.163],[.214,.237,.211])]);
  // The cast gearbox and crankshaft share a tapered oil sump. The service
  // covers overlap its shoulders and the cylinder sits on its upper flange.
  s.shell([[-.145,.344,.103,.032],[-.124,.347,.139,.074],[-.07,.348,.155,.093],
   [.012,.351,.164,.106],[.122,.351,.166,.121],[.182,.35,.155,.106],
   [.218,.348,.132,.068],[.235,.344,.088,.041]],0xaca99e,cast,.62);
  s.axle(.348,.121,-.165,.165,.116,steel,cast,16);
  s.axle(.346,-.049,-.155,.155,.079,steel,cast,12);
  s.rod([0,.402,.144],[0,.655,.178],.087,iron,cast,.089,16);
  const count=[11,5,3][s.lod];
  for(let k=0;k<count;k++){
   const t=k/count;
   s.rod([0,.46+.175*t,.155+.024*t],[0,.46+.175*t+.07/count,.155+.024*t],.109,steel,satin,.109,s.lod?8:12);
  }
  s.axle(.643,.183,-.096,.096,.067,steel,cast,16);
  s.rod([0,.653,.18],[0,.698,.18],.091,steel,cast,.081,16);
  s.rod([0,.56,.095],[0,.532,-.083],.032,steel,cast);
  s.rod([0,.491,.012],[0,.593,.012],.039,iron,cast);
  for(const a of sides){
   s.axle(.349,.117,a*.16,a*.173,.091,0x827f77,cast,18);
   // Domed covers sit proud of the crankcase gasket.
   s.oval([a*.163,.349,.117],[.031,.089,.089],steel,satin);
   s.oval([a*.152,.343,-.053],[.022,.063,.063],steel,satin);
   if(!s.lod){
    s.ring([a*.17,.349,.117],.094,.0035,chrome,alloy,24,4);
    s.axle(.349,.117,a*.193,a*.198,.029,iron,cast,16);
    s.axle(.349,.117,a*.197,a*.201,.023,0xc8bba5,alloy,6);
    s.axle(.344,-.053,a*.169,a*.178,.012,iron,cast,6);
    s.axle(.64,.184,a*.095,a*.104,.037,0x797569,cast,12);
    s.axle(.64,.184,a*.103,a*.107,.025,chrome,alloy,6);
    for(let k=0;k<4;k++){
     const z=.04+k*.034;
     s.rod([a*.153,.414,z],[a*.155,.454,z+.016],.005,iron,cast,.005,5);
    }
   }
   s.axle(.343,-.053,a*.149,a*.159,.062,iron,satin,14);
   s.rod([a*.101,.441,.078],[a*.101,.652,.109],.009,chrome,alloy);
   if(!s.lod)for(let i=0;i<9;i++){
    const u=i*TAU/9;
    s.axle(.348+.107*Math.sin(u),.121+.107*Math.cos(u),a*.16,a*.168,.0065,iron,alloy,6);
   }
   if(!s.lod){
    s.tube([[a*.068,.61,.13],[a*.083,.632,.08],[a*.08,.681,-.024],[a*.047,.667,-.147]],.005,black,rubber,10,4);
   }
   s.axle(.255,-.021,a*.087,a*.236,.013,chrome,alloy);
   s.axle(.255,-.021,a*.173,a*.262,.022,black,rubber);
   s.rod([a*.165,.273,-.013],[a*.205,.289,.119],.008,steel,alloy);
   s.axle(.289,.119,a*.177,a*.217,.012,black,rubber);
   if(!s.lod)for(let i=0;i<8;i++)s.axle(.255,-.021,a*(.178+.01*i),a*(.183+.01*i),.0235,iron,rubber);
  }
  s.bake();
  // Facing +Z, the rider's right is local -X. The drive runs on +X.
  const pipe=part(root,'Exhaust and silencer',4,310,[box([-.164,.245,-.428],[.107,.115,.738],[.063,0,0])]);
  pipe.tube([[-.04,.56,.247],[-.082,.542,.332],[-.118,.465,.36],[-.151,.259,.229],[-.166,.206,.123],[-.166,.209,-.123]],.025,0xc3ae94,alloy,pipe.lod?9:24,pipe.lod?6:12);
  pipe.rod([-.166,.207,-.08],[-.166,.231,-.265],.029,chrome,alloy,.056);
  pipe.rod([-.166,.231,-.265],[-.166,.277,-.798],.056,chrome,alloy,.057,18);
  pipe.rod([-.166,.276,-.791],[-.166,.28,-.827],.058,steel,alloy,.041,18);
  pipe.rod([-.166,.28,-.817],[-.166,.282,-.837],.028,0x161619,cast,.027,16);
  pipe.rod([-.166,.275,-.442],[-.094,.399,-.416],.014,iron);
  pipe.bake();
 }
 function motorSeat(root){
  const s=part(root,'Ribbed bench seat',4,421,[box([0,.81,-.352],[.292,.124,.591])]);
  s.shell([[-.67,.833,.103,.043],[-.65,.839,.144,.069],[-.545,.834,.149,.073],
   [-.441,.808,.144,.064],[-.273,.795,.128,.064],[-.133,.797,.109,.067],[-.064,.813,.104,.052],[-.042,.827,.077,.032]],0x292629,vinyl,.58);
  if(!s.lod)for(let i=0;i<14;i++){
   const z=-.628+.04*i,w=.105+.044*T.MathUtils.clamp((-z-.14)/.33,0,1);
   const y=.858+.049*T.MathUtils.smoothstep(-z,.29,.58)+.006*T.MathUtils.smoothstep(z,-.21,-.09);
   s.tube([[-w,y-.068,z],[-w*.95,y-.026,z],[-w*.68,y-.006,z],[0,y+.002,z],[w*.68,y-.006,z],[w*.95,y-.026,z],[w,y-.068,z]],.0023,0x4a4441,vinyl,14,4);
  }
  s.bake();
 }
 function recordCase(root){
  const s=part(root,'Vinyl courier case',4,188,[box([0,.938,-.837],[.391,.157,.369])]);
  s.shell([[-1.023,.939,.17,.055],[-1.012,.939,.194,.074],[-.667,.939,.194,.074],[-.65,.939,.165,.056]],0x302d2b,vinyl,.28);
  if(s.lod<2)for(const a of sides){
   s.block([a*.195,.973,-.837],[.009,.009,.351],0x927856,alloy);
   s.block([0,.973,-.837+a*.186],[.353,.008,.007],0x927856,alloy);
   s.block([a*.103,.939,-1.023],[.023,.144,.008],0x594030,vinyl);
   s.block([a*.103,.949,-1.031],[.034,.041,.011],brass,alloy);
   s.block([a*.103,.949,-1.039],[.023,.028,.008],0x4e392a,vinyl);
   for(const sign of sides){
    const z=-.837+sign*.103;
    s.block([a*.195,.939,z],[.01,.141,.023],0x594030,vinyl);
    s.block([a*.202,.949,z],[.009,.038,.032],brass,alloy);
    s.block([a*.208,.949,z],[.008,.027,.021],0x4e392a,vinyl);
   }
  }
  if(s.lod<2)for(const [i,r] of [.154,.078,.029,.007].entries())
   s.rod([0,1.01,-.837],[0,1.015+i*.001,-.837],r,i%2?ivory:black,vinyl,r,s.lod?14:36);
  s.bake();
 }
 function tail(s){
  s.block([0,.716,-1.002],[.143,.101,.073],iron,cast);
  s.block([0,.715,-1.038],[.141,.096,.013],chrome,alloy);
  s.block([0,.715,-1.046],[.13,.086,.024],0x991818,lens);
  if(!s.lod)for(let i=-4;i<=4;i++){
   s.rod([i*.013,.677,-1.057],[i*.013,.753,-1.057],.0043,red,lens,.0043,6);
  }
  s.block([0,.66,-1.022],[.155,.025,.021],iron,cast);
  s.block([0,.578,-1.034],[.185,.149,.016],ivory,enamel);
  // Number plate faces -Z. The same machine keeps its plate through a repaint.
  if(s.lod<2){
   if(!s.lod)for(const a of sides){
    s.rod([a*.079,.638,-1.041],[a*.079,.638,-1.048],.006,brass,alloy,.006,6);
    s.rod([a*.079,.516,-1.041],[a*.079,.516,-1.048],.006,brass,alloy,.006,6);
   }
   const glyphs={C:[7,4,4,4,7],V:[5,5,5,5,2],M:[17,27,21,17,17],0:[7,5,5,5,7],1:[2,6,2,2,7]};
   for(const [letter,x,y] of [['C',.026,.633],['V',-.026,.633],['M',.049,.564],['0',-.008,.564],['1',-.053,.564]]){
    const n=letter==='M'?5:3;
    glyphs[letter].forEach((bits,i)=>{
     for(let j=0;j<n;j++)if(bits&(1<<j))s.put(
      new T.PlaneGeometry(.0105,.011).rotateY(PI),[x+(j-(n-1)/2)*.0105,y-i*.011,-1.043],black,enamel);
    });
   }
  }
 }
 function motorcycle(root,v){
  const c=[0x581928,0x254546,0x293443][v];
  const s=part(root,'Steel cradle and tank',20,7500,[
   box([0,.785,.177],[.295,.211,.46]),box([0,.588,-.225],[.239,.256,.299]),
   box([0,.394,-.407],[.221,.083,.575],[.15,0,0]),
   box([0,.844,-.842],[.371,.034,.374]),box([0,.641,-1.016],[.18,.24,.056])
  ]);
  s.shell([[-.077,.761,.091,.045],[-.051,.77,.115,.081],[.037,.799,.137,.119],
   [.163,.812,.158,.131],[.297,.805,.159,.129],[.373,.793,.141,.111],[.41,.793,.088,.081],[.422,.79,.04,.056]],c,paint,.67);
  s.rod([0,.914,.229],[0,.947,.229],.048,black,rubber);
  s.rod([0,.945,.229],[0,.957,.229],.045,chrome,alloy);
  s.shell([[-.408,.665,.084,.031],[-.38,.637,.111,.074],[-.29,.583,.132,.125],
   [-.18,.58,.133,.122],[-.109,.612,.113,.094],[-.095,.652,.09,.039]],c,paint,.47);
  for(const a of sides){
   const x=.09*a;
   s.tube([[a*.034,.833,.426],[x,.269,.231],[x,.233,.112],[x,.248,-.08],[x,.746,-.438]],.018,black,cast,14);
   s.rod([x,.742,-.666],[x,.725,.338],.02,iron,cast);
   s.rod([x,.35,-.112],[x,.736,.014],.018,black,cast);
   s.rod([x,.408,-.104],[a*.113,.33,-.69],.021,iron,cast);
   s.axle(.33,-.69,a*.05,a*.132,.017,steel,satin,6);
   s.rod([a*.112,.332,-.69],[a*.121,.713,-.522],.021,steel,alloy);
   s.axle(.713,-.522,x,a*.139,.019,chrome,alloy,6);
   if(s.lod===0){
    const coil=Array.from({length:91},(_,i)=>{
     const d=i/90,t=d*TAU*12;
     return [a*(.113+.007*d)+.035*Math.cos(t),.398+.258*d-.012*Math.sin(t),-.658+.112*d+.028*Math.sin(t)];
    });
    s.tube(coil,.0055,chrome,alloy,96,4);
   }else s.rod([a*.114,.398,-.658],[a*.121,.656,-.546],.032,steel,coilBand);
   if(s.lod<2){
    s.tube([[a*.119,.755,-.05],[a*.139,.744,.036],[a*.156,.745,.163],[a*.157,.751,.29],
     [a*.151,.777,.342],[a*.16,.842,.304],[a*.152,.877,.169],[a*.137,.849,.042],[a*.119,.755,-.05]],.0037,ivory,enamel,30,4);
    s.tube([[a*.12,.656,-.346],[a*.129,.671,-.295],[a*.13,.666,-.174],[a*.124,.64,-.131],
     [a*.133,.523,-.191],[a*.13,.522,-.276],[a*.12,.656,-.346]],.0026,ivory,enamel,16,4);
   }
   s.rod([x,.726,-.535],[a*.182,.848,-.763],.011,steel,alloy);
   s.rod([a*.182,.848,-.656],[a*.182,.848,-1.018],.011,steel,alloy);
   for(const z of [-.677,-1.005])s.axle(.848,z,0,a*.182,.011,steel,alloy);
   s.axle(.655,-.873,x,a*.194,.011,chrome,alloy);
   s.rod([a*.193,.655,-.839],[a*.193,.655,-.882],.018,chrome,alloy,.041,12);
   s.oval([a*.193,.655,-.884],[.036,.036,.026],amber,lens);
  }
  guard(s,.33,-.69,true,false,c);
  // Carrier rail ties the mudguard, indicators and number plate bracket
  // back into the frame, independently of the detachable record case.
  s.rod([0,.729,-.61],[0,.848,-.837],.016,iron);
  s.rod([0,.728,-.62],[0,.688,-.69],.018,iron);
  s.axle(.655,-.873,-.098,.098,.012,steel,satin);
  for(const a of sides){
   s.rod([a*.039,.848,-1.005],[a*.039,.717,-1.002],.012,iron,cast);
   s.rod([a*.039,.717,-1.002],[a*.039,.655,-.873],.011,iron,cast);
   s.rod([a*.039,.655,-.873],[a*.039,.847,-.849],.011,steel,satin);
   s.rod([a*.039,.655,-.873],[a*.039,.634,-.873],.013,steel,cast);
   s.rod([a*.061,.684,-1.002],[a*.061,.529,-1.021],.009,iron,cast);
   s.axle(.655,-.873,a*.149,a*.168,.033,steel,alloy,12);
  }
  chain(s,true);tail(s);s.bake();

  const pivot=[0,.814,.462];
  const fork=part(root,'Steering',11,1680,[
   box([0,.619,.566],[.204,.665,.068],[-.434,0,0]),box([0,1.01,.341],[.78,.055,.118]),
   box([0,.872,.528],[.197,.188,.156]),...sides.map(a=>box([a*.352,1.147,.388],[.108,.108,.032]))
  ],pivot);
  fork.node.userData.pivot=pivot;fork.node.userData.axis=[0,1,-.455];
  for(const a of sides){
   const x=a*.093;
   fork.rod([x,.329,.69],[x,.961,.397],.018,chrome,alloy,.018,14);
   fork.rod([x,.312,.696],[x,.593,.567],.027,steel,satin,.029,16);
   fork.rod([x,.58,.572],[x,.604,.561],.032,iron,rubber);
   fork.axle(.33,.69,x*.77,a*.129,.022,steel,satin,6);
   fork.rod([x,.862,.443],[x,.862,.515],.014,iron,cast);
   fork.axle(.862,.515,a*.046,a*.194,.012,steel,satin);
   fork.rod([a*.191,.862,.48],[a*.191,.862,.527],.018,chrome,alloy,.041,12);
   fork.oval([a*.191,.862,.529],[.036,.036,.025],amber,lens);
   fork.rod([a*.056,.935,.452],[a*.056,1.023,.419],.047,iron,cast,.05,14);
   fork.rod([a*.056,1.023,.419],[a*.056,1.028,.417],.044,0x787979,lens,.044,14);
   fork.tube([[a*.241,1.011,.355],[a*.255,1.083,.367],[a*.352,1.147,.388]],.006,chrome,alloy,6);
   fork.rod([a*.352,1.147,.367],[a*.352,1.147,.395],.055,steel,alloy,.046,18);
   fork.rod([a*.352,1.147,.368],[a*.352,1.147,.364],.051,0xdfe4e9,alloy,.051,18);
  }
  fork.axle(.951,.403,-.119,.119,.028,black);
  fork.axle(.774,.483,-.111,.111,.025,iron);
  fork.axle(.975,.39,-.075,.075,.023,iron);
  guard(fork,.33,.69,true,true,chrome);
  handle(fork,true);fork.bake();
  motorSeat(root);recordCase(root);engine(root);
 }
 // Absolute kinematic pose in metres and radians. Never drive a parked compound
 // this way: its baked boxes follow the whole assembly, including after a fall.
 function pose(root,{distance=0,frontDistance=distance,steer=0,crank=0,fold=0,seatDrop=0}={}){
  if(![distance,frontDistance,steer,crank,fold,seatDrop].every(Number.isFinite))throw new RangeError('Invalid cycle pose');
  const {id}=root.userData,{radius,wheelbase}=items[id];
  const get=name=>root.getObjectByName(name);
  const fork=get('Steering'),front=get('Front wheel'),rear=get('Rear wheel');
  const max=id==='bicycle'?.64:.54;
  fork.position.fromArray(fork.userData.pivot);
  fork.quaternion.setFromAxisAngle(vec(fork.userData.axis).normalize(),T.MathUtils.clamp(steer,-max,max));
  front.position.set(0,radius,wheelbase/2).sub(fork.position).applyQuaternion(fork.quaternion).add(fork.position);
  // A raked steering axis tilts the rim. Follow the centre of the
  // tyre section and take up the small height change at the headset.
  const tyre=id==='bicycle'?.023:.047;
  const lateral=new T.Vector3(1,0,0).applyQuaternion(fork.quaternion).y;
  const shift=(radius-tyre)*Math.sqrt(1-lateral*lateral)+tyre-front.position.y;
  fork.position.y+=shift;front.position.y+=shift;
  rear.rotation.x=distance/radius;
  front.quaternion.copy(fork.quaternion);front.rotateX(frontDistance/radius);
  get('Centre stand').rotation.x=T.MathUtils.clamp(fold,0,1)*1.31;
  if(id==='bicycle'){
   const post=get('Sprung saddle');
   post.position.y=-T.MathUtils.clamp(seatDrop,0,.055);
   post.position.z=-post.position.y*.31;
   get('Chainset').rotation.x=crank;
   for(const name of ['Right pedal','Left pedal'])get(name).rotation.x=-crank;
  }
 }
 function build(id,{lod=0,variant=0}={}){
  if(!Object.prototype.hasOwnProperty.call(items,id))throw new RangeError('Unknown cycle '+id);
  if(![0,1,2].includes(lod)||!Number.isInteger(variant))throw new RangeError('Invalid cycle detail or variant');
  const v=(variant%3+3)%3,key=id+'/'+lod+'/'+v;
  if(!cache.has(key)){
   const root=new T.Group();
   root.name=items[id].title;root.userData={id,lod,variant:v};
   (id==='bicycle'?bicycle:motorcycle)(root,v);
   wheels(root,id==='motorcycle');stand(root,id==='motorcycle');
   cache.set(key,root);
  }
  return cache.get(key).clone();
 }
 // Return world-space points on the visible moving hardware. +X is the
 // rider’s left in the +Z-facing vehicle frame.
 function contacts(root){
  root.updateWorldMatrix(true,true);
  const motor=root.userData.id==='motorcycle',fork=root.getObjectByName('Steering');
  const result={saddle:motor?root.localToWorld(vec([0,.862,-.246])):root.getObjectByName('Sprung saddle').localToWorld(vec([0,.978,-.226]))};
  for(const side of ['Left','Right']){
   const sign=side==='Left'?1:-1;
   const grip=fork.localToWorld(vec(fork.userData.grips[side]));
   const support=motor?root.localToWorld(vec([sign*.216,.277,-.021])):
    root.getObjectByName(side+' pedal').localToWorld(vec([sign*.045,.012,0]));
   const axis=vec(fork.userData.gripAxes[side]).transformDirection(fork.matrixWorld);
   result[side]={grip,support,axis};
  }
  return result;
 }
 return {items,build,pose,contacts};
})();
