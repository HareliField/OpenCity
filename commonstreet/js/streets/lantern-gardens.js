/* Lantern Lane doorstep gardens. Hand-tended groups fit the lot, with gaps
 * for gates, meters and service poles. All dimensions are in metres. */
globalThis.LanternGardens=(()=>{
 if(!globalThis.CompactCity)return null;
 const T=THREE,V=T.Vector3,tau=2*Math.PI;
 const polar=(a,r,h)=>new V(Math.cos(a)*r,h,Math.sin(a)*r);
 const seen=new WeakSet();
 const shades=[0x284229,0x34532d,0x456531,0x5c7a38,0x6c883c];
 const clay=[0x995033,0x735237,0xad6441,0x463b36,0x374f51,0xb3aa90,0x345974,0x65756d];
 const names=['Hydrangea','Aspidistra','Camellia','Rush and sedge','Trailing jasmine','Garden maple'];
 const pick=(r,palette)=>palette[Math.floor(r()*palette.length)];
 // Keep the whole eastern kiosk, including its terrace, free of vegetation.
 function reserved(x,z,pad=0){
  return x>=301.1-pad&&x<=307.9+pad&&z>=282.35-pad&&z<=294.3+pad;
 }

 // A single folded leaf. A paler midrib divides two differently lit faces.
 // The terminal point and the petiole stay in the same place across levels.
 function blade(m,p,q,w,arch,roll,c,f,steps,veins=false){
  const dx=q.x-p.x,dz=q.z-p.z,n=w/Math.max(.001,Math.hypot(dx,dz));
  let k=m.vertex(p.x,p.y,p.z,c,.48*f,.5,veins?.056:0);
  for(let i=1;i<steps;i++){
   const t=i/steps,h=Math.sin(Math.PI*t),l=Math.pow(h,.68)*(1.05-.18*t);
   const x=p.x+t*dx,z=p.z+t*dz,y=p.y+(q.y-p.y)*t+arch*h;
   const u=n*dz*l,v=-n*dx*l,hue=f*(.74+.43*t);
   const s=veins?.055+.931*t:0;
   const a=m.vertex(x-u,y-roll*l,z-v,c,hue*.87,.5-.429*l,s);
   m.vertex(x,y+w*l*.27,z,c,hue*1.2,.5,s);
   m.vertex(x+u,y+roll*l,z+v,c,hue,.5+.429*l,s);
   if(i===1)m.indices.push(k,a+1,a,k,a+2,a+1);
   else{m.quad(k,k+1,a+1,a);m.quad(k+1,k+2,a+2,a+1);}
   k=a;
  }
  const tip=m.vertex(q.x,q.y,q.z,c,f*1.12,.5,veins?.986:0);
  m.indices.push(k,k+1,tip,k+1,k+2,tip);
 }
 function leaflet(m,p,a,length,width,rise,tint,light,level,steps=3){
  const q=p.clone().add(polar(a,length,rise)),roll=.44*width*Math.sin(a*2+p.y*15);
  if(level===0||steps===2)blade(m,p,q,width,.30*width,roll,tint,light,level?2:steps,true);
  else{
   const x=(p.x+q.x)/2,y=(p.y+q.y)/2+width*.48,z=(p.z+q.z)/2;
   const dx=width*Math.cos(a),dz=width*Math.sin(a);
   m.quad(m.vertex(p.x,p.y,p.z,tint,.48*light,.5,.056),m.vertex(x-dz,y-roll,z+dx,tint,.91*light,.081,.51),
    m.vertex(q.x,q.y,q.z,tint,1.17*light,.5,.986),m.vertex(x+dz,y+roll,z-dx,tint,light,.919,.51));
  }
 }
 // Flat four-sepal florets tile a dome rather than an opaque ball.
 function mophead(m,at,radius,seed,level){
  const rng=UrbanPlanting.random(seed),n=[41,26,14][level];
  const colours=[0x9f94c8,0xc3bbdc,0xa89dce,0xd5c9e0,0x7e85be,0x9fafd5];
  for(let i=0;i<n;i++){
   const y=.99-1.34*i/n,a=i*2.39996+.19*rng(),c=pick(rng,colours);
   const out=polar(a,Math.sqrt(1-y*y),y),right=polar(a+Math.PI*.5,1,0);
   const up=new V().crossVectors(right,out);
   const p=at.clone().addScaledVector(out,radius*(.86+.17*rng()));
   const r=radius*[.295,.394,.52][level],f=.84+.36*y;
   const pt=(t,d,h,s,b=c)=>m.vertex(
    p.x+r*(Math.cos(t)*d*right.x+Math.sin(t)*d*up.x+h*out.x),
    p.y+r*(Math.sin(t)*d*up.y+h*out.y),
    p.z+r*(Math.cos(t)*d*right.z+Math.sin(t)*d*up.z+h*out.z),b,s*f);
   if(level===2){
    m.quad(pt(a,1,.04,.7),pt(a+1.57,1,.13,1),pt(a+3.14,1,.28,1.2),pt(a+4.71,1,.04,.82));
    continue;
   }
   const k=pt(0,0,0,.68);
   if(!level)UrbanPlanting.stem(m,at,p,.0014,.0008,false);
   for(let j=0;j<4;j++){
    const t=a+j*tau/4;
    if(level)m.indices.push(k,pt(t-.68,1,.09,.81),pt(t+.68,1,.23,1.16));
    else{
     const curl=.14*Math.cos(2.97*i+j*4.12);
     const l=pt(t-.65,.63,.13,.83),u=pt(t-.24,.97,.14+curl,1.04);
     const v=pt(t+.28,.92,.19+curl,1.16),r=pt(t+.61,.72,.13,.92);
     m.indices.push(k,l,u,k,u,v,k,v,r);
    }
   }
   if(!level)m.indices.push(pt(0,.18,.12,1,0xe5d99d),pt(2.09,.18,.12,1,0xf7ebb1),pt(4.19,.18,.12,1,0xd5cdd8));
  }
 }
 function hydrangea(m,level){
  const {stem,random}=UrbanPlanting,rnd=random(7163),base=new V(0,-.015,0);
  for(let i=0;i<9;i++){
   const a=i*2.4,r=.09+.16*rnd(),h=.45+.38*rnd();
   const joint=polar(a,r*.55,h*.44),end=polar(a+.17,r,h);
   stem(m,base,joint,.012,.007,false);stem(m,joint,end,.007,.003,false);
   if(level!==2)leaflet(m,base.clone().lerp(joint,.45),a,.176,.072,-.04,0x36552c,.73,level,5);
   for(let j=0;j<6;j++){
    const foot=joint.clone().lerp(end,.05+.147*j);
    const b=a+(j%2?1:-1)*(.73+.79*rnd()),rise=.17*rnd()-.104,colour=pick(rnd,shades);
    if(level===2&&j%2)continue;
    leaflet(m,foot,b,.146+.012*j,.062+.027*level,rise,colour,.65+.081*j,level,6);
   }
   if(i%2===0)mophead(m,end,.111+.025*rnd(),1304+i,level);
  }
 }
 function rosette(m,narrow,level,rnd){
  const n=narrow?62:27;
  for(let i=0;i<n;i++){
   const a=i*2.4+.39*rnd(),p=polar(a,.03+.055*rnd(),-.014);
   const age=rnd(),c=narrow?pick(rnd,[0x38603d,0x67763a,0x889050,0x516b3d,0x82966b]):
    pick(rnd,[0x326043,0x204634,0x517442,0x375936,0x68834d]);
   const q=polar(a+.21*rnd(),.084+.304*age,.54-.66*age+.18*rnd());
   const roll=rnd()-.5;
   if(i%(1<<level))continue;
   const w=(narrow?.010:.051)*(1+level*.61);
   blade(m,p,q,w,.064+age*.212,roll*w*1.21,c,.8+.29*roll,[6,4,2][level]);
  }
 }
 // The garden trees carry whole photographed sprays of small leaves. A
 // single folded shoot springs from the twig at the bottom of the atlas.
 function spray(m,p,a,seed,level){
  const q=UrbanPlanting.random(seed),length=(.36+.225*q())*(1+.14*level);
  const angle=a+1.6*(q()-.5),dx=Math.cos(angle),dz=Math.sin(angle);
  const rise=(1.77*q()-.52)*length,roll=(q()-.5)*length*.84;
  const c=pick(q,[0x476135,0x61804d,0x65803e,0x354e2c]);
  const light=.72+.31*q()+.19*(p.y-2.25);
  function point(u,v){
   const t=length*(u-.465);
   return m.vertex(p.x+dx*length*v-dz*t,p.y+rise*v+roll*(u-.465)+.09*v*(1-v),
    p.z+dz*length*v+dx*t,c,light*(.61+.5*v),u,.002+.996*v);
  }
  if(level===2)m.quad(point(0,0),point(1,0),point(1,1),point(0,1));
  else{
   const l=point(0,0),r=point(1,0),t=point(1,1),b=point(0,1),u=point(.5,.5);
   m.indices.push(l,r,u,r,t,u,t,b,u,b,l,u);
  }
 }
 // A trained, slightly leaning trunk divides into unequal scaffold limbs.
 // Pin each short shoot to the side of a fork and shade the older inner leaves.
 function woody(m,tree,level){
  const {stem,random}=UrbanPlanting,rnd=random(tree?907:1518);
  const scale=tree?1:.248;
  // Keep the callus and the shoot attachment on the same crooked branch.
  function branch(p,q,a,r0,r1){
   const count=level===2?2:4,knots=[p];
   for(let i=1;i<=count;i++){
    const t=i/count,bend=Math.sin(Math.PI*t)*scale;
    const u=p.clone().lerp(q,t).add(polar(a+Math.PI/2,bend*.084,.058*bend*Math.sin(a*4)));
    const r=r0+t*(r1-r0);
    stem(m,knots[i-1],u,(r+(r0-r1)/count)*scale,r*scale,level===0);
    knots.push(u);
   }
   return t=>{
    const k=Math.min(count-1,Math.floor(t*count));
    return knots[k].clone().lerp(knots[k+1],t*count-k);
   };
  }
  let base=new V(0,-.018,0);
  const points=[];
  if(tree){
   // One connected fluted leader continues above the first fork.
   const n=level?8:13;
   for(let j=0;j<15;j++){
    const y=j*.224-.029;
    const p=new V(.078*Math.sin(y*2.85)+.055*y,y,.114*y-.086*Math.sin(y*3.47));
    const radius=.147-.019*y-.062*T.MathUtils.smoothstep(y,1.83,3.2);
    for(let i=0;i<n;i++){
     const a=tau*i/n,r=radius*(1+.078*Math.cos(5*a+y));
     const k=m.vertex(p.x+r*Math.cos(a),p.y,p.z-r*Math.sin(a),0x706150,
      (.81+.11*Math.sin(a*4+y)+.08*Math.cos(a*9-y*3))*(.57+.46*T.MathUtils.smoothstep(y,0,.83)));
     if(j){const t=i+1===n?k+1-n:k+1;m.quad(k-n,t-n,t,k);}
    }
    if(j>=6)points.push(p);
   }
  }else for(let j=1;j<=6;j++){
   const elbow=new V(.104*Math.sin(1.17*j),.432*j,.037*j+.039*Math.cos(j)).multiplyScalar(scale);
   stem(m,base,elbow,(.105-j*.011)*scale,(.096-j*.011)*scale,true);
   points.push(elbow);base=elbow;
  }
  for(let k=0;k<9;k++){
   const a=k*2.4,root=points[tree?k:2+k%4];
   const length=(1.16+.46*rnd())*scale*(tree?1.15-.071*k:1);
   const knee=root.clone().add(polar(a,length*.52,((tree?.53-.043*k:.31)+.26*rnd())*scale));
   const end=knee.clone().add(polar(a+.46,length*.43,((tree?.35-.032*k:.29)+.43*rnd())*scale));
   branch(root,knee,a,tree?.079-.005*k:.048,tree?.048:.033);
   const fork=branch(knee,end,a+.67,tree?.047:.032,.016);
   for(let j=0;j<7;j++){
    const f=.086+.145*j,b=a+(j%2?1:-1)*(.46+.91*rnd());
    const p=fork(f),q=p.clone().add(polar(b,length*(.18+.31*rnd()),(.25+.32*rnd())*scale));
    const c=pick(rnd,shades),light=.65+.32*f+.17*rnd();
    if(!tree&&level===2&&j%2)continue;
    stem(m,p,q,.013*scale,.005*scale,false);
    if(tree){
     for(let i=0;i<9;i++){
      if(level===1&&i%3===1||level===2&&i%3!==0)continue;
      const foot=p.clone().lerp(q,.13+.108*i);
      spray(m,foot,b+i*2.399,137846+k*137483+j*1183+i*71483,level);
     }
     continue;
    }
    const count=[13,9,5][level];
    for(let i=0;i<count;i++){
     const foot=p.clone().lerp(q,.19+.81*i/count);
     const heading=b+i*2.4+k*.39,rise=Math.sin(i*4.91+k)*.17;
     const w=.024,l=.102*(1+.23*Math.cos(i*6.72+j));
     const tint=(i+k+j)%5?c:shades[(i*3+k+j)%5];
     leaflet(m,foot,heading,l*(1+.095*level),w*(1+.34*level),rise*.34,tint,
      light*(.81+.41*i/count),i%4===0?level:Math.max(level,1));
    }
   }
  }
 }
 // Trained jasmine lifts from behind the wall, turns over its cap and
 // hangs into the light. Local +Z faces the public lane.
 function jasmine(m,level){
  const {random,stem}=UrbanPlanting,rnd=random(9118);
  for(let j=0;j<11;j++){
   const spread=(j-5)*.147,reach=.71+.13*rnd(),fall=.29+.59*rnd();
   let p=new V(0,-.014,0);
   for(let k=0;k<11;k++){
    const t=(k-4)/6;
    const q=k<4?new V(spread*(.17+.237*k),[.53,1.09,1.28,1.24][k],[.045,.084,.31,.603][k]):
     new V(spread+.081*Math.sin(t*5+j),1.15-t*fall,reach+.032*Math.sin(j+4*t));
    stem(m,p,q,k<3?.013:.005,k<3?.008:.004,false);
    if(k>=1)for(let s=0;s<5;s++){
     const b=rnd()*tau,c=pick(rnd,shades),rise=rnd()*.124-.076;
     if(s%(1<<level))continue;
     leaflet(m,p.clone().lerp(q,s*.2),b,.118,.036+.021*level,rise,c,1.06-.22*Math.abs(t),level);
    }
    p=q;
   }
  }
 }
 function prototype(species,level){
  const m=UrbanPlanting.builder();
  switch(species){
   case 0:hydrangea(m,level);break;
   case 1:case 3:rosette(m,species===3,level,UrbanPlanting.random(322));break;
   case 2:case 5:woody(m,species===5,level);break;
   case 4:jasmine(m,level);break;
  }
  const g=m.finish(names[species]);
  if(species===4){
   // Ease the low leaflets over the cap, leaving both hanging faces free.
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),d=Math.abs(p.getZ(i)-.41);
    p.setY(i,y+Math.max(0,1.164-y)*(1-T.MathUtils.smoothstep(d,.16,.245)));
   }
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  if(species===5){
   // Train the branches into the light. Their rear spread stays within
   // the garden lot. Lift the outer canopy above the fence and gate.
   const p=g.attributes.position,smooth=T.MathUtils.smoothstep;
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i)+1.03*smooth(y,1.22,3.37);
    p.setZ(i,z<0?z*.72:z);
    const x=p.getX(i),bend=smooth(y,1.39,2.84);
    p.setY(i,y+Math.max(0,2.91-y)*smooth(z,.45,1.62)+bend*.189*Math.sin(x*2.28-z*1.46));
   }
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  return g;
 }

 // Wheel-thrown profiles. The foot, drain saucer, raised lip, rolled rim,
 // hollow interior and inset soil all use the same measured radius.
 function vessel(m,x,y,z,r,h,colour,form,rnd){
  const n=r>.19?16:12,band=rnd()<.37?0xc1b594:colour;
  const foot=form===0?.62:form===1?.73:.56,belly=form===2?.97:.83;
  const profile=[[foot,0,.42],[foot+.137,.044,.60],[foot+.16,.12,.87],[foot+.116,.123,.76],[foot,.066,.29],[foot,.104,.56],
   [belly,.53,.95],[.914,.796,1],[.95,.82,.69],[.99,.86,1.08],[1,.962,1],
   [.966,1,1.09],[.872,1,.95],[.865,.888,.46]];
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+1)*tau/n;
   function vertex(t,d,l,k,c){
    return m.vertex(x+Math.cos(t)*r*d,y+l*h,z+Math.sin(t)*r*d,c,k*(.971+.041*rnd()));
   }
   for(let j=1;j<profile.length;j++){
    const [d0,l0,k0]=profile[j-1],[d1,l1,k1]=profile[j];
    const c=j===9?band:colour;
    m.quad(vertex(a,d0,l0,k0,c),vertex(a,d1,l1,k1,c),vertex(b,d1,l1,k1,c),vertex(b,d0,l0,k0,c));
   }
   const soil=0x443326;
   m.indices.push(vertex(0,0,.884,.57,soil),vertex(b,.865,.888,1,soil),vertex(a,.865,.888,.9,soil));
  }
  return y+h*.885;
 }

 function pebble(m,x,y,z,r,c,rnd){
  const top=m.vertex(x,y+r*(.39+.37*rnd()),z,c,1.02);
  for(let j=0;j<6;j++){
   const a=j*tau/6,d=r*(.76+.32*rnd());
   m.vertex(x+d*Math.cos(a),y-.001,z+d*.77*Math.sin(a),c,.55);
   m.indices.push(top,top+1+(j+1)%6,top+1+j);
  }
 }
 // Narrow hardwood plant labels, sunk into the soil at the pot rim.
 function marker(m,x,y,z,r,s){
  const p=new V(x+.37*r,y-.012,z+s*.48*r),q=p.clone().add(new V(.014,.173,-s*.03));
  UrbanPlanting.stem(m,p,q,.006,.006,true);
  const point=(u,h,d,c)=>m.vertex(q.x+u,q.y+h,q.z-s*(d+h*.083),c);
  const tag=(l,h,w,d,c)=>m.quad(point(-w,l,d,c),point(w,l,d,c),point(w,h,d,c),point(-w,h,d,c));
  tag(-.032,.019,.048,.003,0xddd2b2);
  tag(-.006,.002,.028,.004,0x58483b);
  tag(-.019,-.015,.021,.004,0x6b6452);
 }

 // A feathered contact ring and irregular patches of moss, in one shared
 // transparent batch. The road itself is always clear of these patches.
 function stain(m,x,y,z,rx,rz,c,alpha,rnd){
  const centre=m.vertex(x,y,z,c,1,alpha);
  for(let j=0;j<12;j++){
   const a=j*tau/12,f=rnd?.75+.35*rnd():1;
   m.vertex(x+Math.cos(a)*rx*f,y,z+Math.sin(a)*rz*f,c,1,0);
   m.indices.push(centre,centre+1+(j+1)%12,centre+1+j);
  }
 }
 function stainGeometry(m){
  const g=m.finish('Wet foot rings and moss'),c=g.attributes.color;
  const rgba=new Float32Array(c.count*4);
  for(let i=0;i<c.count;i++)rgba.set([c.getX(i),c.getY(i),c.getZ(i),g.attributes.uv.getX(i)],4*i);
  g.setAttribute('color',new T.BufferAttribute(rgba,4));return g;
 }
 // Reuse the city garden atlas. The original folded silhouettes remain
 // on screen during loading. Only broad foliage has a nonzero V coordinate.
 function dressLeaves(geometries,mat,depth,tree=false){
  UrbanPlanting.cutout(!tree).then(map=>{
   if(!map)return;
   for(const g of geometries){
    const {color:c,uv}=g.attributes;
    for(let i=0;i<c.count;i++)if(uv.getY(i)>0){
     if(tree)c.setXYZ(i,.22+2.16*c.getX(i),.38+2.34*c.getY(i),1.42+2*c.getZ(i));
     else c.setXYZ(i,.34+5*c.getX(i),.28+4.3*c.getY(i),.68+15*c.getZ(i));
    }
    c.needsUpdate=true;
   }
   for(const pass of [mat,depth]){
    pass.map=map;pass.alphaTest=.38;pass.needsUpdate=true;
   }
  });
 }
 function wallFoot(m,shade,h,x,rnd){
  const z=h.fenceZ-h.s*.137,y=h.y+.001;
  for(let i=0;i<8;i++){
   const dx=(rnd()-.5)*.71,dz=rnd()*.136;
   stain(shade,x+dx,y,z-h.s*dz,.104+.14*rnd(),.083,pick(rnd,[0x3d552b,0x596537,0x384426]),.72,rnd);
   pebble(m,x+dx,y,z-h.s*dz,.013+.032*rnd(),pick(rnd,[0x60654c,0x676153,0x837963,0x424b31]),rnd);
  }
  const p=new V(x,y,z);
  for(let j=0;j<13;j++){
   const a=tau*rnd(),q=p.clone().add(polar(a,.046+.081*rnd(),.016+rnd()*.078));
   blade(m,p,q,.008+.006*rnd(),.049,.005,pick(rnd,shades),1.36,3);
  }
 }

 // The four rows have distinct owners. A start number picks the largest
 // pot in each collection. Trailing numbers describe smaller companions.
 const groups=[
  ['20031','33','301|3','10332'],['103','23033','2','0031|1'],
  ['330','2013','01133','13'],['02','1','23310','01033|03']
 ];
 function build(lane,homes){
  if(seen.has(lane)||!homes.length)return;
  seen.add(lane);
  const roots=names.map(()=>[]),pots=[],poles=globalThis.LanternServices?.sites||[];
  const solid=makeWet(new T.MeshStandardMaterial({roughness:.81,envMapIntensity:.29,side:T.DoubleSide,vertexColors:true}),{wet:.84});
  solid.name='Lantern Lane · ceramic, fired clay, soil and river pebbles';
  const wet=solid.onBeforeCompile;
  solid.customProgramCacheKey=()=>'lantern-clay';
  solid.onBeforeCompile=function(sh,renderer){
   wet.call(this,sh,renderer);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float crazing=vnoise((vWP.xz+vWP.y*.29)*92.);
    float flows=vnoise(vWP.xz*43.+vWP.y*4.);
    diffuseColor.rgb*=.77+.21*crazing+.19*flows;
    roughnessFactor*=.91+.08*flows;`);
  };
  const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  shadow.name='Lantern Lane · damp soil contact';
  const growth=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,envMapIntensity:.36,side:T.DoubleSide});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  growth.name='Lantern Lane · rain garden';
  forestSurface(growth,'rose');forestSurface(depth,'rose');
  function obstacle(x,y,z,r,height){
   const o={x0:x-r,x1:x+r,z0:z-r,z1:z+r,y0:y,h:y+height,radius:r};
   STATIC.push(o);
  }
  for(const h of homes){
   const row=(h.i===3?2:0)+(h.s>0?1:0),kind=groups[row][h.n];
   const rnd=UrbanPlanting.random(5377+h.n*157+row*4271);
   const walls=UrbanPlanting.builder(),shade=UrbanPlanting.builder();
   const {x0,x1,s,gate,y}=h;
   // Start at the end with more spare wall. Keep natural gaps where a
   // carrier can stand, or a service pole interrupts a continuous group.
   let direction=gate-x0>x1-gate?1:-1;
   const start=direction>0?x0:x1;
   let along=.58+.93*rnd();
   function clear(x,r,inside=false){
    return (inside||s!==1||x+r<232.88||x-r>235.13)&&x>x0+r&&x<x1-r&&Math.abs(x-gate)>1.2+r&&
     !poles.some(([px,side])=>side===s&&Math.abs(px-x)<r+.37);
   }
   for(let j=0;j<kind.length;j++){
    if(kind[j]==='|'){direction=-direction;along=.57+.213*rnd();continue;}
    const species=Number(kind[j]),r=(species===3?.118:species===1?.153:.203)+rnd()*.061;
    const height=Math.max(.17,r*(1.28+.61*rnd())),form=Math.floor(rnd()*3);
    const tint=pick(rnd,clay);
    for(;along<x1-x0;along+=.093){
     const x=(direction>0?x0:x1)+direction*along;
     const offset=T.MathUtils.clamp(((h.fenceZ-lane.center(x))*s+2.12)*.5+(rnd()-.5)*.18,2.52,2.84);
     if(!clear(x,r))continue;
     const z=lane.center(x)+s*offset;
     if((h.fenceZ-z)*s<r+.146||offset-r<2.33)continue;
     if(pots.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+r+.043))continue;
     const soil=vessel(walls,x,y,z,r,height,tint,form,rnd);
     if(species===0&&j%2===0)marker(walls,x,soil,z,r,s);
     stain(shade,x,y+.002,z,r*1.255,r*1.19,0x0d100b,.91);
     for(let k=0;k<6;k++){
      const a=rnd()*tau,d=r*(.38+.29*rnd());
      pebble(walls,x+d*Math.cos(a),soil,z+d*Math.sin(a),.008+.015*rnd(),0x67533c,rnd);
     }
     const size=r/.229,colour=new T.Color(.83+.33*rnd(),.91+.17*rnd(),.78+.43*rnd());
     const plant=forestRoot(x,soil,z,rnd()*tau,size,size*(.78+.34*rnd()),size,colour);
     plant.spread=Math.min(offset-2.22,(h.fenceZ-z)*s-.157);
     roots[species].push(plant);
     obstacle(x,y,z,r,height);
     pots.push({x,z,r});
     along+=r*2+.055+rnd()*.167;
     break;
    }
   }
   for(let k=0;k<4;k++){
    const x=x0+.68+rnd()*(x1-x0-1.36);
    if(clear(x,.49)&&(h.fenceZ-lane.center(x))*s>2.75)wallFoot(walls,shade,h,x,rnd);
   }
   const yaw=s===-1?0:Math.PI;
   const depthBehind=Math.abs(h.front-h.fenceZ);
   if(depthBehind>1.03&&(h.n+row)%3!==1){
    let x=start+Math.sign(h.x-start)*(1.44+rnd()*.95);
    if(!clear(x,.96)||(h.fenceZ-lane.center(x))*s<2.96)x=h.x;
    if(clear(x,.96)){
     const z=h.fenceZ+s*.41;
     roots[4].push(forestRoot(x,y,z,yaw,.83+.28*rnd(),(h.height+.138-y)/1.15,1,new T.Color(.85+.32*rnd(),1,.92)));
    }
   }
   if(Number.isFinite(h.treeX)&&Number.isFinite(h.treeZ)){
    const x=h.treeX,z=h.treeZ;
    const room=(h.front-z)*s-.32;
    const width=Math.min(.98,(Math.min(x-x0,x1-x)-.19)/2.7);
    if(room>.46&&width>.35){
     const height=.86+.19*rnd();
     const angle=yaw+.33*Math.sin(x*1.79);
     roots[5].push(forestRoot(x,y,z,angle,width,height,Math.min(1.14,room/1.63),
      new T.Color(.79+.39*rnd(),.91+.17*rnd(),.78+.25*rnd())));
     obstacle(x,y,z,.111,1.47*height);
     stain(shade,x,y+.002,z,.38,.38,0x141809,.8,rnd);
     // Hydrangeas planted in the ground reach above selected walls.
     // Keep the roots behind the cap and out from under the tree collar.
     if((row+h.n)%3!==0)for(const sign of [-1,1]){
      const bx=x+sign*(1.13+.17*rnd()),bz=h.fenceZ+s*.88;
      if(!clear(bx,.77,true)||(h.front-bz)*s<1.04)continue;
      const size=1.41+.21*rnd(),rise=(h.height+.41-y)/.9;
      const bush=forestRoot(bx,y,bz,rnd()*tau,size,rise,size,
       new T.Color(1.05+.19*sign,.88+.11*rnd(),.92-.16*sign));
      bush.spread=.72;
      roots[0].push(bush);
     }
    }
   }
   if(walls.indices.length)addGeo(solid,walls.finish('Pots · '+h.x),true);
   if(shade.indices.length)addGeo(shadow,stainGeometry(shade),false);
  }
  const broad=[];
  for(const [k,points] of roots.entries())if(points.length){
   const parts=[0,1,2].map(level=>[{geo:prototype(k,level),mat:growth,depth}]);
   if(k===5){
    const tree=growth.clone(),shade=depth.clone();
    tree.name='Lantern Lane · garden canopy';
    forestSurface(tree,'rose');forestSurface(shade,'rose');
    for(const [part] of parts){part.mat=tree;part.depth=shade;}
    dressLeaves(parts.map(([p])=>p.geo),tree,shade,true);
   }else for(const [part] of parts)broad.push(part.geo);
   if(k<4){
    // The verge narrows on bends. Size the crown for its widest tier
    // before streaming, including the fence cap, stem sway and curb.
    let radius=0;
    for(const [{geo}] of parts){
     const p=geo.attributes.position;
     for(let j=0;j<p.count;j++)radius=Math.max(radius,Math.hypot(p.getX(j),p.getZ(j)));
    }
    for(const r of points){
     const f=Math.min(1,r.spread/(radius*new V().setFromMatrixScale(r.matrix).x));
     r.matrix.scale(new V(f,Math.sqrt(f),f));
    }
   }
   plantStand('understory',points,parts);
  }
  dressLeaves(broad,growth,depth);
 }

 // Park Street. Open drifts of California poppy and lupine, with sword
 // ferns and cream flower heads where the larger trees shelter the grass.
 function poppy(m,p,a,r,c,level){
  const up=polar(a,.54,.84),side=polar(a+Math.PI/2,1,0);
  const v=new V().crossVectors(up,side);
  function dot(t,d,h,f,tint=c){
   const pt=p.clone().addScaledVector(up,r*h)
    .addScaledVector(side,r*d*Math.cos(t)).addScaledVector(v,r*d*Math.sin(t));
   return m.vertex(pt.x,pt.y,pt.z,tint,f);
  }
  const base=dot(0,0,0,.55),heart=dot(0,0,.64,1.27,0xffd345);
  for(let j=0;j<4;j++){
   const t=a+j*1.571,h=.95+.18*Math.sin(t*4.5),d=j%2?1:.9;
   const l=dot(t-.91,d,h-.083,.93),u=dot(t+.91,d,h,1.12);
   if(level===2){m.indices.push(base,l,u);continue;}
   const tip=dot(t,d*1.13,h+.216,1.24);
   if(level===1)m.quad(base,l,tip,u);
   else{
    const lo=dot(t-.84,.61,.26,.79),hi=dot(t+.84,.59,.27,.88);
    m.indices.push(base,lo,hi,lo,l,tip,lo,tip,hi,tip,u,hi);
    m.indices.push(heart,dot(t-.61,.324,.44,1,0xb35c12),dot(t+.98,.38,.45,1.09,0xe39210));
   }
  }
 }
 function lupine(m,p,q,a,level){
  const rows=[9,6,4][level],flowers=[4,3,2][level];
  for(let i=0;i<rows;i++){
   const t=i/rows,base=p.clone().lerp(q,.66+.34*t);
   const colour=t>.73?0xb7b0e8:i%3?0x7269b9:0x9588da;
   for(let j=0;j<flowers;j++){
    const b=a+i*2.4+j*tau/flowers,w=(.029-.018*t)*(1+level*.33);
    const l=base.clone().add(polar(b-.56,w,.018));
    const u=base.clone().add(polar(b+.56,w,.021));
    const k=m.vertex(base.x,base.y,base.z,colour,.61);
    const x=m.vertex(l.x,l.y,l.z,colour,.97),z=m.vertex(u.x,u.y,u.z,colour,1.23);
    m.indices.push(k,x,z);
    if(!level){
     const top=base.clone().add(polar(b,w*.93,.038));
     m.indices.push(x,m.vertex(top.x,top.y,top.z,0xddd5ee,1.12),z);
    }
   }
  }
 }
 function fern(m,p,a,level){
  const {stem}=UrbanPlanting,n=[9,6,4][level];
  let b=p;
  for(let j=1;j<=n;j++){
   const t=j/n,bow=Math.sin(t*2.73),reach=.52*t;
   const q=p.clone().add(polar(a+.18*t,reach,.29*bow+.083*t));
   stem(m,b,q,.004,.002,false);
   for(const s of [-1,1])leaflet(m,q,a+s*(1.23-.34*t),.026+.102*bow,.019+level*.008,-.015,
    j%3?0x456b3d:0x5e7737,.51+.64*t,Math.max(1,level));
   b=q;
  }
 }
 function perennial(type,level){
  const {builder,random,stem}=UrbanPlanting;
  const m=builder(),rnd=random(5627+147*type);
  if(type===2)for(let j=0;j<9;j++){
   const a=j*2.4;
   if(level===2&&j%2)continue;
   fern(m,polar(a,.041,-.009),a,level);
  }
  const n=[13,8,5][type];
  for(let j=0;j<n;j++){
   const a=j*2.399+.62*rnd(),d=.08+.29*rnd(),p=polar(a,d,-.009);
   const h=(type===1?.51:.31)+.24*rnd(),end=p.clone().add(polar(a,.037+.084*rnd(),h));
   const scale=(.037+.023*rnd())*(1+.12*level);
   const c=pick(rnd,type===2?[0xe6e4d9,0xf8f1d8]:[0xfba624,0xff8a19,0xec6420,0xf6b124]);
   if(level===2&&j%2)continue;
   const elbow=p.clone().lerp(end,.54).add(polar(a+.67,.023,0));
   if(level!==0||type===1)stem(m,p,end,.004+.001*level,.003,false);
   else{stem(m,p,elbow,.004,.003,false);stem(m,elbow,end,.003,.002,false);}
   if(type===1)lupine(m,p,end,a,level);
   else if(type===0)poppy(m,end,a,scale,c,level);
   else{
    for(let i=0;i<(level?3:6);i++){
     const q=end.clone().add(polar(a+i*2.4,.039,.035+.018*Math.sin(i)));
     stem(m,end,q,.0018,.001,false);
     poppy(m,q,a+i,level?.029:.019,c,Math.min(2,level+1));
    }
   }
   if(level<2){
    if(level!==0||type===1)elbow.lerpVectors(p,end,.37);
    for(let i=0;i<(type===1?7:4);i++){
     leaflet(m,elbow,a+i*2.4,.103,.021,.038,i%2?0x477449:0x748f59,.84,1);
    }
   }
  }
  // Wind-combed low rosettes make a continuous base beneath the longer
  // flower stalks. Keep some wide leaves even beyond the middle tier.
  for(let i=0;i<[91,48,24][level];i++){
   const a=i*2.4,r=.043+.34*rnd(),p=polar(a,r,-.004);
   const w=.024+.022*rnd()+.009*level;
   const c=pick(rnd,type===2?[0x36552b,0x426433,0x2f5627]:[0x516e49,0x50663c,0x698451,0x7d925c]);
   const q=p.clone().add(polar(a+(rnd()-.5)*1.21,.101+.178*rnd(),.057+.157*rnd()));
   blade(m,p,q,w,.064+.068*rnd(),w*.46,c,.71+.27*rnd(),2);
  }
  // Dark basal tussocks and occasional straw tips hide the straight stem
  // bases. All three levels retain the same distribution of flower stems.
  for(let i=0;i<[99,41,14][level];i++){
   const a=tau*rnd(),p=polar(a,.41*rnd(),-.009);
   const c=type===2?0x3c5f31:pick(rnd,[0x728046,0x68773e,0x90a258,0x56683b,0xafa259]);
   const q=p.clone().add(polar(a+.54,.081+.119*rnd(),.067+.143*rnd()));
   blade(m,p,q,.008+.006*level,.103,.003,c,.87,level?2:3);
  }
  return m.finish(['California poppy','Lupine','Sword fern and yarrow'][type]);
 }
 const gardens=new WeakSet();
 function plantPark(b,trees,props){
  if(b.i!==4||b.j!==4||!b.park||gardens.has(b))return;
  gardens.add(b);
  const groups=[[],[],[]],planted=[],rnd=UrbanPlanting.random(518016);
  const local=trees.filter(([x,z])=>Math.abs(x-288)<24&&Math.abs(z-288)<24);
  const seats=props.filter(p=>p.type==='bench'&&Math.abs(p.x-288)<24&&Math.abs(p.z-288)<24);
  const roses=UrbanPlanting.beds([b],[],local);
  function place(dx,dz,kind){
   const x=288+dx,z=288+dz;
   if(!CoastalGround.onVerge(b,x,z,1)||reserved(x,z,1.2))return;
   if(Math.abs(dz)<1.55||seats.some(p=>Math.hypot(p.x-x,p.z-z)<2.37))return;
   if(roses.some(p=>Math.hypot(p.x-x,p.z-z)<1.42))return;
   if(planted.some(p=>Math.hypot(p.x-x,p.z-z)<.794))return;
   let distance=Infinity;
   for(const [a,c] of local)distance=Math.min(distance,Math.hypot(x-a,z-c));
   if(distance<1.04)return;
   const species=distance<3.19?2:kind;
   const scale=.96+.27*rnd(),f=rnd()-.5;
   const root=forestRoot(x,.17,z,tau*rnd(),scale,scale*(.89+.38*f),scale,
    new T.Color(1+.26*f,1+.15*f,.97-.17*f));
   groups[species].push(root);planted.push(root);
  }
  // Plant just outside the diagonal paths, with clear sight lines through
  // the central ring and from the two streets approaching the fountain.
  for(let arm=0;arm<4;arm++)for(const sign of [-1,1]){
   for(let k=0;k<18;k++){
    const u=10.13+.43*k+.46*rnd(),v=sign*(u-3.56-2.72*rnd());
    const x=arm<2?u*(arm===0?-1:1):v,z=arm<2?v:u*(arm===2?-1:1);
    if(rnd()>.13)place(x,z,(arm+Math.floor(k/7))%2);
   }
  }
  for(const sign of [-1,1])for(let k=0;k<19;k++){
   const u=-9+.98*k;
   place(-16.53+1.13*Math.cos(u*.63)+rnd(),u,sign===1?1:0);
   place(u,sign*(12.89+.61*Math.sin(u*.41)+1.33*rnd()),u>1?1:0);
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82,envMapIntensity:.27});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  mat.name='Park Street · meadow and tree shade';
  forestSurface(mat,'rose');forestSurface(depth,'rose');
  for(const [i,roots] of groups.entries())if(roots.length){
   const levels=[0,1,2].map(level=>[{geo:perennial(i,level),mat,depth}]);
   plantStand('understory',roots,levels);
  }
 }
 return {build,reserved,plantPark};
})();
