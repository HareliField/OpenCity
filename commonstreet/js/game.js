/* ================= game systems ================= */
const MINX=-HALF+.6,MAXX=W+62,MINZ=-HALF+.6,MAXZ=W+HALF-.6;
const STREETS_PHYS={region:-1,bodies:new Map()};
/* ---- world queries ---- */
function blockOf(x,z){const i=Math.floor(x/CELL),j=Math.floor(z/CELL);if(i<0||j<0||i>=N||j>=N)return null;const B=blocks[i*N+j];return(x>B.x0&&x<B.x1&&z>B.z0&&z<B.z1)?B:null;}
function groundY(x,z,referenceY=null){
 const sidewalk=blockOf(x,z);
 let y=x>W+13&&!inDockYard(x,z)?coastalSandHeight(x,z):cityTerrainReady?builtStreetHeight(x,z):
  sidewalk?sidewalkHeight(sidewalk,x,z):pavementHeight(x,z);
 const cargoDecks=sidewalk?.cargoDecks||(z>=W+HALF&&typeof freightDecksAt==='function'?freightDecksAt(x,z):[]);
 for(const d of cargoDecks)
  if(d.y<=(referenceY??y)+.38&&withinRect(d,x,z))y=Math.max(y,d.y);
 for(const floor of sidewalk?.shopFloors||[])if(withinRect(floor,x,z)&&
  (referenceY===null||referenceY>=floor.y-.38))y=Math.max(y,floor.y);
 if(sidewalk?.escapeFloors)y=fireEscapeGroundAt(sidewalk,x,z,referenceY,y);
 for(const r of STREET.steps){
  if(x<r.x0||x>r.x1||z<r.z0||z>r.z1)continue;
  if(r.elevated&&(referenceY===null||referenceY<=r.y-.35))continue;
  if(r.soffit!==undefined&&referenceY!==null&&r.y-referenceY>.42)continue;
  y=Math.max(y,r.y);
 }
 if(referenceY!==null){
  y=gardenRoofHeight(x,z,referenceY,y);
  if(sidewalk?.repairYard)y=RepairYard.roofHeight(sidewalk,x,z,referenceY,y);
  const grade=sampleGrade(x,z,referenceY);
  if(grade)y=Math.max(y,grade.height);
 }
 y=storeyGroundAt(sidewalk,x,z,referenceY,y);
 y=truckFloorAt(x,z,referenceY,y);
 return coveFloorAt(x,z,referenceY,worksFloorAt(x,z,referenceY,mosaicFloorAt(x,z,y)));
}
function pushOut(p,r,R){
 if(R.radius){
  const x=(R.x0+R.x1)*.5,z=(R.z0+R.z1)*.5,dx=p.x-x,dz=p.z-z;
  const edge=R.radius+r,d=Math.hypot(dx,dz);
  if(d>=edge)return null;
  const nx=d>.0001?dx/d:1,nz=d>.0001?dz/d:0;
  p.x=x+nx*edge;p.z=z+nz*edge;
  return [nx,nz];
 }
 const cx=clamp(p.x,R.x0,R.x1),cz=clamp(p.z,R.z0,R.z1);let dx=p.x-cx,dz=p.z-cz;const d2=dx*dx+dz*dz;if(d2>=r*r)return null;
 if(d2<1e-8){const l=p.x-R.x0,rr=R.x1-p.x,t=p.z-R.z0,b=R.z1-p.z,m=Math.min(l,rr,t,b);if(m===l){p.x=R.x0-r;return[-1,0];}if(m===rr){p.x=R.x1+r;return[1,0];}if(m===t){p.z=R.z0-r;return[0,-1];}p.z=R.z1+r;return[0,1];}
 const d=Math.sqrt(d2);dx/=d;dz/=d;p.x=cx+dx*r;p.z=cz+dz*r;return[dx,dz];}
function indexStatic(){
 // The boardwalk lip is a step even on the sand side. Use the same rise
 // for continuous and discrete contact before the static pages are built.
 for(const r of STATIC){
  if(r.x0===W+HALF+.5&&r.x1===W+HALF+6&&r.h===.25&&r.y0===.177)r.walkRise=.27;
 }
 // The long freight walls end at the visible concrete cap.
 if(typeof FREIGHT!=="undefined")for(const r of FREIGHT.solids||[])if(r.z0===FREIGHT.z0&&r.z1===FREIGHT.z1&&
  Math.abs(r.x1-r.x0-.9)<.001&&r.h===1.14)r.h=.89;
 for(const B of blocks)B.residual=[];
 for(const B of blocks){
  for(const R of B.bld){
   if(R.x0<B.i*CELL||R.x1>(B.i+1)*CELL||R.z0<B.j*CELL||R.z1>(B.j+1)*CELL)STATIC.push(R);
  }
 }
 for(const R of STATIC){
  const imin=Math.floor(cellKey(R.x0,R.z0)/N),jmin=cellKey(R.x0,R.z0)%N;
  const imax=Math.floor(cellKey(R.x1,R.z1)/N),jmax=cellKey(R.x1,R.z1)%N;
  for(let a=imin;a<=imax;a++)for(let b=jmin;b<=jmax;b++)blocks[a*N+b].residual.push(R);
 }
 groupStaticParts();
 // The walking query must follow the original order, even if resolving
 // a contact moves the walker into the next group. Bound short runs of
 // fixed rectangles. Test moving and unusual shapes individually.
 if(globalThis.CityView?.full)for(const block of blocks){
  for(const list of [block.bld,block.residual]){
   if(list.length<16)continue;
   const pages=[];
   let page=null;
   for(let i=0;i<list.length;i++){
    const q=list[i];
    if(q.moving||q.cove||!Number.isFinite(q.x0+q.x1+q.z0+q.z1)){
     page=null;continue;
    }
    if(!page||i-page.first>=16||q.x0>page.x1+8||q.z0>page.z1+8||
       q.x1<page.x0-8||q.z1<page.z0-8){
     page={first:i,last:i,x0:q.x0,x1:q.x1,z0:q.z0,z1:q.z1};
     pages[i]=page;
    }else{
     page.x0=Math.min(page.x0,q.x0);page.x1=Math.max(page.x1,q.x1);
     page.z0=Math.min(page.z0,q.z0);page.z1=Math.max(page.z1,q.z1);
     page.last=i;
    }
   }
   Object.defineProperty(list,'walkPages',{value:{pages,count:list.length},configurable:true});
  }
 }
}
function groupStaticParts(){
 const groups=new Map(),seen=new Set();
 for(const b of blocks)for(const list of [b.bld,b.residual])for(const r of list){
  if(seen.has(r)||r.construction||r.glazing||r.moving||r.cove||r.obb||r.convex)continue;
  seen.add(r);
  const width=r.x1-r.x0,depth=r.z1-r.z0,base=r.y0||0,top=Math.min(r.h??12,157);
  if(width<=0||depth<=0||top<=base||Math.max(width,depth)>18)continue;
  const a=Math.floor((r.x0+r.x1)/16),j=Math.floor((r.z0+r.z1)/16),k=Math.floor((base+top)/12);
  const key=a+','+j+','+k;
  if(!groups.has(key))groups.set(key,{x:a*8+4,y:k*6+3,z:j*8+4,staticParts:[]});
  r.compound=groups.get(key);r.compound.staticParts.push(r);
 }
}
function staticPartsBody(group){
 const body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
 const streamed=!!globalThis.CityView?.full;
 body.deferShapeBounds=streamed;
 body.position.set(group.x,group.y,group.z);
 for(const r of group.staticParts){
  const base=r.y0||0,top=Math.min(r.h??12,157);
  const shape=r.radius?new CANNON.Cylinder(r.radius,r.radius,top-base,12):
   new CANNON.Box(new CV((r.x1-r.x0)/2,(top-base)/2,(r.z1-r.z0)/2),streamed);
  body.addShape(shape,new CV((r.x0+r.x1)/2-group.x,(top+base)/2-group.y,(r.z0+r.z1)/2-group.z));
 }
 PH.w.addBody(body);return body;
}
// Sweep a walking circle against an oriented footprint. Test the four round
// corners separately so an open door or a near miss doesn't catch a shoulder.
function sweepFootprint(x,z,dx,dz,r,cx,cz,hx,hz,yaw=0){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const u=(x-cx)*c-(z-cz)*s,v=(x-cx)*s+(z-cz)*c;
 const du=dx*c-dz*s,dv=dx*s+dz*c;
 if(Math.min(u,u+du)>hx+r||Math.max(u,u+du)<-hx-r||
    Math.min(v,v+dv)>hz+r||Math.max(v,v+dv)<-hz-r)return null;
 const speed2=du*du+dv*dv;
 if(speed2<1e-15)return null;
 let best=null;
 function record(t,nx,nz){
  if(t< -1e-7||t>1||t>=(best?.t??Infinity)||nx*du+nz*dv>=-1e-9)return;
  best={t:Math.max(0,t),nx:nx*c+nz*s,nz:-nx*s+nz*c};
 }
 if(du){
  const sign=-Math.sign(du),t=(sign*(hx+r)-u)/du;
  if(Math.abs(v+t*dv)<=hz)record(t,sign,0);
 }
 if(dv){
  const sign=-Math.sign(dv),t=(sign*(hz+r)-v)/dv;
  if(Math.abs(u+t*du)<=hx)record(t,0,sign);
 }
 for(const i of [-1,1])for(const j of [-1,1]){
  const a=u-i*hx,b=v-j*hz,dot=a*du+b*dv;
  const disc=dot*dot-speed2*(a*a+b*b-r*r);
  if(disc<=0)continue;
  const t=(-dot-Math.sqrt(disc))/speed2,px=a+t*du,pz=b+t*dv;
  if(px*i>=0&&pz*j>=0)record(t,px/r,pz/r);
 }
 return best;
}

function sweepWalk(pos,r,motion,probe=false){
 let x=motion.startX,z=motion.startZ,dx=pos.x-x,dz=pos.z-z,result=null;
 if(!Number.isFinite(dx+dz)||(!motion.continuous&&dx*dx+dz*dz<(.65*r)**2))return null;
 const y=typeof player!=='undefined'&&pos===player?.pos&&(player.jump||player.support)?pos.y:groundY(x,z,pos.y??null);
 for(let pass=0;pass<3;pass++){
  const x0=Math.min(x,x+dx)-r,x1=Math.max(x,x+dx)+r;
  const z0=Math.min(z,z+dz)-r,z1=Math.max(z,z+dz)+r;
  let best=null;
  function test(cx,cz,hx,hz,yaw=0,radius=0,prop=false){
   const hit=sweepFootprint(x,z,dx,dz,r+radius,cx,cz,hx,hz,yaw);
   if(hit&&hit.t<(best?.t??Infinity))best={...hit,prop};
  }
  function rect(p){
   if(p.role==='floor'||p.leaf||p.walkIgnore||p.x1<x0||p.x0>x1||p.z1<z0||p.z0>z1||
    (p.y0??0)>y+1.67||(p.h??12)<y+(p.walkRise??.15))return;
   if(p.construction||p.glazing){forConstructionParts(p,y+.15,y+1.67,rect);return;}
   const cx=(p.x0+p.x1)/2,cz=(p.z0+p.z1)/2;
   if(p.radius)test(cx,cz,0,0,0,p.radius);
   else if(p.obb){
    const {w,d,p:center,q}=p.obb;
    test(center.x,center.z,w/2,d/2,Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.z*q.z)));
   }else test(cx,cz,(p.x1-p.x0)/2,(p.z1-p.z0)/2);
  }
  const first=cellKey(x0,z0),last=cellKey(x1,z1);
  for(let i=Math.floor(first/N);i<=Math.floor(last/N);i++)for(let j=first%N;j<=last%N;j++){
   const block=blocks[i*N+j];
   for(const p of block.bld)rect(p);
   for(const p of block.residual)rect(p);
  }
  if(globalThis.ShopShifts)for(const a of ShopShifts.solids)rect(a);
  forDoorsNear(x,z,d=>{
   if(d.ox<x0-d.w||d.ox>x1+d.w||d.oz<z0-d.w||d.oz>z1+d.w)return;
   const p=doorwayPose(d,d.phase);
   if(p.y-d.h/2<=y+1.62&&p.y+d.h/2>=y+.13)test(p.x,p.z,d.w/2,d.thickness/2,p.yaw);
  },y);
  if(typeof visitPropFootprints==='function')visitPropFootprints(x0,x1,z0,z1,y,(body,center,radius,hull)=>{
   if(radius){test(center.x,center.z,0,0,0,radius,true);return;}
   for(let i=0;i<hull.length;i++){
    const a=hull[i],b=hull[(i+1)%hull.length];
    test((a.x+b.x)/2,(a.z+b.z)/2,Math.hypot(b.x-a.x,b.z-a.z)/2,0,Math.atan2(a.z-b.z,b.x-a.x),0,true);
   }
  });
  // Look ahead with the very same foot and door shapes, without pushing props.
  if(probe)return best;
  if(!best){x+=dx;z+=dz;break;}
  const {t,nx,nz}=best;
  x+=dx*t;z+=dz*t;result=[nx,nz];
  if(best.prop){
   // Leave the final fraction of a millimetre to collideProps and its nudge.
   x-=nx*.0001;z-=nz*.0001;break;
  }
  const inward=dx*nx+dz*nz;
  dx=(dx-inward*nx)*(1-t);dz=(dz-inward*nz)*(1-t);
  if(dx*dx+dz*dz<1e-12)break;
 }
 pos.x=x;pos.z=z;
 return result;
}

function collideWorld(p,r,motion=null){
 const walking=motion&&typeof player!=='undefined'&&p===player?.pos;
 let hit=walking?globalThis.Pavement?.playerContact(p,r,motion):null;
 if(motion)hit=sweepWalk(p,r,motion)||hit;
 const key=cellKey(p.x,p.z),i=Math.floor(key/N),j=key%N;
 const floor=motion?.feet??groundY(p.x,p.z,p.y??null);
 const y=walking&&(player.jump||player.support||p.y-floor>.39)?p.y:floor;
 for(let a=Math.max(0,i-1);a<=Math.min(N-1,i+1);a++){
  for(let b=Math.max(0,j-1);b<=Math.min(N-1,j+1);b++){
   const block=blocks[a*N+b];
   for(const list of [block.bld,block.residual]){
    const pages=list.walkPages?.count===list.length?list.walkPages.pages:null;
    for(let index=0;index<list.length;index++){
     const page=pages&&pages[index];
     if(page&&(page.x1<p.x-r||page.x0>p.x+r||page.z1<p.z-r||page.z0>p.z+r)){
      index=page.last;continue;
     }
     const R=list[index];
     if(R.x1<p.x-r||R.x0>p.x+r||R.z1<p.z-r||R.z0>p.z+r)continue;
     if(R.walkIgnore){
      if(!R.asphalt)continue;
      if(R.convex&&globalThis.RoadReview){hit=RoadReview.headroom(p,r,y,R)||hit;continue;}
      const top=R.obb.p.y+(R.obb.h*.5-R.normal.x*(p.x-R.obb.p.x)-R.normal.z*(p.z-R.obb.p.z))/R.normal.y;
      if(top<y+.18||top-R.obb.h/R.normal.y>y+1.67)continue;
     }
     if((R.y0||0)>y+1.67||(R.h||12)<y+(R.walkRise??.15))continue;
     if(R.construction||R.glazing){
      forConstructionParts(R,y+.15,y+1.67,part=>{
       if(part.role==='floor')return;
       if(part.leaf){
        const overlap=doorOverlap(part.leaf,part.leaf.phase,p,r);
        if(overlap){p.x=overlap.x;p.z=overlap.z;hit=overlap.normal;}
        return;
       }
       const n=pushOut(p,r,part);if(n)hit=n;
      });continue;
     }
     const n=pushOut(p,r,R);if(n)hit=n;
    }
   }
  }
 }
 if(globalThis.ShopShifts)for(const a of ShopShifts.solids)
  if(y+.15<a.h&&y+1.67>a.y0)hit=pushOut(p,r,a)||hit;
 const panel=walkVehicleParts(p,r,y);if(panel)hit=panel;
 const coast=collideCove(p,r,y);if(coast)hit=coast;
 const grade=collideGradeRails(p,r,y);
 if(grade)hit=grade;
 const door=collideDoors(p,r);
 if(door)hit=door;
 // A passing hand isn't an impulse. When the player stands still, the
 // walker owns the avoidance step, including the animated bone contact.
 if(walking&&Math.hypot(motion.dx??p.x-motion.startX,motion.dz??p.z-motion.startZ)>1e-6){
  const contact=globalThis.ResidentContact?.push(p,r,y,motion);if(contact)hit=contact;
 }
 const resident=globalThis.WashHouse?.push(p,r,y,motion);if(resident)hit=resident;
 const prop=collideProps(p,r,y,motion);
 if(prop)hit=prop;
 const freight=inFreightPort(p.x,p.z,r),yard=inDockYard(p.x,p.z,r);
 const minX=freight?FREIGHT.x0:yard?HARBOR.yard.x0:MINX;
 const coastMax=Math.abs(p.z-W*.42)<3.76&&p.x>W+39?W+149.45:harborWalkingLimit(p.z)??MAXX;
 const maxX=freight?FREIGHT.x1:coastMax;
 const maxZ=freight||freightGateAt(p.x,r)?FREIGHT.z1:yard||dockYardGateAt(p.x,r)?HARBOR.yard.z1:MAXZ;
 if(p.x<minX+r){p.x=minX+r;hit=[1,0];}
 if(p.x>maxX-r){p.x=maxX-r;hit=[-1,0];}
 if(p.z<MINZ+r){p.z=MINZ+r;hit=[0,1];}
 if(p.z>maxZ-r){p.z=maxZ-r;hit=[0,-1];}
 return hit;
}
// Clip the sight line against the same vertical spans and oriented decks as the physics world.
function traceBox(start,delta,lo,hi,pad){
 let near=0,far=1;
 for(const axis of ['x','y','z']){
  const v=delta[axis],p=start[axis],a=lo[axis]-pad,b=hi[axis]+pad;
  if(Math.abs(v)<1e-8){if(p<a||p>b)return 1;continue;}
  const t=(a-p)/v,u=(b-p)/v;
  near=Math.max(near,Math.min(t,u));far=Math.min(far,Math.max(t,u));
  if(near>far)return 1;
 }
 return near;
}
function rayWorld(ax,az,bx,bz,ay=groundY(ax,az)+1.48,by=groundY(bx,bz)+1.48,pad=0,glass=true,ignoreResident=false){
 const minX=Math.min(ax,bx)-pad,maxX=Math.max(ax,bx)+pad,minZ=Math.min(az,bz)-pad,maxZ=Math.max(az,bz)+pad;
 const start=new V3(ax,ay,az),delta=new V3(bx-ax,by-ay,bz-az);
 const first=cellKey(Math.min(ax,bx)-pad,Math.min(az,bz)-pad),last=cellKey(Math.max(ax,bx)+pad,Math.max(az,bz)+pad);
 let best=traceCove(start,delta,pad,glass);
 if(!ignoreResident&&globalThis.WashHouse)best=Math.min(best,WashHouse.ray(start,delta,pad));
 function oriented(center,rotation,w,h,d){
  const inv=rotation.clone().invert(),half=new V3(w/2,h/2,d/2);
  return traceBox(start.clone().sub(center).applyQuaternion(inv),delta.clone().applyQuaternion(inv),half.clone().negate(),half,pad);
 }
 for(let i=Math.floor(first/N);i<=Math.floor(last/N);i++)for(let j=first%N;j<=last%N;j++){
  const key=i*N+j,block=blocks[key];
  for(const list of [block.bld,block.residual])for(const r of list){
   if(!glass&&r.glass||r.x1<minX||r.x0>maxX||r.z1<minZ||r.z0>maxZ)continue;
   const t=traceBox(start,delta,{x:r.x0,y:r.y0||0,z:r.z0},{x:r.x1,y:r.h||12,z:r.z1},pad);
   if(t>=best)continue;
   if(r.construction||r.glazing){
    forConstructionParts(r,Math.min(ay,by)-pad,Math.max(ay,by)+pad,p=>{
     if(!glass&&p.role==='glass')return;
     if(p.obb){const {q,w,h,d}=p.obb;best=Math.min(best,oriented(p.obb.p,q,w,h,d));return;}
     best=Math.min(best,traceBox(start,delta,{x:p.x0,y:p.y0,z:p.z0},{x:p.x1,y:p.h,z:p.z1},pad));
    });
   }else if(r.convex){
    let near=t,far=best;
    for(const plane of r.convex.planes){
     const space=plane.distanceToPoint(start)-pad,speed=plane.normal.dot(delta);
     if(Math.abs(speed)<1e-9){if(space>0){near=1;break;}continue;}
     if(speed<0)near=Math.max(near,-space/speed);else far=Math.min(far,-space/speed);
     if(near>far)break;
    }
    if(near<=far)best=Math.min(best,near);
   }else if(r.obb){const {p,q,w,h,d}=r.obb;best=Math.min(best,oriented(p,q,w,h,d));}else best=t;
  }
  for(const door of ACCESS.grid.get(key)||[]){
   if(!glass&&door.kind==='glass'||door.ox<Math.min(ax,bx)-door.w-pad||door.ox>Math.max(ax,bx)+door.w+pad||door.oz<Math.min(az,bz)-door.w-pad||door.oz>Math.max(az,bz)+door.w+pad)continue;
   const p=doorwayPose(door,door.phase),q=new THREE.Quaternion().setFromAxisAngle(_entryUp,p.yaw);
   best=Math.min(best,oriented(new V3(p.x,p.y,p.z),q,door.w,door.h,door.thickness));
  }
 }
 return best;
}
const los=(a,b)=>rayWorld(a.x,a.z,b.x,b.z,(a.y??groundY(a.x,a.z))+1.48,(b.y??groundY(b.x,b.z))+1.48,0,false)>=1;
const nearestNode=p=>[clamp(Math.round(p.x/CELL),0,N),clamp(Math.round(p.z/CELL),0,N)];
function neighbors(n){
 const r=[];
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const i=n[0]+a,j=n[1]+b;
  if(i<0||j<0||i>N||j>N||globalThis.DistrictTest&&!DistrictTest.node(i,j))continue;
  if(globalThis.Peninsula?.blocked(...n,i,j))continue;
  // Keep the two junctions available to cross traffic during the closure.
  if(globalThis.VerveSite?.closed&&VerveSite.boundary(i,j,a,b))continue;
  r.push([i,j]);
 }
 return r;
}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function physWorld(){
 for(const r of STREET.steps)if(r.y>.005&&!r.elevated&&r.soffit===undefined)physBox(r.x0,r.x1,.005,r.y,r.z0,r.z1);
 // The compact grid has a continuous retaining wall of its own. The
 // southern freight entrance belongs to the original 16-by-16 grid.
 if(!globalThis.CompactCity){
  physBox(-HALF-1,W+60,0,2,-HALF-1.2,-HALF-.2);
  for(const [a,b] of southWallSpans())physBox(a,b,0,2,FREIGHT.z0+.2,FREIGHT.z0+1.2);
  physBox(FREIGHT.x0,FREIGHT.x1,-1,1.85,FREIGHT.z1,FREIGHT.z1+.85);
  physBox(-HALF-1.2,-HALF-.2,0,2,-HALF,W+HALF);
 }
 // Mark only the artificial walking limits. Physical rocks, walls, piers
 // and boat hulls keep the same collision response for every loose body.
 const boundary=(...bounds)=>{physBox(...bounds).shoreBoundary=true;};
 boundary(W+64,W+66,-2,3,-HALF,W*.42-4);
 boundary(W+64,W+66,-2,3,W*.42+4,HARBOR.basin.z0);
 const shore=[HARBOR.basin.z0,HARBOR.quay.z0,...HARBOR.docks.flatMap(d=>[d.z0,d.z1]),HARBOR.quay.z1,W+HALF];
 for(let i=0;i+1<shore.length;i++){const end=harborWalkingLimit((shore[i]+shore[i+1])/2);boundary(end+.1,end+1,-1,.47,shore[i],shore[i+1]);}
}

function refreshPhysicalWorld(x,z){
 const key=cellKey(x,z);
 constructionMeshes(x,z);streamConstructionPhysics(x,z,player?.pos?.y??0);syncDoorRegion(x,z);
 if(STREETS_PHYS.region===key)return;
 STREETS_PHYS.region=key;
 const i=Math.floor(key/N),j=key%N,required=new Set();
 for(let a=Math.max(0,i-2);a<=Math.min(N-1,i+2);a++){
  for(let b=Math.max(0,j-2);b<=Math.min(N-1,j+2);b++){
   const block=blocks[a*N+b];
   for(const tile of STREET_TERRAIN.get(a*N+b)||[])required.add(tile);
   for(const floor of block.shopFloors||[])required.add(floor);
   for(const r of block.bld)if(!r.construction)required.add(r.compound||r);
   for(const r of block.residual)if(!r.construction)required.add(r.compound||r);
  }
 }
 for(const [r,body] of STREETS_PHYS.bodies){
  if(required.has(r))continue;
  physRemove(body);
  if(r.glazing){r.body=null;for(const p of r.parts)p.shapeOffset=null;}
  STREETS_PHYS.bodies.delete(r);
 }
 for(const r of required){
  if(STREETS_PHYS.bodies.has(r))continue;
  if(r.staticParts){STREETS_PHYS.bodies.set(r,staticPartsBody(r));continue;}
  if(r.sandTerrain){STREETS_PHYS.bodies.set(r,sandTerrainBody(r));continue;}
  if(r.cove){STREETS_PHYS.bodies.set(r,coveBody());continue;}
  if(r.faces){STREETS_PHYS.bodies.set(r,terrainBody(r));continue;}
  if(r.glazing){STREETS_PHYS.bodies.set(r,physicalParts(r));continue;}
  const top=Math.min(r.h||12,157),base=r.y0||0;
  if(top<=base||r.x1<=r.x0||r.z1<=r.z0)continue;
  let body;
  if(r.convex){
   const {verts,hull,center}=r.convex;
   body=new CANNON.Body({mass:0,material:r.asphalt?PH.mat.ground:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
   body.addShape(new CANNON.ConvexPolyhedron({vertices:verts.map(p=>new CV(p.x-center.x,p.y-center.y,p.z-center.z)),faces:hull}));
   body.position.set(center.x,center.y,center.z);PH.w.addBody(body);
  }else if(r.obb){
   const {p,q,w,h,d}=r.obb;
   body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
   body.addShape(new CANNON.Box(new CV(w/2,h/2,d/2)));
   body.position.set(p.x,p.y,p.z);
   body.quaternion.set(q.x,q.y,q.z,q.w);if(r.asphalt)body.material=PH.mat.ground;
   PH.w.addBody(body);
  }else if(r.radius){
   body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
   body.addShape(new CANNON.Cylinder(r.radius,r.radius,top-base,12));
   body.position.set((r.x0+r.x1)/2,(base+top)/2,(r.z0+r.z1)/2);
   PH.w.addBody(body);
  }else body=physBox(r.x0,r.x1,base,top,r.z0,r.z1);
  if(r.moving){body.type=CANNON.Body.KINEMATIC;body.allowSleep=false;}
  STREETS_PHYS.bodies.set(r,body);
 }
}
/* ---- particles / tracers ---- */
const parts=[];let pi=0;
function initParts(){for(let i=0;i<220;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),transparent:true,depthWrite:false}));sp.visible=false;scene.add(sp);parts.push({sp,life:0,age:0,v:new V3(),s0:1,s1:1,g:0,add:false});}}
function emit(x,y,z,vx,vy,vz,life,s0,s1,color,add,grav=0){const p=parts[pi=(pi+1)%parts.length];p.sp.visible=true;p.sp.position.set(x,y,z);p.v.set(vx,vy,vz);p.life=life;p.age=0;p.s0=s0;p.s1=s1;p.g=grav;p.add=add;p.sp.material.color.setHex(color);if(add)p.sp.material.color.multiplyScalar(2.5);p.sp.material.blending=add?THREE.AdditiveBlending:THREE.NormalBlending;}
function updParts(dt){for(const p of parts){if(!p.sp.visible)continue;p.age+=dt;if(p.age>=p.life){p.sp.visible=false;continue;}const k=p.age/p.life;p.v.y-=p.g*dt;p.sp.position.addScaledVector(p.v,dt);if(p.sp.position.y<.05&&p.g>0){p.sp.position.y=.05;p.v.multiplyScalar(.3);}p.sp.scale.setScalar(p.s0+(p.s1-p.s0)*k);p.sp.material.opacity=(1-k)*(p.add?1:.55);}}
const tracers=[];let ti=0;
function initTracers(){for(let i=0;i<24;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:new THREE.Color(3,2.4,1.2),transparent:true}));l.visible=false;l.frustumCulled=false;scene.add(l);tracers.push({l,t:0});}}
function tracer(a,b){const T=tracers[ti=(ti+1)%tracers.length];const p=T.l.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true;T.l.visible=true;T.t=.05;}
/* skid marks */
const SKID={mesh:null,n:0,max:600};
function initSkids(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SKID.max*12),3));const idx=[];for(let i=0;i<SKID.max;i++){const b=i*4;idx.push(b,b+2,b+1,b+1,b+2,b+3);}g.setIndex(idx);
 SKID.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));SKID.mesh.frustumCulled=false;scene.add(SKID.mesh);}
function skid(c,i,pos){const L=c.skidLast||(c.skidLast=[null,null,null,null]);const last=L[i];const y=pos.y+.018;if(last&&Math.hypot(pos.x-last.x,pos.z-last.z)<3){const dx=pos.x-last.x,dz=pos.z-last.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*.11,nz=dx/l*.11;const P=SKID.mesh.geometry.attributes.position,k=(SKID.n++%SKID.max)*4;
 P.setXYZ(k,last.x+nx,last.y,last.z+nz);P.setXYZ(k+1,last.x-nx,last.y,last.z-nz);P.setXYZ(k+2,pos.x+nx,y,pos.z+nz);P.setXYZ(k+3,pos.x-nx,y,pos.z-nz);P.needsUpdate=true;}L[i]={x:pos.x,y,z:pos.z};}
/* ---- audio ---- */
let ac=null,master,nbuf;
function initAudio(){
 try{
  ac=new(window.AudioContext||window.webkitAudioContext)();
  master=ac.createGain();master.gain.value=0;
  nbuf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  const d=nbuf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  globalThis.Soundscape.init(ac,master,nbuf);
 }catch(e){ac?.close();ac=null;}
}
function noise(dur,freq,vol){if(!ac||!master.gain.value||vol<.01)return;const s=ac.createBufferSource();s.buffer=nbuf;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;const g=ac.createGain();const t=ac.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(master);s.start(t,Math.random()*.5);s.stop(t+dur);}
function beep(f,dur,vol,type='square'){if(!ac||!master.gain.value)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;const t=ac.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur);}
let player;const distVol=(x,z,v)=>v*clamp(1-Math.hypot(x-player.pos.x,z-player.pos.z)/110,0,1);
/* ---- roster ---- */
let CAST={},ROLE={};
function pickChar(role){const l=ROLE[role]||ROLE.m;return pick(l);}
function pedRoleFor(B){const d=B?B.dist:'midtown';const r=Math.random();if(d==='beach'&&r<.45&&ROLE.beach)return'beach';if(d==='downtown'&&r<.35)return pick(['m','f'])==='m'?'mb':'fb';if(d==='docks'&&r<.3&&ROLE.work)return'work';if(B&&B.i===5&&B.j<=2&&r<.25&&ROLE.medic)return'medic';return r<.52?'m':'f';}
/* ---- game state ---- */
const peds=[],cops=[],gang=[],guards=[],pickups=[],helis=[],cars=[];let clerk=null;
let heat=0,wanted=0,evadeT=0,state='loading',deadT=0,deadKind='',shake=0,camYaw=0,lookYaw=0,lookPitch=0,time=0,robbing=null,lastShot=-99,shopOpen=false,heliT=0,hurtT=0;
const TH=[0,10,62,155,380,1150];
const LV={acc:[0,.34,.40,.47,.52,.57],dmg:[0,6,7,9,11,13],evade:[0,65,90,110,135,165],sees:[0,31,41,52,64,74],
 desc:['','LOCAL CHECK|A patrol is checking the report','MISDEMEANOR SEARCH|Patrols are canvassing the area','PRIORITY RESPONSE|Patrol supervisor · vehicle search','SWAT + HELICOPTER|Armored vans · searchlight tracking','CITYWIDE ALERT|Metro SWAT · air support']};
const WEAP={fist:{n:'FISTS',rate:.42},pistol:{n:'PISTOL',rate:.27,dmg:34,acc:.85,range:45},smg:{n:'SMG',rate:.085,dmg:17,acc:.7,range:40},shotgun:{n:'SHOTGUN',rate:.9,dmg:30,acc:.9,range:23,pel:7},rifle:{n:"CARBINE",rate:.155,dmg:39,acc:.86,range:80},sniper:{n:"PRECISION",rate:1.35,dmg:105,acc:.98,range:164}};
/* ---- HUD helpers ---- */
const toastEl=$('toast');let toastT=0,bannerT=0;
function toast(msg,ms=2000){globalThis.commonstreetAgentEvent?.('message',{text:msg});toastEl.textContent=msg;toastEl.classList.add('on');toastT=ms/1000;}
function banner(L){globalThis.commonstreetAgentEvent?.('wanted',{level:L});const[a,b]=LV.desc[L].split('|');const el=$('banner');el.innerHTML='';const bb=document.createElement('b');bb.textContent='★'.repeat(L)+' '+a;el.append(bb,document.createTextNode(b));el.classList.add('on');bannerT=3;}
function hurtFlash(){hurtT=.35;}
function levelOf(h){let L=0;for(let k=1;k<=5;k++)if(h>=TH[k])L=k;return L;}
function crime(amt,x,z,reported=false,options){fileWitnessReport(amt,x,z,reported,false,options);}
function damagePlayer(d){if(state!=='play')return;if(player.armor>0){const a=Math.min(player.armor,d*.7);player.armor-=a;d-=a;}player.hp-=d;globalThis.commonstreetAgentEvent?.('damage',{target:'player',health:player.hp});hurtFlash();}
/* ================= cars ================= */
function liveryOf(t){return t==='police'?'police':t==='taxi'?'taxi':t==='swat'?'swat':t==='amb'?'amb':'none';}
function spawnCar(type,x,z,h,driver){const s=CARSPEC[type],lv=liveryOf(type);const color=type==='taxi'?0xf2c200:lv!=='none'?0xffffff:pick(carColors);
 const M=makeCarMesh(type,color,lv);M.grp.userData.vehicleCoordinates=true;scene.add(M.grp);const mats=M.mats;
 const c={type,plate:mats[5].userData.plate,spec:s,mesh:M.grp,body3:M.body,beam:M.beam,rearGlow:M.rearGlow,bar:M.bar,mats,pos:new V3(x,0,z),vel:new V3(),h,speed:0,hp:s.hp,max:s.hp,driver,ai:null,route:null,burn:0,dead:false,wreckT:0,stuck:0,rev:0,wait:0,cd:rnd(1,2),siren:false,block:false,unit:null,phys:false,body:null,veh:null,upY:1,spin:0,steerA:0,lightsOn:!!driver};
 c.turnLamps=makeTurnLamps(s);M.grp.add(c.turnLamps.left,c.turnLamps.right);
 c.snowDepth=M.snowDepth;c.paintMaterial=M.paint;
 if(s.form==='roadster'){
  c.steeringWheel=makeRoadsterWheel(s);c.instruments=roadsterInstruments(s);
  M.grp.add(c.steeringWheel,c.instruments.group);updateRoadsterDials(c);
 }
 if(s.form){
  const profile=carGeo(type).pr,z=-s.L/2+s.tr+(s.form==='roadster'?-.14:.55*s.rg);
  c.stopLamp=new THREE.Mesh(unitBox,LENS.tailOff);c.stopLamp.scale.set(s.W*.19,.037,.049);
  c.stopLamp.position.set(0,profile.sect(z).pts[0][1]+.028,z);M.grp.add(c.stopLamp);
 }
 c.pos.y=groundY(x,z);M.grp.position.copy(c.pos);M.grp.rotation.y=h;updateVehicleSnow(c,0,true);cars.push(c);return c;}
function updateVehicleSnow(c,dt,opening=false){
 if(!opening && weather.snow===0 && c.snowDepth.value===0)return;
 const exposed=!weatherCover||c.pos.y+c.spec.r>=weatherCover.heightAt(c.pos.x,c.pos.z)-.25;
 if(opening)c.snowDepth.value=exposed?weather.snowCover*(c.driver?.28:1):0;
 else c.snowDepth.value=vehicleSnowDepth(c.snowDepth.value,weather,exposed,c.speed,!!c.driver,dt);
}
function paintCar(c,color){c.paintColor=color;if(c.hero){for(const root of [c.hero.shell,c.components?.section])root?.traverse(o=>{if(o.isMesh&&o.userData.lacquer)o.material.color.copy(lin(color));});}c.paintMaterial.color.copy(lin(color));c.mats[0]=c.paintMaterial;c.body3.material=c.mats.slice();}
function repairCar(c,color){
 c.hp=c.max;c.repainted=true;repairVehicleComponents(c);
 if(c.ownGeo){c.body3.geometry.dispose();c.body3.geometry=c.components&&!c.hero&&c.components.near?splitFleetGeometry(c.type).get('Frame'):carGeo(c.type).geo;c.ownGeo=false;}
 if(c.hero?.deformed){c.hero.shell.traverse(o=>{if(o.userData.undented){o.geometry.dispose();o.geometry=o.userData.undented;delete o.userData.undented;}});c.hero.deformed=false;}
 paintCar(c,color);
}
function removeCar(c){globalThis.ResidentCast?.releaseCar(c);PoliceDepartment.release(c.officer);c.mats[5].map.dispose();c.mats[5].dispose();c.paintMaterial.dispose();c.rearGlow.material.dispose();removeSeatedDriver(c);if(c.components)releaseVehicleComponents(c);removeHeroCoupe(c);physCarOff(c);scene.remove(c.mesh);if(c.ownGeo)c.body3.geometry.dispose();const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);}
function setCarLights(c,brake){const running=!!(c.driver||c===player.car)&&!c.dead;
 const on=running&&weather.headlights>.09;
 const head=on?LENS.headOn:LENS.headOff,tail=on?(brake?LENS.tailBrake:LENS.tailOn):(brake?LENS.tailBrake:LENS.tailOff);
 if(c.stopLamp)c.stopLamp.material=brake&&!c.dead?LENS.tailBrake:LENS.tailOff;
 c.rearGlow.material.opacity=(brake?.08:0)+weather.headlights*(brake?.15:.12);
 if(c.mats[3]!==head||c.mats[4]!==tail){c.mats[3]=head;c.mats[4]=tail;c.body3.material=c.mats.slice();}c.beam.visible=on;c.rearGlow.visible=running&&(brake||on);updateHeroLights(c);}
const _cqc=new THREE.Quaternion(),_cv3=new V3(),_cq90=new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),-Math.PI/2);
function updateHeadlights(c,dt){
 if(!c.beam.visible||!c.mesh.visible)return;
 c.beamTimer=(c.beamTimer||0)-dt;
 if(c.beamTimer>0)return;
 c.beamTimer=.12;
 const fx=Math.sin(c.h),fz=Math.cos(c.h),nose=c.spec.L/2+.05;
 const length=c===player.car?HEADLIGHT_RANGE:HEADLIGHT_SPILL_LENGTH;
 const x=c.pos.x+fx*nose,z=c.pos.z+fz*nose,y=c.pos.y+.45;
 let reach=length;
 for(const sign of [-1,1]){
  const side=sign*c.spec.W*.33,ax=x+fz*side,az=z-fx*side;
  reach=Math.min(reach,length*rayWorld(ax,az,ax+fx*length,az+fz*length,y,y));
 }
 c.headlightReach=reach;
 const spill=Math.min(HEADLIGHT_SPILL_LENGTH,reach);
 c.beam.scale.z=spill/HEADLIGHT_SPILL_LENGTH;c.beam.position.z=nose+spill*.5;
}
function syncCarMesh(c){if(c.phys){const b=c.body;_cqc.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w).multiply(_cq90);c.mesh.quaternion.copy(_cqc);_cv3.set(0,-c.spec.com,0).applyQuaternion(_cqc);c.mesh.position.set(b.position.x+_cv3.x,b.position.y+_cv3.y,b.position.z+_cv3.z);}
 else{c.mesh.position.set(c.pos.x,c.pos.y,c.pos.z);c.mesh.rotation.set(0,c.h,0);}}
function pushWheels(c,dt){
 if(!c.mesh.visible){
  for(const w of c.hero?.wheels||[])w.visible=false;
  return;
 }
 const s=c.spec;
 if(c.phys){
  const speed=Math.hypot(c.vel.x,c.vel.z),moving=c.body.sleepState!==CANNON.Body.SLEEPING;
  for(let i=0;i<4;i++){
   const w=c.veh.wheelInfos[i],road=w.raycastResult.body,contact=w.raycastResult.hitPointWorld;
   if(road)wheelContact(w.raycastResult,c.h+(w.isFrontWheel?w.steering:0),s);
   c.veh.updateWheelTransform(i);
   const t=w.worldTransform;
   if(c.hero)heroWheel(c,i,t.position,t.quaternion,true);
   else wheelPushQ(t.position,t.quaternion,s.wr/.335,s);
   if(c!==player.car)continue;
   if(moving&&road&&speed>4&&(w.skidInfo<.91||(i>=2&&c.hb))){
    if(w.rollingLoss==null)skid(c,i,contact);
    else if(c.skidLast)c.skidLast[i]=null;
    c.sliding=true;
   }else if(c.skidLast)c.skidLast[i]=null;
   if(moving&&road&&i>=2&&speed>7&&Math.random()<dt*(speed-6)*1.55){
    const sand=road.material===PH.mat.sand;
    emit(contact.x,contact.y+.07,contact.z,c.vel.x*.30+rnd(-.8,.8),rnd(.44,1.25),
     c.vel.z*.30+rnd(-.8,.8),sand?.48:.29,.19,sand?.88:.54,w.rollingLoss!=null&&!sand?0x70533c:sand?0xa28f72:0xa8bbcb,false,2);
   }
  }
  }else{
  c.spin+=c.speed*dt/s.wr;
  let i=0;
  for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
   _cv3.set(sx*(s.W/2-.14),s.wr,sz*s.wb).applyQuaternion(c.mesh.quaternion).add(c.mesh.position);
   if(c.hero)heroWheel(c,i,_cv3,c.mesh.quaternion,false);
   else wheelPush(_cv3.x,_cv3.y,_cv3.z,c.mesh.quaternion,0,c.spin,s.wr/.335,s);
   i++;
  }
 }
}
function damageCar(c,amt,playerCaused=false){if(c.dead)return;c.hp-=amt;globalThis.commonstreetAgentEvent?.('damage',{target:c.plate,health:c.hp});if(c.hp<=0)c.playerCaused=playerCaused;if(c.hp<=0){c.hp=0;c.dead=true;c.burn=4;const at=carDoorSpot(c);
 if(playerCaused && c!==player.car)reportTrafficDamage('destruction',c,c.pos,'Destroyed '+c.spec.modelName+' · '+c.plate);
 if(c.driver==='ai'&&at){c.driver=null;ejectPed(at.x,at.z,c.pos.x,c.pos.z,at.y,globalThis.ResidentCast?.releaseCar(c));}
 if(c.driver==='police'&&at)leavePoliceVehicle(c,at);
 setCarLights(c,false);if(c===player.car)toast("GET OUT! IT'S GONNA BLOW",1800);}}
const _inv=new THREE.Matrix4(),_lp=new V3();
function applyCarHits(){
 const impacts=new Map();
 for(const hit of PH.hits){
  const key=hit.car.body.id+':'+hit.other.id;
  if((impacts.get(key)?.iv||0)<hit.iv)impacts.set(key,hit);
 }
 PH.hits.length=0;
 for(const impact of impacts.values())onCarHit(impact);
}
function onCarHit(h){const c=h.car,o=h.other;if(!cars.includes(c))return;const oc=o?.car,iv=h.iv;if(iv<3)return;
 const previous=c.lastHit||(c.lastHit=new Map());
 const old=previous.get(o.id);
 if(old&&time-old.time<.24&&iv<old.speed*1.32)return;
 if(previous.size>35)previous.clear();
 previous.set(o.id,{time,speed:iv});
 globalThis.commonstreetAgentEvent?.('collision',{vehicle:c.plate,other:oc?.plate??null,impactSpeed:iv,position:{x:h.px,y:h.py,z:h.pz}});
 const massShare=o.mass>0?o.mass/(c.spec.mass+o.mass):1;
 const closing=iv*massShare;
 const dmg=Math.max(0,closing-2.05)*.99+Math.max(0,closing-7)**2*.082;
 const playerDroveInto=c===player.car && h.approachSpeed>2.4 && h.approachSpeed>=(h.otherApproach||0);
 const otherPlayerDroveIn=oc && oc===player.car && h.otherApproach>2.4 && h.otherApproach>=h.approachSpeed;
 if(dmg>0)damageCar(c,dmg,playerDroveInto || otherPlayerDroveIn);
 if(playerDroveInto && iv>4.5 && !o.prop && Math.abs(h.ny)<.62){
  const at={x:h.px,y:c.pos.y,z:h.pz};
  reportTrafficDamage(oc?'collision':'property',oc||o,at,oc?'Collision with '+oc.spec.modelName+' · '+oc.plate:'Vehicle hit a fixed roadside structure.');
 }
 if(iv>4.5&&c.mesh.visible){c.mesh.updateMatrixWorld();_inv.copy(c.mesh.matrixWorld).invert();_lp.set(h.px,h.py,h.pz).applyMatrix4(_inv);if(c.components)impactVehicleGlass(c,_lp,closing);_lp.y=clamp(_lp.y,c.spec.gc+.2,c.spec.r-.1);carDent(c,_lp.x*1.05,_lp.y,_lp.z*1.02,Math.min(.28,Math.max(0,(closing-1.2)*.018)));
  if(iv>7)for(let k=0;k<6;k++)emit(h.px,h.py+.3,h.pz,rnd(-3,3),rnd(1,4),rnd(-3,3),.4,.06,.05,0xffd29a,true,9);}
 if(iv>5){globalThis.Soundscape?.event('crash',{x:h.px,y:h.py,z:h.pz},iv/16);if(c===player.car||oc===player.car){shake=Math.max(shake,Math.min(1,iv/20));if(c===player.car&&iv>16)damagePlayer((iv-16)*.9);}}
 if(oc&&(c===player.car||oc===player.car)){const other=c===player.car?oc:c;if(other.driver==='police'&&iv>7&&(playerDroveInto||otherPlayerDroveIn))crime(22,other.pos.x,other.pos.z,true,{kind:'Ramming patrol',threat:iv>11});if(other.driver==='ai'&&iv>6)other.angry=4;}}
function onPropHit(p,iv,c){
 if(c===player.car&&iv>2.4){
  fileWitnessReport(iv>7?24:16,p.renderPosition.x,p.renderPosition.z,false,true);
  if(Math.hypot(c.vel.x,c.vel.z)>1.5)reportTrafficDamage('property',p,p.renderPosition,'Struck a '+p.t.replaceAll('-',' ')+'.');
 }
 globalThis.Soundscape?.event(p.t==='lamp'||p.t==='hydrant'?'metal':'wood',p.renderPosition,iv/14);
}
function explode(c){c.burn=0;c.wreckT=0;c.mats[0]=burntMat;c.mats[1]=burntMat;c.body3.material=c.mats.slice();if(c.bar){c.bar.r.material=SIREN.offR;c.bar.b.material=SIREN.offB;}c.beam.visible=c.rearGlow.visible=false;
 if(c.hero){for(const root of [c.hero.shell,...(c.components?.joints.values()||[])].map(p=>p.part||p))root.traverse(o=>{if(o.isMesh){o.material.dispose();o.material=burntMat;}});}
 updateHeroLights(c);
 if(c===player.car)player.hp=0;explodeAt(c.pos.x,c.pos.z,9,c);if(c.phys){c.body.wakeUp();c.body.applyImpulse(new CV(rnd(-1,1)*c.spec.mass*1.2,c.spec.mass*4.5,rnd(-1,1)*c.spec.mass*1.2),new CV(rnd(-1,1),.5,rnd(-1,1)));}}
function explodeAt(x,z,r,src,y=src?.pos.y??groundY(x,z),playerCaused=!!src?.playerCaused){
 globalThis.commonstreetAgentEvent?.('explosion',{position:{x,y,z},radius:r});
 // A near-ground world event can remove pavement. Commit the contact
 // surface during the next simulation step, outside the solver.
 globalThis.VerveSite?.ground?.impact(x,y,z);
 const distance=p=>Math.hypot(p.x-x,p.y-y,p.z-z);
 const exposed=p=>rayWorld(x,z,p.x,p.z,y+.8,p.y+.8)>=1;for(let k=0;k<34;k++)emit(x,y+1,z,rnd(-8,8),rnd(3,12),rnd(-8,8),rnd(.5,1.1),2,6,pick([0xffa030,0xff6020,0xffd060]),true,6);
 for(let k=0;k<18;k++)emit(x+rnd(-1,1),y+1.5,z+rnd(-1,1),rnd(-2,2),rnd(2,5),rnd(-2,2),rnd(1.8,3.2),3,11,0x2a2624,false);
 boomL.position.set(x,y+3,z);boomL.intensity=30;noise(1.6,480,distVol(x,z,1));const dP=distance(player.pos);shake=Math.max(shake,clamp(1-dP/60,0,1));
 if(!player.car&&dP<r&&exposed(player.pos)){damagePlayer(80*(1-dP/r));knockPlayer((player.pos.x-x)/(dP||1)*8,6,(player.pos.z-z)/(dP||1)*8);}
 for(const o of cars){if(o===src)continue;const d=distance(o.pos);if(d<r&&exposed(o.pos)){damageCar(o,70*(1-d/r)+10,playerCaused);if(!o.phys)physCarOn(o);}}
 physImpulseRadial(x,y+.5,z,r*1.5,12000,src&&src.body);
 for(const p of peds)if(!p.dead&&distance(p.pos)<r&&exposed(p.pos))killPed(p,(p.pos.x-x)*2,6,(p.pos.z-z)*2,playerCaused);
 for(const arr of[cops,gang,guards,departmentPeople])for(const u of arr)if(!u.dead&&distance(u.pos)<r&&exposed(u.pos))hitUnit(u,999,u.pos.x-x,u.pos.z-z,false,true,null,playerCaused);
 scare(x,z,45);}
/* ---- driving ---- */
function kinematicDrive(c,thr,steer,dt){
 rememberCarPose(c);
 const s=c.spec;const tgt=thr*s.max;c.speed+=(clamp(tgt-c.speed,-12*dt,6*dt));c.h+=steer*clamp(c.speed/7,-1,1)*1.6*dt;const fx=Math.sin(c.h),fz=Math.cos(c.h),step=c.speed*dt,x=c.pos.x+fx*step,z=c.pos.z+fz*step;
 const nose=Math.sign(step)*s.L*.5;
 if(step&&rayWorld(c.pos.x+fx*nose,c.pos.z+fz*nose,x+fx*nose,z+fz*nose,c.pos.y+s.hb,c.pos.y+s.hb,.10)<1)c.speed=0;
 else{c.pos.x=x;c.pos.z=z;c.pos.y=groundY(x,z,c.pos.y);}
 c.vel.set(Math.sin(c.h)*c.speed,0,Math.cos(c.h)*c.speed);}
function drive(c,thr,steer,hb,dt){c.hb=hb;if(c.phys)physCarControl(c,thr,steer,hb,dt);else kinematicDrive(c,Math.max(0,thr),steer,dt);if(c.driver)setCarLights(c,c.braking||thr<0&&c.speed>1);}
function blockedAhead(c){const fx=Math.sin(c.h),fz=Math.cos(c.h);const chk=(x,z,w)=>{const dx=x-c.pos.x,dz=z-c.pos.z,f=dx*fx+dz*fz;if(f<1.5||f>10)return false;return Math.abs(dx*fz-dz*fx)<(w||2.3);};
 for(const o of cars)if(o!==c&&Math.abs(c.pos.y-o.pos.y)<1.8&&chk(o.pos.x,o.pos.z))return true;if(!player.car&&Math.abs(c.pos.y-player.pos.y)<1.8&&chk(player.pos.x,player.pos.z,1.8))return true;
 for(const p of peds)if(!p.dead&&Math.abs(c.pos.y-p.pos.y)<1.8&&chk(p.pos.x,p.pos.z,1.8))return true;return false;}
function followGradeRoad(c,dt){
 const lane=c.ai.grade,sections=lane.route.sections;
 const s=sections[lane.index],next=lane.direction>0?s.b:s.a;
 const dx=lane.route.axis==='ew'?lane.direction:0,dz=dx?0:lane.direction;
 const remaining=(lane.exit[0]*CELL-c.pos.x)*dx+(lane.exit[1]*CELL-c.pos.z)*dz;
 let target=9*weather.trafficPace;
 if(remaining<42){
  if(!lane.handoff){
   lane.handoff={a:[lane.exit[0]-dx,lane.exit[1]-dz],b:lane.exit,incomingOffset:lane.route.width*.225};
   lane.handoff.movement=planMovement(lane.handoff);
  }
  const m=c.ai.movement=lane.handoff.movement,gap=approachGap(c,m);
  if(!canEnter(c,m,gap,dt)){
   const available=Math.max(0,gap-.57);
   target=Math.min(target,Math.sqrt(5.6*weather.trafficPace*available),available*1.3);
  }
  if(remaining<TURN_EXTENT && m.committed){
   c.ai=lane.handoff;aiTraffic(c,dt);return;
  }
 }
 const laneOffset=-lane.direction*s.half*.45;
 const x=next.x+s.side.x*laneOffset,z=next.z+s.side.z*laneOffset;
 if(Math.hypot(x-c.pos.x,z-c.pos.z)<5){
  const index=lane.index+lane.direction;
  if(index<0||index>=sections.length){
   const node=nearestNode(next),tangent=lane.route.curve.getTangentAt(index<0?0:1).multiplyScalar(lane.direction);
   const options=neighbors(node).sort((a,b)=>(b[0]-a[0])*tangent.x+(b[1]-a[1])*tangent.z);
   c.ai={a:node,b:options[0]};return;
  }
  lane.index=index;return followGradeRoad(c,dt);
 }
 c.indicating=lane.handoff?.movement.turn||0;trafficDrive(c,obstacleSpeed(c,target),{x,z},dt);
}
function aiPolice(c,dt){
 if(!c.dispatched){c.siren=false;aiTraffic(c,dt);return;}
 if(c.radioAckAt&&time>=c.radioAckAt){
  c.radioAckAt=0;PoliceDepartment.radio(c.officer.callSign,'Copy. En route.','assigned');
 }
 if(c.closure&&drivePoliceClosure(c,dt))return;
 const playerTarget=player.car?.pos||player.pos,L=wanted;
 const see=patrolIdentifies(c.pos,playerTarget,c.h,LV.sees[L]*1.22,L);
 const target=see?playerTarget:LAW.seen?LAW.anchor:unitSearchTarget(c);
 const distance=dist2(c.pos,target),clear=Math.abs(c.pos.y-target.y)<3&&los(c.pos,target);
 const port=workingPortAt(c.pos),destination=workingPortAt(target);
 const street=roadForTraffic(target,c.h);
 const access=!destination&&patrolStreetAccess(target,c.pos);
 const tracking=see||LAW.seen,pedestrian=!tracking||!player.car;
 c.siren=see||LAW.seen||distance>46;
 if(c.phys&&c.upY<.4){disembarkPolice(c);return;}
 const nearAccess=access&&!street&&dist2(c.pos,access.goal)<8;
 const queued=Math.abs(c.speed)<.8&&blockedAhead(c)&&distance<135;
 c.policeWait=queued?(c.policeWait||0)+dt:0;
 const walkFromQueue=!tracking&&c.policeWait>2.4;
 if(pedestrian&&Math.abs(c.pos.y-target.y)<3&&(!tracking&&distance<19||clear&&distance<15||nearAccess||walkFromQueue)){
  const door=carDoorSpot(c);
  if(door){
   drive(c,Math.abs(c.speed)>1.35?-1:0,0,Math.abs(c.speed)<1.35,dt);
   if(Math.abs(c.speed)<1.45)disembarkPolice(c,door);
   return;
  }
 }
 const top=see||LAW.seen?[0,26,31,35,38,40][L]:distance>45?25:12;
 const aim=port||destination&&c.pos.z>W-8?patrolWaypoint(c,target):target;
 const diff=wrapA(Math.atan2(aim.x-c.pos.x,aim.z-c.pos.z)-c.h);
 const direct=port||destination&&c.pos.z>W-8||see&&player.car&&street&&!street.restricted&&distance<34&&
  rayWorld(c.pos.x,c.pos.z,aim.x,aim.z,c.pos.y+.7,(aim.y??c.pos.y)+.7,.83)>=1&&Math.abs(diff)<1.15;
 if(c.rev>0){
  c.rev-=dt;drive(c,-.56,diff>0?-1:1,false,dt);return;
 }
 const blocked=Math.abs(c.speed)<.7&&distance>13&&(Math.abs(diff)>1.7||!blockedAhead(c));
 c.stuck=blocked?c.stuck+dt:0;
 if(c.stuck>1.9){c.stuck=0;c.rev=.9;c.ai=null;}
 if(direct){
  c.ai=null;
  const speed=Math.abs(diff)>.48?Math.min(top,10):top;
  trafficDrive(c,obstacleSpeed(c,speed),aim,dt);
 }else{
  const goal=destination?freightGateNode(target.x,destination):target;
  aiTraffic(c,dt,access?{...access,speed:top}:{goal,speed:top});
 }
 if(!see&&!LAW.seen)checkSearchArea(c,dt,23);
 if(see&&lawCanFire()&&distance<30&&Math.abs(c.speed)<13){
  c.cd-=dt;
  if(c.cd<=0){c.cd=rnd(.95,1.5);unitShootFrom(c.pos.x,c.pos.y+1.3,c.pos.z,LV.acc[L]*.72,LV.dmg[L],c.officer);}
 }
}

function patrolStreetAccess(target,from){
 const [i,j]=nearestNode(target),x=i*CELL,z=j*CELL;
 if(target.x<MINX||target.x>W+7||target.z<MINZ||target.z>W+7)return null;
 const eastWest=Math.abs(target.z-z)<=Math.abs(target.x-x);
 const along=eastWest?target.x:target.z;
 const part=clamp(Math.floor(along/CELL),0,N-1);
 const a=eastWest?[part,j]:[i,part],b=eastWest?[part+1,j]:[i,part+1];
 const low=eastWest?from.x<along:from.z<along;
 const goal={x:eastWest?along:x,y:target.y,z:eastWest?z:along};
 return {goal,approach:low?a:b,cross:low?b:a};
}

function disembarkPolice(c,at=carDoorSpot(c)){
 if(!at)return;
 const unit=leavePoliceVehicle(c,at);
 if(!unit)return;
 unit.car=c;c.returningOfficer=unit;c.policeWait=0;
 c.siren=false;c.block=false;c.closure=null;
 PoliceDepartment.bindings.set(unit.officer.personId,'Area search');
}

function leavePoliceVehicle(c,at){
 const member=c.officer;
 const unit=spawnUnit(c.unit||'cop',at.x,at.z,'law',true,at.y,member);
 c.officer=null;c.driver=null;c.ai=null;c.siren=false;c.dispatched=false;
 setCarLights(c,false);
 if(!unit){PoliceDepartment.release(member);return null;}
 unit.sceneLead=c.sceneLead;unit.search=c.search;
 return unit;
}

function movePoliceFoot(unit,goal,speed,dt){
 const at=unit.pos;
 const clear=rayWorld(at.x,at.z,goal.x,goal.z,at.y+1,(goal.y??at.y)+1,.34,false)>=1;
 if(clear)unit.detour=null;
 else if(!unit.detour||dist2(at,unit.detour)<1.2||time>=unit.detourUntil){
  const block=blocks[cellKey(at.x,at.z)];
  const points=[[block.x0+1,block.z0+1],[block.x0+1,block.z1-1],[block.x1-1,block.z0+1],[block.x1-1,block.z1-1]];
  const nx=Math.round(at.x/CELL)*CELL,nz=Math.round(at.z/CELL)*CELL;
  points.push([nx,at.z],[at.x,nz],[nx,nz]);
  let cost=Infinity;unit.detour=null;
  for(const [x,z] of points){
   const d=Math.hypot(at.x-x,at.z-z);
   if(d<1.2||rayWorld(at.x,at.z,x,z,at.y+1,at.y+1,.34,false)<1)continue;
   const score=d+Math.hypot(goal.x-x,goal.z-z)*1.3;
   if(score>=cost)continue;
   cost=score;unit.detour={x,z};
  }
  unit.detourUntil=time+4;
 }
 const target=unit.detour||goal,dx=target.x-at.x,dz=target.z-at.z,d=Math.hypot(dx,dz);
 const step=Math.min(d,speed*dt);
 if(d>.03){
  at.x+=dx/d*step;at.z+=dz/d*step;
  const wall=collideWorld(at,.33);
  if(wall){
   unit.wallSide??=Math.sign(dz*wall[0]-dx*wall[1])||1;
   at.x-=wall[1]*unit.wallSide*step;at.z+=wall[0]*unit.wallSide*step;collideWorld(at,.33);
  }else if(clear)unit.wallSide=null;
  unit.c.yaw=lerpA(unit.c.yaw,Math.atan2(dx,dz),1-Math.exp(-dt*9));
 }
 return d>.24?speed:0;
}

function rejoinPoliceVehicle(unit){
 const car=unit.car;
 car.returningOfficer=null;unit.car=null;
 car.officer=unit.officer;unit.officer=null;
 car.driver='police';car.ai=null;car.dispatched=false;
 PoliceDepartment.bindings.set(car.officer.personId,'Motor patrol');
 removeUnit(unit,cops);
}
/* ================= people ================= */
const PAVEMENT_CENTRE=1.7;
function perim(B,d=PAVEMENT_CENTRE){return{x0:B.x0+d,x1:B.x1-d,z0:B.z0+d,z1:B.z1-d};}
function perimPos(R,t){const w=R.x1-R.x0,h=R.z1-R.z0,L=2*(w+h);t=((t%L)+L)%L;if(t<w)return[R.x0+t,R.z0];t-=w;if(t<h)return[R.x1,R.z0+t];t-=h;if(t<w)return[R.x1-t,R.z1];t-=w;return[R.x0,R.z1-t];}
function perimT(R,x,z){const w=R.x1-R.x0,h=R.z1-R.z0,cx=clamp(x,R.x0,R.x1),cz=clamp(z,R.z0,R.z1);const dT=cz-R.z0,dR=R.x1-cx,dB=R.z1-cz,dL=cx-R.x0,m=Math.min(dT,dR,dB,dL);
 if(m===dT)return cx-R.x0;if(m===dR)return w+(cz-R.z0);if(m===dB)return w+h+(R.x1-cx);return 2*w+h+(R.z1-cz);}
function nearBlock(min,max){const c=blocks.filter(B=>{if(B.omitted)return false;const d=Math.hypot((B.x0+B.x1)/2-player.pos.x,(B.z0+B.z1)/2-player.pos.z);return d>min&&d<max;});return c.length?pick(c):null;}
const personScreenPoint=new V3();
function personInView(x,y,z){
 const point=personScreenPoint.set(x,y+.9,z).project(camera);
 if(point.z<-1||point.z>1||Math.abs(point.x)>1.14||Math.abs(point.y)>1.18)return false;
 const eye=camera.position;
 return rayWorld(eye.x,eye.z,x,z,eye.y,y+.9,0,false)>=1||
  rayWorld(eye.x,eye.z,x,z,eye.y,y+1.55,0,false)>=1;
}
function updatePersonVisibility(root,pos,distance,range){
 const near=distance<range+(root.visible?18:0);
 if(near!==root.visible&&!personInView(pos.x,pos.y,pos.z))root.visible=near;
 return root.visible;
}
function relocatePed(p,stand){
 if(time<(p.retryPlacementAt||0))return false;
 p.retryPlacementAt=time+1;
 if(p.c.root.visible&&personInView(p.pos.x,p.pos.y,p.pos.z))return false;
 for(let tries=0;tries<8;tries++){
  const block=nearBlock(120,205);
  if(!block)break;
  const route=perim(block),t=rnd(0,2*(route.x1-route.x0+route.z1-route.z0));
  const [x,z]=perimPos(route,t),d=Math.hypot(x-player.pos.x,z-player.pos.z);
  if(d<132||d>218||personInView(x,groundY(x,z),z))continue;
  placePed(p,block,stand,{t});
  return true;
 }
 return false;
}
function attachPed(p){p.cross=null;p.crossAfter=time+4;const B=blocks[clamp(Math.floor(p.pos.x/CELL),0,N-1)*N+clamp(Math.floor(p.pos.z/CELL),0,N-1)];p.R=perim(B);p.t=perimT(p.R,p.pos.x,p.pos.z);p.mode='walk';}
function newPedChar(p,B){delete p.streetHome;newStreetIdentity(p);if(p.c)removeChar(p.c);let role=pedRoleFor(B);if(role==='mb')role=ROLE.mb?'mb':'m';if(role==='fb')role=ROLE.fb?'fb':'f';const name=pickChar(role);p.c=makeChar(name,{});p.c.root.visible=false;p.tough=CAST[name]==='m'&&Math.random()<.3||CAST[name]==='gang';p.fem=/Female/.test(name);}
function placePed(p,B,stand,{t=rnd(0,200),visible=false}={}){newPedChar(p,B);globalThis.ResidentCast?.assign(p,B.dist);assignCivilianIdentity(p);p.cross=null;p.crossAfter=time+3;p.R=perim(B);p.t=t;const [x,z]=perimPos(p.R,t);p.pos.set(x,groundY(x,z),z);p.c.root.position.copy(p.pos);p.c.root.visible=visible;p.mode='walk';p.dead=false;p.hp=60;p.dir=Math.random()<.5?1:-1;p.spd=rnd(1.15,1.55)*(p.c.resident?.performance?.gait||(p.fem?.95:1));p.cash=rint(5,80);p.fleeT=0;p.downT=0;p.c.talk=0;
 if(dist2(p.pos,player.pos)>55&&Math.random()<.045&&!peds.some(other=>other!==p&&other.bag&&dist2(other.pos,p.pos)<65))givePedestrianBag(p);
 if(stand){p.mode='stand';p.standT=rnd(8,25);p.c.yaw=rnd(0,6);}
 Pavement.seed(p);}
function scare(x,z,r){for(const p of peds){if(p.dead||p.mode==='fight')continue;const dx=p.pos.x-x,dz=p.pos.z-z,d=Math.hypot(dx,dz);if(d<r){
  if(p.mode==='fallen'||p.mode==='gettingUp')continue;
  if(p.startles&&p.c.resident){p.mode='cower';p.cowerT=.65+p.c.resident.performance.attention*.2;p.startledAt=new V3(x,p.pos.y,z);p.c.talk=0;globalThis.ResidentMotion?.play(p.c,'step_back');continue;}
  p.mode='flee';p.c.talk=0;p.fleeT=rnd(5,8);const a=Math.atan2(dx,dz)+rnd(-.6,.6);p.fv.set(Math.sin(a),0,Math.cos(a));}}}
function killPed(p,vx,vy,vz,crimeIt,dropLoot=true){if(p.dead)return;p.dead=true;p.mode='down';p.downT=0;p.c.hands=0;p.c.talk=0;ragdoll(p.c,vx,vy,vz);if(dropLoot)dropCash(p.pos.x,p.pos.z,p.cash,p.pos.y);p.cash=0;if(crimeIt){registerIncident('Homicide',p.pos,{victim:p});crime(34,p.pos.x,p.pos.z,false,{kind:'Homicide'});}}
function hitPed(p,dmg,dx,dz,melee){if(p.dead)return;p.hp-=dmg;globalThis.commonstreetAgentEvent?.('damage',{target:p.personId,health:p.hp});const l=Math.hypot(dx,dz)||1;
 if(p.hp<=0){killPed(p,dx/l*(melee?3:4),melee?2:1.5,dz/l*(melee?3:4),false);registerIncident('Homicide',p.pos,{victim:p,handContact:melee,vehicle:player.car});crime(melee?30:37,p.pos.x,p.pos.z,false,{kind:'Homicide',threat:!melee});return;}
 crime(melee?3:10,p.pos.x,p.pos.z);
 if((melee||p.c.resident&&globalThis.ResidentMotion?.duration('get_up'))&&p.hp<=30&&!p.c.body&&p.mode!=='gettingUp'){
  p.mode='fallen';p.downT=0;p.c.talk=p.c.guard=p.c.hands=0;delete p.c.residentTake;ragdoll(p.c,dx/l*1.4,.65,dz/l*1.4);return;
 }
 if(melee&&p.tough){p.mode='fight';p.fightCd=.6;}else{p.mode='flee';p.fleeT=rnd(5,8);const a=Math.atan2(p.pos.x-player.pos.x,p.pos.z-player.pos.z);p.fv.set(Math.sin(a),0,Math.cos(a));}p.pos.x+=dx/l*.25;p.pos.z+=dz/l*.25;}
function ejectPed(x,z,fromX,fromZ,y=0,personId=null){let best=null,bd=-1;for(const p of peds){if(streetPedReserved(p)||LAW.recognition.has(p.personId))continue;const d=dist2(p.pos,player.pos)+(p.dead?500:0);if(d>bd){bd=d;best=p;}}if(!best)return;
 newStreetIdentity(best);if(best.c)removeChar(best.c);best.c=makeChar(pickChar(Math.random()<.5?'m':'f'),{});globalThis.ResidentCast?.assign(best,'any',personId);assignCivilianIdentity(best);best.dead=false;best.hp=60;best.pos.set(x,y,z);best.c.root.position.copy(best.pos);best.mode='flee';best.fleeT=6;const a=Math.atan2(x-fromX,z-fromZ);best.fv.set(Math.sin(a),0,Math.cos(a));best.cash=rint(10,60);return best;}
function carHitsBody(pos,r,sx=pos.x,sz=pos.z){
 let first=null,earliest=Infinity;
 for(const c of cars){
  if(c.vel.x*c.vel.x+c.vel.z*c.vel.z<16)continue;
  const start=c.motionStart;
  if(!start||start.time!==(typeof time==='number'?time:0)){
   if(bodyInsideCar(c,pos,r)&&earliest>1){first=c;earliest=1;}
   continue;
  }
  const reach=(c.spec.L+c.spec.W)/2+r;
  if(Math.min(sx,pos.x)>Math.max(start.x,c.pos.x)+reach||Math.max(sx,pos.x)<Math.min(start.x,c.pos.x)-reach||
     Math.min(sz,pos.z)>Math.max(start.z,c.pos.z)+reach||Math.max(sz,pos.z)<Math.min(start.z,c.pos.z)-reach||
     pos.y>Math.max(start.y,c.pos.y)+c.spec.r||pos.y+1.6<Math.min(start.y,c.pos.y))continue;
  const dx=pos.x-sx-(c.pos.x-start.x),dz=pos.z-sz-(c.pos.z-start.z);
  const yaw=start.h+.5*Math.atan2(Math.sin(c.h-start.h),Math.cos(c.h-start.h));
  const hit=sweepFootprint(sx,sz,dx,dz,r,start.x,start.z,c.spec.W/2,c.spec.L/2,yaw);
  if(hit&&hit.t<earliest){
   const y=start.y+(c.pos.y-start.y)*hit.t;
   if(pos.y<=y+c.spec.r&&pos.y+1.6>=y){first=c;earliest=hit.t;}
  }else if(earliest>1&&bodyInsideCar(c,pos,r)){first=c;earliest=1;}
 }
 return first;
}
function bodyInsideCar(k,pos,r){if(pos.y>k.pos.y+k.spec.r||pos.y+1.6<k.pos.y)return false;const dx=pos.x-k.pos.x,dz=pos.z-k.pos.z;const fx=Math.sin(k.h),fz=Math.cos(k.h);const f=dx*fx+dz*fz,l=dx*fz-dz*fx;return Math.abs(f)<k.spec.L/2+r&&Math.abs(l)<k.spec.W/2+r;}
function updPeds(dt){const pp=player.car?player.car.pos:player.pos;
 for(const p of peds){const c=p.c;const dP=dist2(p.pos,pp);
  if(c.streetAsleep&&(p.dead||c.body)){scene.add(c.root);c.streetAsleep=false;}
  if(p.dead){p.downT+=dt;if(c.body){p.pos.set(c.body.position.x,Math.max(0,c.body.position.y-.55),c.body.position.z);}updChar(c,0,dt,dP<95);if(p.downT>30&&dP>132&&!streetPedReserved(p))relocatePed(p,false);continue;}
  if(p.streetHome&&dP>(typeof QUALITY!=='undefined'&&QUALITY.mobileAuto?86:155)&&(p.mode==='walk'||p.mode==='stand')&&!streetPedReserved(p)){
   c.root.visible=false;
   if(c.root.parent===scene){scene.remove(c.root);c.streetAsleep=true;}
   continue;
  }
  if(c.streetAsleep){scene.add(c.root);c.streetAsleep=false;}
  if(dP>240&&!p.streetHome&&!streetPedReserved(p)&&!LAW.recognition.has(p.personId)&&relocatePed(p,Math.random()<.22))continue;
  // Accumulate elapsed animation time for distant walkers. Nearby reactions,
  // hurt actors and street crossings still step at the physics cadence.
  const ox=p.pos.x,oz=p.pos.z;
  const walking=p.mode==='walk';
  if(p.mode==='stand'&&dP<32&&!p.c.talk)Pavement.glance(p,dt);
  else if(!walking)p.pavementLook=0;
  if(p.mode==='fallen'){
   p.downT+=dt;if(c.body)p.pos.set(c.body.position.x,groundY(c.body.position.x,c.body.position.z,p.pos.y),c.body.position.z);
   if(p.downT<1.15){updChar(c,0,dt,dP<85);continue;}
   releaseRagdoll(c);p.mode='gettingUp';p.downT=0;c.root.position.copy(p.pos);globalThis.ResidentMotion?.play(c,'get_up');
  }
  if(p.mode==='gettingUp'){
   p.downT+=dt;
   if(p.downT>=(globalThis.ResidentMotion?.duration('get_up')||3)){p.downT=0;attachPed(p);p.spd=Math.min(p.spd,.92);globalThis.ResidentMotion?.play(c,'hurt_walk',true);}
  }
  else if(p.mode==='flee'){p.fleeT-=dt;Pavement.run(p,p.fem?4.6:5.4,dt);c.hands=0;const n=collideWorld(p.pos,.3,{startX:ox,startZ:oz});if(n){const a=Math.atan2(p.fv.x,p.fv.z)+(Math.random()<.5?1.5:-1.5);p.fv.set(Math.sin(a),0,Math.cos(a));}if(p.fleeT<=0)attachPed(p);}
  else if(p.mode==='fight'){const dx=player.pos.x-p.pos.x,dz=player.pos.z-p.pos.z,d=Math.hypot(dx,dz);c.guard=1;
   if(player.car||d>25||state!=='play'){p.mode='flee';p.fleeT=4;c.guard=0;}
   else if(d>1.25){p.pos.x+=dx/d*4.5*dt;p.pos.z+=dz/d*4.5*dt;collideWorld(p.pos,.3);}
   else{p.fightCd-=dt;if(p.fightCd<=0){p.fightCd=rnd(.7,1.1);c.punch=0;if(Math.random()<.6){damagePlayer(7);staggerPlayer(dx,dz);noise(.12,280,.45);}}}
   c.yaw=lerpA(c.yaw,Math.atan2(dx,dz),1-Math.exp(-12*dt));}
  else if(p.mode==='cower'){c.hands=1;p.cowerT-=dt;if(p.cowerT<=0){c.hands=0;p.mode='flee';p.fleeT=6;const from=p.startledAt||player.pos;p.startledAt=null;const a=Math.atan2(p.pos.x-from.x,p.pos.z-from.z);p.fv.set(Math.sin(a),0,Math.cos(a));}}
  else if(p.mode==='encounter'){/* The encounter owns movement and gaze until this pedestrian leaves. */}
  else if(p.mode==='stand'){p.standT-=dt;if(p.standT<=0){p.mode='walk';c.talk=0;attachPed(p);}}
  else Pavement.walk(p,dt,dP);
  if(!walking&&dP<25&&p.c.resident&&(ox!==p.pos.x||oz!==p.pos.z)&&p.mode!=='encounter')globalThis.ResidentContact?.push(p.pos,.245,p.pos.y,{startX:ox,startZ:oz},p);
  const hit=carHitsBody(p.pos,.3,ox,oz);if(hit&&time>=(p.impactUntil||0)){const s=Math.hypot(hit.vel.x,hit.vel.z);p.impactUntil=time+.8;p.hp-=Math.max(4,(s-2)*5);if(p.hp<=0)killPed(p,hit.vel.x*1.1,2+s*.25,hit.vel.z*1.1,false);else{scare(p.pos.x,p.pos.z,3);const startX=p.pos.x,startZ=p.pos.z;p.pos.x+=hit.vel.x/s*.65;p.pos.z+=hit.vel.z/s*.65;collideWorld(p.pos,.3,{startX,startZ});}if(hit===player.car){reportTrafficDamage('pedestrian',p,p.pos,'Vehicle struck a pedestrian.');if(p.dead)registerIncident('Homicide',p.pos,{victim:p,vehicle:hit});scare(p.pos.x,p.pos.z,18);crime(p.dead?36:18,p.pos.x,p.pos.z,false,{kind:p.dead?'Homicide':'Hit and run'});shake=Math.max(shake,.3);}noise(.2,400,distVol(p.pos.x,p.pos.z,.6));if(p.dead)continue;}
  Pavement.carContact(p,ox,oz);
  const mx=p.pos.x-ox,mz=p.pos.z-oz,spd=Math.hypot(mx,mz)/Math.max(dt,1e-4);if(spd>.2&&p.mode!=='fight')c.yaw=lerpA(c.yaw,Math.atan2(mx,mz),1-Math.exp(-9*dt));
  const gy=groundY(p.pos.x,p.pos.z,p.pos.y);p.pos.y=gy;
  const vis=globalThis.CompactNeighbors?.visible?.(p,dP)??updatePersonVisibility(c.root,p.pos,dP,125);
  c.root.position.set(p.pos.x,c.root.position.y+(gy-c.root.position.y)*Math.min(1,dt*12),p.pos.z);c.poseDebt=(c.poseDebt||0)+dt;
  if(vis&&walking&&dP>31&&c.poseDebt<(dP>72?.125:.066))continue;
  const elapsedPose=Math.min(c.poseDebt,.16);c.poseDebt=0;
  updChar(c,p.mode==='encounter'&&p===streetIncidents.current?.offender&&streetIncidents.current.phase==='Approach'?1.6:spd,elapsedPose,vis);if(vis)poseStreetProps(p);}}
/* ---- law, gang, guards ---- */
function spawnUnit(kind,x,z,team,transfer=false,y=0,member=null){
 if((!team||team==='law')&&!transfer&&wanted>0&&!lawHasReserve())return null;
 if((!team||team==='law')&&cops.filter(u=>!u.dead).length>=Math.max(2,LAW.activeLimit[wanted]))return null;
 const role=kind==='swat'?'swat':kind==='army'?'army':kind==='gang'?'gang':kind==='guard'?'guard':'cop';
 if(!team||team==='law'){
  member=member||PoliceDepartment.claim(kind==='swat'?'Metro SWAT':'Patrol','Foot patrol');
  if(!member)return null;
  PoliceDepartment.bindings.set(member.personId,'Foot patrol');
  if(!transfer&&wanted>0)LAW.spent++;
 }
 const c=makeChar(member?officerModel(member):pickChar(role),{gun:1,style:kind==='swat'||kind==='army'?'smg':'pistol',shadow:false});
 if(member){equipOfficer(c,kind==='swat');personalizeOfficer(c,member);fitIssuedEquipment(c,member);}
 const hp={swat:180,army:220,gang:90,guard:120,cop:100}[role];
 const u={c,officer:member,personId:member?.personId,kind:role,pos:new V3(x,y,z),hp,cd:rnd(.6,1.4),team:team||'law',hostile:team!=='gang',dead:false,downT:0};if(member)globalThis.ResidentCast?.bind(c,member.personId,true);else globalThis.ResidentCast?.assign(u,role);PoliceDepartment.identify(u);collideWorld(u.pos,.35);c.root.position.copy(u.pos);(team==='gang'?gang:team==='guard'?guards:cops).push(u);return u;}
function removeUnit(u,arr){if(u.car?.returningOfficer===u)u.car.returningOfficer=null;PoliceDepartment.release(u.officer);removeChar(u.c);const i=arr.indexOf(u);if(i>=0)arr.splice(i,1);}
function unitShootFrom(x,y,z,acc,dmg,officer){const tgt=player.car?player.car.pos:player.pos;const a=new V3(x,y,z);
 const ac2=acc*(player.car?(Math.abs(player.car.speed)>15?.55:.85):(player.spd>5?.7:1));const hit=Math.random()<ac2;
 const b=new V3(tgt.x+(hit?0:rnd(-2.5,2.5)),tgt.y+(hit?1.2:rnd(.4,2.4)),tgt.z+(hit?0:rnd(-2.5,2.5)));const clear=rayWorld(a.x,a.z,b.x,b.z,a.y,b.y);if(officer){
  const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz;
  if(peds.some(p=>{
   if(p.dead||length<1||Math.abs(p.pos.y+1-a.y)>1.1)return false;
   const t=((p.pos.x-a.x)*dx+(p.pos.z-a.z)*dz)/length;
   return t>0&&t<1&&Math.hypot(p.pos.x-a.x-dx*t,p.pos.z-a.z-dz*t)<.65;
  }))return;
  globalThis.commonstreetAgentEvent?.('policeFire',{officer:officer.callSign,hit:hit&&clear>=1});
 }if(clear<1)b.lerpVectors(a,b,clear);tracer(a,b);emit(a.x,a.y,a.z,0,0,0,.06,.5,.8,0xffd080,true);if(officer){
  // Cosmetic response only. Keep simulation outcomes and timing unchanged.
  const level=distVol(a.x,a.z,.31);
  noise(.065,3400+Math.random()*280,level);
  noise(.31,510,level*.68);
  noise(.5,930,level*.18);
  if(typeof muzzleL!=='undefined'){muzzleL.position.copy(a);muzzleL.intensity=6;}
  const actor=globalThis.ResidentCast?.active?.(officer.personId);
  if(actor)actor.flashTime=.18;
 }else noise(.15,2200,distVol(a.x,a.z,.35));
 if(hit&&clear>=1&&state==='play'){if(player.car)damageCar(player.car,dmg*.6);else{damagePlayer(dmg);staggerPlayer(player.pos.x-a.x,player.pos.z-a.z,true);}}}
function unitShoot(u,acc,dmg){if(u.team==='gang')reportGunfire(u);u.c.aim=.5;unitShootFrom(u.pos.x,u.c.root.position.y+1.45,u.pos.z,acc,dmg,u.officer);}
function staggerPlayer(dx,dz,shot=false){
 if(player.down||player.car||time<(player.steadyUntil||0))return;
 if(!shot&&(player.blows=(player.blows||0)+1)<2)return;
 const scale=(shot?2.25:1.7)/(Math.hypot(dx,dz)||1);
 player.blows=0;player.steadyUntil=time+4.8;player.pendingPunch=null;
 knockPlayer(dx*scale,.78,dz*scale);
}
function restrain(u,eligible,d,dt){
 if(player.grabbedBy&&player.grabbedBy!==u&&player.arrestT>0)return;
 if(!eligible||d>1.24||Math.abs(u.pos.y-player.pos.y)>.74||player.jump||player.car||
    !los(u.pos,player.pos)){
  u.grip=0;return;
 }
 if(player.down>0){player.arrestContact=true;player.arrestT=Math.max(.67,player.arrestT||0);return;}
 if(player.spd>.85||player.c.punch>=0){
  u.grip=0;
  if(time>=(u.swung||0)){
   u.swung=time+1.1;u.c.punch=0;
   const p=player.pos;damagePlayer(6);staggerPlayer(p.x-u.pos.x,p.z-u.pos.z);
  }
  return;
 }
 u.grip=(u.grip||0)+dt;
 u.c.guard=1;
 if(u.grip>.42){
  if(player.grabbedBy!==u){player.grabbedBy=u;player.arrestT=0;}
  player.arrestContact=true;u.c.punch=.37;
 }
}
function updUnits(arr,dt){const tgt=player.car?player.car.pos:player.pos;
 for(const u of arr.slice()){const c=u.c;
  if(u.dead){u.downT+=dt;if(c.body)u.pos.set(c.body.position.x,Math.max(0,c.body.position.y-.55),c.body.position.z);updChar(c,0,dt,true);if(u.downT>16)removeUnit(u,arr);continue;}
  if(u.fallen>0){
   u.fallen-=dt;
   if(c.body)u.pos.set(c.body.position.x,groundY(c.body.position.x,c.body.position.z,u.pos.y),c.body.position.z);
   if(u.fallen>0){updChar(c,0,dt,true);continue;}
   releaseRagdoll(c);collideWorld(u.pos,.35);c.root.position.copy(u.pos);
  }
  const ox=u.pos.x,oz=u.pos.z;
  const dx=tgt.x-u.pos.x,dz=tgt.z-u.pos.z,d=Math.hypot(dx,dz);const see=d<70&&los(u.pos,tgt);let spd=0,shoot=false,acc=.3,dmg=8;
  if(u.team==='law'){
   const L=wanted;
   const ride=u.car&&cars.includes(u.car)&&!u.car.dead&&!u.car.driver?u.car:null;
   if((!L&&d>70&&!personInView(u.pos.x,u.pos.y,u.pos.z))||(d>390&&!ride)){removeUnit(u,arr);continue;}
   const confirmed=L>0&&patrolIdentifies(u.pos,tgt,c.yaw,LV.sees[L],L);
   if(L===0||state!=='play'){
    c.aim=0;c.guard=0;
    if(ride&&state==='play'){
     const door=carDoorSpot(ride)||ride.pos;
     if(dist2(u.pos,door)<1.6){rejoinPoliceVehicle(u);continue;}
     spd=movePoliceFoot(u,door,3.1,dt);
    }
   }else{
    const goal=confirmed?tgt:LAW.seen?LAW.anchor:unitSearchTarget(u);
    const range=dist2(goal,u.pos);
    const surrender=confirmed&&!player.car&&player.weapon==='fist'&&player.spd<.65;
    const armed=confirmed&&lawCanFire()&&!surrender;
    const hold=armed?10:confirmed?(player.car?4:.88):1.8;
    if(range>hold)spd=movePoliceFoot(u,goal,confirmed?(armed?7.6:8.1):5.65,dt);
    else{
     const dx=goal.x-u.pos.x,dz=goal.z-u.pos.z;
     const yaw=range>.2?Math.atan2(dx,dz):c.yaw;
     c.yaw=lerpA(c.yaw,yaw+(!confirmed?Math.sin(time*1.8)*1.3:0),1-Math.exp(-dt*5));
    }
    if(!confirmed&&!LAW.seen)checkSearchArea(u,dt,3.7);
    c.guard=0;restrain(u,confirmed&&!armed,d,dt);
    shoot=armed&&d<35;
    acc=u.kind==='swat'?.56:LV.acc[L];
    dmg=LV.dmg[L];
   }
  }
  else if(u.team==='gang'){if(d>9999){removeUnit(u,arr);continue;}
   if(!u.hostile&&!player.car&&d<9&&player.weapon!=='fist'&&player.c.aim>0)u.hostile=true;
   if(u.hostile&&state==='play'){acc=.3;dmg=7;if(d>14&&see){spd=4.5;u.pos.x+=dx/d*spd*dt;u.pos.z+=dz/d*spd*dt;collideWorld(u.pos,.35);}shoot=see&&d<30;}else{c.talk=1;}}
  else if(u.team==='guard'){acc=.35;dmg=8;if(state==='play'&&u.station===robbing?.p&&see&&d<30)shoot=true;}
  if(u.team!=='law'&&(shoot||spd>0||(u.hostile&&u.team!=='gang'&&wanted>0)))c.yaw=lerpA(c.yaw,Math.atan2(dx,dz),1-Math.exp(-10*dt));
  if(shoot){u.cd-=dt;c.aim=Math.max(c.aim,.3);if(u.cd<=0){u.cd=u.kind==='army'||u.kind==='swat'?rnd(.35,.6):rnd(.7,1.3);unitShoot(u,acc,dmg);}}
  const hit=carHitsBody(u.pos,.35,ox,oz);if(hit&&(u.impactUntil||0)<=time){u.impactUntil=time+.8;hitUnit(u,Math.max(4,(Math.hypot(hit.vel.x,hit.vel.z)-2)*5),hit.vel.x,hit.vel.z,false,true,hit,hit===player.car);continue;}
  if(!player.car&&d<.8){u.pos.x=tgt.x-dx/(d||1)*.8;u.pos.z=tgt.z-dz/(d||1)*.8;}
  if(u.team==='law')globalThis.Pavement?.carContact(u,ox,oz);
  u.pos.y=groundY(u.pos.x,u.pos.z,u.pos.y);const vis=updatePersonVisibility(c.root,u.pos,d,105);c.root.position.copy(u.pos);updChar(c,spd,dt,vis);}}
function hitUnit(u,dmg,dx,dz,melee,blast,car,playerCaused=true){if(u.dead)return;u.hp-=dmg;globalThis.commonstreetAgentEvent?.('damage',{target:u.personId,health:u.hp});u.attacked=true;if(playerCaused&&u.team==='gang')for(const g of gang)g.hostile=true;
 if(car && car===player.car)reportTrafficDamage('pedestrian',u,u.pos,'Vehicle struck a pedestrian.');
 if(melee&&u.hp>0&&!u.c.body&&(u.blows=(u.blows||0)+1)>=2){
  u.blows=u.grip=0;u.fallen=1.9;u.c.guard=0;
  const f=1.65/(Math.hypot(dx,dz)||1);ragdoll(u.c,dx*f,.76,dz*f);
 }
 if(u.hp<=0){u.dead=true;u.downT=0;
  if(playerCaused)registerIncident('Homicide',u.pos,{victim:u,vehicle:car||player.car,handContact:melee});
  PoliceDepartment.withdraw(u.officer);const l=Math.hypot(dx,dz)||1,s=car?Math.abs(car.speed):0;ragdoll(u.c,car?car.vel.x*1.1:dx/l*(blast?8:3),car?2+s*.25:(blast?6:1.5),car?car.vel.z*1.1:dz/l*(blast?8:3));
  if(u.team==='law'){if(playerCaused)crime(u.kind==='cop'?42:50,u.pos.x,u.pos.z,true,{kind:'Assault on patrol',threat:true});dropPickup(u.kind==='cop'?'ammo':'ammo2',u.pos.x,u.pos.z,0,u.pos.y);}
  else if(u.team==='gang'){dropCash(u.pos.x,u.pos.z,rint(40,160),u.pos.y);if(playerCaused)crime(10,u.pos.x,u.pos.z);}else if(u.team==='guard'){if(playerCaused)crime(30,u.pos.x,u.pos.z,true);dropPickup('ammo',u.pos.x,u.pos.z,0,u.pos.y);}else if(playerCaused)crime(15,u.pos.x,u.pos.z);}
 else if(playerCaused&&u.team==='law')crime(melee?26:40,u.pos.x,u.pos.z,true,{kind:'Assault on patrol',threat:!melee});}
/* ---- helicopter ---- */
// r128 specializes every lit material for the light and shadow counts.
 // Keep the city's single transient spotlight in the same slot throughout
 // play. Its empty first shadow is initialized once, away from the city.
let airLight=null;
function createAirLight(){
 const light=new THREE.SpotLight(0xffebcb,0,75,.19,.32,1.16);
 if(QUALITY.level>=2){
  light.castShadow=true;
  light.shadow.mapSize.set(512,512);
  light.shadow.bias=-.0008;
  light.shadow.normalBias=.045;
  light.shadow.camera.near=2;
  light.shadow.camera.far=70;
 }
 scene.add(light,light.target);
 return light;
}
function parkAirLight(light){
 light.intensity=0;
 light.position.set(0,-200,0);light.target.position.set(0,-220,0);
 light.shadow.autoUpdate=false;
 light.shadow.needsUpdate=!light.shadow.map;
}
function prepareAirLight(){
 // An unshadowed mobile spotlight also changes NUM_SPOT_LIGHTS. Reserve it
 // before the first draw so a pursuit cannot recompile the entire city.
 if(!airLight&&globalThis.CityView?.full){
  airLight=createAirLight();
  parkAirLight(airLight);
 }
}
function takeAirLight(){
 if(!airLight||helis.some(h=>h.light===airLight))return createAirLight();
 airLight.shadow.autoUpdate=true;
 airLight.shadow.needsUpdate=true;
 return airLight;
}
function makeHeli(army){const g=new THREE.Group();const bm=new THREE.MeshStandardMaterial({color:lin(army?0x4a5a3a:0x1a2a4a),roughness:.3,metalness:.5}),wm=new THREE.MeshStandardMaterial({color:lin(0xf2f2f2),roughness:.35,metalness:.3});
 const body=new THREE.Mesh(new THREE.SphereGeometry(1.6,20,14),bm);body.scale.set(1,.9,1.75);g.add(body);const stripe=new THREE.Mesh(new THREE.SphereGeometry(1.62,20,14,0,Math.PI*2,Math.PI*.52,Math.PI*.2),army?bm:wm);stripe.scale.set(1,.9,1.75);g.add(stripe);
 const win=new THREE.Mesh(new THREE.SphereGeometry(1.25,14,10,0,Math.PI*2,0,Math.PI/2),glassMat);win.rotation.x=Math.PI/2.3;win.position.set(0,.15,1.6);g.add(win);
 const tail=new THREE.Mesh(new THREE.CylinderGeometry(.18,.42,5.2,10),bm);tail.rotation.x=Math.PI/2;tail.position.set(0,.3,-4.3);g.add(tail);const fin=new THREE.Mesh(unitBox,bm);fin.scale.set(.1,1.3,.8);fin.position.set(0,.9,-6.6);g.add(fin);
 for(const s of[-1,1]){const sk=new THREE.Mesh(unitBox,darkMat);sk.scale.set(.1,.1,3.3);sk.position.set(s*1.1,-1.55,.2);g.add(sk);for(const z of[-.8,1])(()=>{const st=new THREE.Mesh(unitBox,darkMat);st.scale.set(.06,.5,.06);st.position.set(s*1.05,-1.3,z);g.add(st);})();}
 const rotor=new THREE.Group();for(let k=0;k<4;k++){const b=new THREE.Mesh(unitBox,darkMat);b.scale.set(.3,.04,9.5);b.rotation.y=k*Math.PI/4;rotor.add(b);}rotor.position.y=1.7;g.add(rotor);
 const tr=new THREE.Mesh(unitBox,darkMat);tr.scale.set(.05,1.6,.15);tr.position.set(.22,.9,-6.7);g.add(tr);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.20,5.2,1,24,2,true),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vV;
   void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vV=-p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vV;
   void main(){
    float edge=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.8);
    float fade=smoothstep(0.,.15,vUv.y)*(1.-smoothstep(.91,1.,vUv.y));
    gl_FragColor=vec4(1.,.91,.73,fade*(.007+edge*.027));
   }`
 }));
 const spot=new THREE.Mesh(new THREE.CircleGeometry(5.3,32),new THREE.MeshBasicMaterial({map:glowTex(),color:new THREE.Color(1.54,1.41,1.15),transparent:true,opacity:.24,blending:THREE.AdditiveBlending,depthWrite:false}));
 spot.rotation.x=-Math.PI/2;
 const light=takeAirLight();
 const nav=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.2,.2)}));nav.position.set(0,-.9,1.4);g.add(nav);
 scene.add(g,beam,spot);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});const a=Math.random()*6;
 return{g,rotor,tr,beam,spot,light,nav,pos:new V3(player.pos.x+Math.cos(a)*150,Math.max(34,roofHeight(player.pos.x+Math.cos(a)*150,player.pos.z+Math.sin(a)*150,6)+7),player.pos.z+Math.sin(a)*150),vel:new V3(),sp:player.pos.clone(),hp:army?500:380,cd:2,dead:false,army,ang:rnd(0,6)};}
const HELI_UP=new V3(0,1,0),_heliAxis=new V3(),_heliHit=new CANNON.RaycastResult();
const _heliFrom=new CV(),_heliTo=new CV();
const HELI_FILTER={collisionFilterMask:PHYS_GROUP.world,skipBackfaces:true};
function removeHeli(h){
 if(h.dead)PoliceDepartment.withdraw(h.officer);else PoliceDepartment.release(h.officer);
 scene.remove(h.g,h.beam,h.spot);
 if(h.light===airLight)parkAirLight(h.light);
 else scene.remove(h.light,h.light.target);
 h.beam.geometry.dispose();h.beam.material.dispose();
 h.spot.geometry.dispose();h.spot.material.dispose();
 if(h.light!==airLight&&h.light.shadow.map)h.light.shadow.map.dispose();
 helis.splice(helis.indexOf(h),1);
}
function roofHeight(x,z,radius){
 let height=groundY(x,z);
 const a=cellKey(x-radius,z-radius),b=cellKey(x+radius,z+radius);
 for(let i=Math.floor(a/N);i<=Math.floor(b/N);i++)for(let j=a%N;j<=b%N;j++){
  const block=blocks[i*N+j];
  for(const list of [block.bld,block.residual])for(const r of list){
   if(x+radius<r.x0||x-radius>r.x1||z+radius<r.z0||z-radius>r.z1)continue;
   if(r.construction){
    for(const l of r.levels)if(rectDistance(l.rect,x,z)<=radius)height=Math.max(height,l.h);
   }else height=Math.max(height,r.h||0);
  }
 }
 return height;
}
function updHelis(dt){const tgt=player.car?player.car.pos:player.pos;
 for(const h of helis.slice()){h.rotor.rotation.y+=dt*28;h.tr.rotation.x+=dt*40;h.nav.visible=(time*2|0)%2===0;
  if(h.dead){h.vel.y-=14*dt;h.pos.addScaledVector(h.vel,dt);h.g.rotation.y+=dt*4;h.beam.visible=h.spot.visible=false;h.light.intensity=0;if(Math.random()<dt*35)emit(h.pos.x,h.pos.y,h.pos.z,rnd(-1,1),rnd(1,3),rnd(-1,1),1.5,1.5,5,0x2a2624,false);
   const roof=roofHeight(h.pos.x,h.pos.z,1.8);if(h.pos.y<=roof+1.2){explodeAt(h.pos.x,h.pos.z,11,null,roof,!!h.playerCaused);removeHeli(h);}else h.g.position.copy(h.pos);continue;}
  const L=wanted;if(L<4){h.spotted=false;h.pos.y+=dt*8;if(h.pos.y>roofHeight(h.pos.x+dt*25,h.pos.z,6)+6)h.pos.x+=dt*25;if(h.pos.y>Math.max(95,roofHeight(h.pos.x,h.pos.z,6)+10)){removeHeli(h);continue;}}
  else{const ls=L===5?15:11,aim=searchGoal(h.sp.x,h.sp.z,3,.60);_v.set(aim.x-h.sp.x,0,aim.z-h.sp.z);const dl=_v.length();if(dl>ls*dt)_v.multiplyScalar(ls*dt/dl);h.sp.add(_v);
   h.ang+=dt*.25;const want=new V3(h.sp.x+Math.cos(h.ang)*22,32+Math.sin(time*.7)*2,h.sp.z+Math.sin(h.ang)*22);want.y=Math.max(want.y,roofHeight(want.x,want.z,6)+7);
   _v.subVectors(want,h.pos);const dl2=_v.length();if(dl2>22*dt)_v.multiplyScalar(22*dt/dl2);const clear=roofHeight(h.pos.x+_v.x,h.pos.z+_v.z,6)+6;
   if(h.pos.y+_v.y<clear)h.pos.y+=dt*18;else h.pos.add(_v);}
  h.g.position.copy(h.pos);h.g.rotation.y=lerpA(h.g.rotation.y,Math.atan2(h.sp.x-h.pos.x,h.sp.z-h.pos.z),dt*2);h.g.rotation.x=.1;
  const lightOn=L>=4;
  h.light.intensity=lightOn?6.4:0;
  h.beam.visible=lightOn;
  h.spotted=false;
  if(lightOn){
   const y=groundY(h.sp.x,h.sp.z,LAW.anchor.y),sourceY=h.pos.y-1.13;
   _heliFrom.set(h.pos.x,sourceY,h.pos.z);
   _heliTo.set(h.sp.x,y-.13,h.sp.z);
   _heliHit.reset();
   const blocked=PH.w.raycastClosest(_heliFrom,_heliTo,HELI_FILTER,_heliHit)&&_heliHit.hitPointWorld.y>y+.34;
   const end=blocked?_heliHit.hitPointWorld:_heliTo;
   _heliAxis.set(h.pos.x-end.x,sourceY-end.y,h.pos.z-end.z);
   const length=Math.max(.1,_heliAxis.length());
   h.beam.position.set((h.pos.x+end.x)/2,(sourceY+end.y)/2,(h.pos.z+end.z)/2);
   h.beam.scale.setScalar(Math.min(1,length/28));
   h.beam.scale.y=length;
   h.beam.quaternion.setFromUnitVectors(HELI_UP,_heliAxis.divideScalar(length));
   h.light.position.set(h.pos.x,sourceY,h.pos.z);
   h.light.target.position.set(h.sp.x,y,h.sp.z);
   h.spot.position.set(h.sp.x,y+.053,h.sp.z);
   h.spot.visible=!blocked;
   h.spotted=!blocked&&dist2(h.sp,tgt)<6&&rayWorld(h.pos.x,h.pos.z,tgt.x,tgt.z,sourceY,tgt.y+1.1)>=1;
  }else h.spot.visible=false;
  if(h.spotted&&state==='play'&&time>=(h.nextReport||0)){
   h.nextReport=time+12;PoliceDepartment.radio(h.officer.callSign,'Visual contact. Updating ground units.','sighting');
  }
 }}
/* ---- spawning ---- */
function laneSpot(minD,maxD,origin=player.pos,allow=()=>true){const node=nearestNode(origin),lim=Math.max(1,Math.ceil(maxD/CELL));
 for(let t=0;t<65;t++){const a=[rint(Math.max(0,node[0]-lim),Math.min(N,node[0]+lim)),rint(Math.max(0,node[1]-lim),Math.min(N,node[1]+lim))];
 if(globalThis.DistrictTest&&!DistrictTest.node(...a))continue;
 const nb=pick(neighbors(a));if(!nb)continue;const dx=nb[0]-a[0],dz=nb[1]-a[1],f=rnd(.34,.66),section=segmentSection(a,nb),lane=section.outer&&Math.random()<.58?1:0,offset=laneCenter(section,dx,dz,lane);const x=(a[0]+dx*f)*CELL-dz*offset,z=(a[1]+dz*f)*CELL+dx*offset,d=Math.hypot(x-origin.x,z-origin.z);
 if(d<minD||d>maxD)continue;
 if(allow===clearTrafficSpawn&&t<44&&Math.random()>(section.rank===0?.31:section.rank===1?.81:1))continue;
 if(!allow(x,z))continue;if(cars.some(c=>Math.hypot(c.pos.x-x,c.pos.z-z)<10))continue;return{x,z,h:Math.atan2(dx,dz),a,b:nb,lane};}return null;}
function spawnTraffic(minD,maxD){
 const s=laneSpot(minD,maxD,player.pos,clearTrafficSpawn);if(!s)return;
 const c=spawnCar(pick(CITY_FLEET.traffic),s.x,s.z,s.h,'ai');
 c.ai={a:s.a,b:s.b,lane:s.lane};c.speed=trafficEntrySpeed(c);
}
function spawnParked(x,z,h){
 if(x==null){
  for(let t=0;t<35;t++){
   const a=[rint(0,N),rint(0,N)],b=pick(neighbors(a)),dx=b[0]-a[0],dz=b[1]-a[1];
   const offset=parkingCenter(segmentSection(a,b),dz);
   if(offset==null)continue;
   const along=pick([25,32,39]);
   const px=a[0]*CELL+dx*along-dz*offset,pz=a[1]*CELL+dz*along+dx*offset;
   if(cars.some(c=>Math.hypot(c.pos.x-px,c.pos.z-pz)<7))continue;
   if(nearDriveway(px,pz,3)||globalThis.StreetFurniture?.reservedBay(px,pz))continue;
   x=px;z=pz;h=Math.atan2(dx,dz);break;
  }
 }
 if(x==null||globalThis.StreetFurniture?.reservedBay(x,z)||cars.some(c=>Math.hypot(c.pos.x-x,c.pos.z-z)<6))return null;
 return spawnCar(pick(CITY_FLEET.parked),x,z,h,null);
}
function spawnPolice(){
 const spot=laneSpot(90,183,player.pos,(x,z)=>!personInView(x,groundY(x,z),z));
 if(!spot)return null;
 const officer=PoliceDepartment.claim('Patrol','Motor patrol');
 if(!officer)return null;
 const car=spawnCar('police',spot.x,spot.z,spot.h,'police');
 car.officer=officer;car.unit='cop';car.ai={a:spot.a,b:spot.b,lane:spot.lane};
 car.speed=trafficEntrySpeed(car);
 return car;
}

function stationResponder(kind,parked=null){
 const division=kind==='swat'?'Metro SWAT':'Patrol';
 if(!PoliceDepartment.available(division))return null;
 const stations=places.filter(p=>p.kind==='police').sort((a,b)=>dist2(a.door,LAW.anchor)-dist2(b.door,LAW.anchor));
 for(const station of stations){
  let car=parked||cars.find(c=>c.stationFleet===station&&c.type===kind&&!c.driver&&!c.dead&&!c.returningOfficer);
  if(!car){
   // A station's reserve can enter from an off-camera approach once its parked units have left.
   const spot=laneSpot(22,130,station.door,(x,z)=>Math.hypot(x-player.pos.x,z-player.pos.z)>90&&!personInView(x,groundY(x,z),z));
   if(!spot)continue;
   car=spawnCar(kind,spot.x,spot.z,spot.h,null);car.ai={a:spot.a,b:spot.b,lane:spot.lane};
  }
  car.officer=PoliceDepartment.claim(division,'Responding');
  car.driver='police';car.unit=kind==='swat'?'swat':'cop';car.keep=false;
  return car;
 }
 return null;
}

function requestPoliceClosure(){
 const car=player.car;
 if(wanted<2||!car||!LAW.seen||time-lastClosureAt<38||car.speed<10)return;
 const road=roadForTraffic(car.pos,car.h);
 if(!road||road.deck||road.restricted||!road.aligned)return;
 const units=cars.filter(c=>c.dispatched&&c.driver==='police'&&!c.dead);
 if(units.length<2||units.some(c=>c.closure))return;
 const dx=road.axis==='ew'?road.dir:0,dz=road.axis==='ns'?road.dir:0;
 const cross=nearestNode({x:LAW.anchor.x+dx*128,z:LAW.anchor.z+dz*128});
 const approach=[cross[0]-dx,cross[1]-dz];
 if(approach.some(i=>i<0||i>N))return;
 const section=segmentSection(approach,cross);
 const lane=laneCenter(section,dx,dz,section.outer?1:0);
 const stop=new V3(cross[0]*CELL-dx*19-dz*lane,0,cross[1]*CELL-dz*19+dx*lane);
 stop.y=groundY(stop.x,stop.z);
 if(dist2(stop,car.pos)<55)return;
 const responder=units.filter(c=>dist2(c.pos,stop)<dist2(car.pos,stop)+18&&dist2(c.pos,car.pos)>24)
  .sort((a,b)=>dist2(a.pos,stop)-dist2(b.pos,stop))[0];
 if(!responder)return;
 lastClosureAt=time;
 responder.closure={stop,at:road.axis==='ew'?stop.x:stop.z,axis:road.axis,line:road.axis==='ew'?cross[1]:cross[0],
  dx,dz,approach,cross,expires:time+34,closed:false};
 responder.ai=null;
 PoliceDepartment.radio('Dispatch',responder.officer.callSign+' · set a street closure ahead of the suspect.','backup');
}

function drivePoliceClosure(car,dt){
 const closure=car.closure;
 if(wanted<2||time>=closure.expires){clearPoliceBlock(car);return false;}
 car.siren=true;
 if(closure.closed){drive(car,0,0,true,dt);return true;}
 const {stop,dx,dz,approach,cross}=closure;
 const along=(stop.x-car.pos.x)*dx+(stop.z-car.pos.z)*dz;
 const distance=dist2(stop,car.pos);
 const aligned=Math.sin(car.h)*dx+Math.cos(car.h)*dz>.62;
 if(distance<18&&along>-3&&aligned){
  const sideways=distance<7;
  const aim=sideways?{x:stop.x+dx*2+dz*3.1,z:stop.z+dz*2-dx*3.1}:stop;
  const pace=sideways?Math.min(3.4,Math.max(0,along*1.3)):Math.min(9,along*.7);
  trafficDrive(car,obstacleSpeed(car,pace),aim,dt);
  if(along<1.25&&Math.abs(car.speed)<1.3){
   closure.closed=true;car.block=true;closure.expires=time+26;
   PoliceDepartment.radio(car.officer.callSign,'Street closed. Holding the intersection.','assigned');
   toast('STREET CLOSED AHEAD',1600);
  }
 }else aiTraffic(car,dt,{goal:stop,speed:22,approach,cross});
 return true;
}
let lastClosureAt=-Infinity;
let spawnT=0;
function manage(dt){
 // Dispatch has its own deadline. Keep the one-second traffic population
 // tick from delaying an acknowledged report or rounding every backup wave.
 if(wanted&&time>=LAW.dispatchAt)serviceDispatch();
 spawnT-=dt;if(spawnT>0)return;spawnT=1;
 const ai=cars.filter(c=>c.driver==='ai');for(let i=0;i<Math.min(3,trafficPopulation()-ai.length);i++)spawnTraffic(63,164);
 for(const c of ai)if(dist2(c.pos,player.pos)>215){const s=laneSpot(82,158,player.pos,clearTrafficSpawn);if(s){physCarOff(c);c.pos.set(s.x,0,s.z);c.h=s.h;c.ai={a:s.a,b:s.b,lane:s.lane};c.clearing=null;c.vel.set(0,0,0);c.speed=trafficEntrySpeed(c);}}
 if(!wanted){
  const patrols=cars.filter(c=>c.driver==='police');
  if(patrols.length+cops.filter(u=>!u.dead&&u.car).length<2)spawnPolice();
  for(const c of patrols)if((dist2(c.pos,player.pos)>235||c.officer&&!PoliceDepartment.duty(c.officer)&&dist2(c.pos,player.pos)>70)&&!personInView(c.pos.x,c.pos.y,c.pos.z)){removeCar(c);break;}
 }
  const L=wanted,wantH=L>=4?1:0;
 if(helis.filter(h=>!h.dead).length<wantH&&LAW.airSent<wantH){
  heliT-=1;
  if(heliT<=0&&PoliceDepartment.available('Air Support')){
   const h=makeHeli(false);h.officer=PoliceDepartment.claim('Air Support','Airborne');helis.push(h);
   LAW.airSent++;
   heliT=L===5?12:25;
   toast('POLICE CHOPPER INCOMING',1400);
  }
 }else heliT=Math.min(heliT,6);
 if(state==='play')requestPoliceClosure();
 const empty=cars.filter(c=>!c.driver&&c!==player.car&&!c.block&&!c.keep&&!c.returningOfficer);for(const c of empty){const d=dist2(c.pos,player.pos);if((c.dead&&c.wreckT>25&&d>50)||(empty.length>18&&d>150&&!c.dead)){removeCar(c);break;}}
 for(const p of places)if(p.cd>0)p.cd=Math.max(0,p.cd-1);
 const court=blocks.find(B=>B.gang);if(court&&gang.length===0&&Math.hypot(court.gang.x-player.pos.x,court.gang.z-player.pos.z)>110)for(let k=0;k<4;k++)spawnUnit('gang',court.gang.x+rnd(-10,10),court.gang.z+rnd(-6,6),'gang');}
/* physics activation by distance */
function physLOD(){
 const {x,z}=player.pos;
 // Keep the full collision horizon at speed. Distant traffic already
 // follows its route without a rigid body outside the active radius.
 const reach=typeof QUALITY!=='undefined'&&QUALITY.mobileAuto?Math.min(104,62+Math.abs(player.car?.speed||0)*2):104;
 for(const c of cars){
  const d=Math.hypot(c.pos.x-x,c.pos.z-z);
  if(!c.phys&&(d<reach||c===player.car))physCarOn(c);
  else if(c.phys&&d>reach+22&&c!==player.car&&(c.driver||c.body.sleepState===2)&&c.upY>.8)physCarOff(c);
 }
}
/* ---- pickups ---- */
const PK={cash:[0x2ecc71,.42,.2,.28],health:[0xff2a3a,.34,.34,.15],armor:[0x2a7aff,.38,.42,.15],ammo:[0x7a8a3a,.45,.28,.28],ammo2:[0x5a6a8a,.45,.28,.28]};
function dropPickup(type,x,z,amount,y=groundY(x,z)){const[c,sx,sy,sz]=PK[type];const m=new THREE.Mesh(unitBox,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.8,roughness:.4}));m.scale.set(sx,sy,sz);scene.add(m);const p={type,y,x:x+rnd(-.5,.5),z:z+rnd(-.5,.5),m,t:0,amount,fixed:false};pickups.push(p);return p;}
function dropCash(x,z,a,y){if(a>0)dropPickup('cash',x,z,a,y);}
function updPickups(dt){for(const p of pickups.slice()){p.t+=dt;if(p.cool>0){p.cool-=dt;p.m.visible=p.cool<=0;continue;}p.m.rotation.y+=dt*2.5;p.m.position.set(p.x,p.y+.6+Math.sin(time*3+p.x)*.12,p.z);
 if(!p.fixed&&p.t>45){scene.remove(p.m);pickups.splice(pickups.indexOf(p),1);continue;}
 const pp=player.car?player.car.pos:player.pos;if(state==='play'&&Math.abs(pp.y-p.y)<1.25&&Math.hypot(pp.x-p.x,pp.z-p.z)<(player.car?2.8:1.4)){let ok=true;
  if(p.type==='cash'){player.cash+=p.amount;toast('+$'+p.amount,900);beep(1400,.08,.15,'sine');}else if(p.type==='health'){if(player.hp>=100)ok=false;else{player.hp=Math.min(100,player.hp+40);toast('+HEALTH',900);}}
  else if(p.type==='armor'){player.armor=100;toast('+ARMOR',900);}else if(p.type==='ammo'){player.ammo.pistol+=12;toast('+12 PISTOL AMMO',900);}else if(p.type==='ammo2'){player.ammo.smg+=30;player.own.smg=true;toast('+30 SMG AMMO',900);}
  if(ok){if(p.fixed){p.cool=40;p.m.visible=false;}else{scene.remove(p.m);pickups.splice(pickups.indexOf(p),1);}}}}}
/* ---- markers ---- */
const markerObjs=[];
function labelSprite(text,color){const[c,g]=cvs(512,128);g.font='84px Anton, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=12;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(text,256,66);g.fillStyle=color;g.fillText(text,256,66);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:true,transparent:true,fog:false}));s.scale.set(8,2,1);s.renderOrder=9;return s;}
const MCOL={store:0xffd040,bank:0xffd040,gunshop:0xff8a30,hospital:0xff4060,police:0x4a8aff,chop:0x40ff80,spray:0x40a8ff};
function buildMarkers(){for(const p of places){if(p.kind==='police'||p.kind==='gunshop'&&globalThis.LockLoad)continue;const col=new THREE.Color(MCOL[p.kind]);const at=p.road||p.interact||p.door;const r=p.road?4:1.3;const y=groundY(at.x,at.z);
 const ring=new THREE.Mesh(new THREE.RingGeometry(r*.78,r,40),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(2),transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide,fog:false}));ring.rotation.x=-Math.PI/2;ring.position.set(at.x,y+.04,at.z);scene.add(ring);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(r,r,p.road?8:3,32,1,true),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(1.5),transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));beam.position.set(at.x,(p.road?4:1.5)+y,at.z);scene.add(beam);REFL.hide.push(beam);
 const lab={store:'ROB $',bank:'ROB BANK',gunshop:'GUNS',hospital:'HEAL',police:'POLICE',chop:'SELL CAR',spray:'RESPRAY'}[p.kind];
 if(p.kind!=='police'){const l=labelSprite(lab,'#'+MCOL[p.kind].toString(16).padStart(6,'0'));l.position.set(at.x,y+(p.road?2.6:2.2),at.z);l.scale.set(p.road?8:5,p.road?2:1.25,1);scene.add(l);p.label=l;REFL.hide.push(l);}
 markerObjs.push({p,ring,beam});}}
