/* Player Studio. Keep independent depth spans at each sample so an arm
 * crossing the chest doesn't fill the gap between the two surfaces. */
globalThis.MuscleFit=(()=>{
 const {Vector3:V}=THREE;
 const {max,min,abs,ceil,floor,sin,PI}=Math;
 const clamp=(v,a,b)=>max(a,min(b,v));
 function envelope(body){
  const g=body.geometry,points=new Float32Array(3*g.attributes.position.count);
  const texels=512,scale=200,pitch=1/scale,capacity=12;
  const count=new Uint8Array(texels*texels),depth=new Float32Array(count.length*capacity);
  const transform=new Float32Array(16*body.skeleton.bones.length);
  let ox,oy;
  // The player is exported in metres with identity bind. Work in world
  // coordinates, after the editor has reparented and animated the limbs.
  function scan(matrices){
   for(let i=0;i<matrices.length;i++)matrices[i].toArray(transform,i*16);
   const {position,skinIndex,skinWeight}=g.attributes;
   const src=position.array,w=skinWeight.array,j=skinIndex.array,m=transform;
   const root=body.skeleton.bones[1].matrixWorld.elements;
   ox=texels/2-root[12]*scale+.127;oy=texels/2-root[13]*scale+.317;
   for(let i=0,k=0;i<src.length;i+=3,k+=4){
    const x=src[i],y=src[i+1],z=src[i+2];
    let u=0,v=0,t=0;
    for(let c=k;c<k+4;c++){
     const weight=w[c];if(!weight)continue;
     const a=j[c]*16;
     u+=(m[a]*x+m[a+4]*y+m[a+8]*z+m[a+12])*weight;
     v+=(m[a+1]*x+m[a+5]*y+m[a+9]*z+m[a+13])*weight;
     t+=(m[a+2]*x+m[a+6]*y+m[a+10]*z+m[a+14])*weight;
    }
    points[i]=u*scale+ox;points[i+1]=v*scale+oy;points[i+2]=t;
   }
   count.fill(0);available.fill(255);
   const ids=g.index.array;
   for(let k=0;k<ids.length;k+=3){
    const a=3*ids[k],b=3*ids[k+1],c=3*ids[k+2];
    const ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1],cx=points[c],cy=points[c+1];
    const y0=max(0,ceil(min(ay,by,cy))),y1=min(texels-1,max(ay,by,cy));
    if(y0>y1)continue;
    const x0=max(0,ceil(min(ax,bx,cx))),x1=min(texels-1,max(ax,bx,cx));
    if(x0>x1)continue;
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-uy*vx;
    if(abs(det)<1e-9)continue;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const s=((x-ax)*vy-(y-ay)*vx)/det;
     if(s<0||s>1)continue;
     const t=(ux*(y-ay)-uy*(x-ax))/det;
     if(t<0||s+t>1)continue;
     const z=points[a+2]+s*(points[b+2]-points[a+2])+t*(points[c+2]-points[a+2]);
     const q=x+texels*y;
     if(count[q]===capacity)continue;
     let r=count[q]++,n=q*capacity;
     while(r>0&&depth[n+r-1]>z){depth[n+r]=depth[n+r-1];r--;}
     depth[n+r]=z;
    }
   }
  }
  // Intersect the depth intervals once for each occupied cell. The
  // one-cell border keeps the fit conservative at folds and silhouettes.
  const limits=new Float32Array(depth.length),available=new Uint8Array(count.length);
  const offsets=[1,texels,texels+1,-1,2,texels-1,texels+2,-texels,2*texels,1-texels,1+2*texels];
  function resolve(q){
   const start=q*capacity;
   let n=0;
   if(!(count[q]%2))for(let i=start;i<start+count[q];i+=2){
    let lo=depth[i],hi=depth[i+1];
    for(let j=0;j<offsets.length&&hi>lo;j++){
     const p=q+offsets[j],a=p*capacity,end=a+count[p];
     if(!count[p]||count[p]%2){hi=lo;break;}
     let lower=0,upper=0;
     for(let h=a;h<end;h+=2){
      const x=max(lo,depth[h]),y=min(hi,depth[h+1]);
      if(y-x>upper-lower){lower=x;upper=y;}
     }
     lo=lower;hi=upper;
    }
    if(hi-lo>.008){limits[start+n++]=lo;limits[start+n++]=hi;}
   }
   available[q]=n;
   return n;
  }
  function inside(x,y,z,margin=.007){
   const i=floor(x*scale+ox),j=floor(y*scale+oy);
   if(i<1||i>=texels-2||j<1||j>=texels-2)return false;
   const q=i+j*texels,n=available[q]===255?resolve(q):available[q];
   for(let a=q*capacity,b=a+n;a<b;a+=2)
    if(z>=limits[a]+margin&&z<=limits[a+1]-margin)return true;
   return false;
  }
  function nearest(p,inset=.014,centre=false){
   if(!centre&&inside(p.x,p.y,p.z,inset))return true;
   const u=p.x*scale+ox,v=p.y*scale+oy,z=p.z;
   let best=Infinity;
   for(let r=0;r<48&&r*r<best+2;r++){
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i+=abs(j)===r?1:2*r){
     const x=floor(u)+i,y=floor(v)+j,q=x+y*texels;
     const d=(x+.5-u)**2+(y+.5-v)**2;
     if(d>=best||x<1||y<1||x>texels-2||y>texels-2||count[q]%2)continue;
     const n=available[q]===255?resolve(q):available[q];
     for(let a=q*capacity;a<q*capacity+n;a+=2){
      const pad=min(inset,(limits[a+1]-limits[a])*.47);
      const lo=limits[a]+pad,hi=limits[a+1]-pad;
      if(lo>hi)continue;
      const t=clamp(z,lo,hi),dist=d+((t-z)*scale)**2+((inset-pad)*scale)**2;
      if(dist>=best||!inside((x+.5-ox)*pitch,(y+.5-oy)*pitch,t,min(.009,inset)))continue;
      best=dist;p.set((x+.5-ox)*pitch,(y+.5-oy)*pitch,t);
     }
    }
   }
   return Number.isFinite(best);
  }
  return {scan,inside,nearest};
 }

 // Use the two ends of a muscle to drive a small, smooth displacement
 // on exposed skin. Cache rest offsets, never integrate from last frame.
 function surface(body,paths){
  const g=body.geometry,source=g.attributes.position,result=source.clone();
  const point=new V(),near=new V(),axis=new V();
  const cells=new Map(),key=(x,y,z)=>x+128*y+16384*z;
  for(let i=0;i<source.count;i++){
   point.fromBufferAttribute(source,i);
   if(point.y<.1||point.y>1.65)continue;
   const id=key(floor(point.x*20),floor(point.y*20),floor(point.z*20));
   if(!cells.has(id))cells.set(id,[]);
   cells.get(id).push(i);
  }
  const affected=new Map();
  for(const path of paths){
   if(!path.tissue)continue;
   const line=path.curve.points;
   for(let s=1;s<line.length;s++){
    const start=line[s-1],end=line[s],radius=max(...path.radius)+.027;
    const low=point.copy(start).min(end).addScalar(-radius).multiplyScalar(20).floor().clone();
    const high=point.copy(start).max(end).addScalar(radius).multiplyScalar(20).floor().clone();
    axis.subVectors(end,start);
    const den=max(1e-9,axis.lengthSq());
    for(let x=low.x;x<=high.x;x++)for(let y=low.y;y<=high.y;y++)for(let z=low.z;z<=high.z;z++){
     const ids=cells.get(key(x,y,z));if(!ids)continue;
     for(const i of ids){
      point.fromBufferAttribute(source,i);
      const t=clamp(near.subVectors(point,start).dot(axis)/den,0,1);
      const d=near.copy(start).addScaledVector(axis,t).distanceToSquared(point)/(radius*radius);
      if(d>=1)continue;
      const w=(1-d)**2*sin(PI*(s-1+t)/(line.length-1));
      if(w<.002)continue;
      if(!affected.has(i))affected.set(i,[]);
      affected.get(i).push({w,path});
     }
    }
   }
  }
  const rows=Array.from(affected,([i,parts])=>({i,parts,total:max(.45,parts.reduce((sum,v)=>sum+v.w,0))}));
  let original=null;
  function restore(){if(original){g.setAttribute('position',original);original=null;}}
  function update(flags){
   restore();
   original=g.attributes.position;
   result.array.set(original.array);
   if(flags.shirt&&flags.pants)return;
   const n=g.attributes.normal.array,p=result.array;
   for(const {i,parts,total} of rows){
    const k=3*i;
    if((flags.shirt&&p[k+1]>1.02)||(flags.pants&&p[k+1]<1.08))continue;
    let load=0;
    for(const part of parts)load+=part.path.load*part.w;
    const move=clamp(load/total,-.35,1)*.006;
    p[k]+=move*n[k];p[k+1]+=move*n[k+1];p[k+2]+=move*n[k+2];
   }
   result.needsUpdate=true;g.setAttribute('position',result);
  }
  return {restore,update};
 }
 return {envelope,surface};
})();
