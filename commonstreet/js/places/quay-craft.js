/* South Shore Harbor study. Build at the actual mooring heading (+x east,
 * +z starboard). All measurements in metres. Batch parts by finish and reach
 * after laying out the named stations shared with the collision model. */
if(globalThis.QuayReview)globalThis.QuayCraft=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,up=new V(0,1,0);
 const chalk=0xe2ddcc,cream=0xf2ead8,rubber=0x20282a,brass=0xb89159,steel=0xc1c7c1,
  soot=0x344044,teak=0x896044,line=0xa79e7f,navy=0x203d4a;
 const sides=[-1,1];
 const surface=(roughness,metalness=0,more={})=>new T.MeshStandardMaterial({
  vertexColors:true,roughness,metalness,...more});
 // Each pane is a closed box. Draw only the entering face, including
 // when looking back from the wheelhouse, to avoid doubling the tint.
 const enamel=surface(.49,.07),alloy=surface(.35,.59),glazing=surface(.14,.14,{
  transparent:true,opacity:.34,envMapIntensity:.94,depthWrite:false});
 const fabrics=surface(.84),cladding=surface(.68,.03,{side:T.DoubleSide});
 // The body colour follows each part. Fine salt bloom stays in local space
 // while the hull rolls. Drying and wetness share the city's weather input.
 const rain={value:0},paint=surface(.43,.06);
 paint.name='Weathered topsides';
 paint.onBeforeCompile=shader=>{
  shader.uniforms.quayRain=rain;
  shader.vertexShader='varying vec4 boatPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nboatPoint=vec4(position,max(0.,-normal.x));');
  shader.fragmentShader='varying vec4 boatPoint;uniform float quayRain;\n'+shader.fragmentShader.replace(
   '#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float grain=boatPoint.x+boatPoint.z;
    float runs=.5+.5*sin(grain*34.+sin(grain*61.)*2.+boatPoint.y*.9);
    float salt=pow(runs,4.)*(.21+.48*boatPoint.w);
    float band=boatPoint.y+.34+.011*sin(grain*8.)+.006*runs;
    float damp=1.-smoothstep(.016,.095+quayRain*.044,band);
    float scuff=1.-smoothstep(.01,.12,abs(band-.15));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.24,.19),salt*(.085+.16*scuff));
    diffuseColor.rgb*=1.-.33*damp;
    roughnessFactor=clamp(.47+.21*salt-.18*damp-.10*quayRain,.19,.86);`);
 };
 class Batch{
  constructor(root,name){this.root=root;this.name=name;this.parts=new Map();}
  add(col,g,mat=enamel){
   let group=this.parts.get(mat);
   if(!group)this.parts.set(mat,group=[]);
   const n=g.attributes.position.count,colors=new Float32Array(3*n),c=lin(col);
   for(let i=0;i<n;i++)c.toArray(colors,3*i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));
   group.push(g);
  }
  box(c,x,y,z,w,h,d,m,angle=0){
   const g=new T.BoxGeometry(w,h,d);
   if(angle)g.rotateZ(angle);
   this.add(c,g.translate(x,y,z),m);
  }
  beam(c,a,b,r,m,n=8,end=r){
   const v=new V(...b).sub(new V(...a)),l=v.length();
   const g=new T.CylinderGeometry(end,r,l,n);
   g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize())));
   this.add(c,g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),m);
  }
  join(c,path,r,m,n=7){
   for(let i=1;i<path.length;i++)this.beam(c,path[i-1],path[i],r,m,n);
  }
  // A strip has one vertex at each edge of every section. Use a separate
  // strip for a hard chine or seam and a continuous strip for the fair topsides.
  strip(c,a,b,m,reverse=false){
   const p=[],indices=[],g=new T.BufferGeometry();
   for(let i=0;i<a.length;i++){
    p.push(...a[i],...b[i]);
    if(i){const j=i*2;indices.push(j-2,j,j-1,j,j+1,j-1);}
   }
   if(reverse)indices.reverse();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setIndex(indices);g.computeVertexNormals();this.add(c,g,m);
  }
  finish(){
   for(const [m,geos] of this.parts){
    const g=mergeGeos(geos,['position','normal','color']);
    const mesh=new T.Mesh(g,m);
    mesh.name=this.name;mesh.receiveShadow=true;mesh.castShadow=m!==glazing;
    this.root.add(mesh);
    for(const part of geos)part.dispose();
   }
   this.parts.clear();
  }
 }
 function fittings(root){
  const detail=new T.Group();detail.name='Close fittings';root.add(detail);
  return {base:new Batch(root,root.name),fine:new Batch(detail,detail.name),detail};
 }
 function cleat(b,x,y,z){
  b.box(soot,x,y+.012,z,.28,.024,.094,alloy);
  for(const s of sides)b.beam(steel,[x+s*.062,y+.022,z],[x+s*.087,y+.094,z],.025,alloy);
  b.beam(steel,[x-.185,y+.094,z],[x+.185,y+.094,z],.024,alloy);
  for(const s of sides)b.beam(soot,[x+s*.112,y+.022,z],[x+s*.112,y+.033,z],.012,alloy,6);
 }
 // A turn around the horns and a closed chock over the outer edge. The
 // running part leaves the eye outboard, even when the warp is slack.
 function lead(batch,post,along,across,reach){
  const {x,y,z}=post,eye=new V(x+along*.211,y+.095,z+across*reach);
  const turns=[[74,47],[-74,47],[-107,33],[-121,0],[-107,-33],[-74,-47],
   [74,-47],[107,-33],[121,0],[107,33],[74,47]].map(([u,v])=>[x+along*u*.001,y+.047,z+across*v*.001]);
  turns.push(eye.toArray());
  batch.join(line,turns,.016);
  batch.box(soot,eye.x,y+.013,eye.z-across*.072,.135,.026,.196,alloy);
  batch.beam(steel,[eye.x,y+.021,eye.z],[eye.x,y+.056,eye.z],.027,alloy);
  batch.add(steel,new T.TorusGeometry(.044,.012,6,14)
   .rotateY(Math.atan2(along,across*.54)).translate(...eye.toArray()),alloy);
  return eye;
 }
 // Raised cap, narrow sheer strake, soft radius at the chine, skeg down
 // the centre. Deck, rail feet, hull collision and boarding use these stations.
 function hull(a){
  const {b,base,fine,stations:s,at}=a,L=b.length;
  const edge=(side,width,level)=>s.map(r=>[r.x,typeof level==='function'?level(r):level,side*width*r.w]);
  // Interpolate across the actual strip between adjacent stations so the
  // fender seats against the drawn hull through its full compression range.
  const lower=.947,upper=.996,boot=-.247,sheer=r=>r.y-.117;
  a.topsideWidth=(x,y)=>{
   const i=s.findIndex(r=>r.x>x),left=s[i-1],right=s[i];
   const width=r=>r.w*T.MathUtils.lerp(lower,upper,(y-boot)/(sheer(r)-boot));
   return T.MathUtils.lerp(width(left),width(right),(x-left.x)/(right.x-left.x));
  };
  for(const side of sides){
   const ring=(k,y)=>edge(side,k,y);
   const shell=(c,w,y,v,t,m=paint)=>base.strip(c,ring(w,y),ring(v,t),m,side<0);
   shell(0x4a3833,.015,-1.11,.56,-.83);
   shell(0x8a4035,.56,-.83,.88,-.52);
   shell(0x85453a,.88,-.52,.94,-.292);
   shell(chalk,.94,-.292,lower,boot);
   shell(b.color,lower,boot,upper,sheer);
   shell(cream,upper,sheer,1,r=>r.y-.061);
   shell(rubber,1,r=>r.y-.061,1,r=>r.y+.01,enamel);
   shell(chalk,1,r=>r.y+.01,.93,r=>r.y+.01,enamel);
   shell(0xbeb5a0,.93,r=>r.y+.01,0,r=>r.y+.01,enamel);
   const bumper=s.map(r=>[r.x,r.y-.027,side*r.w]);
   base.join(rubber,bumper,.044,enamel,8);
   fine.join(0x7d8985,bumper.map(([x,y,z])=>[x,y+.025,z+side*.036]),.008,alloy,5);
   // A pair of open gates abaft the house gives access from the finger.
   const rails=b.type==='sail'?[[-.461,-.35,-.25],[-.12,.01,.15,.285,.395,.46]]:
    [[-.475,-.367,-.26],[-.115,-.006,.12,.255,.353,.431,.477]];
   for(const span of rails){
    const h=b.type==='sail'?.57:.65;
    const feet=span.map(u=>{const r=at(u);return [r.x,r.y+.01,side*(r.w-.066)];});
    for(const [x,y,z] of feet){
     base.beam(steel,[x,y,z],[x,y+h,z],.018,alloy);
     fine.beam(soot,[x,y,z],[x,y+.03,z],.047,alloy);
    }
    for(const f of [.48,1])base.join(f===1?steel:soot,feet.map(([x,y,z])=>[x,y+h*f,z]),f===1?.019:.009,alloy);
   }
   // Swaged wire returns meet the bow pulpit and the stern rail.
   for(const u of [rails[0][0],rails[1].at(-1)]){
    const r=at(u);
    if(u<0&&b.type!=='launch'){
     const h=b.type==='sail'?.58:.66;
     base.join(steel,[[r.x,r.y+h,side*(r.w-.066)],[r.x,r.y+h,side*.42],[r.x,r.y+.01,side*.42]],.02,alloy);
    }else if(side>0)base.beam(steel,[r.x,r.y+(b.type==='sail'?.58:.66),-r.w+.066],
     [r.x,r.y+(b.type==='sail'?.58:.66),r.w-.066],.02,alloy);
   }
   for(const u of [-.327,.281]){
    const r=at(u);cleat(base,r.x,r.y+.01,side*(r.w-.12));
   }
   const boarding=at(-.186);
   fine.box(teak,boarding.x,boarding.y+.03,side*(boarding.w-.13),.69,.04,.23);
   for(let i=-2;i<=2;i++)fine.box(rubber,boarding.x+i*.12,boarding.y+.052,side*(boarding.w-.13),.025,.004,.19);
  }
  for(const [r,front] of [[s[0],false],[s.at(-1),true]]){
   const end=[[.015,-1.11],[.56,-.83],[.88,-.52],[.94,-.292],[lower,boot],[upper,sheer(r)],[1,r.y-.061],[1,r.y+.01]];
   for(let i=1;i<end.length;i++){
    const line=k=>sides.map(sign=>[r.x,end[k][1],sign*end[k][0]*r.w]);
    base.strip([0,0x4a3833,0x8a4035,0x85453a,chalk,b.color,cream,rubber][i],line(i-1),line(i),paint,front);
   }
   base.beam(rubber,[r.x,r.y-.027,-r.w],[r.x,r.y-.027,r.w],.044);
  }
  base.box(0x433735,0,-1.11,0,L,.06,.066);
  const stern=s[0];
  if(b.type!=='launch'){
   const x=stern.x;
   for(const side of sides){
    base.join(steel,[[x+.33,stern.y+.013,.37*side],[x-.16,stern.y+.013,.37*side],[x-.16,-.45,.37*side]],.024,alloy);
    fine.beam(steel,[x,-.13,.37*side],[x-.16,-.13,.37*side],.023,alloy);
   }
   for(let j=0;j<4;j++)base.box(teak,x-.16,stern.y-.14-j*.22,0,.135,.035,.76);
  }
 }
 function helm(a,x,y,z){
  const {base,fine}=a;
  base.box(navy,x,y+.39,z,.43,.78,.87);
  base.box(soot,x-.036,y+.843,z,.53,.133,.9,enamel,-.14);
  const centre=[x-.387,y+.866,z];
  fine.beam(steel,[x-.18,y+.82,z],centre,.048,alloy);
  let ring=fine,hub=centre;
  if(a.pilot){
   const wheel=new T.Group();
   wheel.name='Launch wheel';wheel.position.set(...centre);a.root.add(wheel);
   a.pilot.wheel=wheel;ring=new Batch(wheel,wheel.name);hub=[0,0,0];
  }
  ring.add(rubber,new T.TorusGeometry(.19,.016,7,24).rotateY(pi/2).translate(...hub));
  for(let i=0;i<6;i++){
   const u=i*pi/3;
   ring.beam(steel,hub,[hub[0],hub[1]+.186*Math.cos(u),hub[2]+.186*Math.sin(u)],.009,alloy);
  }
  if(a.pilot)ring.finish();
  for(const dz of [-.25,.23]){
   fine.box(rubber,x-.024,y+1.012,z+dz,.096,.22,.33,enamel,-.17);
   fine.box(0x405d62,x-.075,y+1.012,z+dz,.01,.178,.279,enamel,-.17);
   for(let k=0;k<4;k++)fine.box(0xc5ba91,x-.097,y+.926,z+dz-.09+k*.06,.012,.012,.024);
  }
  fine.beam(steel,[x-.21,y+.89,z+.362],[x-.31,y+1.048,z+.362],.013,alloy);
  fine.beam(rubber,[x-.31,y+1.048,z+.362],[x-.31,y+1.088,z+.362],.031);
  const level=a.pilot?.seat.y??y+.713;
  base.beam(steel,[x-1,y,z],[x-1,level-.093,z],.059,alloy);
  base.box(0x43433e,x-1,level-.058,z,.51,.116,.56);
  base.box(0x43433e,x-1.248,level+.222,z,.094,.49,.56,enamel,.126);
 }
 function wheelhouse(a){
  const {b,base,fine,cabin}=a,{start,end,w,floor,roof}=cabin;
  const mid=(start+end)/2,len=end-start,sill=floor+.95,head=roof-.127;
  const rake=-.284,angle=Math.atan2(rake,head-sill),height=Math.hypot(head-sill,rake);
  // Actual openings, frame depth and a walk-through after bulkhead.
  base.box(0xa7967c,mid,floor,0,len,.054,2*w);
  base.box(chalk,end-.055,(floor+sill)/2,0,.11,sill-floor,2*w);
  base.box(0x969083,mid+rake*.5,roof-.063,0,len+.104+rake,.126,2*w+.065);
  base.box(soot,mid+rake*.5+.032,roof-.015,0,len+.47+rake,.031,2*w+.294);
  base.box(b.color,mid+rake*.5+.032,roof+.057,0,len+.51+rake,.114,2*w+.32);
  base.box(cream,mid+rake*.5+.032,roof+.121,0,len+.438+rake,.038,2*w+.26);
  for(const side of sides){
   const wall=side*(w-.045);
   base.box(chalk,mid,(floor+sill)/2,wall,len,sill-floor,.09);
   // Inclined side cheeks return the split front panes into the last mullion.
   const wallEnd=end+rake-.05,wallRun=wallEnd-start;
   base.strip(chalk,[[wallEnd,sill,wall],[end-.038,sill,wall]],
    [[wallEnd,head,wall],[end+rake-.038,head,wall]],cladding,side<0);
   const intervals=b.type==='work'?2:3;
   for(let i=0;i<intervals;i++){
    const x=start+(i+.5)*wallRun/intervals,width=wallRun/intervals-.103;
    base.box(0x66868b,x,(sill+head)/2,wall,width,head-sill,.017,glazing);
    for(const sign of sides){
     base.box(chalk,x+sign*(width*.5+.025),(sill+head)/2,wall,.052,head-sill,.096);
     fine.box(rubber,x+sign*(width*.5-.013),(sill+head)/2,wall,.029,head-sill,.061);
     base.box(soot,x,sign===1?head-.018:sill+.018,wall,width,.038,.074);
    }
   }
   // Coamed aft doorway stays open.
   const leaf=w-.356,offset=side*(w+.356)/2;
   base.box(chalk,start+.044,(sill+floor)/2,offset,.088,sill-floor,leaf);
   base.box(0x769197,start+.037,(sill+head)/2,offset,.018,head-sill,leaf-.086,glazing);
   for(const sign of sides){
    base.box(cream,start+.045,(sill+head)/2,offset+sign*(leaf-.052)/2,.09,head-sill,.054);
    base.box(rubber,start+.036,(sill+head)/2,offset+sign*(leaf-.13)/2,.068,head-sill,.033);
    base.box(soot,start+.036,sign>0?head-.02:sill+.02,offset,.071,.04,leaf-.114);
   }
   fine.box(rubber,start-.005,floor+.07,side*.356,.028,.134,.032);
   const railZ=side*(w+.069);
   fine.join(steel,[[start+.36,floor+.71,side*w],[start+.36,floor+.71,railZ],
    [end-.28,floor+.71,railZ],[end-.28,floor+.71,side*w]],.023,alloy);
   // Framed windscreen, canted forward to keep spray clear.
   const glassX=end-.044+rake*.5,cy=(sill+head)/2;
   base.box(0x638790,glassX,cy,side*w*.49,.016,height,w-.077,glazing,-angle);
   for(const z of [0,side*(w-.046)]){
    if(side<0&&z===0)continue;
    base.box(chalk,glassX,cy,z,.103,height+.034,.087,enamel,-angle);
    fine.box(soot,glassX+.05,cy,z,.023,height,.058,enamel,-angle);
   }
   for(const t of [0,1])base.box(rubber,end-.04+rake*t,sill+(head-sill)*t,side*w*.5,.089,.05,w-.052);
   const z=side*w*.52;
   fine.beam(soot,[end+rake-.022,head+.036,z],[end+rake+.094,head+.036,z],.039);
   fine.beam(rubber,[end+rake+.094,head+.036,z],[end-.036,sill+.29,z+.172],.015);
   fine.beam(rubber,[end+.001,sill+.068,z+.24],[end+rake+.062,head-.107,z+.059],.023);
   // Hood corner running light, unlit at berth.
   base.box(soot,mid+.47,roof+.2,side*(w-.02),.24,.13,.145);
   base.box(side<0?0x992c24:0x18604e,mid+.51,roof+.21,side*(w+.042),.14,.082,.055);
  }
  helm(a,end-.34,floor+.028,.32);
  base.box(teak,start-.022,floor+.045,0,.24,.086,.708);
  const post=start+.47;
  base.beam(steel,[post,roof+.135,0],[post,roof+1.18,0],.057,alloy,10,.036);
  base.beam(steel,[post-.018,roof+.824,-.64],[post-.018,roof+.824,.64],.028,alloy);
  base.beam(chalk,[post,roof+1.18,0],[post,roof+1.33,0],.074);
  for(const sign of sides){
   base.beam(soot,[post,roof+.816,.56*sign],[post,roof+1.8,.59*sign],.012,alloy);
   fine.beam(steel,[post,roof+.19,sign*.39],[post,roof+.73,0],.016,alloy);
  }
  base.beam(steel,[mid+.27,roof+.14,0],[mid+.27,roof+.29,0],.081,alloy);
  base.beam(chalk,[mid+.27,roof+.29,0],[mid+.27,roof+.484,0],.358,enamel,18,.32);
  base.beam(navy,[mid+.27,roof+.346,0],[mid+.27,roof+.385,0],.351,enamel,18,.344);
  // Gasketed engine-room access in the working well.
  const hatch=a.at(-.317),y=hatch.y+.026;
  base.box(soot,hatch.x,y,0,1.56,.084,1.26);
  base.box(0xb6ac91,hatch.x,y+.066,0,1.505,.069,1.192);
  for(const s of sides){
   fine.box(steel,hatch.x+s*.59,y+.108,0,.068,.022,.232,alloy);
   fine.box(soot,hatch.x+s*.59,y+.118,0,.033,.013,.159,alloy);
  }
  for(const side of sides){
   const post=a.at(.313),z=side*.28;
   base.box(soot,post.x,post.y+.04,z,.39,.083,.34);
   base.beam(steel,[post.x,post.y+.07,z],[post.x,post.y+.33,z],.118,alloy);
   base.beam(soot,[post.x,post.y+.23,z],[post.x,post.y+.318,z],.158);
  }
 }
 function sloop(a){
  const {base,fine,cabin,at}=a,{start,end,w,floor,roof}=cabin;
  const mid=(start+end)*.5,half=(end-start)*.5,mast=.57,truck=7.59,boom=2.21,gooseneck=mast-.073;
  // Tapered coachroof with a cap, companionway washboards and hatch slides.
  const stations=[[-1,.84,.95],[-.85,1,1],[.52,.96,.97],[.95,.7,.78],[1,.61,.71]];
  const loft=(k,y)=>stations.map(([u,h,l])=>[mid+u*half,floor+(roof-floor)*y*l,k*w*h]);
  for(const side of sides){
   base.strip(chalk,loft(side,0),loft(.81*side,.965),cladding,side<0);
   base.strip(cream,loft(.81*side,.965),loft(0,1.08),cladding,side<0);
   const hardware=loft(.65*side,1.14).slice(0,4);
   base.join(teak,hardware,.028);
   for(const [x,y,z] of hardware)fine.beam(teak,[x,y-.091,z],[x,y,z],.024);
   for(const u of [-.62,-.15,.31]){
    const x=mid+u*half,z=side*(.86-.028*(u+.6))*w;
    base.box(rubber,x,floor+.328,z,.564,.192,.036);
    base.box(0x406067,x,floor+.328,z+side*.018,.508,.144,.015);
    fine.box(steel,x,floor+.431,z-.026*side,.596,.022,.041,alloy);
   }
   // Pair of low cockpit seats, coamings, footwell grating and sheet winches.
   const seat=start-.951,sz=side*.668;
   base.box(chalk,seat,floor+.128,sz,1.86,.269,.411);
   base.box(chalk,seat,floor+.269,sz+side*.226,1.94,.56,.091);
   for(let i=-2;i<=2;i++)base.box(teak,seat,floor+.277,sz+i*.078,1.85,.026,.072);
   const winch=[seat+.527,floor+.558,sz+side*.226];
   base.beam(soot,winch,[winch[0],winch[1]+.157,winch[2]],.117,alloy,12,.074);
   base.beam(steel,[winch[0],winch[1]+.15,winch[2]],[winch[0],winch[1]+.19,winch[2]],.121,alloy,12);
   fine.box(steel,start+.31,roof+.057,.333*side,.744,.039,.04,alloy);
  }
  for(const endIndex of [0,4]){
   const cut=k=>[loft(-k,0)[endIndex],loft(k,0)[endIndex]];
   base.strip(chalk,cut(1),[loft(-.81,.965)[endIndex],loft(.81,.965)[endIndex]],cladding,endIndex===4);
   base.strip(chalk,[loft(-.81,.965)[endIndex],loft(.81,.965)[endIndex]],
    [loft(0,1.08)[endIndex],loft(0,1.08)[endIndex]],cladding,endIndex===4);
  }
  for(let i=-4;i<=4;i++)fine.box(teak,start-1,floor+.018,i*.097,1.88,.03,.086);
  base.box(teak,start-.026,floor+.244,0,.074,.505,.676);
  for(let i=0;i<4;i++)fine.box(0xa87951,start-.071,floor+.075+.115*i,0,.027,.109,.58);
  base.box(soot,start+.293,roof+.032,0,.682,.077,.626);
  base.box(0x648187,start+.293,roof+.081,0,.602,.03,.554);
  base.beam(steel,[start-1.57,floor,0],[start-1.57,floor+.74,0],.071,alloy);
  const wheel=[start-1.57,floor+.651,0];
  base.add(steel,new T.TorusGeometry(.382,.018,6,32).rotateY(pi/2).translate(...wheel),alloy);
  for(let i=0;i<8;i++)fine.beam(steel,wheel,[wheel[0],wheel[1]+.38*Math.sin(i*pi/4),.38*Math.cos(i*pi/4)],.008,alloy);
  // Standing rigging runs between metal tangs and chainplates. Both ends
  // remain local to the same hull regardless of draw distance.
  base.box(soot,mast,roof+.054,0,.36,.078,.343,alloy);
  base.beam(steel,[mast,roof+.056,0],[mast,truck,0],.086,alloy,12,.044);
  base.beam(rubber,[mast,truck,0],[mast,truck+.083,0],.069);
  base.beam(steel,[mast,truck+.08,0],[mast,truck+.46,0],.011,alloy);
  base.beam(soot,[mast,boom-.113,0],[mast,boom+.112,0],.098,alloy);
  base.beam(steel,[gooseneck,boom,0],[-3.46,boom,0],.067,alloy,10,.052);
  base.beam(soot,[mast,roof+.27,0],[-.83,boom,0],.027,alloy);
  for(const side of sides){
   const anchor=at(.038),z=side*(anchor.w-.034);
   const plate=[anchor.x,anchor.y+.098,z],spreader=[mast,4.27,side*.823];
   base.box(steel,anchor.x,anchor.y,z,.164,.25,.077,alloy);
   base.beam(steel,[mast,4.27,0],spreader,.032,alloy);
   base.join(steel,[plate,spreader,[mast,truck-.14,0]],.009,alloy,5);
   base.beam(soot,plate,[mast,4.27,0],.009,alloy,5);
   fine.beam(steel,plate,[plate[0]+.016,plate[1]+.28,plate[2]-side*.041],.024,alloy);
   fine.beam(line,[mast,roof+.072,.07*side],[mast,truck-.064,.048*side],.009,fabrics,5);
   const tail=at(side<0?-.461:.46);
   base.box(steel,tail.x,tail.y+.051,0,.19,.136,.19,alloy);
   base.beam(soot,[mast,truck,0],[tail.x,tail.y+.104,0],.013,alloy,6);
  }
  base.beam(steel,[mast,truck-.12,0],[-3.46,boom,0],.008,alloy,5);
  // Furled canvas flattens at the five gaskets. Distinct lapped folds,
  // not an inflated straight cylinder or an open sail at the berth.
  const folds=Array.from({length:12},()=>[]);
  for(let i=0;i<=50;i++){
   const u=i/50,x=-3.39+3.813*u;
   const radius=.089+.055*u+.032*Math.sin(i*pi/10)**2;
   for(let k=0;k<12;k++){
    const angle=k*pi/6,r=radius*(1+.068*Math.cos(i*.63+k*2));
    folds[k].push([x,boom+.05+radius+r*Math.cos(angle),r*Math.sin(angle)*1.03]);
   }
   if(i%10===5)fine.add(navy,new T.TorusGeometry(radius*1.08,.018,5,12).rotateY(pi/2).translate(x,boom+.05+radius,0),fabrics);
  }
  for(let i=0;i<12;i++)base.strip(i%3?cream:0xccc3ab,folds[i],folds[(i+1)%12],cladding,true);
 }
 function launch(a){
  const {base,b}=a;
  if(globalThis.CompactCity)a.pilot={seat:new V(-.458,.87,0),deck:.442};
  base.box(chalk,.912,.832,0,.691,.832,1.315);
  base.box(soot,.936,1.253,0,.746,.084,1.463);
  base.box(0x66868b,1.174,1.502,0,.024,.48,1.361,glazing,.37);
  for(const s of sides){
   base.beam(steel,[1.269,1.28,.683*s],[1.082,1.735,.683*s],.021,alloy);
   // The visiting crew steps through the starboard opening. Move that
   // bench aft of the gap, keeping the transverse aisle clear.
   const x=a.pilot&&s>0?-2.96:-1.62;
   base.box(chalk,x,.612,s*.772,1.359,.341,.413);
   base.box(teak,x,.814,s*.772,1.372,.066,.425);
  }
  base.beam(steel,[1.082,1.735,-.683],[1.082,1.735,.683],.021,alloy);
  helm(a,.542,.453,0);
  base.box(soot,-b.length*.5-.16,.172,0,.421,1.267,.261);
  base.box(rubber,-b.length*.5-.176,.707,0,.592,.638,.556);
  base.box(b.color,-b.length*.5-.183,.795,0,.601,.071,.564);
 }
 function vessel(b){
  const root=new T.Group();root.name='South Shore · '+b.type;
  const stations=[],a={b,root,...fittings(root),stations};
  // Deck is flush through the working zone. The bow flares above station .19.
  a.at=u=>{
   const bow=Math.max(0,(u-.15)/.35),stern=Math.max(0,(-u-.09)/.41);
   const taper=b.type==='sail'?.397:.218;
   return {x:u*b.length,y:.432+.272*bow**2+.034*stern**3,
    w:b.beam*.5*(1-.978*bow**1.79-taper*stern**2.64)};
  };
  for(let i=-12;i<=12;i++)stations.push(a.at(i/24));
  hull(a);
  if(b.type==='launch')launch(a);
  else{
   const sail=b.type==='sail';
   a.cabin={start:b.length*(sail?-.12:-.084),end:b.length*.18,w:b.beam*(sail?.296:.324),
    floor:.438,roof:sail?1.02:b.type==='work'?2.414:2.59};
   if(sail)sloop(a);else wheelhouse(a);
  }
  a.base.finish();a.fine.finish();
  return a;
 }
 return {vessel,Batch,alloy,fabrics,cleat,lead,rain};
})();
