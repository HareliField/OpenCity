/* Metre-scale planting templates. The district owns the root positions and
 * collision. Workshop inspections use the same templates at unit scale. */
globalThis.UrbanPlanting=(()=>{
 const T=THREE,V=T.Vector3,tau=2*Math.PI;
 const textures=new Map(),templates=new Map();
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 function texture(file){
  if(!textures.has(file)){
   textures.set(file,(globalThis.CityTextures?.artwork?.()??new T.TextureLoader()).loadAsync('tex/'+file).then(map=>{
    map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=4;
    return map;
   }).catch(e=>{console.warn('Planting texture',file,e);return null;}));
  }
  return textures.get(file);
 }
 function bark(palm){return texture((palm?'palm':'sycamore')+'-bark.png');}
 function cutout(rose){
  return texture(rose?'rose-leaf.png':'sycamore-spray.png').then(map=>{
   if(map)map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
   return map;
  });
 }
 function builder(){
  const xyz=[],rgb=[],indices=[],uv=[],buds=[],colour=new T.Color();
  function vertex(x,y,z,c,f=1,u=0,v=0){
   xyz.push(x,y,z);uv.push(u,v);
   colour.setHex(c).convertSRGBToLinear().multiplyScalar(f);
   rgb.push(colour.r,colour.g,colour.b);
   return xyz.length/3-1;
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  function finish(name){
   const g=new T.BufferGeometry();
   g.name=name;
   if(buds.length)g.userData.buds=buds;
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
   return g;
  }
  return {vertex,indices,quad,finish,buds};
 }
 // Reuse the exact exported lean, butt and fork centres. Each branch unwraps
 // from base to tip, with one copy of the seam. Measure actual length and girth
 // instead of stretching a single tile over every limb, including 10 m palms.
 function trunk(source,palm,near,compact=null){
  const {uv,position:p}=source.attributes,sides=near?14:8;
  const stop=(palm?8:6)*(sides+1);
  if(!uv||!source.index||p.count<stop||uv.getX(sides)!==1||uv.getY(stop-1)!==0)return source;
  const geo=source.clone(),colours=new T.BufferAttribute(new Float32Array(p.count*3),3);
  const sample=new V(),rings=[],a=new V(),b=new V();
  for(let i=0;i<(palm?stop:p.count);){
   let end=i+1;
   while(end<p.count&&(uv.getX(end)!==0||uv.getY(end)!==1))end++;
   let width=i+1;
   while(width<end&&uv.getX(width)!==0)width++;
   width-=i;
   if(width<3||(end-i)%width)return source;
   let distance=0,girth=0;
   for(let j=i;j<end;j+=width){
    b.set(0,0,0);
    for(let k=0;k<width-1;k++){
     b.add(sample.fromBufferAttribute(p,j+k));
     if(j===i)girth+=sample.distanceTo(new V().fromBufferAttribute(p,j+k+1));
    }
    b.multiplyScalar(1/(width-1));
    if(j!==i)distance+=b.distanceTo(a);
    a.copy(b);
    // Several branch collars in the source end just outside the curved
    // shaft. Recess the first ring of main forks into the actual centreline.
    if(i>0&&j===i&&width===(near?10:7)&&end-i===width*5){
     const segment=rings.findIndex(r=>r.centre.y>b.y);
     if(segment>0){
      const lo=rings[segment-1].centre,hi=rings[segment].centre;
      const joint=sample.lerpVectors(lo,hi,(b.y-lo.y)/(hi.y-lo.y));
      for(let k=j;k<j+width;k++)geo.attributes.position.setXYZ(k,
       joint.x+.79*(p.getX(k)-b.x),p.getY(k),joint.z+.79*(p.getZ(k)-b.z));
     }
    }
    if(i===0)rings.push({centre:b.clone(),r:sample.fromBufferAttribute(p,j).distanceTo(b)});
    for(let k=j;k<j+width;k++){
     const y=p.getY(k);
     geo.attributes.uv.setXY(k,uv.getX(k),distance/Math.max(.27,girth*.82));
     colours.setXYZ(k,Math.min(1,.47+y*.84),Math.min(1,.41+y*.85),Math.min(1,.36+y*.89));
     if(palm&&!near){
      const shift=palmSection(b.y);
      geo.attributes.position.setXYZ(k,b.x+(p.getX(k)-b.x)*shift.width+shift.x,y,b.z+(p.getZ(k)-b.z)*shift.width+shift.z);
     }
     if(!i&&!j)geo.attributes.position.setY(k,-.045);
    }
   }
   i=end;
  }
  geo.setAttribute('color',colours);
  if(!near){geo.computeBoundingBox();geo.computeBoundingSphere();return palm?geo:planeShape(geo);}
  const m=builder(),rnd=random(palm?147:613),count=palm?20:compact?22:28;
  // The new palm skin is a single connected cylinder. Staggered angular
  // ledges interrupt the profile where old fronds were cut. No hoop meshes.
  const heights=palm?[-.046,.04,.15]:[-.048,.023,.064,.135,.218,.34,.52,.71,.97];
  if(palm)for(let y=.28;y<10.36;y+=.17+rnd()*.046)heights.push(y,y+.088);
  else for(let y=1.17;y<4.1;y+=.193)heights.push(y);
  heights.push(rings[rings.length-1].centre.y);
  let segment=0;
  const seam=[];
  for(const [row,y] of heights.entries()){
   while(segment<rings.length-2&&y>rings[segment+1].centre.y)segment++;
   const from=rings[segment],to=rings[segment+1];
   const t=T.MathUtils.clamp((y-from.centre.y)/(to.centre.y-from.centre.y),0,1);
   const centre=sample.lerpVectors(from.centre,to.centre,t),r=T.MathUtils.lerp(from.r,to.r,t);
   const fade=Math.max(0,1-y/.67),scar=palm&&y>.23&&row<heights.length-1;
   const shift=palm?palmSection(y):null;
   if(palm){centre.x+=shift.x;centre.z+=shift.z;}
   for(let k=0;k<=count;k++){
    const phase=tau*(k%count)/count,fold=Math.cos(phase*5+.47*y)+.6*Math.sin(phase*8-.6*y);
    const ripple=Math.cos(phase*5+y*16.6);
    const jitter=k===count?seam[row]:(rnd()-.5);
    if(k===0)seam.push(jitter);
    const burl=compact&&!palm?T.MathUtils.smoothstep(y,.36,1.88)*
     (.013+.012*fold+.012*Math.sin(y*5-4*phase)+.028*Math.max(0,Math.cos(phase*6+y*4.6))**5):0;
    const radius=palm?r*shift.width+(scar?.009+.011*ripple+.008*jitter:.003*fold):
     r+.006*fold+.002*jitter+fade*fade*(.021+.027*fold)+.004*Math.sin(3*phase+y*5)+burl;
    const rise=scar?.035*Math.sin(5*phase+y*10)+jitter*.026:0;
    const f=Math.min(1,.41+Math.max(0,y)*1.08)*(1+jitter*.075+(scar?.09*ripple:0))*
     (palm?.86-.32*T.MathUtils.smoothstep(y,8.12,10.57):1);
    const id=m.vertex(centre.x+radius*Math.cos(phase),y+rise,centre.z-radius*Math.sin(phase),
     0xffffff,f,k/count+.024*Math.sin(y*1.2),y/(palm?1.155:1.18));
    if(k&&row)m.quad(id-count-2,id-count-1,id,id-1);
   }
  }
  const offset=heights.length*(count+1),top=offset-count-1;
  for(let k=1;k<count-1;k++)m.indices.push(top,top+k,top+k+1);
  if(!palm){
   // Preserve the authored hierarchy of forks, twigs and branch tips.
   const coords=geo.attributes.uv,wood=geo.attributes.position;
   for(let k=stop;k<p.count;k++)m.vertex(wood.getX(k),wood.getY(k),wood.getZ(k),0xffffff,1,coords.getX(k),coords.getY(k));
   if(!compact?.roundForks(source,geo,m,stop,offset))
    for(const k of source.index.array)if(k>=stop)m.indices.push(k-stop+offset);
  }
  const g=m.finish(palm?'Date palm · cut leaf bases':'Plane · fluted butt and crown forks');
  const normal=g.attributes.normal;
  for(let i=0;i<offset;i+=count+1){
   sample.fromBufferAttribute(normal,i).add(a.fromBufferAttribute(normal,i+count)).normalize();
   normal.setXYZ(i,sample.x,sample.y,sample.z);
   normal.setXYZ(i+count,sample.x,sample.y,sample.z);
  }
  return palm?g:planeShape(g);
 }
 // Re-seat each photographed shoot on a real ring centre of the exported
 // branch hierarchy. Retain the number of sprays at each authored LOD, but
 // give the individually folded shoots a range of bearings and pigmentation.
 function sprays(source,distant,timber,compact=null){
  const g=source.clone(),p=g.attributes.position,uv=g.attributes.uv;
  const wood=timber.attributes.position,seam=timber.attributes.uv;
  const branches=[],root=new V(),centre=new V(),mid=new V(),along=new V(),across=new V();
  const sample=new V(),corner=Array.from({length:4},()=>new V()),rnd=random(78517);
  const pigment=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
  const axis=new V(),normal=new V(),up=new V(0,1,0),near=distant?null:builder();
  for(let j=0;j<wood.count;){
   let end=j+1;
   while(end<wood.count&&seam.getX(end)!==0)end++;
   centre.set(0,0,0);
   for(let k=j;k<end-1;k++)centre.add(sample.fromBufferAttribute(wood,k));
   centre.divideScalar(end-j-1);
   if(centre.y>3.05)branches.push(centre.clone());
   j=end;
  }
  for(let j=0;j<p.count;j+=5){
   for(let k=0;k<4;k++)corner[k].fromBufferAttribute(p,j+k);
   centre.fromBufferAttribute(p,j+4);
   let best=Infinity,start=0;
   for(let k=0;k<4;k++){
    mid.lerpVectors(corner[k],corner[(k+1)%4],.5);
    for(const candidate of branches){
     const dist=candidate.distanceToSquared(mid);
     if(dist<best){best=dist;start=k;root.copy(candidate);}
    }
   }
   across.subVectors(corner[(start+1)%4],corner[start]).multiplyScalar(1.04+.19*rnd());
   along.lerpVectors(corner[(start+2)%4],corner[(start+3)%4],.5).sub(root).multiplyScalar(1.025);
   // Spread sheets around the light-seeking stem and use a twisted
   // midrib. Three cross sections preserve the leaf bends from below.
   axis.copy(along).normalize();
   const span=across.length();
   across.addScaledVector(axis,-across.dot(axis));
   if(across.lengthSq()<.001)across.crossVectors(axis,up);
   across.setLength(span).applyAxisAngle(axis,(rnd()-.5)*2.12);
   normal.crossVectors(across,axis).normalize();
   const bend=.124+.16*rnd(),curl=(rnd()-.5)*.42,twist=(rnd()-.5)*.51;
   const f=.77+rnd()*.38,gold=rnd()>.82;
   if(compact)compact.shoot(root,along,across,j/5,distant);
   // Pinch the tip and curl the free edges away from the main stem.
   const count=near?9:5;
   for(let k=0;k<count;k++){
    const u=near?(k%3)*.5:uv.getX(j+k),t=near?Math.floor(k/3)*.5:1-uv.getY(j+k);
    const v=(u-.47)*(1-.20*t*t);
    sample.copy(root).addScaledVector(across,v).addScaledVector(along,t);
    sample.addScaledVector(normal,(4*t*(1-t)*bend+v*v*curl*1.8+v*t*twist)*span);
    const light=f*(.63+t*.41)*(.94+.13*axis.y);
    if(near){
     const id=near.vertex(sample.x,sample.y,sample.z,gold?0xf8e1ff:0xa4d3ff,light,u,t);
     if(k>=3&&k%3)near.quad(id-4,id-3,id,id-1);
    }else{
     uv.setY(j+k,t);p.setXYZ(j+k,sample.x,sample.y,sample.z);
     pigment.setXYZ(j+k,(gold?.94:.4)*light,(gold?.78:.67)*light,1.18*light);
    }
   }
  }
  if(near){
   compact?.branchlets(near,branches);
   return planeShape(near.finish('Plane · folded shoots'));
  }
  g.setAttribute('color',pigment);
  g.computeVertexNormals();return planeShape(g);
 }
 // The trunk bows away from the roadway around mid-height. The flare,
 // original collision foot and crown collar remain at their surveyed centres.
 function palmSection(y){
  const t=T.MathUtils.smoothstep(y,1.05,10.57),bend=Math.sin(t*Math.PI);
  return {x:-.49*bend,z:.19*bend*(1.3-t),width:1+.25*Math.sqrt(Math.max(0,bend))};
 }
 // Spread the lateral limbs and lower their first fork. Applying the same
 // growth curve to wood and shoots keeps their shared attachment positions.
 function planeShape(g){
  const p=g.attributes.position;
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k),z=p.getZ(k),f=T.MathUtils.smoothstep(y,1.94,4.52);
   const rise=.23*T.MathUtils.smoothstep(y,1.51,2.88)*(1-T.MathUtils.smoothstep(y,3.34,5.85));
   p.setXYZ(k,x*(1+.173*f),y-rise,z*(1+.117*f));
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
 }
 // Keep each exported rib centre. Bend the old lower fronds further down
 // and away from the leading edge. Read the pinnate array in paired rows,
 // giving each blade a swept, tapered profile at the old triangle budget.
 function fronds(parts){
  const m=builder(),rnd=random(712);
  let offset=0;
  for(const {geo,mat} of parts){
   const p=geo.attributes.position,ix=geo.index.array;
   const dry=mat.name.includes('skirt'),sun=mat.name.startsWith('Sunlit');
   const frondCount=ix.length/(590*3),spines=frondCount*220*3,first=frondCount*128;
   const folded=Number.isInteger(frondCount)&&first<p.count&&ix[spines]>=first;
   if(!folded){
    const c=mat.color.clone().convertLinearToSRGB().getHex();
    for(let j=0;j<p.count;j++)m.vertex(p.getX(j),p.getY(j),p.getZ(j),c);
    for(const k of ix)m.indices.push(offset+k);
    offset+=p.count;continue;
   }
   const profiles=[];
   const palette=dry?[0x88623c,0x715333,0x916f47]:sun?[0x66752f,0x748142,0x52702b]:[0x435628,0x4b622d,0x3b592b];
   for(let n=0;n<frondCount;n++){
    const colour=palette[Math.floor(rnd()*palette.length)];
    const angle=(rnd()-.5)*.29,sag=(dry?.37:sun?.63:.93)*(.14+rnd()),reach=.86+rnd()*.24;
    const age=rnd(),fade=.62+rnd()*.34;
    profiles.push({colour,age,fade,spine:[],bend(v){
     const x=v.x-.51,z=v.z+.16,r=Math.sqrt(x*x+z*z+(v.y-10.57)**2);
     const t=Math.min(1,r/3.12),sn=Math.sin(t*angle),cs=Math.cos(t*angle);
     const width=1+t*(reach-1);
     v.x=.51+(x*cs+z*sn)*width+.29*t*t;
     v.z=-.16+(z*cs-x*sn)*width;
     v.y-=sag*t*t+.16*t*Math.sin(n*3.51);
     return v;
    }});
   }
   const point=new V();
   for(let j=0;j<first;j++){
    const profile=profiles[Math.floor(j/128)];
    profile.bend(point.fromBufferAttribute(p,j));
    m.vertex(point.x,point.y,point.z,profile.colour,.36+.36*((j%128)/128));
    if(j%8===0)profile.spine.push(new V());
    if(j%8!==7)profile.spine[profile.spine.length-1].addScaledVector(point,1/7);
   }
   for(let j=0;j<spines;j++)m.indices.push(offset+ix[j]);
   offset+=first;
   const a=new V(),b=new V(),ridge=new V(),tip=new V(),side=new V(),root=new V(),mid=new V(),end=new V();
   const line=new T.Line3(),test=new V();
   for(let j=spines;j<ix.length;j+=15){
    const row=(j-spines)/15,profile=profiles[Math.floor(row/74)],order=(row%74)/74;
    const {colour,age,fade,bend}=profile;
    bend(a.fromBufferAttribute(p,ix[j]));bend(b.fromBufferAttribute(p,ix[j+1]));
    bend(ridge.fromBufferAttribute(p,ix[j+2]));bend(tip.fromBufferAttribute(p,ix[j+7]));
    // Seat every blade back on the bent rib. The deepest skirt flex
    // otherwise pulls a few blade roots outside the taper at its tip.
    mid.lerpVectors(a,b,.5);side.subVectors(b,a).multiplyScalar(.42+.26*rnd());
    let gap=Infinity;
    for(let k=1;k<profile.spine.length;k++){
     line.set(profile.spine[k-1],profile.spine[k]).closestPointToPoint(mid,true,test);
     const d=test.distanceToSquared(mid);
     if(d<gap){gap=d;root.copy(test);}
    }
    const split=rnd()<(dry?.23:age*.08),length=split?.47+.26*rnd():.88+.21*rnd();
    const droop=.046+rnd()*(dry?.29:.195),sweep=(rnd()-.45)*2.1;
    tip.lerp(root,1-length).addScaledVector(side,sweep);
    tip.y-=droop;
    mid.lerpVectors(root,ridge,.76*length).addScaledVector(side,sweep*.24);
    end.lerpVectors(mid,tip,.57);end.y+=.033+droop*.19;
    const c=split||(!sun&&age>.64&&rnd()<.19)?0x8b743b:colour;
    const f=fade*(.58+.36*order+.31*rnd());
    const pt=(v,k,h,tint=colour)=>m.vertex(v.x+side.x*k,v.y+side.y*k+.009*k,v.z+side.z*k,tint,f*h);
    const l=pt(root,-.54,.57),r=pt(root,.54,.70),u=pt(mid,-1,.88),v=pt(mid,1,1.03);
    const x=pt(end,-.53,1.13,c),z=pt(end,.53,1,c),q=pt(tip,0,1.17,c);
    m.quad(l,r,v,u);m.quad(u,v,z,x);m.indices.push(x,z,q);offset+=7;
   }
  }
  return m.finish('Palm · sunlight, shaded pinnae and straw skirt');
 }
 // Folded lamina with a continuous ridge, tapered base, bent tip and twist.
 // On close roses the UVs follow the rib from the point of attachment.
 function leaf(m,base,tip,width,c,light,steps=5,roll=0,mapped=false){
  const dx=tip.x-base.x,dz=tip.z-base.z,k=width/Math.max(.0001,Math.hypot(dx,dz));
  const dy=tip.y-base.y;
  let previous;
  for(let i=0;i<=steps;i++){
   const t=i/steps,curve=Math.sin(t*Math.PI),w=mapped?1:Math.max(.02,Math.pow(curve,.67));
   const x=base.x+dx*t,y=base.y+dy*t+curve*width*.42,z=base.z+dz*t;
   const factor=light*(.68+.43*t+.12*curve);
   const a=m.vertex(x-dz*k*w,y+roll*w,z+dx*k*w,c,factor*.91,.006,t);
   m.vertex(x,y+curve*width*.24,z,c,factor*1.12,.5,t);
   m.vertex(x+dz*k*w,y-roll*w,z-dx*k*w,c,factor,.994,t);
   if(i){
    m.quad(previous,a,a+1,previous+1);
    m.quad(previous+1,a+1,a+2,previous+2);
   }
   previous=a;
  }
 }
 function litter(m,rnd,r,baseY,n,spokes=0){
  for(let i=0;i<n;i++){
   // Rest the petiole on an iron rib, never in the air between two slots.
   const a=spokes?-(Math.floor(rnd()*spokes)+.5)*tau/spokes:rnd()*tau;
   const t=(.62+.31*rnd())*r,x=t*Math.cos(a),z=t*Math.sin(a);
   const angle=a+rnd()*4,length=.061+.075*rnd(),curl=.091+.13*rnd();
   const c=[0x916539,0xbc904c,0x67492d,0x9f622e,0x745523][i%5];
   const blade=(u,v,h,f)=>{
    const dx=length*u,dz=length*v;
    return m.vertex(x+Math.cos(angle)*dx-Math.sin(angle)*dz,baseY+h*length,
     z+Math.sin(angle)*dx+Math.cos(angle)*dz,c,f);
   };
   const mid=blade(.49,0,.057,.96);
   const base=blade(.2,0,.006,.61);
   m.quad(blade(0,-.009,0,.63),blade(0,.009,0,.83),blade(.23,.016,.009,.93),blade(.23,-.016,.009,.9));
   for(const side of [-1,1]){
    let prev=base;
    // Broken margins and unequal lobes curl off the ground around the rib.
    for(const [u,v] of [[.12,.18],[.24,.16],[.23,.27],[.34,.24],[.38,.37],[.42,.29],[.53,.34],[.47,.21],[.63,.19],[.69,.23],[.7,.12],[.94,0]]){
     const w=v*(.7+rnd()*.42),h=.008+curl*(w*1.46+u*u)+.018*rnd();
     const next=blade(u+rnd()*.042,w*side,h,.51+.54*rnd());
     if(side>0)m.indices.push(mid,prev,next);else m.indices.push(mid,next,prev);
     prev=next;
    }
   }
  }
 }
 // FinishStreetDetails supplies the outside frame. Top faces, worn bevels
 // and vertical casting walls have separate normals. No bars cross the pit.
 function grate(detail=true,variant=0){
  const m=builder(),rnd=random(297),n=detail?56:32;
  const throat=variant===2?.52:variant?.485:.46;
  function band(a,b,r,s,t,u,paint,rib){
   const cast=(angle,r,y,f)=>m.vertex(Math.cos(angle)*r,variant?y*.2:y,-Math.sin(angle)*r,paint,f);
   const da=detail&&rib?.0038:0,dr=detail&&!rib?.0038:0;
   m.quad(cast(a+da,r+dr,.021,.99),cast(a+da,s-dr,.021,1),
    cast(b-da,u-dr,.021,.96),cast(b-da,t+dr,.021,1));
   if(!detail)return;
   // Only the two edges facing open slots need side walls.
   const wall=(a,b,r,t,da,dr)=>{
    const patina=1.22+rnd()*.49;
    m.quad(cast(a+da,r+dr,.021,patina),cast(b+da,t+dr,.021,patina),
     cast(b,t,.0186,.78),cast(a,r,.0186,.78));
    m.quad(cast(a,r,.0186,.71),cast(b,t,.0186,.7),cast(b,t,0,.33),cast(a,r,0,.32));
   };
   if(rib){wall(a,a,r,s,da,0);wall(b,b,u,t,-da,0);}
   else{wall(b,a,t,r,0,dr);wall(a,b,s,u,0,-dr);}
  }
  const edge=a=>.975/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+1)*tau/n,k=(a+b)*.5;
   const c=rnd()<.08?0x524134:rnd()<.65?0x3b3937:0x353334;
   const shoulder=variant?throat+.046:.518;
   band(a,b,throat,shoulder,throat,shoulder,c,false);
   band(a,b,.739,.803,.739,.803,c,false);
   const h=i%7===0?.48:.29,lo=k-h*tau/n,hi=k+h*tau/n;
   band(lo,hi,shoulder-.001,.740,shoulder-.001,.740,c,true);
   band(lo,hi,.802,edge(lo),.802,edge(hi),c,true);
  }
  return m.finish('Split cast iron · radial slots');
 }
 function undergrowth(variant=0,compact=null){
  const m=builder(),rnd=random(288+variant*177);
  const throat=variant===2?.52:.485;
  litter(m,rnd,.92,variant?.0042:.0211,variant===2?18:14,56);
  if(variant){
   // Small bark chips and stones collect inside the iron lip. Each has a
   // broad, irregular foot on the soil and a low weathered ridge.
   for(let i=0;i<64;i++){
    const a=rnd()*tau,r=throat-.018-.123*rnd(),x=r*Math.cos(a),z=r*Math.sin(a);
    const c=[0x544436,0x835932,0x735e48,0x46372a,0x94826c][i%5];
    const size=.004+.014*rnd(),turn=rnd()*tau;
    const dx=size*Math.cos(turn),dz=size*Math.sin(turn);
    const chip=(u,v,y,f)=>m.vertex(x+dx*u-dz*v,y,z+dz*u+dx*v,c,f);
    const k=chip(0,0,.002+size*.37,1.08);
    chip(-1,-.26,0,.43);chip(-.42,.53,0,.73);chip(.97,.29,0,.64);chip(.76,-.37,0,.39);
    for(let j=0;j<4;j++)m.indices.push(k,k+1+j,k+1+(j+1)%4);
   }
  }
  if(compact)compact.volunteers(m,rnd,throat);
  else for(let i=0;i<7;i++){
   const a=tau*rnd(),r=variant?throat-.028+rnd()*.018:.39+rnd()*.06;
   const p=new V(r*Math.cos(a),-.002,r*Math.sin(a));
   for(let j=0;j<6;j++){
    const t=tau*rnd();
    leaf(m,p,p.clone().add(new V(.063*Math.cos(t),.049+rnd()*.085,.063*Math.sin(t))),
     .019,0x6c802f,.69+rnd()*.29);
   }
  }
  return m.finish('Caught plane leaves and volunteer seedlings');
 }
 // Woody stems are angular tapered runs. The cap ends inside a spray or a bud.
 function stem(m,p,q,r0,r1,detail){
  const tangent=q.clone().sub(p).normalize();
  const side=new V().crossVectors(tangent,new V(1,0,0)).normalize();
  const up=new V().crossVectors(tangent,side),d=new V();
  const n=detail?5:3,c=r0>.006?0x61402a:0x706436;
  let start;
  for(let i=0;i<n;i++){
   const angle=tau*i/n;
   d.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));
   const a=m.vertex(p.x+r0*(d.x-tangent.x*.47),p.y+r0*(d.y-tangent.y*.47),p.z+r0*(d.z-tangent.z*.47),c,.73);
   m.vertex(q.x+r1*(d.x+tangent.x*.47),q.y+r1*(d.y+tangent.y*.47),q.z+r1*(d.z+tangent.z*.47),c,1);
   if(!i)start=a;
   else m.quad(a-2,a,a+1,a-1);
  }
  m.quad(start+2*n-2,start,start+1,start+2*n-1);
 }
 function blossom(m,p,angle,detail,colour,bud=false){
  const axis=new V(.65*Math.cos(angle),.61,.65*Math.sin(angle)).normalize();
  const side=new V().crossVectors(axis,new V(0,1,0)).normalize();
  const up=new V().crossVectors(axis,side);
  const pt=(u,v,h,c,f)=>{
   const w=p.clone().addScaledVector(side,Math.cos(u)*v).addScaledVector(up,Math.sin(u)*v).addScaledVector(axis,h);
   return m.vertex(w.x,w.y,w.z,c,f);
  };
  const near=detail===true,cheap=!detail;
  if(bud){
   // A closed, spiralling envelope. The folded outer petals meet at one
   // shared pole. Keep the sepals outside this watertight surface.
   const start=m.indices.length,n=near?20:cheap?5:10,rings=near?6:cheap?1:3;
   const foot=pt(0,0,-.002,0x415524,.9);
   let prev;
   for(let j=1;j<=rings;j++){
    const t=j/(rings+1);
    let first;
    for(let k=0;k<n;k++){
     const a=angle+tau*k/n+t*.81,fold=Math.sin(tau*k*5/n);
     const radius=.012*Math.pow(Math.sin(t*Math.PI),.79)*(1+.085*fold);
     const shade=t<.23?0x5e722b:t<.5?0xa72c46:t<.8?colour:0xec7893;
     const v=pt(a,radius,.035*t+.00054*fold,shade,.84+.12*t+.12*fold);
     if(!k)first=v;
    }
    for(let k=0;k<n;k++){
     const l=(k+1)%n;
     if(j===1)m.indices.push(foot,first+l,first+k);
     else m.quad(prev+k,prev+l,first+l,first+k);
    }
    prev=first;
   }
   const tip=pt(0,0,.0358,0xf59aa8,1.08);
   for(let k=0;k<n;k++)m.indices.push(prev+k,prev+(k+1)%n,tip);
   m.buds.push([start,m.indices.length]);
   if(!cheap)for(let i=0;i<5;i++){
    const a=angle+tau*i/5;
    m.quad(pt(a,0,-.003,0x435627,.77),pt(a-.52,.011,.009,0x4a622c,.91),
     pt(a+.27,.014,.021,0x768e34,1.09),pt(a+.57,.011,.009,0x59712c,.94));
   }
   return;
  }
  const rows=cheap?1:near?5:2,cols=cheap?2:near?8:4;
  for(let i=0;i<5;i++){
   const a=angle+i*tau/5,r=.045+.005*Math.sin(i*13.6+angle);
   const l=pt(a-.81,.001,0,0x954049,.68);
   const b=pt(a+.81,.001,0,0x954049,.69);
   let base=l;
   for(let j=1;j<=rows;j++){
    const t=j/rows;
    for(let k=0;k<=cols;k++){
     const s=2*k/cols-1;
     const u=a+s*(.57+.28*Math.sin(t*2.3))+.16*t;
     const rim=1-.29*s*s*t-.062*Math.cos(6*s)*t;
     const v=r*rim*t;
     const h=.014*t+.006*t*t+.008*s*s*t+.004*Math.sin(u*8+i)*t*t;
     const c=t<.25?0xae2b48:t>.81&&near?0xf68fa6:colour;
     const f=.79+.22*t+.117*Math.cos(k*2.18+i);
     const id=pt(u,v,h,c,f);
     if(!k)continue;
     if(j===1)m.indices.push(k===cols?b:l,id-1,id);
     else m.quad(base+k-1,id-1,id,base+k);
     if(k===cols)base=id-cols;
    }
   }
   if(!cheap){
    const inner=pt(a,0,-.003,0x334923,.61),left=pt(a-.72,.007,.005,0x4f7138,.78);
    m.quad(inner,left,pt(a,.014,.007,0x648b34,1),pt(a+.72,.007,.005,0x527333,.84));
   }
  }
  const centre=pt(0,0,.014,0xffcb5c,1.13);
  const n=near?23:8;
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   m.indices.push(centre,pt(a,.011,.006,0xe68b28,.9),pt(b,.011,.006,0xf39423,.97));
   if(!near)continue;
   const v=.008+.003*Math.sin(i*4.7),h=.015+.005*Math.cos(i*8.26);
   m.quad(pt(a,.006,.006,0xe19b38,.83),pt(b,.006,.006,0xe19b38,.83),
    pt(a+.082,v,h,0xfad465,1.14),pt(a-.082,v,h,0xffc24c,1.08));
   const anther=pt(a,v,h+.0023,0xffdc7c,1.14);
   const l=pt(a-.21,v,h,0xe7ac21,1),d=pt(a+.21,v,h,0xf89a16,1);
   m.indices.push(l,d,anther,l,pt(a,v+.0014,h-.001,0xfaac39,1),d);
  }
 }
 function marram(m,rnd,near){
  for(let i=0;i<13;i++){
   const a=tau*rnd(),radius=.27+.21*rnd(),x=radius*Math.cos(a),z=radius*Math.sin(a);
   const blades=near?22:7,steps=near?5:2;
   for(let j=0;j<blades;j++){
    const t=tau*rnd(),h=.1+.21*rnd(),d=.038+.175*rnd(),w=.0024+rnd()*.0038;
    const bend=.15+rnd()*.52,twist=.14+rnd()*.69;
    const c=j%6===0?0xbb964e:j%3===0?0x637638:0x8a9346;
    for(let k=0;k<=steps;k++){
     const u=k/steps,angle=t+twist*u;
     const reach=d*(u*.24+.76*u*u)+w*(j%5);
     const xx=x+Math.cos(t)*reach,zz=z+Math.sin(t)*reach,y=h*(u-bend*u*u*u)-.007;
     const dx=w*(1-u*.986)*Math.sin(angle),dz=-w*(1-u*.986)*Math.cos(angle);
     const n=m.vertex(xx-dx,y,zz-dz,c,.41+.53*u);
     m.vertex(xx+dx,y,zz+dz,c,.54+.57*u);
     if(k)m.quad(n-2,n-1,n+1,n);
    }
   }
  }
 }
 function roses(variant,detail,mapped){
  const m=builder(),rnd=random(9419+variant*503),jets=variant?10:9;
  const near=detail===true;
  const polar=(a,d,h)=>new V(Math.cos(a)*d,h,Math.sin(a)*d);
  function spray(foot,u){
   const end=foot.clone().add(polar(u,.112,.021+.085*rnd()));
   const tint=[0x426d32,0x567031,0x3a6029,0x6a8739,0x365d35][Math.floor(5*rnd())];
   const light=(.74+foot.y*.55)*(.74+rnd()*.47);
   if(detail)stem(m,foot,end,.0017,.0009,false);
   for(let leaflet=-2;leaflet<=2;leaflet++){
    const v=u+Math.sign(leaflet)*(1.32-.12*Math.abs(leaflet));
    const base=foot.clone().lerp(end,leaflet===0?1:Math.abs(leaflet)*.359);
    const to=base.clone().add(polar(v,.065+.037*rnd(),-.036+.079*rnd()));
    const roll=.016*Math.sin(v*4+base.y*15);
    const age=Math.sin(base.z*87.1+base.x*41.7+leaflet*1.65);
    const colour=age>.91?(base.y>.66?0xffedaa:0xffbb82):age<-.23?0xb3d8dd:0xeff5ef;
    if(near)leaf(m,base,to,.04,mapped?colour:tint,light,4,roll,mapped);
    else if(detail&&(Math.abs(leaflet)===1||!leaflet))leaf(m,base,to,.041,tint,light,2,roll);
    else if(!detail&&!leaflet){
     const x=(foot.x+to.x)*.5,y=(foot.y+to.y)*.5+.024,z=(foot.z+to.z)*.5;
     m.quad(m.vertex(foot.x,foot.y,foot.z,tint,light*.69),m.vertex(x-.074*Math.sin(v),y+roll,z+.074*Math.cos(v),tint,light),
      m.vertex(to.x,to.y,to.z,tint,light*1.13),m.vertex(x+.074*Math.sin(v),y-roll,z-.074*Math.cos(v),tint,light*.89));
    }
   }
  }
  for(let i=0;i<jets;i++){
   const a=i*2.39996+rnd()*.42,h=.54+rnd()*.33,r=.17+rnd()*.21;
   let p=polar(a,.058+.033*Math.sin(a*5),-.013);
   for(let j=1;j<=4;j++){
    const bearing=a+.57*(rnd()-.5),q=polar(bearing,r*Math.pow(j/4,.73),h*j/4);
    stem(m,p,q,.014-.002*j,.012-.002*j,near);
    const s=(j+i)%2?1:-1,yaw=bearing+s*(.8+.51*rnd());
    const branch=p.clone().lerp(q,.61);
    const tip=branch.clone().add(polar(yaw,.13+rnd()*.117,.071+.101*rnd()));
    stem(m,branch,tip,.006,.0022,near);
    const flowering=j>=3&&(i+j+variant)%3===0||j===2&&i===5;
    spray(q,bearing-s*1.67);
    spray(branch.clone().lerp(tip,.33),yaw+s*1.24);
    spray(branch.clone().lerp(tip,.66),yaw-s*1.41);
    spray(tip,yaw+s*.36);
    if(j===4){
     spray(q,bearing+s*.62);
     const end=q.clone().add(polar(bearing,.051,.091));
     stem(m,q,end,.0038,.002,near);
     blossom(m,end,bearing,detail,variant?0xe77388:0xd73669,i%3!==1);
    }
    if(flowering){
     const end=tip.clone().add(polar(yaw,.054,.075));
     stem(m,tip,end,.003,.002,near);
     blossom(m,end,yaw,detail,variant?0xe88497:0xde507b);
    }
    p=q;
   }
  }
  if(detail){
   if(near)litter(m,rnd,.69,.0003,19);
   marram(m,rnd,near);
  }
  return m.finish('Rugosa · canes, folded leaves, five-petal blooms and marram');
 }
 function piece(type,detail=true,variant=0,studio=null,map=null){
  const key=type+':'+variant+':'+detail+':'+Boolean(map);
  if(!studio&&templates.has(key))return templates.get(key);
  const iron=type==='grate',rose=type==='roses';
  const weeds=!studio&&variant&&type==='litter'&&globalThis.CompactFoliage;
  const geo=iron?grate(detail,variant):rose?roses(variant,detail,!!map):undergrowth(variant,weeds);
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
   roughness:iron?.79:.74,metalness:iron?.42:0,envMapIntensity:iron?.57:.26,
   map,alphaTest:map?.42:0});
  mat.name=geo.name;
  forestSurface(mat,rose||weeds?'rose':iron?'iron':'pit',studio);
  let depth=null;
  if(rose||weeds){
   depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map,alphaTest:mat.alphaTest});
   forestSurface(depth,'rose',studio);
  }
  const part={geo,mat,depth};
  if(!studio)templates.set(key,part);
  return part;
 }
 // Ferry Street's inward-facing paths run from each entry to the central
 // walk. A pair of small plants flanks each bed, beyond the existing pots.
 // Park groups are kept out of axial paths, the diagonal and fountain apron,
 // bus shelters, grade reserves and existing tree roots.
 function beds(districts,houses,trees){
  const result=[];
  function add(x,y,z,scale,seed){
   if(trees.some(t=>(x-t[0])**2+(z-t[1])**2<1.45**2))return;
   result.push({x,y,z,scale,variant:seed&1,angle:(x*.51+z*2.03)%tau});
  }
  for(const h of houses){
   const east=h.entry.x>h.cx,x=east?h.x1+1.66:h.x0-1.66;
   for(const s of [-1,1]){
    const z=h.cz+s*3.68;
    if(Math.abs(z-h.entry.z)>2.04)add(x,.161,z,.75+.08*Math.sin(z*.73),result.length);
   }
  }
  for(const b of districts){
   if(!b.park||b.i===13&&b.j>=9&&b.j<=11)continue;
   const x=(b.x0+b.x1)*.5,z=(b.z0+b.z1)*.5;
   for(const s of [-1,1])for(const t of [-1,1]){
    for(let k=0;k<3;k++){
     const dx=13.61+1.03*k,dz=6.52+.25*Math.cos(k*4.25+b.i);
     add(x+s*dx,.17,z+t*dz,.77+.13*Math.sin(k*1.55+b.j),k+b.i+b.j);
    }
   }
  }
  return result;
 }
 function show(root,{geo,mat,depth},sx=1,sz=sx,shadow=true){
  const mesh=new T.InstancedMesh(geo,mat,1);
  mesh.setMatrixAt(0,new T.Matrix4().makeScale(sx,1,sz));
  mesh.name=geo.name||mat.name;mesh.receiveShadow=true;mesh.castShadow=shadow;
  if(depth)mesh.customDepthMaterial=depth;
  root.add(mesh);
 }
 function exhibit(id){
  const root=new T.Group(),palm=id==='palm',rose=id==='roses';
  const studio={clock:{value:0},uWind:{value:new T.Vector2(6,0)},uWetness:{value:0},uSnowCover:{value:0},
   uSun:{value:new V(-1,1,1).normalize()},uDay:{value:1},uSunlight:{value:new T.Color(.8,.76,.69)}};
  root.userData.studio=studio;
  root.userData.ready=(async()=>{
   const [model,map,ground,spray]=await Promise.all([
    rose?null:requestScenery(palm?'coastal-date-palm':'avenue-sycamore'),
    rose?null:bark(palm),texture(rose?'garden-lawn_d.webp':palm?'pier-sand_d.webp':'concrete_d.webp'),
    palm?null:cutout(rose)]);
   if(!rose&&!model)throw Error('Workshop tree model unavailable');
   const surface=(w,d,y,shade,map)=>{
    const geo=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.3,uv.getY(i)*d/2.3);
    const material=new T.MeshStandardMaterial({color:new T.Color(shade).convertSRGBToLinear(),map,roughness:.93});
    const mesh=new T.Mesh(geo,material);mesh.position.y=y;mesh.receiveShadow=true;
    root.add(mesh);
   };
   surface(42,42,rose||palm?0:-.008,rose?0xa3a780:palm?0xf4ddbe:0xbcb7ad,ground);
   if(rose)show(root,piece('roses',true,0,studio,spray));
   else{
    for(const part of forestPrototype(model,palm,false,map,studio,spray))show(root,part);
    if(!palm){
     surface(1.66,1.66,0,0x675343,await texture('grass_d.webp'));
     const rim=new T.MeshStandardMaterial({color:new T.Color(0x392f29).convertSRGBToLinear(),roughness:.58,metalness:.45});
     for(const s of [-1,1])for(const axis of ['x','z']){
      const bar=new T.Mesh(new T.BoxGeometry(axis==='x'?.048:1.61,.023,axis==='z'?.048:1.71),rim);
      bar.position[axis]=s*.83;bar.position.y=.0115;bar.receiveShadow=true;root.add(bar);
     }
     show(root,piece('grate',true,0,studio),.83,.83,false);
     show(root,piece('litter',true,0,studio),.83,.83,false);
    }
   }
  })();
  return root;
 }
 function advance(root,dt,speed=6,wetness=0,key){
  const u=root.userData.studio;
  u.clock.value+=dt;
  const wind=T.MathUtils.clamp(speed,0,35);
  u.uWind.value.set(.96*wind,.28*wind);
  u.uWetness.value=T.MathUtils.clamp(wetness,0,1);
  if(key){
   u.uSun.value.copy(key.position).normalize();
   u.uSunlight.value.copy(key.color).multiplyScalar(key.intensity*.58);
  }
 }
 function layout(id,title,size,span,views){
  return {title,size,span,views,proof:[0,1,2,3],planting:true,lamps:[],build:()=>exhibit(id)};
 }
 const layouts={
  sycamore:layout('sycamore','Avenue sycamore',[7.439,7.802,6.664],8,[
   ['Street',[4.3,2.12,10.45],[.28,3.81,0],47],
   ['Rear',[-6.2,1.84,-9.75],[.24,3.73,0],47],
   ['Grate',[.75,1.47,1.36],[0,.18,0],53],
   ['Bark',[-.92,1.23,.76],[0,1.22,-.06],41],
   ['Crown',[3.6,3.82,4.18],[.36,5.22,0],53]
  ]),
  palm:layout('palm','Coastal date palm',[5.956,12.924,6.711],14.2,[
   ['Shore',[5.91,2.31,16.28],[.4,6.14,0],47],
   ['Rear',[-9.2,2.63,-15],[.35,6.16,-.15],47],
   ['Bark',[1.06,1.61,.42],[0,1.59,-.02],43],
   ['Fronds',[4.29,9.53,5.03],[.71,10.91,-.33],52],
   ['Foot',[-1.06,.76,1.43],[.01,.38,0],50]
  ]),
  roses:layout('roses','Ferry Street beach roses',[1.292,.995,1.269],1.7,[
   ['Border',[.61,.58,1.77],[0,.46,0],45],
   ['Rear',[-1.69,.91,-.58],[0,.44,0],47],
   ['Canes',[.16,.23,.86],[0,.36,0],51],
   ['Blooms',[.63,1.12,.52],[.02,.75,.03],44],
   ['Bed',[.57,1.91,.25],[0,.4,0],49]
  ])
 };
 return {bark,cutout,sprays,trunk,fronds,piece,beds,layouts,advance,builder,random,stem,leaf,litter};
})();
