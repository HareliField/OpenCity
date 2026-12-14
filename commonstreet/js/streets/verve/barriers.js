/* Closed inspection only. Water-filled polyethylene barriers, installed and
 * pinned for the life of the closure. Installed masses are game estimates. */
globalThis.VerveBarriers=(()=>{
 const T=THREE,{bounds,curbs,materials}=VerveWorksPlan;
 // Leave 35 mm to the cut and 15 mm to the Studio signal cabinet plinth.
 const half=.105,setback=.14,end=.245,joint=.05;
 const W=bounds.x0-setback,E=bounds.x1+setback,N=bounds.z0-end,S=bounds.z1+end;
 const runs=[['west',W,N,W,S],['east',E,S,E,N],['north',E,N,W,N],['south',W,S,E,S]];
 // Inset at the waist, foot, top edge and neck of the water tank.
 const profile=[[-half,.019],[-.086,0],[.086,0],[half,.019],[half,.207],
  [.101,.236],[.061,.411],[.056,.446],[.056,.731],[.048,.754],[.034,.763],
  [-.034,.763],[-.048,.754],[-.056,.731],[-.056,.446],[-.061,.411],[-.101,.236],[-half,.207]];
 const path=profile.map(p=>new T.Vector2(...p));
 const caps=T.ShapeUtils.triangulateShape(path,[]);
 const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
 const circle=(x,z,r)=>Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)]);
 function stations(length,side){
  if(!side)return Array.from({length:11},(_,i)=>length*i/10);
  // A long module bridges each rounded corner. Keep the following pairs
  // of shoes on the flares either side of the tactile landing.
  const turns=[0,2.49+end-half,3.27+end-half,5.83+end-half];
  const start=turns.at(-1),span=length-2*start,n=Math.ceil(span/1.75);
  return [...turns,...Array.from({length:n-1},(_,i)=>start+span*(i+1)/n),
   ...turns.reverse().map(v=>length-v)];
 }
 function install(){
  const group=new T.Group(),positions=[],colors=[],uv=[],indices=[],parts=[],pins=[];
  const [red,white,shoe,amber,steel,cap]=[0xb83b30,0xd9d7c8,0x303633,0xffbc42,0x949995,0x535b58]
   .map(n=>new T.Color(n).convertSRGBToLinear());
  // The four swatches store roughness (G) and metalness (B). Each triangle
  // samples one texel, keeping the whole perimeter in one draw.
  const finishes=new T.DataTexture(new Uint8Array([
   0,Math.round(255*materials.polyethylene.roughness),0,255,
   0,Math.round(255*materials.gasket.roughness),0,255,
   0,Math.round(255*materials.steel.roughness),148,255,
   0,44,0,255
  ]),4,1,T.RGBAFormat);
  finishes.needsUpdate=true;
  function face(points,color){
   const k=positions.length/3;
   const swatch=color===amber?3:color===steel?2:color===shoe?1:0;
   for(const p of points){
    positions.push(...p);
    uv.push(32+swatch*64,128);
    // Road grime collects on the underside and along the molded foot.
    const shade=swatch===0?1-.21*Math.max(0,1-p[1]/.43):1;
    colors.push(Math.round(255*shade*color.r),Math.round(255*shade*color.g),Math.round(255*shade*color.b));
   }
   for(let i=2;i<points.length;i++)indices.push(k,k+i-1,k+i);
  }
  // CCW in the section plane faces towards the start of the extrusion.
  function solid(a,b,c,ends){
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    face([a[i],b[i],b[j],a[j]],c);
   }
   if(ends)for(const [i,j,k] of ends){
    face([a[i],a[j],a[k]],c);face([b[k],b[j],b[i]],c);
   }else{face(a,c);face(b.slice().reverse(),c);}
  }
  for(const [name,ax,az,bx,bz] of runs){
   const len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
   // Local l along the run, d out to the public side. All Y are world heights.
   const pt=(l,h,d)=>[ax+l*dx-d*dz,h,az+l*dz+d*dx];
   const level=dz?curbs[0].walkTop+.018:.018;
   const cuts=stations(len-2*half,!!dz).map(t=>t+half);
   function vertical(shape,low,high,color){
    const at=h=>shape.map(([l,d])=>pt(l,h,d));
    solid(at(low),at(high),color);
   }
   function record(id,a,b,pads,h,litres){
    const points=[pt(a,0,-half),pt(b,0,half)],[[x,,z],[X,,Z]]=points;
    const rect={x0:Math.min(x,X),x1:Math.max(x,X),z0:Math.min(z,Z),z1:Math.max(z,Z),
     y0:Math.min(...pads.flat().map(p=>p[1])),h};
    STATIC.push(rect);
    parts.push({id,rect,pads,emptyKg:Math.round(10*(b-a)),ballastLitres:litres,join:'end pin'});
   }
   function pad(center,radius,height){
    const sole=rect(center-radius,center+radius,-.074,.074).map(([l,d])=>{
     const [x,,z]=pt(l,0,d);return [x,builtStreetHeight(x,z),z];
    });
    solid(sole,sole.map(([x,,z])=>[x,height,z]),shoe);
    return sole;
   }
   // Square corner tanks take a coupling on two adjacent faces. The two
   // horizontal runs and their corners stand on the intersection table.
   const foot=pad(0,.074,.018);
   vertical(rect(-half,half,-half,half),.018,.914,red);
   vertical(rect(-half,half,-half,half),.914,.932,cap);
   record(name+'-turn',-half,half,[foot],.932,23);
   for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1]+joint,b=cuts[i]-joint,mid=(a+b)/2;
    const pads=[pad(a+.15,.059,level),pad(b-.15,.059,level)];
    const body=i%2?white:red;
    const section=l=>profile.map(([d,h])=>pt(l,h+level,d));
    solid(section(a),section(b),body,caps);
    // Raised fill neck and screw cap, amber lenses in dark bezels, molded
    // buttresses flanking the recessed side panel.
    vertical(circle(mid,0,.028),level+.763,level+.774,body);
    vertical(circle(mid,0,.035),level+.774,level+.79,cap);
    for(const s of [-1,1]){
     function trim(l,w,lo,hi,d,D,col){
      const band=t=>rect(lo,hi,l-w,l+w).map(([h,u])=>pt(u,level+h,t*s));
      solid(band(s<0?D:d),band(s<0?d:D),col);
     }
     for(const l of [a+.145,b-.145]){
      trim(l,.098,.568,.637,.056,.060,cap);
      trim(l,.089,.576,.629,.060,.064,amber);
     }
     for(const l of [a+.024,b-.024])trim(l,.014,.446,.731,.056,.064,body);
    }
    record(name+'-'+(i-1),cuts[i-1],cuts[i],pads,level+.79,Math.round((b-a)*56));
   }
   for(const l of cuts){
    const y=level+.46,d=-.017;
    // A flexible outer web closes the joint. Inside, the two molded eyes
    // meet at the worker-side pin. Their bores leave 1 mm radial clearance.
    vertical(rect(l-joint,l+joint,.036,.05),level+.038,level+.718,shoe);
    const hole=circle(l,d,.012);
    for(const s of [-1,1]){
     const left=s<0?-joint:-.022,right=s<0?.022:joint;
     const out=[[right,0],[right,.024],[0,.024],[left,.024],[left,0],[left,-.024],[0,-.024],[right,-.024]]
      .map(([u,v])=>[l+u,d+v]);
     const top=y+(s<0?.056:.114),bottom=top-.056;
     const eye=(ring,h)=>ring.map(([u,v])=>pt(u,h,v));
     const A=eye(out,bottom),B=eye(out,top),a=eye(hole,bottom),b=eye(hole,top);
     for(let k=0;k<8;k++){
      const j=(k+1)%8;
      face([A[k],B[k],B[j],A[j]],steel);face([a[j],b[j],b[k],a[k]],steel);
      face([A[k],A[j],a[j],a[k]],steel);face([B[j],B[k],b[k],b[j]],steel);
     }
    }
    vertical(circle(l,d,.011),y-.032,y+.114,cap);
    vertical(circle(l,d,.019),y+.114,y+.128,steel);
    pins.push(pt(l,y,d));
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
  g.setAttribute('uv',new T.Uint8BufferAttribute(uv,2,true));g.setIndex(indices);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,roughnessMap:finishes,
   metalness:1,metalnessMap:finishes});
  const row=new T.Mesh(g,makeWet(mat,{wet:.65}));
  row.castShadow=row.receiveShadow=true;
  row.name='Coupled worksite barriers';group.add(row);
  group.userData={count:parts.length,parts,pins};
  scene.add(group);return group;
 }
 return {install};
})();
