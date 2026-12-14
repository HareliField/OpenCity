/* Mutable ground in metres. A shared height field supplies drawing,
 * walking and the streamed Cannon contact shape. Every cell is split on
 * the same north-west to south-east diagonal as the original street.
 * Moisture, pickup and soil densities are demonstration estimates. */
globalThis.VerveField=(()=>{
 const clamp=(x,l=0,r=1)=>Math.max(l,Math.min(r,x));
 const ramp=(l,r,x)=>{const t=clamp((x-l)/(r-l));return t*t*(3-2*t);};
 const noise=(i,j)=>{const n=Math.sin(i*73.43+j*126.31+11.91)*32879.92;return n-Math.floor(n);};
 function create(box,spacing,base,{sharedEdges=false}={}){
  const {x0,x1,z0,z1}=box;
  const nx=Math.round((x1-x0)/spacing),nz=Math.round((z1-z0)/spacing);
  if(!(nx>1&&nz>1&&nx*nz<100000&&spacing>0&&Math.abs(x1-x0-nx*spacing)<1e-6&&
       Math.abs(z1-z0-nz*spacing)<1e-6))throw RangeError('Ground grid must meet the edge');
  const count=(nx+1)*(nz+1),column=nz+1,area=spacing*spacing;
  const heights=new Float32Array(count),datum=new Float32Array(count),dirty=new Set();
  const state=new Float32Array(count*3),pos=new Float32Array(count*3),uv=new Float32Array(count*2);
  const data=Array.from({length:nx+1},(_,i)=>heights.subarray(i*column,(i+1)*column));
  const triangles=new (count>65535?Uint32Array:Uint16Array)(6*nx*nz);
  const X=i=>x0+i*spacing,Z=j=>z1-j*spacing;
  let k=0,body=null,changes=0,revision=0;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const index=i*column+j,x=X(i),z=Z(j),h=base(x,z);
   if(!Number.isFinite(h))throw RangeError('Missing original ground');
   heights[index]=datum[index]=h;
   pos.set([x,h,z],index*3);uv.set([(x-248)/7,(328-z)/7],index*2);
   if(i===nx||j===nz)continue;
   triangles.set([index,index+column,index+1,index+column+1,index+1,index+column],k);k+=6;
  }
  const geo=new THREE.BufferGeometry();
  const attribute=(name,array,n)=>{
   const a=new THREE.BufferAttribute(array,n);
   if(name!=='uv')a.setUsage(THREE.DynamicDrawUsage);
   geo.setAttribute(name,a);return a;
  };
  const vertices=attribute('position',pos,3),tags=attribute('groundState',state,3);
  attribute('uv',uv,2);
  geo.setIndex(new THREE.BufferAttribute(triangles,1));
  if(sharedEdges){
   // Bound the full range of the crown and ruptured base. Avoid a second
   // whole-panel pass each time a small cluster of vertices is disturbed.
   attribute('normal',new Float32Array(count*3),3);
   geo.boundingBox=new THREE.Box3(new THREE.Vector3(x0,-.36,z0),new THREE.Vector3(x1,.24,z1));
   geo.boundingSphere=geo.boundingBox.getBoundingSphere(new THREE.Sphere());
   for(let n=0;n<count;n++)normalAt(n);
  }else{geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();}
  function normalAt(n){
   const i=(n/column)|0,j=n%column;
   const l=i?n-column:n,r=i<nx?n+column:n,u=j?n-1:n,v=j<nz?n+1:n;
   const x=(heights[l]-heights[r])/((l===n||r===n?1:2)*spacing);
   const z=(heights[v]-heights[u])/((u===n||v===n?1:2)*spacing);
   const scale=1/Math.sqrt(1+x*x+z*z);
   geo.attributes.normal.setXYZ(n,x*scale,scale,z*scale);
  }
  const contains=(x,z)=>x>=x0&&z>=z0&&x<=x1&&z<=z1;
  function height(x,z,source=heights){
   if(!contains(x,z))return null;
   const u=(x-x0)/spacing,v=(z1-z)/spacing,i=Math.min(nx-1,Math.floor(u)),j=Math.min(nz-1,Math.floor(v));
   const a=u-i,b=v-j,k=i*column+j;
   return a+b<=1?source[k]*(1-a-b)+source[k+column]*a+source[k+1]*b:
    source[k+column+1]*(a+b-1)+source[k+1]*(1-a)+source[k+column]*(1-b);
  }
  function brush(x,z,radius,visit){
   const i0=Math.max(1,Math.floor((x-x0-radius)/spacing)),i1=Math.min(nx-1,Math.ceil((x-x0+radius)/spacing));
   const j0=Math.max(1,Math.floor((z1-z-radius)/spacing)),j1=Math.min(nz-1,Math.ceil((z1-z+radius)/spacing));
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const dx=X(i)-x,dz=Z(j)-z;
    if(dx*dx+dz*dz<=radius*radius)visit(i*column+j,dx,dz,i,j);
   }
  }
  // Edge samples never move. Interior vertices own six triangle corners
  // of one third the triangle area, exactly one grid square in total.
  function set(index,value){
   if(!Number.isFinite(value)||!Number.isInteger(index)||index<0||index>=count||
    (!sharedEdges&&(index<column||index>=count-column||!(index%column)||index%column===nz)))
    throw RangeError('Invalid or unbonded ground edit');
   const old=heights[index];
   heights[index]=value;
   const dh=heights[index]-old;
   if(!dh)return 0;
   pos[3*index+1]=heights[index];dirty.add(index);
   return dh*area;
  }
  function flush(){
   if(!dirty.size)return;
   if(body?.world){
    const shape=body.shapes[0];
    for(const n of dirty)shape.setHeightValueAtIndex(Math.floor(n/column),n%column,heights[n]);
    shape.updateMinValue();shape.updateMaxValue();shape.updateBoundingSphereRadius();
    body.updateBoundingRadius();body.aabbNeedsUpdate=true;
    body.world.broadphase.dirty=true;
    for(const other of body.world.bodies)if(other.mass>0&&other.sleepState===CANNON.Body.SLEEPING&&
      other.position.y<2&&other.position.x>x0-1&&other.position.x<x1+1&&
      other.position.z>z0-1&&other.position.z<z1+1)other.wakeUp();
   }
   tags.needsUpdate=vertices.needsUpdate=true;
   if(sharedEdges){
    for(const n of dirty){
     normalAt(n);
     if(n>=column)normalAt(n-column);
     if(n<count-column)normalAt(n+column);
     if(n%column)normalAt(n-1);
     if(n%column!==nz)normalAt(n+1);
    }
    geo.attributes.normal.needsUpdate=true;
   }else{geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();}
   revision++;changes+=dirty.size;dirty.clear();
  }
  function install(){
   if(body?.world)return body;
   const shape=new CANNON.Heightfield(data,{elementSize:spacing});
   body=new CANNON.Body({mass:0,material:PH.mat.ground,collisionFilterGroup:PHYS_GROUP.world});
   body.addShape(shape);body.position.set(x0,0,z1);
   body.quaternion.setFromEuler(-Math.PI/2,0,0);
   // CANNON's generic heightfield declares an infinite broad-phase box.
   // This particular tile is static, axis-aligned and bounded in world XZ.
   shape.calculateWorldAABB=(_,q,min,max)=>{
    min.set(x0-.001,shape.minValue-.02,z0-.001);max.set(x1+.001,shape.maxValue+.001,z1+.001);
   };
   // At an exact grid coordinate, a projected ray can miss the only
   // candidate triangle through floating point cancellation. Extend the
   // cached support along its own plane by less than a micrometre. This
   // changes neither the surveyed heights nor the contact normal.
   const pillar=shape.getConvexTrianglePillar;
   shape.getConvexTrianglePillar=function(i,j,upper){
    pillar.call(this,i,j,upper);
    const cell=this.pillarConvex;
    if(cell.verveEdge)return;
    cell.verveEdge=true;
    const v=cell.vertices,n=cell.faceNormals[0],expand=2e-6;
    for(let k=0;k<3;k++){
     const dx=v[k].x*expand,dy=v[k].y*expand;
     v[k].z-=(dx*n.x+dy*n.y)/n.z;
     v[k].x+=dx;v[k].y+=dy;v[k+3].x+=dx;v[k+3].y+=dy;
    }
    cell.updateBoundingSphereRadius();
   };
   // The bundled physics library uses only the SW and NE
   // samples for a cell ray box. Include every corner and pad the box
   // so a ray on a grid line never multiplies zero by infinity.
   shape.getAabbAtIndex=(i,j,out)=>{
    if(i<0||j<0||i>=nx||j>=nz){
     out.lowerBound.set(-1e6,-1e6,-1e6);out.upperBound.set(-1e6,-1e6,-1e6);return;
    }
    const a=data[i][j],b=data[i+1][j],c=data[i][j+1],d=data[i+1][j+1];
    out.lowerBound.set(i*spacing-1e-7,j*spacing-1e-7,Math.min(a,b,c,d)-1e-7);
    out.upperBound.set((i+1)*spacing+1e-7,(j+1)*spacing+1e-7,Math.max(a,b,c,d)+1e-7);
   };
   body.updateAABB();PH.w.addBody(body);return body;
  }
  function register(){
   const tile={...box,faces:[],verve:true,buildFieldBody:install};
   for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){
    const key=i*N+j;if(!STREET_TERRAIN.has(key))STREET_TERRAIN.set(key,[]);
    STREET_TERRAIN.get(key).push(tile);
   }
   return tile;
  }
  function reset(source=datum){
   const inset=sharedEdges?0:1;
   for(let i=inset;i<=nx-inset;i++)for(let j=inset;j<=nz-inset;j++){
    const n=i*column+j;set(n,source[n]);
   }
   state.fill(0);tags.needsUpdate=true;flush();
  }
  return {box,spacing,nx,nz,column,count,heights,datum,state,area,geo,contains,height,set,brush,flush,register,install,reset,
   get revision(){return revision;},get changes(){return changes;},get body(){return body;}};
 }
 return {create,ramp,clamp,noise};
})();
