/* Compact city planting study. Use the city's existing tree identities, weather,
 * shared instancing and survey. Never move the traffic or pedestrian obstacles. */
globalThis.CompactFoliage=(()=>{
 if(!globalThis.CompactCity||!globalThis.PlantingReview)return null;
 const T=THREE,V=T.Vector3,tau=2*Math.PI;
 const {random,builder,stem,leaf}=UrbanPlanting;
 const polar=(a,d,y)=>new V(Math.cos(a)*d,y,Math.sin(a)*d);
 // Low, Medium, High in metres. Keep the individually folded leaf geometry
 // for the close approach. The full spray textures remain in the next tier.
 const ranges={tree:[16,23,30],palm:[12,17,23],far:[74,95,119]};
 const forks=new WeakMap();
 function middle(knots,k){
  const last=knots.length-1;
  return knots[k].clone().add(knots[k+1]).multiplyScalar(.5625)
   .addScaledVector(knots[Math.max(0,k-1)],-.0625)
   .addScaledVector(knots[Math.min(last,k+2)],-.0625);
 }

 // Read the cylindrical sections before bark unwrapping. Rebuild the
 // large joints while the branch hierarchy still gives us the attachment
 // points for smaller twigs. Leave the buried foot and original UVs alone.
 function wood(source){
  const {uv,position:p}=source.attributes;
  if(!uv||!source.index)return source;
  const sections=[],sample=new V();
  for(let i=0;i<p.count;){
   let end=i+1;
   while(end<p.count&&(uv.getX(end)!==0||uv.getY(end)!==1))end++;
   let width=1;
   while(i+width<end&&uv.getX(i+width)!==0)width++;
   if(width<4||(end-i)%width)return source;
   const rings=[];
   for(let j=i;j<end;j+=width){
    const v=new V();
    for(let k=0;k<width-1;k++)v.add(sample.fromBufferAttribute(p,j+k));
    rings.push(v.divideScalar(width-1));
   }
   sections.push({i,width,rings});
   i=end;
  }
  const leader=sections[0];
  if(leader.rings.length!==6||![9,15].includes(leader.width))return source;
  const mature=sections.filter(s=>s.rings.length===5).length>7;
  const g=source.clone(),dst=g.attributes.position;
  const delta=new V(),tmp=new V(),line=new T.Line3();
  let index=0,main,twig;
  function joint(at,parent){
   let score=Infinity;
   for(let i=1;i<parent.rings.length;i++){
    line.set(parent.rings[i-1],parent.rings[i]);
    const f=line.closestPointToPointParameter(at,true);
    const dist=line.at(f,tmp).distanceToSquared(at);
    if(dist<score){
     score=dist;
     if(parent.width===10){
      const elbow=middle(parent.moved,i-1);
      if(f<.5)delta.lerpVectors(parent.moved[i-1],elbow,2*f);
      else delta.lerpVectors(elbow,parent.moved[i],2*f-1);
     }else delta.lerpVectors(parent.moved[i-1],parent.moved[i],f);
    }
   }
   return delta.clone();
  }
  for(const s of sections){
   const {i,width,rings}=s,branch=rings.length===5;
   s.moved=[];
   if(s===leader){
    for(const p of rings)s.moved.push(p.clone());
   }else if(branch){
    const a=rings[0],tip=rings[4],turn=Math.atan2(tip.z-a.z,tip.x-a.x);
    const kink=Math.sin(index*2.41+(mature?1.46:-.82));
    const lateral=(index%3===0?1:-1)*(mature?.42:.34);
    const start=joint(a,leader);
    s.moved.push(start);
    // One scaffold bows low, the next climbs sharply out of the collar.
    // The second turn bears the weight of the projecting leafy spray.
    s.moved.push(rings[1].clone().add(polar(turn+.91,lateral,.24-.51*kink)));
    s.moved.push(rings[2].clone().add(polar(turn-1.14,lateral*.67,-.43-.32*kink)));
    s.moved.push(rings[3].clone().add(polar(turn+.42,.23*kink,-.21+.26*kink)));
    s.moved.push(tip.clone());
    // Ease the two sharpest turns into the continuous branch collar.
    const guide=s.moved.slice();
    for(let k=1;k<=3;k++){
     s.moved[k]=guide[k].clone().multiplyScalar(.78)
      .addScaledVector(guide[k-1],.11).addScaledVector(guide[k+1],.11);
    }
    main=s;twig=null;index++;
   }else{
    if(!main||rings.length!==3)return source;
    const fine=width===6&&twig,parent=fine?twig:main;
    const root=joint(rings[0],parent);
    delta.subVectors(root,rings[0]);
    for(const [j,v] of rings.entries())s.moved.push(v.clone().addScaledVector(delta,1-.26*j));
    if(!fine)twig=s;
   }
   for(const [j,c] of rings.entries()){
    let thick=branch?[1.85,1.52,1.22,1.07,1][j]:1.13;
    if(s===leader)thick=[1,1,1.085,1.46,1.68,1.51][j];
    for(let k=0;k<width;k++){
     const id=i+j*width+k,angle=tau*k/(width-1);
     const fold=branch?.088*Math.cos(3*angle+j*.83):0;
     sample.fromBufferAttribute(p,id).sub(c).multiplyScalar(thick+fold).add(s.moved[j]);
     dst.setXYZ(id,sample.x,sample.y,sample.z);
    }
   }
  }
  forks.set(g,sections.filter(s=>s.width===10&&s.rings.length===5).map(s=>s.i));
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  return g;
 }

 // Insert a smooth collar and one curved section between existing rings
 // at approach distance. Retain original indices on the smaller branches.
 function roundForks(source,geo,m,stop,offset){
  const joints=forks.get(source);
  if(!joints?.length)return false;
  const {position:p,uv}=geo.attributes,w=10,large=new Uint8Array(p.count),base=offset-stop;
  const knots=Array.from({length:5},()=>new V());
  for(const id of joints){
   large.fill(1,id,id+5*w);
   for(let k=0;k<4;k++){
    let row;
    for(let j=0;j<w;j++){
     for(let t=0;t<5;t++)knots[t].fromBufferAttribute(p,id+w*t+j);
     const q=middle(knots,k),a=id+k*w+j;
     const u=uv.getX(a),v=.5*(uv.getY(a)+uv.getY(a+w));
     const f=k===0?.74+.164*Math.cos(u*tau*3):.92;
     const b=m.vertex(q.x,q.y,q.z,0xffffff,f,u,v);
     if(!j)row=b;
    }
    for(let j=0;j<w-1;j++){
     const a=base+id+k*w+j,b=row+j;
     m.quad(a,a+1,b+1,b);m.quad(b,b+1,a+w+1,a+w);
    }
   }
  }
  for(const k of source.index.array)if(k>=stop&&!large[k])m.indices.push(k+base);
  return true;
 }

 // The wood, leaf stems and their shadow passes all grow in the same field.
 // Keep the root cylinder, then let each head lean out from its pruned forks.
 // The quay is more exposed than the shop street. Its crowns spread lower.
 function growth(palm){
  if(palm)return `
    {
     vec2 fanArm=position.xz-vec2(.51,-.16);
     float oldFrond=smoothstep(.32,2.75,length(fanArm))*smoothstep(5.6,8.5,position.y);
     float fanAge=sin(dot(az.xz,vec2(.641,.076)));
     float fanSway=sin(phase*.64+fanArm.x*.28+fanArm.y*.19);
     transformed.y+=oldFrond*(.16*fanAge-.42+.28*smoothstep(9.9,11.5,position.y));
     transformed.xz+=oldFrond*(fanArm*(.088+.046*fanAge)+.005*fanSway*localWind);
    }`;
  return `
    {
     vec2 limb=position.xz-vec2(.14,.02);
     float age=sin(dot(az.xz,vec2(.823,.541)));
     float lean=sin(dot(az.xz,vec2(1.257,.937)));
     float shore=smoothstep(${(W-125).toFixed(2)},${W.toFixed(2)},az.x);
     float fork=smoothstep(1.53,4.04,position.y);
     float head=smoothstep(2.78,7.65,position.y);
     float side=dot(limb,vec2(lean,age));
     float load=sin(.93*limb.x-.48*limb.y+age*2.43);
     float reach=smoothstep(.3,3.15,length(limb))*fork;
     float habit=sin(az.x*1.36-az.z*.51);
     vec2 crook=vec2(lean,age)*(.42*fork+.24*head);
     crook+=vec2(age,-lean)*(.234*sin(5.1*fork)*fork);
     float gust=sin(treeTime*.75-dot(az.xz,vec2(.023,.036))+.33*side);
     transformed.xz+=crook+limb*fork*(.148+.109*load+.121*habit+.047*shore);
     transformed.xz+=vec2(-limb.y,limb.x)*(.19*load*fork);
     transformed.y+=fork*(.38+.22*lean)+head*(.74+.74*age-.35*habit-.48*shore);
     transformed.y+=reach*(.55*load+.123*side-.26*shore-.28);
     // Open the sunward side over the carriageway. Confine this extension
     // to a tree rooted in a furnishing strip, never a private courtyard.
     vec2 blockOffset=mod(az.xz+${(CELL/2).toFixed(1)},${CELL.toFixed(1)})-${(CELL/2).toFixed(1)};
     vec2 nearCurb=1.-smoothstep(vec2(.55),vec2(1.07),abs(abs(blockOffset)-vec2(${(HALF+1.5).toFixed(1)})));
     vec2 street=-sign(blockOffset)*nearCurb;
     vec2 sunward=vec2(dot(street,normalize(instanceMatrix[0].xz)),dot(street,normalize(instanceMatrix[2].xz)));
     transformed.xz+=sunward*head*(.84+.41*habit);
     transformed.xz+=localWind*head*(.0062*gust+.002*load*sin(phase*1.23));
     float headroom=max(0.,2.52-(az.y+transformed.y*instanceMatrix[1].y));
     transformed.y+=headroom*smoothstep(1.42,2.05,position.y)*smoothstep(.31,.76,length(limb))/instanceMatrix[1].y;
     // Lift overhanging limbs gradually over the parking strip. The same
     // world grid sets the edge of the moving lanes on both sides of a block.
     vec2 laneXZ=az.xz+(mat3(instanceMatrix)*transformed).xz;
     vec2 laneOffset=abs(mod(laneXZ+${(CELL/2).toFixed(1)},${CELL.toFixed(1)})-${(CELL/2).toFixed(1)});
     float overLane=1.-smoothstep(${(HALF-2).toFixed(1)},${(HALF+.52).toFixed(2)},min(laneOffset.x,laneOffset.y));
     float lift=max(0.,4.46-az.y-transformed.y*instanceMatrix[1].y);
     transformed.y+=overLane*lift*smoothstep(1.98,2.84,position.y)/instanceMatrix[1].y;
    }`;
 }

 // The sun uniform comes from the live sky. Cool, shaded interiors keep
 // their fill at sunset. A thin amber edge transmits the current sunlight.
 const crownLight=`
    float edge=smoothstep(.47,.99,facing)*uDay;
    reflectedLight.indirectDiffuse*=mix(vec3(.68,.74,.78),vec3(.97,1.,1.),edge);
    reflectedLight.directDiffuse*=mix(vec3(.88,.9,.93),vec3(1.14,1.05,.91),edge);`;

 // New shoots spring out, older laterals sag in groups. Retain the pinned
 // base and the exact index layout used by the four distance levels.
 function shoot(root,along,across,index,distant){
  const q=Math.sin(1.34*root.x+2.16*root.z+root.y*.84);
  const age=.5+.5*Math.sin(index*13.721+root.y);
  const scale=1.027+.113*q+.14*age;
  across.multiplyScalar(scale*(distant?1.08:1));
  along.multiplyScalar(scale);
  const edge=T.MathUtils.smoothstep(Math.hypot(root.x,root.z),.85,2.98);
  along.y+=.14*(1-edge)-edge*(.17+.44*age);
  along.y=Math.max(3.14-root.y,along.y);
 }
 // Trailing sprays at the underside of the crown. Use the actual wood
 // rings so that every sprig grows from a fork, with a narrow petiole
 // widening into an overlapping fan of leaves around a bent centreline.
 function branchlets(m,rings){
  const rnd=random(2876+rings.length);
  for(const p of rings){
   const r=Math.hypot(p.x,p.z);
   if(p.y<3.26||p.y>6.69||r<.48||rnd()>(p.y<4.52?.93:.57))continue;
   const a=Math.atan2(p.z,p.x)+2.8*(rnd()-.5);
   const length=.52+.57*rnd(),width=.61*length;
   const drop=Math.min(p.y-3.08,.14+.93*rnd());
   const c=rnd()<.14?0xf0d8d1:0x9cc8ff;
   const lift=(rnd()-.5)*.36,turn=(rnd()-.5)*1.3;
   const base=m.vertex(p.x,p.y,p.z,c,.44,.465,0);
   for(let j=1;j<=2;j++){
    const t=j*.5,b=a+turn*t;
    for(let k=-1;k<=1;k++){
     const u=(k+1)*.5,x=p.x+length*t*Math.cos(a)-width*k*Math.sin(b);
     const z=p.z+length*t*Math.sin(a)+width*k*Math.cos(b);
     const y=p.y+.69*t*(1-t)-drop*t*t+lift*k-.07*k*k;
     const v=m.vertex(x,y,z,c,.53+.42*t+.09*k,u,t);
     if(k===-1)continue;
     if(j===1)m.indices.push(base,v,v-1);
     else m.quad(v-4,v-3,v,v-1);
    }
   }
  }
 }
 // Do this once per reusable template, in linear colour. The interior
 // attenuation follows the local spray, independent of compass direction.
 function finish(g,palm,foliage){
  const {position:p,color:c}=g.attributes;
  if(!c)return;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
   const sector=Math.sin(1.62*x+.74*y)*Math.cos(1.26*z-.67*x);
   const height=T.MathUtils.smoothstep(y,palm?7.8:4.15,palm?11.9:7.48);
   let r=1,gain=1,b=1;
   if(!foliage){
    const moss=.5+.5*Math.sin(3.4*x+.51*y-4.23*z);
    const stain=.48+.45*T.MathUtils.smoothstep(y,.09,2.7)+.11*sector;
    r=stain*(.81+.29*moss);gain=stain*.93;b=stain*(1.09-.18*moss);
   }else if(palm){
    const sun=.81+.28*height+.14*sector;
    r=sun*1.07;gain=sun;b=sun*1.17;
   }else{
    const rim=T.MathUtils.smoothstep(Math.hypot(x-.14,z-.02),.7,3.72);
    const shade=.48+.39*height+.21*rim+.133*sector;
    r=shade*(.76+.23*height);gain=shade*(.83+.14*height);b=shade*1.51;
   }
   c.setXYZ(i,c.getX(i)*r,c.getY(i)*gain,c.getZ(i)*b);
  }
 }

 // Folded, twisting blades. Both borders meet at one tip. The optional
 // root attribute lets the existing pressure field bend each lawn blade.
 function blade(m,p,a,h,reach,w,bend,colour,steps,roots){
  const dx=Math.cos(a),dz=Math.sin(a);
  let last;
  for(let i=0;i<=steps;i++){
   const t=i/steps,along=reach*t*(.17+.83*t),rise=h*t*(1-bend*t*t);
   const x=p.x+dx*along,y=p.y+rise,z=p.z+dz*along;
   const angle=a+.92*t,w0=w*(1-t*t),l=.31+.74*t;
   const u=w0*Math.sin(angle),v=-w0*Math.cos(angle);
   const k=m.vertex(x-u,y,z-v,colour,l,.5,roots?.02:0);
   if(roots)roots.push(p.x,p.y,p.z);
   if(i===steps){m.indices.push(last,last+1,k);break;}
   m.vertex(x+u,y+w0*.63,z+v,colour,l*1.24,.5,roots?.02:0);
   if(roots)roots.push(p.x,p.y,p.z);
   if(i)m.quad(last,last+1,k+1,k);
   last=k;
  }
 }
 // A tiny daisy head. The rays bend towards a common yellow disk, with
 // the underside of the head and the ray tips turned away from the stem.
 function daisy(m,p,angle,r,colour){
  const dir=polar(angle,.64,.77),across=polar(angle+Math.PI*.5,1,0);
  const up=new V().crossVectors(dir,across),v=new V();
  const dot=(a,d,z,c,f)=>{
   v.copy(p).addScaledVector(dir,z*r).addScaledVector(across,Math.cos(a)*r*d)
    .addScaledVector(up,Math.sin(a)*r*d);
   return m.vertex(v.x,v.y,v.z,c,f);
  };
  const heart=dot(0,0,.29,0xffc552,1.15);
  for(let k=0;k<12;k++){
   const a=k*tau/12,tilt=.17+.21*Math.sin(5*a+angle),d=.95+.13*Math.cos(a*3);
   const root=dot(a,0,0,colour,.53),left=dot(a-.19,d*.78,tilt,colour,.8);
   const tip=dot(a,d,tilt-.08,colour,1.08),right=dot(a+.19,d*.83,tilt+.046,colour,1);
   m.quad(root,left,tip,right);
   m.indices.push(heart,dot(a,.37,.093,0xda8423,.75),dot(a+tau/12,.37,.093,0xeea334,.94));
  }
 }
 // Only weeds capable of growing in a gap between the bark and inner lip.
 // Pair small opposite leaves on a fine stalk and interleave dry grasses.
 function volunteers(m,rnd,throat){
  for(let k=0;k<6;k++){
   const angle=k*2.4+.42*rnd(),p=polar(angle,throat-.021-rnd()*.016,-.002);
   const a=angle+.9*(rnd()-.5);
   const q=p.clone().add(polar(a,.034+.046*rnd(),.063+.083*rnd()));
   stem(m,p,q,.0018,.00085,false);
   for(let j=0;j<3;j++)for(const s of [-1,1]){
    const base=p.clone().lerp(q,.34+.31*j);
    const tip=base.clone().add(polar(a+s*(1.38-.31*j),.036-.004*j,.002+.029*rnd()));
    leaf(m,base,tip,.012-.001*j,s===1?0x819843:0x63833b,.62+.19*j,3,.005*s);
   }
   for(let i=0;i<8;i++)blade(m,p,a+tau*rnd(),.076+.115*rnd(),.028+.092*rnd(),
    .0013+.0014*rnd(),.13+.6*rnd(),i%4?0x8c994b:0xc6a569,3);
   if(k%2===0){
    const node=p.clone().lerp(q,.67),sprig=polar(a,.077,.09+.092*rnd()).add(q);
    stem(m,node,sprig,.0021,.001,false);
    for(let i=-1;i<=1;i++){
     const tip=sprig.clone().add(polar(a+i*1.7,.034+.026*rnd(),.029+.044*rnd()));
     stem(m,sprig,tip,.0013,.0008,false);
     daisy(m,tip,a+i,.014+.01*rnd(),i===1?0xe6b2bc:0xf9f4df);
    }
   }
  }
 }
 // A small, original cutout of bent blades for the many short shoots
 // between the longer, individually modelled ones. Preserve fine tips
 // into the mip chain, and avoid a dark border around the cutout.
 let tuftMap;
 function fescue(){
  if(tuftMap)return tuftMap;
  const n=128,data=new Uint8Array(n*n*4),rnd=random(9157);
  for(let i=0;i<data.length;i+=4){
   data[i]=223;data[i+1]=245;data[i+2]=209;
  }
  for(let j=0;j<24;j++){
   const x0=.105+.78*rnd(),h=.34+.66*rnd(),lean=(x0-.5)*.41+.32*(rnd()-.5);
   const tone=.83+.17*rnd(),w=.006+.017*rnd();
   for(let y=0;y<n*h;y++){
    const t=y/(n*h),x=n*(x0+t*lean+t*(1-t)*.12*Math.sin(j*9.2));
    const r=n*w*Math.sqrt(1-t);
    for(let k=Math.max(0,Math.ceil(x-r));k<=Math.min(n-1,Math.floor(x+r));k++){
     const i=(y*n+k)*4;
     data[i]=(j%7?223:255)*tone;data[i+1]=(j%7?249:198)*tone;
     data[i+2]=196*tone;data[i+3]=255;
    }
   }
  }
  // Opaque swatch for the folded leaves that share this material.
  for(let y=0;y<10;y++)for(let x=58;x<70;x++)data[(y*n+x)*4+3]=255;
  tuftMap=new T.DataTexture(data,n,n,T.RGBAFormat);
  tuftMap.magFilter=T.LinearFilter;tuftMap.minFilter=T.LinearMipmapLinearFilter;
  tuftMap.generateMipmaps=true;tuftMap.needsUpdate=true;
  return tuftMap;
 }
 // Lower cost away from the feet. Each textured spray takes two triangles
 // in exactly the same buffer as the old individual distant blade.
 function swaths(g){
  const {position:p,bladeRoot:root,color:c}=g.attributes;
  const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<p.count;i+=4){
   const x=root.getX(i),z=root.getZ(i),a=x*49.4+z*63.1;
   if((i/4)%3===1){
    for(let j=0;j<4;j++)uv.setXY(i+j,.5,.02);
    continue;
   }
   const width=.095+.041*Math.sin(a);
   const dx=Math.cos(a)*width,dz=Math.sin(a)*width;
   const y=root.getY(i),h=y+(p.getY(i+3)-y)*(.87+.16*Math.sin(2.7*a));
   for(let j=0;j<4;j++){
    const t=j>1?1:0,side=j===0||j===3?-1:1;
    if(!t)c.setXYZ(i+j,.071,.104,.028);
    uv.setXY(i+j,side<0?0:1,t);
    p.setXYZ(i+j,x+side*dx+t*dz*.22,t?h:y,z+side*dz-t*dx*.22);
   }
  }
  g.setAttribute('uv',uv);g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.25;
 }
 function turf(){
  const m=builder(),rnd=random(2748),roots=[];
  const palette=[0x586c33,0x798047,0x829244,0xa89d57,0x647a38,0x5e783f];
  for(let j=0;j<7;j++){
   const a=tau*rnd(),h=.069+.056*rnd();
   const p=polar(a,.021+.053*rnd(),-.002);
   blade(m,p,a+(rnd()-.5)*1.3,h,.023+rnd()*.043,.0027+.0023*rnd(),
    .11+.47*rnd(),palette[j%palette.length],j%3===0?3:2,roots);
  }
  // Isolated raised blades are interspersed with three fans. The wind and
  // pressure pivot remains at the centre of each clump, at ground level.
  for(let j=0;j<3;j++){
   const a=j*2.24,r=.027+.025*rnd(),c=palette[j*2];
   const p=polar(a,r,-.001);
   let base;
   for(let k=0;k<4;k++){
    const t=k>1?1:0,s=k===0||k===3?-1:1;
    const v=m.vertex(p.x+s*.096*Math.cos(a),p.y+t*(.113+j*.014),
     p.z+s*.096*Math.sin(a),c,.68+.54*t,s<0?0:1,t);
    if(!k)base=v;
    roots.push(p.x,p.y,p.z);
   }
   m.quad(base,base+1,base+2,base+3);
  }
  const g=m.finish('Park lawn · bent fine grass and seed straw');
  g.setAttribute('bladeRoot',new T.Float32BufferAttribute(roots,3));
  g.userData.spacing=.308;
  g.boundingSphere.radius+=.25;
  return g;
 }
 // Keep the lawn's existing sole and tyre pressure, wind wake and distance
 // fade. Treat dry patches in world space so they stay put during streaming.
 function coatTurf(material){
  const compile=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.map=fescue();material.alphaTest=.43;
  material.customProgramCacheKey=()=>'compact-'+key;
  material.onBeforeCompile=sh=>{
   compile.call(material,sh);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDay;')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.58,.65,.41)*uDay;`);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    uniform float uSoilWater,uWetness,uSnowCover;`)
    .replace('#include <project_vertex>',`
     float grassTip=smoothstep(.01,.095,blade);
     float dryStraw=smoothstep(-.35,.86,sin(root.x*1.15+root.z*1.38)+.42*cos(root.x*3.22-root.z*1.17));
     float exposedBlade=step(coverHeight(root.xz)-.25,root.y);
     float wetTurf=uWetness*exposedBlade;
     vColor.rgb*=mix(vec3(.78,.97,.83),vec3(1.56,1.07,.87),dryStraw*grassTip*(1.-uSoilWater));
     vColor.rgb*=1.-.28*wetTurf;
     vColor.rgb=mix(vColor.rgb,vec3(.68,.74,.82),exposedBlade*uSnowCover*(.38+.51*grassTip)*(1.-.63*bend));
     #include <project_vertex>`);
  };
 }
 // Longer grass survives at edges the mower misses. Reuse the existing
 // park mesh and its pressure shader, leaving the mown centre readable.
 function grassMargins(patch,b){
  const rnd=random(5132+b.i*321+b.j*141);
  const cx=(b.x0+b.x1)*.5,cz=(b.z0+b.z1)*.5;
  for(let i=0;i<598;i++){
   const x=cx+(rnd()-.5)*(b.x1-b.x0-2*SW);
   const z=cz+(rnd()-.5)*(b.z1-b.z0-2*SW);
   if(!CoastalGround.onVerge(b,x,z,.31))continue;
   if(CoastalGround.onVerge(b,x,z,2.45)&&rnd()>.37)continue;
   const size=.079+.104*rnd();
   for(let j=0;j<2;j++){
    const a=x+.51*(rnd()-.5),d=z+.38*(rnd()-.5);
    if(CoastalGround.onVerge(b,a,d,.29))patch.tuft(a,.17,d,size*(.64+.54*rnd()),rnd,.74,6);
   }
  }
 }
 // Two related planting beds. Woody fans keep the same joints across all
 // tiers. Thin, curled stems, seed heads and outer leaflets resolve up close.
 function understory(sand,level){
  const m=builder(),rnd=random(sand?3862:6591);
  const leafy=sand?[0x647d60,0x839577,0x97a286,0x8b9569]:[0x354f2c,0x627936,0x688447,0x517140];
  const straw=sand?[0xb3a066,0xc4a46d,0xd9ba80,0x808348]:[0x5e7642,0x819154,0x8c9652,0xac984f];
  const foot=new V(0,-.012,0),near=level===0;
  function shoot(p,q,r,s){
   if(level!==2)return stem(m,p,q,r,s,near&&r>.01);
   // At distance each subpixel twig becomes one tapered ribbon. Keep
   // its base at the same joint and its tip inside the terminal leaves.
   const angle=Math.atan2(q.z-p.z,q.x-p.x);
   const dx=Math.sin(angle),dz=-Math.cos(angle);
   const edge=(v,w)=>m.vertex(v.x+dx*w,v.y,v.z+dz*w,0x73603e,.77);
   m.quad(edge(p,-r),edge(p,r),edge(q,s),edge(q,-s));
  }
  for(let j=0;j<12;j++){
   const a=j*2.4+.31*rnd(),reach=.107+.295*rnd();
   const h=(.47+.34*rnd()-.79*reach)*(sand?.68:1);
   const joint=polar(a,reach*.49,h*.42);
   shoot(foot,joint,.011,.007);
   for(let s=-1;s<=1;s++){
    const branch=a+s*(.43+.25*rnd()),end=polar(branch,reach,h*(1-.16*Math.abs(s)));
    shoot(joint,end,.006,.002);
    for(let i=0;i<10;i++){
     const t=.18+.09*i,base=joint.clone().lerp(end,t);
     const b=branch+(i%2?-1:1)*(1.51-.63*t)+.67*(rnd()-.5);
     const l=.081+.063*rnd(),dy=.03+.091*rnd(),c=leafy[Math.floor(rnd()*4)];
     const roll=(rnd()-.5)*.039;
     if((level===1&&i%2===1)||(level===2&&i!==4&&i!==8))continue;
     const f=(.5+.53*t)*(.86+.21*Math.sin(j*2.86));
     const tip=base.clone().add(polar(b,l*(1+.25*level),dy));
     if(near)leaf(m,base,tip,sand?.021:.032,c,f,3,roll);
     else{
      const mid=base.clone().lerp(tip,.54),k=(level===1?.052:.083)*(sand?.8:1);
      const dx=Math.sin(b)*k,dz=-Math.cos(b)*k;
      m.quad(m.vertex(base.x,base.y,base.z,c,f*.64),m.vertex(mid.x+dx,mid.y+roll,mid.z+dz,c,f*.83),
       m.vertex(tip.x,tip.y,tip.z,c,f*1.17),m.vertex(mid.x-dx,mid.y-roll,mid.z-dz,c,f));
     }
    }
    if(level<2&&s===0&&j%3!==1)daisy(m,end,branch,.027,sand?0xe9c358:0xf6e4bf);
   }
  }
  // Individual tussocks, including fine ochre awns above the collapsed litter.
  for(let k=0;k<8;k++){
   const a=k*2.4+.42*rnd(),p=polar(a,.24+.155*rnd(),-.012);
   for(let i=0;i<29;i++){
    const b=tau*rnd(),h=.18+.34*rnd(),run=.042+.23*rnd(),w=.0028+.0043*rnd();
    const bend=.12+.64*rnd(),c=straw[Math.floor(4*rnd())];
    if(i>=(near?29:level===1?12:4))continue;
    blade(m,p,b,h,run,w*(1+level*.54),bend,c,near?4:level===1?2:1);
   }
   if(near){
    const q=p.clone().add(polar(a,.12,.4+.137*Math.cos(a*5)));
    stem(m,p,q,.0018,.0012,false);
    for(let j=0;j<9;j++){
     const start=p.clone().lerp(q,.8+j*.024);
     blade(m,start,j*2.4,.052,.016,.003,.19,0xc4a15f,2);
    }
   }
  }
  return m.finish(sand?'Shore · salt grey leaves and marram':'Garden · clipped evergreen and sedge');
 }
 function bedParts(sand){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86,envMapIntensity:.22});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  forestSurface(mat,'rose');forestSurface(depth,'rose');
  return [0,1,2].map(i=>[{geo:understory(sand,i),mat,depth}]);
 }
 // Worn earth follows the buttresses under park trees. Exposed roots
 // start inside the bark, narrow and dive back into the existing lawn.
 function rootBed(level){
  const m=builder(),rnd=random(15719);
  const n=[29,19,13][level],rings=[];
  const centre=m.vertex(0,.001,0,0x251b12);
  for(let j=0;j<3;j++){
   const ring=[];
   for(let k=0;k<n;k++){
    const a=tau*k/n,r=[.308,.687,.874][j]+.059*Math.sin(a*3)+.028*Math.sin(a*7)+.041*rnd();
    const c=j===0?0x3a291a:j===1?(k%3?0x725033:0x59432a):0x626132;
    ring.push(m.vertex(r*Math.cos(a),.001+.0007*rnd(),r*Math.sin(a),c,.73+.29*rnd()));
   }
   for(let k=0;k<n;k++){
    const q=(k+1)%n;
    if(!j)m.indices.push(centre,ring[q],ring[k]);
    else m.quad(rings[j-1][k],rings[j-1][q],ring[q],ring[k]);
   }
   rings.push(ring);
  }
  if(level<2){
   for(let k=0;k<7;k++){
    const a=tau*k/7,root=.53+.32*rnd(),curve=.45*Math.sin(a*3.62);
    let last;
    const spans=level?3:6;
    for(let i=0;i<=spans;i++){
     const t=i/spans,d=.092+t*(root-.092),angle=a+curve*Math.sin(t*3.1);
     const w=.094*(1-.96*t),rise=.22*(1-t)**2-.009;
     const point=(s,h,c,f)=>m.vertex(d*Math.cos(angle)+w*s*Math.sin(angle),h,
      d*Math.sin(angle)-w*s*Math.cos(angle),c,f);
     const l=point(-1,-.004,0x4d3825,.71);
     point(0,rise,0x80704a,.81+.22*rnd());point(1,-.004,0x493a27,.84);
     if(i){m.quad(last,last+1,l+1,l);m.quad(last+1,last+2,l+2,l+1);}
     last=l;
    }
   }
   UrbanPlanting.litter(m,rnd,.898,.002,level?3:12);
   // Trifoliate stems at the sheltered edge of the mulch.
   for(let i=0;i<(level?3:10);i++){
    const a=rnd()*tau,p=polar(a,.64+.19*rnd(),-.001),tip=p.clone().add(polar(a,.036,.044+.039*rnd()));
    stem(m,p,tip,.0019,.0011,false);
    for(let j=0;j<3;j++){
     const q=tip.clone().add(polar(a+j*tau/3,.042,.01+.015*rnd()));
     leaf(m,tip,q,.019,0x73923b,1,2,.004*(j-1));
    }
   }
   for(let i=0;i<(level?16:88);i++){
    const a=tau*rnd(),p=polar(a,.68+.22*rnd(),-.005);
    blade(m,p,a+(rnd()-.5)*2.64,.09+.148*rnd(),.105,.003+.005*rnd(),
     .38,rnd()<.2?0xa98f54:0x849042,2);
   }
   for(let i=0;i<(level?14:91);i++){
    const a=tau*rnd(),p=polar(a,.28+.53*rnd(),.0034);
    const w=.008+.029*rnd(),c=i%2?0x896342:0x443323;
    m.quad(m.vertex(p.x-w,p.y,p.z,c,.67),m.vertex(p.x-.012,p.y+w*.32,p.z+w*.34,c,.94),
     m.vertex(p.x+w,p.y,p.z,c,1.11),m.vertex(p.x+.012,p.y,p.z-w*.34,c,.87));
   }
  }
  return m.finish('Plane roots · mulch, grit and trapped leaves');
 }
 function mulch(roots){
  if(!roots.length)return;
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.96,envMapIntensity:.17});
  mat.name='Park · shaded soil';
  forestSurface(mat,'pit');
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'park-tree-root-soil';
  mat.onBeforeCompile=sh=>{
   compile.call(mat,sh);
   sh.uniforms.uShadedSoil=climateUniforms.uShadedSoil;
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uShadedSoil;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float crumbs=vnoise(vCanopy.xz*134.);
     float roughMulch=fbm2(vCanopy.xz*23.);
     diffuseColor.rgb*=mix(.43,1.59,.42*roughMulch+.58*crumbs)*(1.-.31*uShadedSoil);`);
  };
  plantStand('mulch',roots,[0,1,2].map(level=>[{geo:rootBed(level),mat}]));
 }
 function plantBeds(blocks,trees,palms){
  const beds=[[],[]],rnd=random(8274),parks=[];
  function add(sand,x,y,z,size){
   const group=beds[+sand],f=rnd()-.5;
   if(group.some(p=>(p.x-x)**2+(p.z-z)**2<.61**2))return;
   group.push(forestRoot(x,y,z,rnd()*tau,size,size*(1+.32*f),size,
    new T.Color(1+.29*f,.98+.16*f,1-.21*f)));
  }
  for(const block of blocks){
   if(block.omitted||!block.park)continue;
   const x=(block.x0+block.x1)*.5,z=(block.z0+block.z1)*.5;
   for(const [u,v,scale] of trees){
    if(!CoastalGround.onVerge(block,u,v,.59))continue;
    let r=Math.min(1.16,scale*.911);
    while(r>.51&&(!CoastalGround.onVerge(block,u,v,r*1.07)||
     globalThis.LanternGardens?.reserved?.(u,v,r*1.07)||
     parks.some(p=>Math.hypot(u-p.x,v-p.z)<p.radius+r)))r-=.084;
    if(r<=.51)continue;
    const f=Math.sin(u*4.18-v*.72);
    const root=forestRoot(u,.17,v,f*3.13,r,1,r,new T.Color(.98+.18*f,.92+.17*f,.86+.09*f));
    root.radius=r;parks.push(root);
   }
   // Pair the existing formal rose beds with loose groups along the lawn.
   // Leave a full metre between a stem and a path, in addition to its width.
   for(const s of [-1,1])for(const t of [-1,1])for(let j=0;j<7;j++){
    const px=x+s*(5.2+j*.91+.24*rnd()),pz=z+t*(16.83+1.23*rnd());
    if(!CoastalGround.onVerge(block,px,pz,1.18))continue;
    if(trees.some(([a,b])=>(a-px)**2+(b-pz)**2<1.6**2))continue;
    add(false,px,.17,pz,.73+.34*rnd());
   }
  }
  // Shelter below the boardwalk rail. The top of the sand is flat up to
  // W+16.5. Test against the live stair rectangles, pier and lighthouse too.
  for(const [x,z] of palms){
   if(Math.abs(x-W-16)>.51||z>=HARBOR.basin.z0-4)continue;
   for(const offset of [-1.94,-1.02,1.04,1.9,2.81]){
    const px=W+15.39+.43*rnd(),pz=z+offset;
    if(rnd()<.24||Math.abs(pz-W*.42)<5.8||Math.abs(pz-COVE.z)<4.8)continue;
    if(!CompactCity.inside(px,pz,1))continue;
    if(STREET.steps.some(s=>px>s.x0-1&&px<s.x1+1&&pz>s.z0-1&&pz<s.z1+1))continue;
    if(palms.some(([a,b])=>(a-px)**2+(b-pz)**2<.98**2))continue;
    add(true,px,coastalSandHeight(px,pz),pz,.64+.28*rnd());
   }
  }
  mulch(parks);
  for(const [i,roots] of beds.entries())if(roots.length)plantStand('understory',roots,bedParts(!!i));
 }
 return {ranges,wood,roundForks,growth,crownLight,shoot,branchlets,finish,volunteers,turf,swaths,coatTurf,grassMargins,plantBeds};
})();
