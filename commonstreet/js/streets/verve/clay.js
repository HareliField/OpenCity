/* Reinstatement bed of the west service branch. A scoop has three
 * owners in sequence: soil in place, payload on the blade, loose spoil.
 * Loading the street again from streamed bodies preserves the samples.
 * Game estimates, not a soil simulation for construction planning. */
globalThis.VerveClay=(()=>{
 const {clamp,ramp,noise}=VerveField;
 const box=VerveWorksPlan.repair.cut;
 const density=1740;
 function create(){
  const grid=VerveField.create(box,.025,VerveWorksPlan.surface);
  const {heights:h,datum,area,state,nx,nz,column,brush,flush,set}=grid;
  const {x0,x1,z0,z1}=box;
  const initial=datum.slice(),clods=[];
  const humidity={value:.865};let payload=null,dug=0,deposited=0,compacted=0,strokes=0,prints=0;
  // A shallow active layer with an estimated 8 mm of available pore
  // storage. The wet starting bed predates the storm being measured.
  const capacityL=8*(x1-x0)*(z1-z0),initialL=humidity.value*capacityL;
  let absorbedL=0,evaporatedL=0,externalL=0;
  function dryRate(w){
   const wind=w.wind??Math.hypot(w.windX||0,w.windZ||0);
   return (1-clamp(w.rain||0))*(.00034+.0015*clamp(w.direct||0)+.00004*Math.max(0,wind));
  }
  function dry(exposure){
   const before=humidity.value;
   humidity.value*=Math.exp(-exposure);
   evaporatedL+=(before-humidity.value)*capacityL;
  }
  function absorb(litres){
   const taken=Math.min(litres,(1-humidity.value)*capacityL);
   humidity.value=clamp(humidity.value+taken/capacityL);
   absorbedL+=taken;
   return taken;
  }
  function waterReport(){
   const storedL=humidity.value*capacityL;
   return {capacityL,initialL,externalL,absorbedL,evaporatedL,storedL,
    balanceL:initialL+externalL+absorbedL-evaporatedL-storedL};
  }
  // The test reset and isolated clay exercises can replace moisture
  // without drawing from (or returning water to) the running street.
  function setHumidity(value){
   externalL+=(value-humidity.value)*capacityL;
   humidity.value=value;
  }
  // Hand-packed backfill. Two shallow hollows between ridges hold water.
  // Keep even the larger lumps in the contact field, not a visual offset.
  function lump(i,j,x,z,rx,rz){
   return 1-ramp(.03,1,((i-x)/rx)**2+((j-z)/rz)**2);
  }
  for(let i=1;i<nx;i++)for(let j=1;j<nz;j++){
   const e=Math.min(i,nx-i,j,nz-j),n=i*column+j;
   const ridges=.0043*Math.sin(i*.36+1.5*Math.sin(j*.33))+.0036*Math.cos(j*.53-i*.20);
   const basins=.015*lump(i,j,33,13,5.4,4)+.017*lump(i,j,57,23,4.8,4.3);
   const crumbs=.008*(noise(i,j)-.5)+.011*Math.pow(noise(i+74,j-58),6);
   const depth=.029+ridges+basins-crumbs;
   initial[n]-=depth*ramp(0,1.04+.52*noise(i+3,j),e);
  }
  grid.reset(initial);
  function wet(x,z){
   if(!grid.contains(x,z))return 0;
   return clamp(humidity.value+(grid.height(x,z,datum)-grid.height(x,z))*.46+
    .023*Math.sin((x-x0)*7.9+Math.cos(z*16)));
  }
  const mud=(x,z)=>ramp(.29,.84,wet(x,z));
  function weatherStep(dt,w){
   if(!(dt>0))return;
   const rain=clamp(w.rain||0),rate=rain*.045+dryRate(w);
   const goal=rate?rain*.045/rate:0;
   setHumidity(clamp(goal+(humidity.value-goal)*Math.exp(-rate*dt)));
  }
  function target(p,yaw){
   const c=Math.cos(yaw),s=Math.sin(yaw),x=p.x+.76*s,z=p.z+.76*c;
   if(!(x>x0+.134&&x<x1-.134&&z>z0+.146&&z<z1-.146))return null;
   const y=grid.height(x,z),headroom=.36+y-grid.height(x,z,datum);
   if(headroom<=.015||p.y-y>.29||y-p.y>.2)return null;
   // Prefer the near side of the cut in reach of the cast. Avoid
   // pushing a pile outside the excavation or onto the standing foot.
   for(const side of [1,-1]){
    const pileX=clamp(x+side*.53*c-.06*s,x0+.18,x1-.18);
    const pileZ=clamp(z-side*.53*s-.06*c,z0+.18,z1-.18);
    const lateral=(pileX-x)*c-(pileZ-z)*s;
    const forward=(pileX-x)*s+(pileZ-z)*c;
    if(Math.abs(lateral)<.46||Math.abs(forward)>.19)continue;
    const pileY=grid.height(pileX,pileZ);
    if(pileY-grid.height(pileX,pileZ,datum)>.20)continue;
    return {x,z,y,pileX,pileZ,pileY,depth:Math.min(.101,headroom),yaw};
   }
   return null;
  }
  // The leading edge pushes in on a shallow diagonal. The narrow heel
  // tears away first and the next stroke follows a different edge of the
  // cut. Allocate the 4.11 L blade capacity once, before advancing poses.
  function bladeProfile(t){
   const c=Math.cos(t.yaw),s=Math.sin(t.yaw),cells=[];
   const skew=(noise(strokes,43)-.5)*.024;
   let volume=0;
   brush(t.x,t.z,.265,(n,dx,dz,i,j)=>{
    const u=dx*c-dz*s,v=dx*s+dz*c;
    const toe=(v+.012+.018*Math.sin(.56*i+.7*j+strokes))/.182;
    const side=(u+skew-.09*v)/(.136+.013*toe);
    const seam=.16*(noise(i+47,j)-.5)+.047*Math.sin(.81*j-.56*i+strokes);
    const blade=.64*side*side+.36*side**4+toe*toe+seam;
    if(blade>=1)return;
    const depth=Math.min(.114,t.depth)*(1-ramp(.088,1,blade))*(.90+.19*noise(i+strokes,j));
    if(depth<1e-7)return;
    cells.push({n,toe:clamp(toe,-1,1),depth});
    volume+=area*depth;
   });
   const scale=volume?Math.min(1,.00411/volume):1;
   for(const cell of cells)cell.depth*=scale;
   return cells;
  }
  // Wet cohesive soil can retain a steep edge. Unsupported lips shear
  // in small tongues onto the lower neighbouring face, inside the fixed
  // boundary. Never credit a slump to the load on the blade.
  function slump(t){
   for(let pass=0;pass<2;pass++)brush(t.x,t.z,.245,(n,dx,dz,i,j)=>{
    if(state[3*n]<.02)return;
    for(const offset of [i>1?-column:0,i<nx-1?column:0,j>1?-1:0,j<nz-1?1:0]){
     if(!offset)continue;
     const top=n+offset;
     const limit=.059+.033*noise(Math.min(n,top),Math.abs(offset)+strokes);
     const dh=Math.min(.014,(h[top]-h[n]-limit)*.37);
     if(dh<.0001)continue;
     set(top,h[top]-dh);set(n,h[n]+dh);
     state[3*top]=Math.max(state[3*top],.5);state[3*n+2]=0;
    }
   });
  }
  // A stroke owns one target. The blade reports absolute progress, so
  // repeated poses, uneven timesteps and cancellation cannot create soil.
  function cut(t,fraction=1){
   if(!Number.isFinite(fraction)||fraction<=0||fraction>1||
      (payload&&(payload.target!==t||payload.released||fraction<=payload.fraction))||!t||!grid.contains(t.x,t.z)||!grid.contains(t.pileX,t.pileZ)||
      ![t.x,t.z,t.depth,t.pileX,t.pileZ,t.yaw].every(Number.isFinite)||t.depth<=0)return null;
   if(!payload)payload={target:t,fraction:0,released:0,volume:0,kg:0,total:0,
    x:t.pileX,z:t.pileZ,yaw:t.yaw,cells:bladeProfile(t)};
   let volume=0;
   for(const {n,toe,depth} of payload.cells){
    const progress=f=>clamp(f+.55*f*(1-f)*toe);
    const portion=progress(fraction)-progress(payload.fraction);
    const v=-set(n,Math.min(h[n],Math.max(datum[n]-.36,h[n]-depth*portion)));
    if(v>0){
     volume+=v;state[3*n]=clamp(state[3*n]+.68*portion);state[3*n+1]=0;
     state[3*n+2]*=1-ramp(0,.008,v/area);
    }
   }
   if(fraction===1&&volume)slump(t);
   if(!volume&&!payload.volume){payload=null;return null;}
   if(!payload.volume)strokes++;
   dug+=volume;payload.fraction=fraction;
   payload.total=payload.volume+=volume;payload.kg=payload.volume*density;
   flush();return {x:t.pileX,z:t.pileZ,volume:payload.volume,kg:payload.kg};
  }
  // Covering the old surface removes exposed tread and lets the fresh
  // layer compact. Already counted compaction stays in the volume ledger.
  function cover(n,rise){
   const burial=1-ramp(0,.008,rise);
   state[3*n]*=burial;
   state[3*n+1]=clamp(state[3*n+1]+rise*14);
   state[3*n+2]*=burial;
  }
  // Arrivals are actual world contacts from the blade. Most of a clod
  // lands locally. The remaining slurry travels into the surrounding
  // mound. Each arrival ID can contribute at most once for this stroke.
  function receive(arrivals,volume){
   if(!arrivals?.length)return volume;
   const used=payload.ids??=new Set();
   let left=volume;
   for(const piece of arrivals){
    const {id,x,z,radius,delta}=piece;
    if(!Number.isSafeInteger(id)||used.has(id)||!grid.contains(x,z)||
     !Number.isFinite(radius+delta)||radius<=0||delta<=0||delta>1||
     Math.hypot(payload.x-x,payload.z-z)>.4)continue;
    used.add(id);
    const spread=clamp(radius*2.15,.033,.094),ring=[];
    let total=0;
    const stretch=.73+.44*noise(id,77);
    brush(x,z,spread,(n,dx,dz,i,j)=>{
     const d=(dx*dx*stretch+dz*dz/stretch)/(spread*spread);
     const w=Math.max(0,1-d)**1.2*(.63+.74*noise(i+id,j));
     if(!w)return;
     ring.push([n,w]);total+=w;
    });
    const dose=Math.min((.39+.13*noise(id,146))*delta*payload.total,.97*left);
    if(!total||!(dose>0))continue;
    let added=0;
    for(const [n,w] of ring){
     const rise=Math.min(dose*w/(total*area),datum[n]+.249-h[n]);
     if(rise<=1e-7)continue;
     const v=set(n,h[n]+rise);added+=v;cover(n,v/area);
    }
    left-=added;
    if(added>1e-7){
     if(clods.length>=256)clods.shift();
     clods.push({id:id+67*strokes,x,z,radius:Math.min(.041,radius),level:grid.height(x,z)});
    }
   }
   return left;
  }
  function tip(fraction=1,arrivals){
   if(!payload||!Number.isFinite(fraction)||fraction<=payload.released||fraction>1)return 0;
   const {x,z,yaw}=payload;
   const volume=fraction===1?payload.volume:Math.min(payload.volume,payload.total*(fraction-payload.released));
   const c=Math.cos(yaw),s=Math.sin(yaw),lean=noise(strokes,23)-.5;
   const drift=.14+.49*lean,side=lean>0?-1:1;
   const firstId=strokes*67,latest=clods.length?clods[clods.length-1].id:null;
   let left=receive(arrivals,volume),spread=.276+.029*noise(strokes,71);
   // Material rolls off the tipped blade in pieces. Keep a broad crest
   // and two displaced lobes instead of forcing all three casts uphill.
   // Normalise against the cells actually inside the cut before settling.
   while(left>1e-10&&spread<3.2){
    let total=0;const ring=[];
    brush(x,z,spread,(n,dx,dz,i,j)=>{
     const u=(dx*c-dz*s)/spread,v=(dx*s+dz*c)/spread;
     const core=lump(u,v,lean*.58,drift,.55,.51);
     const shoulder=lump(u,v,side*.44,-.24,.49,.39);
     const toe=lump(u,v,-side*.55,.10+lean*.38,.38,.50);
     const weight=(.65*core+1.21*shoulder+1.22*toe)*(.70+.58*noise(i*3+strokes,j));
     const available=Math.max(0,datum[n]+.249-h[n]);
     if(weight>0&&available>1e-6){ring.push([n,weight,available]);total+=weight;}
    });
    let released=0;
    for(const [n,weight,available] of ring){
     const rise=Math.min(available,left*weight/(area*total));
     const v=set(n,h[n]+rise);
     if(v>0){released+=v;cover(n,v/area);}
    }
    left-=released;spread*=1.47;
   }
   // Neighbouring particles slide until the loose side is supported.
   // Never move the survey edge. Each paired edit conserves occupied volume.
   for(let k=0;k<16;k++){
    let changed=false;
    brush(x,z,.57,(n,dx,dz,i,j)=>{
     if(state[3*n+1]<.0005)return;
     for(const o of [i>1?-column:0,i<nx-1?column:0,j>1?-1:0,j<nz-1?1:0]){
      if(!o)continue;
      const difference=h[n]-h[n+o];
      // Moist clods interlock. Vary the stable slope by the shared face,
      // so the two directions agree and the pile keeps a broken flank.
      const repose=.013+.015*noise(Math.min(n,n+o),Math.abs(o));
      const move=Math.min(h[n]-initial[n],.39*(difference-repose));
      if(move<.00025)continue;
      set(n,h[n]-move);set(n+o,h[n+o]+move);
      cover(n+o,move);changed=true;
     }
    });
    if(!changed)break;
   }
   // Rest each new cap on this batch's final settled surface. The
   // following batch can bury it, and old clods cannot rise through it.
   for(let i=clods.length-1;i>=0;i--){
    const clod=clods[i];
    if(clod.id===latest||clod.id<firstId)break;
    clod.level=grid.height(clod.x,clod.z);
   }
   deposited+=volume-left;
   if(left>1e-7)throw Error('Spoil cannot leave the work area');
   payload.released=fraction;payload.volume-=volume;payload.kg=payload.volume*density;
   if(fraction===1)payload=null;
   flush();return volume;
  }
  function print(mark){
   const {x,z,pressure,yaw}=mark;
   if(![x,z,pressure,yaw].every(Number.isFinite)||!pressure)return;
   const w=clamp(mark.width||.112,.063,.39),l=clamp(mark.length||.273,.06,.66);
   const c=Math.cos(yaw),s=Math.sin(yaw),tyre=mark.kind==='tyre',cloth=mark.kind==='cloth';
   let change=0;
   brush(x,z,Math.hypot(w,l)*.56,(n,dx,dz)=>{
    const a=(dx*c-dz*s)*2/w,b=(dx*s+dz*c)*2/l;
    const r=tyre?Math.max(Math.abs(a),Math.abs(b)):
     Math.hypot(a*(cloth?1:1+.31*Math.exp(-16*(b+.1)**2)),b);
    if(r>1)return;
    const value=(1-ramp(.66,1,r))*clamp(pressure)*(.12+.88*humidity.value);
    const limit=tyre?.036:cloth?.018:.019;
    const loss=Math.max(0,limit-state[n*3+2]*.036)*value*.8;
    if(loss<.00005)return;
    const removed=-set(n,Math.max(h[n]-loss,Math.min(h[n],datum[n]-.36)));
    change+=removed;
    state[3*n+2]=clamp(state[3*n+2]+removed/(area*.036));
   });
   if(change>0){compacted+=change;prints++;}
  }
  function report(){
   let hole=0,pile=0,variation=0;
   for(let i=0;i<h.length;i++){
    const d=h[i]-initial[i];
    hole=Math.max(hole,-d);pile=Math.max(pile,d);variation+=area*d;
   }
   return {moisture:humidity.value,strokes,prints,clods:clods.length,holeM:hole,moundM:pile,removedL:dug*1000,
    pileL:deposited*1000,bladeKg:payload?.kg||0,compactionL:compacted*1000,
    balanceL:(variation+compacted+(payload?.volume||0))*1000,revision:grid.revision};
  }
  function reset(){
   grid.reset(initial);clods.length=0;setHumidity(.865);
   payload=null;dug=deposited=compacted=strokes=prints=0;
  }
  return {grid,box,initial,humidity,wet,mud,target,weatherStep,cut,tip,print,report,reset,clods,
   water:{dryRate,dry,absorb,report:waterReport}};
 }
 return {create,box};
})();
