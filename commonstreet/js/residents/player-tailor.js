/* Finishing the Coastal Player cut in patterns.py. Coordinates are stitch
 * rows and columns of the original panels, before the armholes are removed.
 * No frame cache or second fabric simulation. */
globalThis.PlayerTailor=(()=>{
 const active=new WeakMap();
 const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const grid=(start,width)=>(x,y)=>start+width*y+x%width;
 function torso(width){
  const rows=[];
  let id=0;
  for(let y=0;y<=30;y++)rows.push(seq(0,width-1).map(x=>
   y>14&&y<24&&((x>7&&x<17)||(x>31&&x<41))?-1:id++));
  return (x,y)=>rows[y][x%width];
 }
 // The cut is triangulated from lower left to upper right, also on
 // mirrored panels. Never blend the fourth corner across a fold.
 function pin(index,x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const a=index(i,j),b=u>v?index(i+1,j):v?index(i,j+1):a;
  const c=u*v?index(i+1,j+1):a;
  return [a,b,c,1-Math.max(u,v),Math.abs(u-v),Math.min(u,v)];
 }
 function sample(src,[a,b,c,l,m,n],axis){
  return l*src[3*a+axis]+m*src[3*b+axis]+n*src[3*c+axis];
 }
 // Accumulate the folded surface normals in place on each solved frame.
 const sqrt=Math.sqrt;
 function normals(g){
  const a=g.attributes;
  if(!a.normal)g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(a.position.array.length),3).setUsage(THREE.DynamicDrawUsage));
  const index=g.index.array,p=a.position.array,out=a.normal.array;
  out.fill(0);
  for(let i=0;i<index.length;i+=3){
   const u=3*index[i],v=3*index[i+1],w=3*index[i+2];
   const x=p[v]-p[u],y=p[v+1]-p[u+1],z=p[v+2]-p[u+2];
   const a=p[w]-p[u],b=p[w+1]-p[u+1],c=p[w+2]-p[u+2];
   const nx=y*c-z*b,ny=z*a-x*c,nz=x*b-y*a;
   out[u]+=nx;out[v]+=nx;out[w]+=nx;
   out[u+1]+=ny;out[v+1]+=ny;out[w+1]+=ny;
   out[u+2]+=nz;out[v+2]+=nz;out[w+2]+=nz;
  }
  for(let j=0;j<out.length;j+=3){
   const x=out[j],y=out[j+1],z=out[j+2],size=1/(sqrt(x*x+y*y+z*z)||1);
   out[j]=x*size;out[j+1]=y*size;out[j+2]=z*size;
  }
  a.normal.needsUpdate=true;
 }
 // Cache-resolved surfaces carry a single placement bone. Leather uses
 // the foot binding and follows any live toe pivot below.
 function batch(owner,name,material=owner.material){
  const rgb=[],uv=[],tri=[],joints=[],weights=[],anchors=[];
  const src=owner.geometry.attributes;
  function add(at,mm,tone,tex){
   const [a,b,c,l,m,n]=at;
   const id=anchors.length/7;
   anchors.push(3*a,3*b,3*c,l,m,n,mm*.001);
   rgb.push(tone,tone,tone);
   if(tex)uv.push(...tex);
   else for(let i=0;i<2;i++){
    const arr=src.uv.array;
    uv.push(l*arr[2*a+i]+m*arr[2*b+i]+n*arr[2*c+i]);
   }
   for(let k=0;k<4;k++){
    joints.push(src.skinIndex.array[4*a+k]);
    weights.push(src.skinWeight.array[4*a+k]);
   }
   return id;
  }
  function patch(cols,rows,point,flip=false,mirror=false){
   let last;
   for(const row of rows){
    const line=cols.map(col=>point(col,row));
    if(last)for(let i=1;i<line.length;i++){
     const a=last[i-1],b=last[i],c=line[i],d=line[i-1];
     if(mirror)tri.push(a,d,b,b,d,c);
     else if(flip)tri.push(a,c,b,a,d,c);
     else tri.push(a,b,c,a,c,d);
    }
    last=line;
   }
  }
  function attach(){
   const g=new THREE.BufferGeometry();
   const p=new THREE.BufferAttribute(new Float32Array(rgb.length),3);
   p.setUsage(THREE.DynamicDrawUsage);
   g.setAttribute('position',p);
   g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
   g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
   g.setIndex(tri);
   const mesh=new THREE.SkinnedMesh(g,material);
   mesh.name=name;
   mesh.bind(owner.skeleton,owner.bindMatrix);
   mesh.frustumCulled=false;
   mesh.receiveShadow=owner.receiveShadow;
   owner.add(mesh);
   const points=new Float32Array(anchors);
   function update(force=false){
    mesh.visible=owner.visible;
    if(!force&&!mesh.visible)return;
    const a=src.position.array,b=src.normal.array,out=p.array;
    for(let i=0,j=0;i<points.length;i+=7){
     const x=points[i],y=points[i+1],z=points[i+2],l=points[i+3],m=points[i+4],n=points[i+5],d=points[i+6];
     for(let k=0;k<3;k++){
      const u=x+k,v=y+k,w=z+k;
      out[j++]=l*a[u]+m*a[v]+n*a[w]+d*(l*b[u]+m*b[v]+n*b[w]);
     }
    }
    p.needsUpdate=true;
    normals(g);
   }
   return {mesh,update,dispose(){
    owner.remove(mesh);
    g.dispose();
    if(material!==owner.material)material.dispose();
   }};
  }
  return {patch,add,attach};
 }

 function jacket(field){
  const cloth=batch(field,'Field seams'),front=torso(49),buttons=[];
  const {add,patch}=cloth;
  // Use clean twill from the same atlas for the folded faces. The old
  // raster has the metal and the shadows baked into its chest panels.
  for(const side of [1,-1]){
   const at=(x,y)=>pin(front,side>0?x:48-x,y);
   const band=[[0,.15,.36],[.025,1.7,.64],[.11,2.5,1.26],[.18,2,.73],
    [.27,2.35,.94],[1,2.35,.92],[1.13,1.85,.67],[1.21,2.3,1.26],[1.32,.32,.41]];
   patch(band,[0,.048,...seq(1,26),26.93,27],([x,d,t],y)=>{
    // The sleeve atlas has an existing run of alternating thread at .412.
    const u=.412+(x-.18)*.066;
    return add(at(x,y),(y===0||y===27) ? .15 : d,t,[u,.023+y*.015]);
   },false,side<0);
   // Four paired snaps follow the heights of the fastenings on the photo.
   for(const y of [4.86,9.24,13.72,18.55])buttons.push([at(.604,y),2.3,7.4]);

   const pocket=[[1.61,.22,.38],[1.74,2.1,1.18],[1.86,1.65,.7],[2,2,.94],
    [3,2.6,1],[4,2.95,1],[5,2.85,1],[6,2.2,1],[6.45,1.8,.68],[6.65,2,1.18],[6.8,.2,.48]];
   patch(pocket,[[12.9,.08,.41],[13,.74,1.15],[13.14,.65,.7],[13.26,1,1],
    [14,1,1],[15,1,1],[16,1,1],[17,.85,.63],[18,.65,.65]],
    ([x,d,t],[y,f,s])=>{
     // Use the twill just below the old flap for the pocket mouth so its
     // baked shadow cannot show up again below the raised lip.
     const uv=y>16?[(side>0?x:48-x)/48,(831+4*(y-16))/1024]:null;
     return add(at(x,y),d*f,t*s,uv);
    },false,side<0);
   const flap=[[1.5,0],[1.62,.85],[1.74,1],[2,1],[3,1],[4,1],[5,1],[6,1],[6.71,1],[6.87,.83],[6.98,0]];
   patch(flap,[[0,1.7,.25],[.018,5.7,.54],[.08,6,1.32],[.14,5.1,.88],
     [.36,5.4,1.19],[.65,4.5,1.1],[.89,3.2,.79],[.95,3.4,1.29],[1,.28,.51]],
    ([x,f],[v,d,t])=>{
     const edge=16.95+.24*Math.abs(x-4.64);
     const y=edge+v*(19.4-edge);
     return add(at(x,y),.15+(d-.15)*f,t*(.52+.48*f),[.48+.045*x,.15+.057*v]);
    },false,side<0);
   buttons.push([at(4.64,17.84),5.1,7.9]);
  }
  // A double-turned bottom edge wraps around the back. Flat-felled yoke
  // joins follow the center of the original back seam.
  patch([1.32,1.38,...seq(2,46),46.62,46.68],[[0,.12,.33],[.05,2,.95],[.17,2.45,1.29],
   [.25,1.9,.68],[1,1.86,.91],[1.15,1.45,.75],[1.24,1.9,1.16],[1.32,.24,.54]],
   (x,[y,d,t])=>add(pin(front,x,y),(x===1.32||x===46.68) ? .15 : d,t));
  const yoke=(x,[y,d,t])=>add(pin(front,x,y),d,t,[.04+(x-11)*.014,.17+.034*(y-23)]);
  patch(seq(17,31),[[23,.25,.4],[23.08,1.95,1.11],[23.21,1.62,.77],[23.31,2.2,1.29],
   [23.52,1.5,.99],[24,1.65,1]],yoke);
  patch(seq(11,37),[[24,1.65,1],[25,1.55,.98],[26,1.48,.96],[27,1.4,.93],[28,.3,.89]],yoke);
  for(const [i,h] of field.userData.hoops.entries()){
   const sleeve=grid(h.start,h.count);
   patch(seq(0,40),[[20.8,.3,.43],[20.98,1.65,1.27],[21,1.8,1.12],[21.15,1.25,.7],
    [22,2,.97],[22.76,1.65,.89],[22.87,2.1,1.32],[23,.15,.46]],
    (x,[y,d,t])=>add(pin(sleeve,x,y),d,t),i===1);
   buttons.push([pin(sleeve,21,22.05),2,6.25]);
  }
  return [cloth.attach(),snaps(field,buttons)];
 }

 // Turned brass with an oxidized lip and a recessed face. Keep each head
 // round during stretch by transporting a small frame at its center.
 function snaps(field,buttons){
  // Three r128 opts into the skinning shader on the material. Without
  // this, the GPU draws hardware in pre-placement cloth coordinates.
  const brass=new THREE.MeshStandardMaterial({skinning:true,metalness:.48,roughness:.39,vertexColors:true});
  brass.color.setRGB(.38,.245,.16);
  const {patch,add,attach}=batch(field,'Field snaps',brass);
  const shape=[],profile=[[1,-.8,.17],[1,.3,.4],[.9,1.85,1.55],[.74,1.98,.92],[.69,1.55,.58],[.01,2.13,1.1]];
  for(const [at,d,r] of buttons){
   patch(seq(0,12),profile,(i,[radius,z,color])=>{
    const a=i*Math.PI/6;
    shape.push(.001*r*radius*Math.cos(a),.001*r*radius*Math.sin(a),.001*(d+z));
    return add(at,0,color);
   });
  }
  const layer=attach(),g=layer.mesh.geometry;
  const center=new THREE.Vector3(),normal=center.clone(),u=center.clone(),v=center.clone();
  const src=field.geometry.attributes,p=g.attributes.position;
  layer.update=()=>{
   layer.mesh.visible=field.visible;
   if(!field.visible)return;
   let i=0;
   for(const [at] of buttons){
    for(let k=0;k<3;k++){
     center.setComponent(k,sample(src.position.array,at,k));
     normal.setComponent(k,sample(src.normal.array,at,k));
    }
    normal.normalize();
    u.fromBufferAttribute(src.position,at[1]).sub(center);
    v.crossVectors(normal,u).normalize();
    u.crossVectors(v,normal);
    const end=i+13*profile.length;
    for(;i<end;i++){
     const x=shape[3*i],y=shape[3*i+1],z=shape[3*i+2];
     p.setXYZ(i,center.x+x*u.x+y*v.x+z*normal.x,
      center.y+x*u.y+y*v.y+z*normal.y,center.z+x*u.z+y*v.z+z*normal.z);
    }
   }
   p.needsUpdate=true;
   normals(g);
  };
  return layer;
 }

 function collar(owner,field){
  // Keep the entire moving neck seam. Shorten the turn-down over the
  // shoulders, leaving a longer point at either front corner. Reuse the
  // original collar as a motion guide, including through action blends.
  const denim=field.material.clone(),rim=grid(0,97);
  denim.name='Field collar';denim.roughness=.96;
  const {patch,add,attach}=batch(owner,'Collar binding',denim);
  const profile=[[0,-3,.54],[0,0,.74],[.16,0,1],[.25,0,1],[.35,0,1],[.45,0,1],
   [.55,0,1],[.65,0,1],[.75,0,1],[.84,0,1],[.89,0,.94],[.915,-.18,.65],
   [.931,.09,1.19],[.947,0,.87],[.987,.03,.97],[1,-.63,.57]];
  function lapel(x,[t,fold,tone],inside=false){
   const front=Math.min(x,96-x);
   const cut=12.2+2.4*Math.max(0,1-Math.abs(front-4)/4);
   // The solved layer arches 8 mm above the yoke halfway through its
   // original width. Settle the new edge back down to about 5 mm.
   const mm=fold-3*t*t*t-(front===0?2.2*t:0);
   // Turn the two open ends inward to the jacket. The clearance profile
   // is from tailoring.py attachment(), expressed here in millimetres.
   const a=cut*t/18;
   const turn=-3-4*Math.sin(Math.PI*a)-2.2*a;
   // Sample the unbroken denim across the back panel of the Field atlas.
   return add(pin(rim,x,cut*t),inside ? turn : mm,(inside ? .55 : .93)*tone,[.37+.26*x/96,.81-.106*t]);
  }
  patch(seq(0,96),profile,lapel,true);
  for(const x of [0,96])patch([false,true],profile.slice(1),(inside,row)=>lapel(x,row,inside),x===96);
  const layer=attach(),dispose=layer.dispose,visible=owner.material.visible;
  layer.mesh.castShadow=owner.castShadow;
  owner.material.visible=false;
  layer.dispose=()=>{owner.material.visible=visible;dispose();};
  return layer;
 }
 function jersey(owner,field){
  const {patch,add,attach}=batch(owner,'Jersey ribbing'),crew=torso(48);
  patch(seq(0,48),[[27.7,.18,.76],[28,1.1,1.06],[28.3,.84,.76],[28.65,1.25,1],
   [29,1.45,.98],[29.82,1.73,.94],[30,.12,.76]],
   (x,[y,d,t])=>add(pin(crew,x,y),d,t));
  const layer=attach(),refresh=layer.update;
  layer.update=()=>{
   // The jacket variant of Crew only retains a small front insert.
   if(field.visible)layer.mesh.visible=false;
   else refresh();
  };
  return layer;
 }
 function leather(owner){
  const {patch,add,attach}=batch(owner,'Leather topstitch');
  const samples=[];
  for(const start of [0,678]){
   // Work on the separate toe cap and quarters, above the outsole.
   for(const [base,width,y] of [[396,13,2.66],[552,7,3.66],[587,7,3.66]]){
    const panel=grid(start+base,width);
    patch(seq(0,width-1),[[-.16,.16,.56],[-.07,.8,1.48],[0,1.12,1.96],[.06,.68,1.45],[.13,.18,.44]],
     (x,[dy,d,t])=>{
      const point=pin(panel,x,y+dy);
      samples.push(point);
      return add(point,d,t);
     });
   }
  }
  const layer=attach();
  layer.update(true);
  let last;
  layer.update=()=>{
   layer.mesh.visible=owner.visible;
   const {skinIndex:j,skinWeight:w}=owner.geometry.attributes;
   if(!owner.visible||last===w)return;
   // Anatomy adds toe flexion to the fourth slot on the leather overlay.
   // The anatomical and unmodified bindings can alternate between poses.
   const {skinIndex,skinWeight}=layer.mesh.geometry.attributes;
   for(let i=0;i<samples.length;i++){
    const [a,b,,l,m]=samples[i]; // x is an integer column on the overlay
    for(let k=0;k<4;k++){
     skinIndex.array[4*i+k]=j.array[4*a+k]||j.array[4*b+k];
     skinWeight.array[4*i+k]=l*w.array[4*a+k]+m*w.array[4*b+k];
    }
   }
   skinWeight.needsUpdate=skinIndex.needsUpdate=true;
   last=w;
  };
  return layer;
 }

 function fit(lab){
  if(active.has(lab))return active.get(lab);
  const find=name=>lab.root.getObjectByName(name);
  const field=find('Field'),rim=find('Collar'),tee=find('Crew'),upper=find('Leather');
  if(!lab.actionLayers||[field,rim,tee,upper].some((m,i)=>m?.geometry.attributes.position.count!==[3277,1843,2046,1356][i]))
   throw new Error('PlayerTailor requires the resolved Coastal Player cut');
  const layers=[...jacket(field),collar(rim,field),jersey(tee,field),leather(upper)];
  const control={
   update(){for(const layer of layers)layer.update();},
   report(){
    let vertices=0,triangles=0,draws=0;
    for(const {mesh} of layers)if(mesh.visible){
     vertices+=mesh.geometry.attributes.position.count;
     triangles+=mesh.geometry.index.count/3;
     draws++;
    }
    return {draws,vertices,triangles};
   },
   dispose(){
    if(!layers.length)return;
    for(const layer of layers)layer.dispose();
    layers.length=0;
    active.delete(lab);
   }
  };
  control.update();
  active.set(lab,control);
  return control;
 }
 return Object.freeze({fit});
})();
