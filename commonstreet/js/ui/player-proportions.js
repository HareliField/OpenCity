/* Studio fit, in metres. Keep the original skin, seams and motion samples.
 * Shape the rest surface before applying muscle displacement. The recorded
 * clothing uses root coordinates, so apply its ease in the moving chest frame. */
globalThis.PlayerProportions=(()=>{
 const {Vector3:V,Matrix4:M}=THREE;
 const {abs,sin,cos,sign,PI,max,min}=Math;
 function fade(a,b,x){
  const t=min(1,max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
 }
 const band=(a,b,c,d,v)=>fade(a,b,v)*fade(d,c,v);
 function bodyOffset(x,y,z,out){
  const u=abs(x),side=sign(x);
  const waist=band(.97,1.125,1.225,1.37,y)*fade(.215,.165,u);
  const neck=band(1.49,1.545,1.57,1.625,y)*fade(.111,.068,u)*fade(.072,.035,z);
  const shoulder=band(1.19,1.385,1.445,1.54,y)*fade(.085,.236,u);
  const cap=band(1.32,1.42,1.49,1.55,y)*fade(.081,.195,u);
  // Follow the arm centreline. Remove bulk at the wrist without
  // reducing hand size. Keep the inside of each elbow flexible.
  const along=.457*(u-.192)+.889*(1.431-y);
  const across=.889*(u-.192)-.457*(1.431-y);
  const arm=band(.055,.143,.245,.325,along)*fade(.175,.234,u);
  const fore=band(.985,1.047,1.124,1.23,y)*fade(.224,.308,u);
  const fx=.332+(1.158-y)*.505,fz=-.044+(1.158-y)*.265;
  // The scan's right cap and elbow are marginally fuller. Match the
  // cross-sections perpendicular to the limb, preserving joint centres.
  const right=x<0?1:0;
  const trim=(.021+.008*right)*arm*across;
  const hand=band(.908,.954,.988,1.074,y)*fade(.30,.385,u);
  const wx=.441+(.942-y)*.51,wz=.013+(.942-y)*.265;
  out.set(side*(.015*waist*fade(.045,.155,u)+(.006-.0015*right)*shoulder+.003*cap+
    .004*arm-.889*trim-(.075+.013*right)*fore*(u-fx)-.145*neck*u-.09*hand*(u-wx)),
    .006*cap-.457*trim,
    .05*waist*z-.085*neck*(z+.024)-(.021*shoulder+.009*arm)*(z+.043)-
    (.075+.009*right)*fore*(z-fz)-.095*hand*(z-wz));
  return out;
 }
 function profile(body){
  const g=body.geometry,{position:p,normal:n}=g.attributes;
  const position=p.clone(),normal=n.clone(),v=new V(),d=new V(),unit=new V();
  const adjusted=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(y<.905||y>1.625)continue;
   bodyOffset(x,y,z,v);
   if(v.lengthSq()<1e-16)continue;
   adjusted.push(i,v.x,v.y,v.z);
   // Transport the normals through the shape change with finite differences.
   unit.fromBufferAttribute(n,i);
   const dx=bodyOffset(x+.0001,y,z,d).sub(v).dot(unit)*1e4;
   const dy=bodyOffset(x,y+.0001,z,d).sub(v).dot(unit)*1e4;
   const dz=bodyOffset(x,y,z+.0001,d).sub(v).dot(unit)*1e4;
   unit.sub(d.set(dx,dy,dz)).normalize().toArray(normal.array,i*3);
  }
  const delta=new Float32Array(adjusted);
  let before;
  function apply(){
   before={position:g.attributes.position,normal:g.attributes.normal};
   const a=position.array;
   a.set(before.position.array);
   for(let k=0;k<delta.length;k+=4){
    const i=3*delta[k];a[i]+=delta[k+1];a[i+1]+=delta[k+2];a[i+2]+=delta[k+3];
   }
   position.needsUpdate=true;
   g.setAttribute('position',position).setAttribute('normal',normal);
  }
  function restore(){
   if(!before)return;
   g.setAttribute('position',before.position).setAttribute('normal',before.normal);
   before=null;
  }
  return {apply,restore};
 }
 // Shape the last rows of the jersey in the moving humerus frame. The
 // scan is wider front to back than across the arm. Carry the twist of
 // the sewn panel into the new opening instead of fixing it in space.
 function sleeveFit(body){
  const rim=new Float32Array(40),a=new Float32Array(40),b=new Float32Array(40);
  const arms=[[],[]];
  let covered;
  function indices(){
   const g=body.geometry;
   if(covered===g.index)return;
   covered=g.index;
   arms[0].length=arms[1].length=0;
   const p=g.attributes.position;
   for(const i of new Set(covered.array)){
    const x=p.getX(i),y=p.getY(i);
    if(abs(x)>.17&&y>1.14&&y<1.32)arms[x>0?0:1].push(i);
   }
  }
  const sh=new V(),axis=new V(),out=new V(),front=new V(),v=new V(),goal=new V();
  const basis=new M();
  return function(p,base,side,sk,inverse){
   const index=side>0?36:55;
   const bone=sk.bones[index];
   sh.setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inverse);
   axis.setFromMatrixPosition(sk.bones[index+1].matrixWorld).applyMatrix4(inverse).sub(sh).normalize();
   basis.multiplyMatrices(inverse,bone.matrixWorld).multiply(sk.boneInverses[index]);
   out.set(side*.889,.457,0).transformDirection(basis).projectOnPlane(axis).normalize();
   front.crossVectors(axis,out).multiplyScalar(side);
   const edge=base+8*40;
   v.fromBufferAttribute(p,edge+25).sub(goal.fromBufferAttribute(p,edge+5));
   const twist=Math.atan2(v.dot(front),v.dot(out));
   // Ease the inside of the sleeve locally where skin folds during
   // elevation. Measure the current arm, including asymmetric edits.
   indices();rim.fill(0);
   for(let k=0;k<40;k++){
    const angle=(k-25)*PI/20+twist;
    a[k]=cos(angle);b[k]=sin(angle);
   }
   for(const id of arms[side>0?0:1]){
    body.boneTransform(id,v).applyMatrix4(body.matrixWorld).applyMatrix4(inverse).sub(sh);
    const d=v.dot(axis);
    if(d<.098||d>.22)continue;
    const dx=v.dot(out)-.003,dz=v.dot(front)+.016;
    const influence=band(.098,.14,.198,.22,d);
    for(let k=0;k<40;k++){
     const extension=(dx*a[k]+dz*b[k]-.051-.009*b[k]*b[k])*influence;
     if(extension>rim[k])rim[k]=min(.031,extension);
    }
   }
   for(let r=2;r<9;r++){
    const f=fade(1.5,6,r);
    const d=[0,0,.056,.084,.111,.134,.155,.174,.191][r];
    for(let k=0;k<40;k++){
     const h=a[k],z=b[k],i=base+r*40+k;
     const ease=(.25*rim[(k+39)%40]+.50*rim[k]+.25*rim[(k+1)%40])*fade(3,6,r);
     const roll=r===7 ? -.0009 : 0;
     goal.copy(sh).addScaledVector(axis,d-.005*h)
      .addScaledVector(out,.003+h*(.058-.004*fade(5,8,r)+roll+ease))
      .addScaledVector(front,-.016+z*(.067-.004*fade(5,8,r)+roll+ease));
     v.fromBufferAttribute(p,i).lerp(goal,f);
     p.setXYZ(i,v.x,v.y,v.z);
    }
   }
  };
 }
 function pattern({name,cut,mesh,count},body){
  const coat=name==='Field',collar=name==='Collar',rows=coat?24:9;
  const start=collar?count:count-2*rows*40;
  const delta=new Float32Array(count*3),jersey=name==='Crew'?new Float32Array(count*3):null;
  for(let i=0;i<count;i++){
   const x=cut.getX(i),y=cut.getY(i),z=cut.getZ(i),u=abs(x);
   const edge=fade(.03,.17,u),side=sign(x);
   const waist=band(.975,1.173,1.195,1.34,y);
   const hem=fade(1.14,.985,y);
   const cap=band(1.212,1.386,1.467,1.548,y)*fade(.09,.224,u);
   const neck=fade(1.46,1.54,y)*fade(.18,.086,u);
   const row=i>=start?Math.floor((i-start)/40)%rows:-1;
   let width=(coat ? .027 : .016)*waist*edge-.010*hem*edge;
   let lift=cap*.010;
   if(row<0){
    // Keep the fronts of the open overshirt parallel as the side seams
    // become straighter. Ease the rounded lapel into a lower neckline.
    width+=.007*cap-.065*u*neck;
    if(coat)width+=.011*waist*(1-edge)*fade(-.005,.077,z);
    lift-=.004*neck;
   }else{
    const t=coat?row:row*1.14;
    width=(.008*cap+.003*fade(1,5,t))*fade(13,6,t);
   }
   delta[3*i]=side*width;
   delta[3*i+1]=lift;
   delta[3*i+2]=.017*hem*fade(.01,-.11,z)+.005*waist*fade(.018,.12,z);
   if(jersey){
    // The exposed knit has its own pattern. The lining still needs to
    // meet the open coat edges throughout the recorded movement.
    const top=band(1.31,1.405,1.496,1.545,y)*fade(.078,.165,u);
    const bottom=fade(1.16,.916,y);
    const along=band(.97,1.057,1.118,1.234,y);
    const wave=(.0026*sin(y*64+31*x+8*z)+.0021*cos(95*y-27*x+14*z))*along;
    const sleeve=row>=0;
    const flank=band(1.06,1.15,1.23,1.32,y);
    jersey[i*3]=side*(sleeve ? -.005*cap : edge*(.010*waist-.015*hem+.003*along+.001*flank)+
       -.001*top-.151*u*neck+wave*edge);
    jersey[i*3+1]=-.003*top+(.008*fade(.015,-.079,z)-.003)*neck+.039*bottom;
    // Let the knit fall off the chest and gather slightly above the hip.
    const chest=fade(.01,.105,z)*band(1.13,1.267,1.41,1.484,y);
    const fold=sin(77*y+18*u+sin(42*x))*band(.93,1.03,1.088,1.165,y);
    const crease=band(1.124,1.219,1.27,1.402,y)*fade(.05,.131,u)*
      sin(y*116-u*75+sin(42*y)+x*12);
    const ripple=band(.928,1.002,1.135,1.23,y)*
      (sin(y*121-61*x+1.5*sin(32*x+11*y))+cos(87*y+53*x+17*z));
    jersey[i*3+2]=sleeve?0:(-.009*fade(.015,.12,z)+.004*fade(-.015,-.12,z))*band(.96,1.14,1.406,1.50,y)
      +.006*bottom+wave*sign(z)+(.0035*fold+.006*crease+.0034*ripple)*sign(z)
      +chest*(.012*band(1.29,1.34,1.37,1.414,y)*band(.008,.057,.112,.155,u)-.005)
      +.011*bottom*fade(.01,-.13,z);
   }
  }
  const mid=new V(),axis=new V(),offset=new V(),v=new V();
  const adjustSleeve=jersey?sleeveFit(body):null;
  const smooth=new Float32Array(count*3);
  // Round short kinks in the capture along the sleeve grain. Preserve
  // the shared armhole and the three rows forming the actual cuff band.
  function relax(p,base){
   const a=p.array;
   for(let pass=0;pass<2;pass++){
    smooth.set(a);
    for(let row=1;row<rows-(coat?3:1);row++){
     const weight=coat ? .19+.11*band(7,11,16,20,row) : .16;
     const start=3*(base+40*row);
     for(let k=start;k<start+120;k++)a[k]+=weight*(smooth[k-120]+smooth[k+120]-2*smooth[k]);
    }
   }
  }
  function apply(frame,jacket,sk,inverse){
   if(!mesh.visible)return;
   const g=mesh.geometry,p=g.attributes.position;
   const knit=jersey&&!jacket;
   for(let i=0;i<count;i++){
    v.fromArray(knit?jersey:delta,3*i).applyMatrix3(frame);
    p.setXYZ(i,p.getX(i)+v.x,p.getY(i)+v.y,p.getZ(i)+v.z);
   }
   if(!collar)for(let side=0;side<2;side++){
    const base=start+side*40*rows;
    relax(p,base);
    function center(row,target){
     target.setScalar(0);
     for(let k=0;k<40;k++)target.add(v.fromBufferAttribute(p,base+row*40+k));
     return target.multiplyScalar(1/40);
    }
    for(let row=0;row<rows;row++){
     center(row,mid);
     center(min(rows-1,row+1),axis).sub(center(max(0,row-1),offset)).normalize();
     const u=coat?row:row*1.14;
     const bicep=band(.4,4,8,12.5,u),cuff=fade(16,22,u);
     const scale=knit ? 1-.124*fade(0,4,row)
      : 1-(coat ? .018 : .034)*bicep-.085*band(9,13,16,21,u)-.17*cuff;
     for(let k=0;k<40;k++){
      const i=base+row*40+k,theta=PI*k/20;
      v.fromBufferAttribute(p,i).sub(mid);
      offset.copy(v).addScaledVector(axis,-v.dot(axis));
      const fold=coat?band(6,11,19,21,u)*(.0023*sin(2.21*u+1.85*cos(theta)+side)+
       .0019*cos(1.59*u+3*theta))+.0017*bicep*sin(5*theta+.47*u):0;
      v.addScaledVector(offset,scale-1+fold/max(.035,offset.length())).add(mid);
      if(knit)v.addScaledVector(axis,-.024*fade(3,8,row));
      p.setXYZ(i,v.x,v.y,v.z);
     }
    }
    if(knit)adjustSleeve(p,base,side===0?1:-1,sk,inverse);
   }
   p.needsUpdate=true;g.computeVertexNormals();
  }
  return apply;
 }
 function fit(lab){
  const body=lab.root.getObjectByName('Body'),surface=profile(body);
  const pieces=lab.actionLayers.map(layer=>pattern(layer,body));
  // Keep the grain fixed to the original cut as the sleeves turn and
  // flex. Blend it out below a pixel, including at full-body scale.
  const field=lab.root.getObjectByName('Field');
  field.traverse(o=>{
   if(!o.isMesh||!o.material.map)return;
   o.material.color.setRGB(.60,.75,.68);
  });
  lab.root.getObjectByName('Collar binding').material.color.copy(field.material.color);
  const tee=lab.root.getObjectByName('Crew');
  tee.material.color.setRGB(.65,.625,.57);
  // A thin stitched sleeve hem, with soft shading at the underarm.
  // The original wide dark bands visually inflated the end of each tube.
  const tint=tee.geometry.attributes.color;
  for(let i=1326;i<tint.count;i++){
   const row=Math.floor((i-1326)%360/40),k=(i-1326)%40;
   const top=cos((k-25)*PI/20);
   const shade=(row===8 ? .86 : row===7 ? .935 : 1)*
    (1-.195*fade(.15,-.96,top)*fade(8,3,row));
   tint.setXYZ(i,shade,shade,shade);
  }
  tint.needsUpdate=true;
  lab.root.getObjectByName('Jersey ribbing').material.color.copy(tee.material.color);
  // Place the twin-needle finish in pattern space. The sleeve atlas
  // wraps across the armhole, so store hem distance as its own channel.
  const knitCut=lab.actionLayers.find(l=>l.name==='Crew').cut;
  const hem=new Float32Array(knitCut.count),armhole=new Float32Array(knitCut.count);
  // The jersey has two 40-edge welded armholes. Use the cut's compact
  // row order and keep stitching continuous over the texture seam.
  let index=0;
  for(let row=0;row<=30;row++)for(let x=0;x<48;x++){
   const u=abs(x%24-12);
   if(row>14&&row<24&&u<5)continue;
   armhole[index++]=-min(3,max(u-5,14-row,row-24,0))*22;
  }
  const sleeveStart=index;
  for(let i=sleeveStart;i<armhole.length;i++)armhole[i]=18*(1+Math.floor((i-sleeveStart)%360/40));
  for(let i=0;i<hem.length;i++){
   const r=i<1326 ? Math.min(4,Math.floor(i/48)) : 8-Math.floor((i-1326)%360/40);
   hem[i]=r*(i<1326?24:17);
  }
  tee.geometry.setAttribute('armhole',new THREE.BufferAttribute(armhole,1));
  tee.geometry.setAttribute('panel',knitCut);
  tee.geometry.setAttribute('hemMM',new THREE.BufferAttribute(hem,1));
  const trim=lab.root.getObjectByName('Jersey ribbing');
  trim.geometry.setAttribute('panel',trim.geometry.attributes.position);
  trim.geometry.setAttribute('armhole',new THREE.BufferAttribute(new Float32Array(trim.geometry.attributes.position.count).fill(-50),1));
  trim.geometry.setAttribute('hemMM',new THREE.BufferAttribute(new Float32Array(trim.geometry.attributes.position.count).fill(60),1));
  tee.material.onBeforeCompile=shader=>{
   shader.vertexShader=`attribute vec3 panel;
    attribute float hemMM;
    attribute float armhole;
    varying float vArmhole;
    varying vec3 vPanel;
    varying float vHem;
   `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vPanel=panel;
    vHem=hemMM;
    vArmhole=armhole;`);
   shader.fragmentShader=`varying vec3 vPanel;
    varying float vArmhole;
    varying float vHem;
   `+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float aa=max(.48,fwidth(vHem));
    float stitch=min(abs(vHem-12.),abs(vHem-15.));
    float band=1.-smoothstep(12.,17.,vHem);
    float seam=(1.-smoothstep(.15,.62+aa,stitch))*min(1.,1.25/aa);
    vec3 yarn=vPanel*620.;
    float fleck=fract(sin(dot(floor(yarn),vec3(61.1,8.24,35.7)))*21634.52)-.5;
    float weave=1.-smoothstep(.9,2.9,length(fwidth(yarn)));
    float armAA=max(.55,fwidth(vArmhole));
    float seamShadow=1.-smoothstep(.6,1.5+armAA,abs(vArmhole));
    float seamLip=1.-smoothstep(.6,1.5+armAA,abs(vArmhole+3.));
    vec3 coarse=vPanel*vec3(191.,387.,230.);
    float heather=fract(sin(dot(floor(coarse),vec3(53.2,17.61,95.41)))*17351.38)-.5;
    float finish=1.-.078*band-.26*seam+.23*fleck*weave;
    finish+=.145*heather*(1.-smoothstep(.7,2.25,length(fwidth(coarse))));
    finish+=min(1.,2./armAA)*(.113*seamLip-.245*seamShadow);
    diffuseColor.rgb*=finish;
   `);
  };
  tee.material.customProgramCacheKey=()=>'studio-jersey';
  const shell=lab.actionLayers.find(l=>l.name==='Field');
  field.geometry.setAttribute('panel',shell.cut);
  const seams=lab.root.getObjectByName('Field seams').geometry;
  seams.setAttribute('panel',seams.attributes.position);
  field.material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 panel; varying vec3 vPanel;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n vPanel=panel;');
   shader.fragmentShader='varying vec3 vPanel;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 thread=vPanel*435.;
    float tooth=fract(sin(dot(floor(thread),vec3(75.13,39.27,21.71)))*12563.31)-.5;
    float twill=sin(3.14159*(thread.x+thread.z+1.36*thread.y));
    float seen=1.-smoothstep(.58,1.85,length(fwidth(thread)));
    diffuseColor.rgb*=(1.+seen*(.225*tooth+.056*twill));
   `);
  };
  field.material.customProgramCacheKey=()=>'studio-field-weave';
  const local=new M(),inverse=new M(),frame=new THREE.Matrix3();
  function apply(){
   surface.apply();
   const sk=body.skeleton;
   inverse.multiplyMatrices(sk.bones[0].matrixWorld,sk.boneInverses[0]).invert();
   local.multiplyMatrices(inverse,sk.bones[4].matrixWorld).multiply(sk.boneInverses[4]);
   frame.setFromMatrix4(local);
   for(const update of pieces)update(frame,field.visible,sk,inverse);
  }
  let scan;
  function cover(flags){
   // The crew and coat have different openings. Retain the full scan
   // inside the neckline and end coverage beneath the opaque yoke.
   const g=body.geometry,p=g.attributes.position;
   if(!scan&&g.index.count===720000)scan=g.index.array;
   if(!scan||!flags.shirt)return;
   const active=1|(flags.jacket?2:0)|(flags.pants?4:0)|(flags.socks?8:0)|(flags.shoes?16:0);
   const ids=[];
   for(const [bits,start,count] of body.userData.zones){
    if(bits&active){
     if(!(bits&3))continue;
     for(let k=start;k<start+count;k+=3){
      const i=scan[k],j=scan[k+1],l=scan[k+2];
      const y=(p.getY(i)+p.getY(j)+p.getY(l))/3;
      const x=abs(p.getX(i)+p.getX(j)+p.getX(l))/3;
      if(y>1.48&&x<(flags.jacket ? .099 : .086))ids.push(i,j,l);
     }
    }else for(let k=start;k<start+count;k+=3){
     const i=scan[k],j=scan[k+1],l=scan[k+2];
     if(!flags.jacket){
      // End covered arm triangles just inside the new sleeve rather
      // than beneath its shoulder. Preserve overlap at the open hem.
      const u=abs(p.getX(i)+p.getX(j)+p.getX(l))/3;
      const y=(p.getY(i)+p.getY(j)+p.getY(l))/3;
      if(u>.184&&y>1.233&&y<1.395&&.457*(u-.192)+.889*(1.431-y)<.164)continue;
     }
     ids.push(i,j,l);
    }
   }
   g.setIndex(ids);
  }
  return {apply,cover,restore:surface.restore};
 }
 return {fit};
})();
