/* Original illustrative anatomy in the Coastal player's bind coordinates.
 * Attachments are in millimetres. Each path is rebuilt in 3D from the
 * displayed bones, including edits and the sampled cloth performance. */
globalThis.AnatomyView=(()=>{
 const {Vector3:V,Matrix4:M,MathUtils:{clamp}}=THREE;
 const groups=['All muscles','Neck','Trapezius','Rotator cuff','Deltoid','Pectorals','Serratus anterior',
  'Latissimus dorsi','Biceps','Triceps','Forearm','Abdominals','Gluteals','Thigh','Lower leg'];
 function create(body){
  const sk=body.skeleton,matrices=sk.bones.map(()=>new M()),anchors=[];
  function pin(i,x,y,z){
   const ref=new V(x*.001,y*.001,z*.001),point=ref.clone();
   anchors.push({i,ref,point});return point;
  }
  const joint=i=>{const p=new V().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).multiplyScalar(1000);return pin(i,p.x,p.y,p.z);};
  const paths=[],indices=[],channels=[],rings=new Map();
  let tissue=0;
  function path(pts,widths,flat=1,steps=(pts.length-1)*4,radial=10,axis=[0,0,1]){
   const size=channels.length/3,curve=new THREE.CatmullRomCurve3(pts);
   const radius=[],rest=pts.slice(1).reduce((l,p,i)=>l+p.distanceTo(pts[i]),0);
   for(let k=0;k<=steps;k++){
    const t=k/steps,f=t*(widths.length-1),a=Math.floor(f);
    const r=widths[a]+((widths[a+1]??widths[a])-widths[a])*(f-a);
    radius.push(.001*r);
    for(let h=0;h<radial;h++){
     channels.push(tissue,t,h/radial);
     const i=size+k*radial+h,j=size+k*radial+(h+1)%radial;
     if(k<steps)indices.push(i,j,i+radial,i+radial,j,j+radial);
    }
   }
   if(!rings.has(radial)){
    const circle=new Float32Array(2*radial);
    for(let h=0;h<radial;h++){
     circle[2*h]=Math.cos(h*2*Math.PI/radial);
     circle[2*h+1]=Math.sin(h*2*Math.PI/radial);
    }
    rings.set(radial,circle);
   }
   paths.push({size,curve,radius,flat,steps,radial,rest,tissue,axis:new V(...axis),circle:rings.get(radial),
    points:Array.from({length:steps+1},()=>new V())});
  }
  function bone(a,b,r){
   path([a,b],[.08*r,r,.98*r,.62*r,.50*r,.47*r,.46*r,.5*r,.62*r,1.02*r,r,.08*r],1,15);
  }
  function oval(i,x,y,z,rx,ry,rz){
   path([pin(i,x,y+ry,z),pin(i,x,y-ry,z)],Array.from({length:17},(_,n)=>rx*Math.sqrt(1-((n-8)/8)**2)),rz/rx,16,18);
  }
  function muscle(id,points,r,flat=.7){
   tissue=id;
   const fan=[2,5,6,7,11,12].includes(id);
   const contour=fan?[.34,.84,.97,1,1,1,.91,.66,.22]:[.11,.50,.77,.96,1,.94,.74,.36,.11];
   path(points,contour.map(t=>t*r),flat,16,16);
   tissue=0;
  }
  // Vault, zygomatic arcs, orbits and mandible.
  oval(6,0,1718,-20,61,72,75);
  oval(6,0,1674,-36,56,52,52);
  oval(6,0,1660,31,45,32,38);
  path([pin(6,0,1660,68),pin(6,0,1634,68)],[11,23,29],.38);
  path([pin(1,0,996,-38),pin(2,0,1100,-52),pin(3,0,1222,-69),pin(4,0,1390,-78),
   pin(5,0,1534,-53),pin(6,0,1641,-45)],[12,10,10,10,8,8],.84,32);
  path([pin(6,0,1725,63),pin(6,0,1674,81),pin(6,0,1654,71)],[4,8,2]);
  oval(6,0,1642,58,34,18,21);
  oval(9,0,1619,58,32,16,21);
  // Vertebral arch and spinous / transverse processes.
  function column(a,b,n,i,w){
   for(let k=0;k<n;k++){
    const y=a+(b-a)*(k+.5)/n,z=-54-26*Math.sin((y-1110)/153);
    const h=(b-a)/n;
    path([pin(i,0,y-h*.46,z),pin(i,0,y+h*.46,z)],[w*.72,w,w*.84,w,w*.72],.86,5);
    path([pin(i,-1.73*w,y,z-9),pin(i,0,y,z),pin(i,1.73*w,y,z-9)],[1,w*.34,w*.54,w*.34,1]);
    path([pin(i,0,y,z),pin(i,0,y-h*.36,z-w*1.92)],[w*.62,2]);
   }
  }
  column(984,1150,5,2,16);column(1150,1300,6,3,14);
  column(1300,1488,6,4,12);column(1488,1605,7,5,9);
  path([pin(4,0,1473,30),pin(4,0,1390,58),pin(4,0,1305,65),pin(4,0,1267,56)],[12,15,9,9,3],.38);
  path([pin(1,0,1035,-54),pin(1,0,967,-86),pin(1,0,915,-72)],[29,35,14,4],.53);
  for(const s of [1,-1]){
   const p=(i,x,y,z)=>pin(i,s*x,y,z);
   const sc=s>0?35:54,arm=sc+1,elbow=sc+2,hand=sc+3,blade=s>0?81:82,roll=blade+2;
   const hip=s>0?73:77,knee=hip+1,foot=hip+2,toe=hip+3;
   path([p(6,9,1698,64),p(6,25,1714,66),p(6,48,1706,52),p(6,51,1681,51),
    p(6,26,1675,66),p(6,9,1698,64)],[4,7,6,6,4,4],1,22);
   path([p(6,56,1674,7),p(6,56,1676,49),p(6,24,1645,53)],[6,9,10,7]);
   path([p(9,56,1669,0),p(9,51,1611,9),p(9,30,1602,58),p(9,0,1606,74)],[5,10,8,11]);
   for(let k=0;k<12;k++){
    const y=1471-k*24,i=k<7?4:3;
    const x=[66,93,111,124,132,137,138,137,131,122,107,92][k];
    const back=-94-20*Math.sin(k*.28);
    const r=[p(i,9,y,-76),p(i,x*.46,y+6,back-11),p(i,x*.85,y-4,back+4),
      p(i,x,y-27,-27),p(i,x*.94,y-43,12),p(i,x*.64,y-52,43)];
    if(k<10)r.push(p(i,k<7?8:14+(k-7)*18,y-31+Math.max(0,k-6)*8,Math.min(61,36+k*5)));
    else r.splice(k===10?5:4);
    path(r,[3,5.4,5,4.7,5.4,3.4,2.4],.9,25,9,[0,1,0]);
   }
   path([joint(sc),p(sc,72,1468,17),p(sc,135,1474,-29),joint(blade)],[8,6,5,7.2,6]);
   path([p(blade,78,1455,-117),p(blade,116,1411,-109),p(blade,95,1323,-119)],[8,52,48,30,4],.115,14,16);
   path([p(blade,69,1432,-127),p(blade,139,1451,-109),joint(blade),joint(arm)],[5,9,11,8,13]);
   bone(joint(arm),joint(elbow),19);
   oval(arm,s*190,1431,-38,22,22,22);
   oval(arm,s*204,1410,-39,18,20,17);
   oval(arm,s*329,1162,-44,21,15,15);
   oval(elbow,s*338,1144,-32,10,10,10);
   path([p(elbow,327,1159,-55),p(elbow,375,1055,-32),p(roll,433,956,-1),p(hand,445,940,-2)],[12,9,6,5,6,6]);
   path([p(elbow,338,1155,-32),p(elbow,390,1057,-6),p(roll,424,963,19),p(hand,436,946,25)],[7,7,6,8,11,11]);
   for(let k=0;k<5;k++){
    const a=hand+1+k*3;
    const wrist=p(hand,441,942,36-k*14);
    bone(wrist,joint(a),5.8);bone(joint(a),joint(a+1),4.8);bone(joint(a+1),joint(a+2),4);
    const q=new V().setFromMatrixPosition(sk.boneInverses[a+2].clone().invert()).multiplyScalar(1000);
    bone(joint(a+2),pin(a+2,q.x+s*5,q.y-16,q.z+(k===0?9:1)),3.6);
   }
   path([p(1,75,1070,-54),p(1,92,1032,-44),p(1,98,962,-35),p(1,63,900,-18)],[3,40,55,47,32,21,22,10],.64,20);
   path([p(1,42,1038,-63),p(1,117,1051,-33),p(1,145,1024,14),p(1,108,967,1)],[12,16,14,9],1,15);
   oval(hip,s*98,961,-22,20,19,20);
   path([p(1,10,996,-69),p(1,102,969,-34),p(1,62,899,-11),p(1,4,917,44),
    p(1,64,948,28),p(1,98,962,-30)],[21,19,10,10,11,15],.8,24);
   path([joint(hip),p(hip,150,930,-30),p(hip,133,730,-12),joint(knee)],[21,19,20,13,12,13,24,26,9],1,20);
   oval(hip,s*111,529,-46,16,16,23);
   oval(hip,s*141,529,-46,16,16,23);
   oval(knee,s*125,500,-40,29,16,25);
   oval(knee,s*126,516,4,17,21,9);
   oval(foot,s*145,104,-42,18,16,22);
   bone(p(knee,119,505,-30),p(foot,135,118,-41),19);
   bone(p(knee,157,491,-53),p(foot,167,105,-56),9);
   oval(foot,s*143,79,-60,25,27,38);
   for(let k=0;k<5;k++){
    const u=135+15*k;
    bone(p(foot,140+7*k,76,-33),p(toe,u,48,88-k*6),7);
    bone(p(toe,u,48,88-k*6),p(toe,u+5,37,151-k*12),6);
   }
   // Separate slips form fans across the rib cage and upper back.
   muscle(1,[p(6,49,1624,-14),p(5,38,1540,4),p(sc,22,1466,32)],10);
   for(let n=0;n<5;n++){
    const f=n/4;
    muscle(2,[p(n<2?5:4,6,1590-f*285,-81-f*27),p(4,56,1504-f*122,-105-f*30),
      p(blade,163-f*77,1468-f*38,-93-f*39)],20,.6);
    muscle(5,[p(4,12,1451-f*154,42+f*34),p(4,78,1443-f*128,49+f*34),
      p(arm,196,1389-f*30,5)],25,.65);
    muscle(7,[p(3,15,1285-f*192,-117+f*25),p(3,99,1299-f*136,-121+f*41),
      p(arm,194,1361,-78)],26,.47);
    muscle(6,[p(4,89,1395-n*33,-102),p(4,143,1366-n*33,-37),p(4,113,1346-n*33,27)],12,.74);
   }
   muscle(3,[p(blade,64,1423,-122),p(blade,128,1411,-126),p(arm,198,1445,-64)],25,.58);
   muscle(3,[p(blade,80,1459,-107),p(blade,140,1469,-86),p(arm,203,1451,-44)],15);
   for(let n=-1;n<=1;n++){
    muscle(4,[p(blade,154,1466,-47+n*40),p(arm,214,1440,-46+n*36),
      p(arm,245,1371,-47+n*34),p(arm,255,1300,-47)],26,.89);
    muscle(9,[p(arm,196,1402,-77+n*11),p(arm,265+n*14,1290,-83),p(elbow,328,1157,-68)],20,.9);
    muscle(10,[p(elbow,333+n*21,1152,-29),p(elbow,366+n*21,1070,-2),p(roll,434+n*9,960,18)],17,.82);
    muscle(10,[p(elbow,333+n*21,1152,-59),p(elbow,367+n*18,1070,-50),p(roll,434+n*9,960,-8)],15);
    muscle(13,[p(hip,102+n*40,947,4),p(hip,119+n*49,728,48),p(knee,128+n*8,526,3)],37,.91);
    muscle(13,[p(hip,91+n*34,922,-87),p(hip,116+n*31,720,-90),p(knee,125+n*9,504,-72)],34,.89);
    muscle(14,[p(knee,123+n*22,513,-68),p(knee,139+n*24,373,-107),p(foot,146,114,-85)],25);
   }
   for(const n of [-1,1]){
    muscle(8,[p(blade,178+n*8,1449,-12),p(arm,248+n*14,1309,1),p(elbow,340,1132,-13)],22,.88);
    muscle(12,[p(1,51,1036,-96),p(1,91+n*31,946,-125),p(hip,129,851,-72)],50,.9);
    muscle(14,[p(knee,126+n*13,490,-8),p(knee,142+n*12,351,1),p(foot,146,109,-19)],15);
   }
   for(let n=0;n<4;n++){
    const i=n<2?3:2,y=1295-n*69;
    muscle(11,[p(i,34,y+4,72),p(i,34,y-29,77),p(i,34,y-67,72)],31,.54);
   }
   muscle(1,[p(6,42,1620,-55),p(5,27,1555,-74),p(4,22,1485,-86)],17);
   muscle(11,[p(1,35,1051,64),p(1,31,979,59),p(1,20,930,52)],23);
   muscle(11,[p(3,107,1288,32),p(3,99,1172,47),p(1,79,1008,45)],46,.46);
  }
  const geometry=new THREE.BufferGeometry(),data=new Float32Array(channels.length);
  geometry.setAttribute('position',new THREE.BufferAttribute(data,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('region',new THREE.Float32BufferAttribute(channels,3));
  geometry.setIndex(indices);
  const fullIndex=geometry.index.array.slice();
  const regions=geometry.attributes.region.array,invalid=new Uint8Array(channels.length/3);
  // At deep bends two valid points can be on opposite sides of empty
  // space. Reject unsupported spans instead of joining a limb to the ribs.
  function bridge(a,b){
   const x=data[a]-data[b],y=data[a+1]-data[b+1],z=data[a+2]-data[b+2];
   const d=x*x+y*y+z*z;
   if(d<.000225)return true;
   if(d>.0036)return false;
   return hull.inside(data[b]+x*.5,data[b+1]+y*.5,data[b+2]+z*.5,.004);
  }
  function connect(muscles,which){
   const dst=geometry.index.array;
   let n=0;
   for(let k=0;k<fullIndex.length;k+=3){
    const a=3*fullIndex[k],b=3*fullIndex[k+1],c=3*fullIndex[k+2];
    if(regions[a]&&(!muscles||which&&regions[a]!==which))continue;
    if(invalid[a/3]||invalid[b/3]||invalid[c/3])continue;
    if(!bridge(a,b)||!bridge(b,c)||!bridge(a,c))continue;
    if(!hull.inside((data[a]+data[b]+data[c])/3,(data[a+1]+data[b+1]+data[c+1])/3,
      (data[a+2]+data[b+2]+data[c+2])/3,.002))continue;
    dst[n++]=a/3;dst[n++]=b/3;dst[n++]=c/3;
   }
   geometry.setDrawRange(0,n);
   geometry.index.needsUpdate=true;
  }
  const normals=new Float32Array(data.length);
  geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3).setUsage(THREE.DynamicDrawUsage));
  // Compute local tangents along and around each ring. This also keeps
  // adjacent normals continuous where the outer layer meets skin.
  function shade(start,steps,columns){
   const stride=3*columns;
   for(let k=0;k<=steps;k++){
    const row=start*3+k*stride;
    for(let h=0;h<columns;h++){
     const i=row+h*3,l=h===0?i+stride-3:i-3,r=h===columns-1?row:i+3;
     const next=k===steps?i:i+stride,prev=k===0?i:i-stride;
     const a=data[r]-data[l],b=data[r+1]-data[l+1],c=data[r+2]-data[l+2];
     const u=data[next]-data[prev],v=data[next+1]-data[prev+1],w=data[next+2]-data[prev+2];
     const x=b*w-c*v,y=c*u-a*w,z=a*v-b*u;
     const f=1/(sqrt(x*x+y*y+z*z)||1);
     normals[i]=x*f;normals[i+1]=y*f;normals[i+2]=z*f;
    }
   }
  }
  const {sqrt,max,min}=Math;
  const material=new THREE.ShaderMaterial({
   uniforms:{flesh:{value:0},isolate:{value:0}},
   vertexShader:`attribute vec3 region; varying vec3 info; varying vec3 n;
    void main(){info=region;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 info; varying vec3 n; uniform float flesh,isolate;
    void main(){
     bool muscle=info.x>.5;
     if(muscle&&(flesh<.5||(isolate>.5&&abs(info.x-isolate)>.1)))discard;
     vec3 norm=normalize(n);
     float light=.5+.5*dot(norm,normalize(vec3(-.42,.74,.6)));
     float rim=pow(1.-abs(norm.z),2.);
     vec3 col=mix(vec3(.095,.24,.42),vec3(.55,.84,.97),light*light)+vec3(.35,.45,.45)*rim;
     if(muscle){
      float tendon=1.-smoothstep(.04,.27,min(info.y,1.-info.y));
      float fibre=.93+.07*cos(info.z*150.796+sin(info.y*6.)*2.);
      col=mix(vec3(.36,.045,.066),vec3(1.,.44,.29),light*light)*fibre;
      col=mix(col,vec3(.93,.78,.61),tendon*.76)+vec3(.45,.22,.12)*rim;
     }else {
      col*=.72+.27*light;
      if(flesh>.5)col*=.69;
     }
     gl_FragColor=vec4(col,1.);
    }`
  });
  // Stencil the actual posed scan, including finger gaps. Both passes
  // use the same bone texture, camera and drawing buffer at every redraw.
  const maskMaterial=new THREE.MeshBasicMaterial({skinning:true,side:THREE.DoubleSide,
   colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,
   stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp});
  const mask=new THREE.SkinnedMesh(body.geometry,maskMaterial);
  mask.bind(sk,body.bindMatrix);mask.matrixAutoUpdate=false;
  mask.renderOrder=-10;mask.frustumCulled=false;
  material.stencilWrite=true;material.stencilRef=1;material.stencilFunc=THREE.EqualStencilFunc;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  const ghost=new THREE.ShaderMaterial({
   skinning:true,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,
   vertexShader:`varying vec3 n;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){
     #include <beginnormal_vertex>
     #include <skinbase_vertex>
     #include <skinnormal_vertex>
     #include <begin_vertex>
     #include <skinning_vertex>
     n=normalMatrix*objectNormal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
    }`,
   fragmentShader:`varying vec3 n;
    void main(){vec3 normal=normalize(n);
      float edge=pow(1.-abs(normal.z),2.3);
      float spec=max(0.,dot(normal,normalize(vec3(-.6,.65,.35))));
      gl_FragColor=vec4(.38+.32*edge,.76,1.,.026+.79*edge+.095*spec*spec);
    }`
  });
  const a=new V(),b=new V(),tangent=new V(),v=new V();
  let hull,skin;
  function pose(){
   const current=body.skeleton;
   for(let i=0;i<matrices.length;i++)matrices[i].multiplyMatrices(current.bones[i].matrixWorld,current.boneInverses[i]);
   for(const {point,i,ref} of anchors)point.copy(ref).applyMatrix4(matrices[i]);
   for(const path of paths)if(path.tissue){
    const pts=path.curve.points;
    let length=0;
    for(let i=1;i<pts.length;i++)length+=pts[i-1].distanceTo(pts[i]);
    path.load=clamp((1-length/path.rest)*4,-.35,1);
   }
  }
  function drive(flags){
   if(!skin)skin=MuscleFit.surface(body,paths);
   pose();skin.update(flags);
  }
  const centre=new V();
  // One short gait cycle at most. A matching timeline sample alone
  // isn't enough. Compare the complete skin transforms after edits.
  const cycle=new Map();
  const stamp=new Float64Array(matrices.length*16);
  let signature;
  function update(muscles,which=0,playback=null){
   pose();
   mask.matrix.copy(body.matrixWorld);mask.matrixWorldNeedsUpdate=true;mask.skeleton=body.skeleton;
   material.uniforms.flesh.value=muscles?1:0;
   material.uniforms.isolate.value=which;
   let entry;
   if(playback){
    if(signature!==playback.signature){
     cycle.clear();signature=playback.signature;
    }
    entry=cycle.get(playback.key);
    for(let i=0;i<matrices.length;i++)matrices[i].toArray(stamp,i*16);
    if(entry&&entry.muscles===muscles&&entry.which===which&&entry.stamp.every((v,i)=>v===stamp[i])){
     data.set(entry.data);normals.set(entry.normals);geometry.index.array.set(entry.index);
     geometry.setDrawRange(0,entry.index.length);
     geometry.attributes.position.needsUpdate=geometry.attributes.normal.needsUpdate=geometry.index.needsUpdate=true;
     return;
    }
   }
   if(!hull)hull=MuscleFit.envelope(body);
   hull.scan(matrices);
   invalid.fill(0);
   for(const {curve,steps,radial,points,radius,rest,size,axis,flat,tissue,circle} of paths){
    if(tissue&&(!muscles||which&&tissue!==which))continue;
    let length=0;
    for(let k=0;k<=steps;k++){
     curve.getPoint(k/steps,points[k]);
     if(k)length+=points[k].distanceTo(points[k-1]);
    }
    // Conserve approximate belly volume as the two attachments approach.
    const swell=tissue?clamp(Math.sqrt(rest/Math.max(.001,length)),.80,1.25):1;
    for(let k=0;k<=steps;k++)hull.nearest(points[k],tissue ? .014+.40*radius[k] : .007);
    if(tissue){
     for(let k=1;k<steps;k++){
      centre.lerpVectors(points[k-1],points[k+1],.5).lerp(points[k],.4);
      if(hull.inside(centre.x,centre.y,centre.z,.010))points[k].copy(centre);
     }
    }
    for(let k=0;k<=steps;k++){
     tangent.subVectors(points[min(k+1,steps)],points[max(0,k-1)]).normalize();
     if(k===0)a.crossVectors(axis,tangent);else a.projectOnPlane(tangent);
     if(a.lengthSq()<1e-6)a.set(1,0,0).projectOnPlane(tangent);
     a.normalize();b.crossVectors(tangent,a);
     for(let h=0;h<radial;h++){
      const r=radius[k]*swell;
      v.copy(points[k]).addScaledVector(a,r*circle[h*2]).addScaledVector(b,flat*r*circle[h*2+1]);
      const inset=tissue ? .011 : .004;
      if(!hull.inside(v.x,v.y,v.z,inset)){
       const pivot=points[k];
       let lo=0,hi=1;
       for(let step=0;step<6;step++){
        const t=(lo+hi)/2;
        centre.lerpVectors(pivot,v,t);
        if(hull.inside(centre.x,centre.y,centre.z,inset))lo=t;
        else hi=t;
       }
       v.lerp(pivot,1-lo*.94);
       if(!hull.inside(v.x,v.y,v.z,.003))v.copy(pivot);
      }
      const slot=3*(size+k*radial+h);
      v.toArray(data,slot);
      if(!hull.inside(data[slot],data[slot+1],data[slot+2],.0025)){
       centre.copy(points[k]);
       if(!hull.nearest(centre,.008,true))invalid[slot/3]=1;
       centre.toArray(data,slot);
      }
     }
    }
    shade(size,steps,radial);
   }
   geometry.attributes.position.needsUpdate=true;
   geometry.attributes.normal.needsUpdate=true;
   connect(muscles,which);
   if(playback&&playback.key>=0&&playback.key<60){
    const n=geometry.drawRange.count;
    if(!entry){
     entry={data:new Float32Array(data.length),normals:new Float32Array(normals.length),stamp:new Float64Array(stamp.length)};
     cycle.set(playback.key,entry);
    }
    entry.data.set(data);entry.normals.set(normals);entry.stamp.set(stamp);
    entry.index=geometry.index.array.slice(0,n);
    entry.which=which;entry.muscles=muscles;
   }
  }
  return {mesh,mask,ghost,update,drive,restore(){skin?.restore();},
   contains:(x,y,z)=>hull.inside(x,y,z,.002),
   dispose(){cycle.clear();skin?.restore();geometry.dispose();material.dispose();maskMaterial.dispose();ghost.dispose();}};
 }
 return {create,groups};
})();
