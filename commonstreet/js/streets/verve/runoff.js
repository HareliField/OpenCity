/* Stormwater on the finished Verve block. Positions and heads in metres,
 * volume in litres, time in simulation seconds. Rain conversion, roughness,
 * evaporation, outlet conditions and debris are game estimates. No connection
 * to the pressure graph, sanitary return or the Tidewater pump. */
globalThis.VerveRunoff=(()=>{
 const plan=VerveWorksPlan,B=plan.bounds,{mains,branches}=plan.utilities;
 const main=mains.find(p=>p.service==='storm'),step=.125;
 const clamp=t=>Math.max(0,Math.min(1,t));
 // Studio's two curb extensions, matching buildCurbExtension (4,5,0,-1).
 // Use the face, not the back edge. Both flares are impermeable boundaries.
 const profile=[[328,0],[329.4,0],[329.68,.62],[330.4,1.95],[335.95,1.95],
  [337.85,1.26],[339.8,0],[376,0]];
 function inset(z){
  for(let k=1;k<profile.length;k++)if(z<=profile[k][0]){
   const [a,u]=profile[k-1],[b,v]=profile[k];
   return u+(v-u)*(z-a)/(b-a);
  }
 }
 // Fit station rows to the flares, changes of slope and two inlet throats.
 const zs=[B.z0];
 for(const b of [329.4,329.68,330.4,335.95,337.85,339.8,341.3,342,362,367,368.2,B.z1]){
  const a=zs.at(-1),n=Math.round(b-a)||1;
  for(let k=1;k<=n;k++)zs.push(a+(b-a)*k/n);
 }
 const gutter=plan.strips[0].x1-B.x0,cols=18,rows=zs.length-1;
 // Nine cells on either side of the crown. Squeeze the parking and travel
 // lanes against the flares while preserving the width of each edge cell.
 function xAt(i,cut){
  const j=Math.min(i,cols-i);
  const x=j?cut+gutter+(j-1)*(8-cut-gutter)/8:cut;
  return i<=cols/2?B.x0+x:B.x1-x;
 }
 function locate(x,z){
  if(!(x>=B.x0&&x<=B.x1&&z>=B.z0&&z<=B.z1))return -1;
  const cut=inset(z);
  if(x<B.x0+cut||x>B.x1-cut)return -1;
  let j=0,i=0;
  while(z>zs[j+1])j++;
  while(x>xAt(i+1,cut))i++;
  return j*cols+i;
 }
 // Full-pipe Manning capacity, no pressure boost. A common limit at the
 // block boundary shares the available flow between the two laterals.
 function capacity(p){
  const r=p.radius-p.wall,slope=(p.b[1]-p.a[1])/p.length;
  return 1000*Math.PI*r*r*(r/2)**(2/3)*Math.sqrt(slope)/.015;
 }
 function basin(d){
  const h=d.sump,p=branches.find(b=>b.id===d.outlet);
  const area=(h.width-2*h.wall)*(h.length-2*h.wall),floor=h.bottom+h.wall;
  const invert=p.b[1]-(p.radius-p.wall)-(h.width/2-h.wall)*(p.b[1]-p.a[1])/Math.abs(p.b[0]-p.a[0]);
  const throat=VerveIronwork.inspect(d.id).openM2;
  const trapL=1000*area*(invert-floor),bodyL=1000*area*(h.top-floor);
  return {site:d,id:d.id,index:locate(d.x,d.z),area,floor,trapL,bodyL,
   capacityL:bodyL-1000*h.top*throat,openM2:throat,pipeLps:capacity(p),
   blockage:0,sumpL:0,inflowLps:0,outflowLps:0,capturedL:0,backedUpL:0};
 }
 function level(d){
  return d.sumpL<d.bodyL?d.floor+d.sumpL/(1000*d.area):
   d.site.sump.top+(d.sumpL-d.bodyL)/(1000*d.openM2);
 }
 function create({visual=false,cover,tracks=false}={}){
  const drains=plan.drains.map(basin),cells=[],edges=[],ends=[];
  const maxLps=capacity(main);
  let paused=false,elapsed=0,carry=0,blockage=0,wetness=0,map;
  let rainL=0,evaporatedL=0,overflowL=0,outfallL=0,alongL=0,crossL=0,active=false;
  let clay,bedArea=0,openBed=0,bedRainL=0,runonL=0;
  const patches=[];
  for(let j=0;j<rows;j++){
   const dz=zs[j+1]-zs[j],z=zs[j]+dz*.5,cut=inset(z);
   for(let i=0;i<cols;i++){
    const a=xAt(i,cut),b=xAt(i+1,cut),x=(a+b)/2,area=(b-a)*dz;
    // Route rain on each short extension to its road edge. The gross
    // contributing width remains 16 m. Never store water on a sidewalk.
    const catchment=area+(!i||i===cols-1?cut*dz:0);
    const c={x,z,area,catchment,exposed:true,rainArea:catchment,y:plan.surface(x,z),litres:0,depth:0,delta:0};
    function link(neighbor,width,longitudinal){
     edges.push({a:neighbor,b:c,width,longitudinal,
      distance:Math.hypot(neighbor.x-x,neighbor.z-z),
      share:.245*area*neighbor.area/(area+neighbor.area)});
    }
    if(i)link(cells.at(-1),dz,false);
    if(j)link(cells[cells.length-cols],xAt(i+1,inset(zs[j]))-xAt(i,inset(zs[j])),true);
    if(!j||j===rows-1)ends.push({c,width:b-a});
    cells.push(c);
   }
  }
  // The saw cut crosses parts of six cells on the straight west lane.
  // Keep a single flow grid, but split its catchment exactly at the cut.
  function attachClay(bed){
   if(clay||elapsed||carry)throw Error('Attach Verve clay once before rainfall');
   clay=bed;
   const {x0,x1,z0,z1}=bed.box;
   for(let j=0;j<rows;j++){
    const north=Math.max(z0,zs[j]),south=Math.min(z1,zs[j+1]);
    if(south<=north)continue;
    for(let i=0;i<cols;i++){
     const a=xAt(i,0),b=xAt(i+1,0);
     const west=Math.max(x0,a),east=Math.min(x1,b);
     if(east<=west)continue;
     const area=(east-west)*(south-north);
     bedArea+=area;
     patches.push({c:cells[j*cols+i],area,west,east,north,south,a,b,z0:zs[j],z1:zs[j+1]});
    }
   }
  }
  function updateCover(current){
   map=current;
   for(const c of cells){
    c.exposed=!map||c.y>=map.heightAt(c.x,c.z)-.25;
    c.rainArea=c.exposed?c.catchment:0;
   }
   function exposedArea(a,b,u,v){
    if(b<=a||v<=u)return 0;
    const x=(a+b)/2,z=(u+v)/2;
    return !map||plan.surface(x,z)>=map.heightAt(x,z)-.25?(b-a)*(v-u):0;
   }
   openBed=0;
   for(const p of patches){
    const {a,b,z0,z1,west,east,north,south}=p;
    p.open=exposedArea(west,east,north,south);
    openBed+=p.open;
    p.c.rainArea=exposedArea(a,b,z0,north)+exposedArea(a,b,south,z1)+
     exposedArea(a,west,north,south)+exposedArea(east,b,north,south);
   }
  }
  function sample(x,z){
   const c=cells[locate(x,z)];
   if(!c)return null;
   if(clay?.grid.contains(x,z))return {depthM:0,wetness:clay.wet(x,z),
    exposed:!map||plan.surface(x,z)>=map.heightAt(x,z)-.25};
   const depthM=c.litres/(1000*c.area);
   return {depthM,wetness:Math.max(c.exposed?wetness:0,clamp(depthM/.0008)),exposed:c.exposed};
  }
  function route(){
   // Explicit diffusive sheet flow. All faces use the same old water
   // levels. Each donor gives at most a quarter of its mobile film per
   // face, and each pair exchanges less than its levelling volume.
   for(const e of edges){
    const {a,b}=e,head=a.y+a.depth-b.y-b.depth;
    const source=head>0?a:b,h=source.depth-.00012;
    if(h<=0)continue;
    const fall=Math.abs(head);
    const speed=22*Math.sqrt(h*fall/e.distance);
    const litres=1000*Math.min(step*speed*h*e.width,.245*h*source.area,fall*e.share);
    const q=head>0?litres:-litres;
    a.delta-=q;b.delta+=q;
    if(e.longitudinal)alongL+=litres;else crossL+=litres;
   }
   for(const c of cells){c.litres+=c.delta;c.delta=0;}
   // The two open ends meet flat crossings. Beyond 4 mm of tailwater
   // report spill there separately from the buried storm discharge.
   for(const {c,width} of ends){
    const h=c.litres/(1000*c.area)-.004;
    if(h<=0)continue;
    const spill=1000*h*Math.min(c.area,step*1.5*width*Math.sqrt(h));
    overflowL+=spill;c.litres-=spill;
   }
  }
  function drain(){
   let requested=0;
   for(const d of drains){
    // Solve Q = Cd A sqrt(2 g h) with the depth left after intake.
    // This keeps the free surface continuous as slots are obstructed.
    const c=cells[d.index],k=.60*d.openM2*(1-d.blockage)*Math.sqrt(19.62)*1000;
    const offered=k?2*step*c.litres/(step+Math.sqrt(step*step+4000*c.area*c.litres/(k*k))):0;
    const caught=Math.min(offered,d.capacityL-d.sumpL);
    c.litres-=caught;d.sumpL+=caught;d.capturedL+=caught;d.inflowLps=caught/step;
    // Rejected water is still in the donor cell, never a second source.
    d.backedUpL=offered-caught;
    const available=Math.max(0,d.sumpL-d.trapL);
    const fill=clamp(available/(1000*d.area*.20));
    d.outflowLps=Math.min(available/step,d.pipeLps*Math.max(.00001,fill*Math.sqrt(fill)));
    requested+=d.outflowLps;
   }
   const share=requested?Math.min(1,maxLps*(1-blockage)/requested):0;
   for(const d of drains){
    d.outflowLps*=share;
    const volume=step*d.outflowLps;
    d.sumpL-=volume;outfallL+=volume;
   }
  }
  const view=visual?buildView(cells,drains):null;
  const tread=tracks&&view?VerveTreadFilm.create(cells,locate,view.group,()=>clay):null;
  // Average the rates after applying the quadratic rainfall curve.
  // Constant weather stays bit-identical at every display frame rate.
  let pending=0,rainRate=0,dryRate=0,soilRate=0;
  function weatherStep(){
   const rain=rainRate*pending,dry=dryRate*pending;
   if(clay){
    const water=clay.water;
    water.dry(soilRate*pending*(.18+.82*openBed/bedArea));
    const direct=rain*openBed;
    bedRainL+=direct;rainL+=direct;
    // Saturated backfill sheds the excess to the bordering sheet.
    const excess=direct-water.absorb(direct);
    for(const p of patches){
     const c=p.c;
     if(excess)c.litres+=excess*p.open/openBed;
     // Cap lateral soaking at 0.04 mm/s and draw only from the
     // overlapping fraction of the mobile film, leaving bonded water.
     const mobile=Math.max(0,c.litres/c.area-.12);
     const taken=water.absorb(p.area*Math.min(.04*pending,mobile));
     c.litres-=taken;runonL+=taken;
    }
   }
   pending=0;
   if(!active&&!rain)return;
   active=true;
   let intake=0,losses=0;
   for(const c of cells){
    const input=rain*c.rainArea;
    const loss=Math.min(c.litres,dry*c.area*(c.exposed?1:.18));
    intake+=input;losses+=loss;c.litres+=input-loss;
    c.depth=c.litres/(1000*c.area);
   }
   rainL+=intake;evaporatedL+=losses;
  }
  function tick(dt,w={}){
   if(paused||!(dt>0)||!Number.isFinite(dt))return;
   const current=cover??(typeof weatherCover==='undefined'?null:weatherCover);
   if(current!==map){
    if(pending)weatherStep();
    updateCover(current);
   }
   wetness=clamp(w.wetness||0);
   // City time advances one minute per second. At full intensity the
   // authored storm supplies 4.8 mm per city hour. Snow stays with weather.
   const rain=.08*clamp(w.rain||0)**2;
   const dry=(1-clamp(w.rain||0))*(.001+.024*clamp(w.direct||0)+.00025*Math.max(0,w.gust||0));
   const soil=clay?clay.water.dryRate(w):0;
   const wall=dt;
   let advanced=false;
   while(dt>0){
    const span=step-carry,part=dt>=span-1e-10?span:dt;
    const weight=part/(pending+part);
    rainRate=pending?rainRate+(rain-rainRate)*weight:rain;
    dryRate=pending?dryRate+(dry-dryRate)*weight:dry;
    soilRate=pending?soilRate+(soil-soilRate)*weight:soil;
    pending+=part;dt-=part;
    if(part<span){carry+=part;break;}
    carry=0;elapsed+=step;
    weatherStep();
    if(active){route();drain();advanced=true;}
   }
   tread?.tick(wall,clamp(w.rain||0),elapsed);
   if(!advanced)return;
   active=!!rain||cells.some(c=>c.litres>0)||drains.some(d=>d.sumpL>d.trapL+1e-8||d.outflowLps||d.inflowLps);
   if(view)view.update(elapsed);
  }
  function setBlockage(id,fraction){
   if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw RangeError('Blockage must be in [0,1]');
   if(id===main.id)blockage=fraction;
   else{
    const d=drains.find(d=>d.id===id);
    if(!d)throw RangeError('Unknown Verve storm component '+id);
    d.blockage=fraction;
   }
   view?.update(elapsed);
  }
  function report(){
   let surfaceL=0,peakDepthM=0;
   for(const c of cells){
    surfaceL+=c.litres;peakDepthM=Math.max(peakDepthM,c.litres/(1000*c.area));
   }
   const sumpL=drains.reduce((sum,d)=>sum+d.sumpL,0);
   const soil=clay?{...clay.water.report(),rainL:bedRainL,runonL}:null;
   return {paused,elapsed,tread:tread?.report(),rainL,surfaceL,sumpL,peakDepthM,evaporatedL,overflowL,outfallL,soil,
    balanceL:rainL-surfaceL-sumpL-evaporatedL-overflowL-outfallL-(soil?.absorbedL||0),alongL,crossL,
    outlet:main.from,blockage,maxLps,drains:drains.map(d=>({
     id:d.id,openM2:d.openM2,blockage:d.blockage,sumpL:d.sumpL,levelM:level(d),capacityL:d.capacityL,
     trapL:d.trapL,pipeLps:d.pipeLps,capturedL:d.capturedL,backedUpL:d.backedUpL,
     inflowLps:d.inflowLps,outflowLps:d.outflowLps
    }))};
  }
  return {tick,sample,setBlockage,report,attachClay,tread,setPaused(value){paused=!!value;},group:view?.group};
 }
 // Two draws for both basins and the entire block. The paving shader still
 // owns damp aggregate, snow and thin films. Only standing water rises.
 function buildView(cells,drains){
  const group=new THREE.Group();
  group.name='Verve stormwater';
  const pos=[],rgba=[],indices=[],surface=[],vertices=new Map();
  function point(x,y,z,r=.085,g=.109,b=.116){
   const i=pos.length/3;
   pos.push(x,y,z);rgba.push(r,g,b,0);return i;
  }
  function quad(a,b,c,d){
   if(b!==c)indices.push(a,b,c);
   if(a!==d)indices.push(c,d,a);
  }
  function vertex(x,z){
   const cut=inset(z);
   x=Math.max(B.x0+cut,Math.min(B.x1-cut,x));
   const key=x.toFixed(6)+','+z.toFixed(6);
   if(vertices.has(key))return vertices.get(key);
   const y=plan.surface(x,z),index=point(x,y,z);
   surface.push({index,y,cell:cells[locate(x,z)]});
   vertices.set(key,index);return index;
  }
  // Clamping a triangle's corners alone would move its grade break through
  // the curb. Intersect the original edges with the flare before sampling.
  function pavement(poly){
   const side=poly[0][0]<256?1:-1;
   const margin=([x,z])=>(side>0?x-B.x0:B.x1-x)-inset(z);
   const ids=[];
   for(let i=0;i<4;i++){
    const a=poly[i],b=poly[(i+1)%4],u=margin(a),v=margin(b);
    if(u>=0)ids.push(vertex(...a));
    if(u*v<0)ids.push(vertex(a[0]+u*(b[0]-a[0])/(u-v),a[1]+u*(b[1]-a[1])/(u-v)));
   }
   for(let i=2;i<ids.length;i++)if(ids[0]!==ids[i]&&ids[i-1]!==ids[i]&&ids[i-1]!==ids[0])
    indices.push(ids[0],ids[i-1],ids[i]);
  }
  // Keep the survey's diagonal in the crown transitions. Each side is
  // subdivided independently so no flat chord bridges the two grades.
  const stations=[...new Set([...zs,...plan.stations,...drains.flatMap(({site:d})=>
   [d.z-d.frame.length/2,d.z,d.z+d.frame.length/2])])].sort((a,b)=>a-b);
  const widths=[...plan.widths,...drains.flatMap(({site:d})=>[d.x-.165,d.x+.165])].sort((a,b)=>a-b);
  for(let k=1;k<stations.length;k++){
   const a=stations[k-1],b=stations[k];
   const j=plan.stations.findIndex(z=>z>=b),lo=plan.stations[j-1],hi=plan.stations[j];
   for(let i=1;i<widths.length;i++){
    const x=widths[i-1],w=widths[i]-x;
    function row(z){
     const f=(z-lo)/(hi-lo),split=(lo===336||lo===362)&&x>=B.x0+gutter&&x<B.x1-gutter;
     const n=Math.ceil(w);
     return Array.from({length:(split?n*2:n)+1},(_,m)=>{
      const u=!split?m/n:m<=n?f*m/n:f+(1-f)*(m-n)/n;
      return [x+w*u,z];
     });
    }
    const north=row(a),south=row(b);
    for(let m=1;m<north.length;m++)pavement([north[m-1],south[m-1],south[m],north[m]]);
   }
  }
  const roadCount=indices.length;
  const grit=[],colors=[],plugs=[];
  function chip(x,y,z,r,t){
   // A folded shard with its edges on the actual seat or basket floor.
   for(let i=0;i<5;i++){
    for(const k of [i,-1,i+1]){
     const a=1.257*k+t,f=k<0?0:r*(.85+.15*Math.cos(2*a));
     grit.push(x+f*Math.cos(a),y+(k<0?r*.27:0),z+f*.72*Math.sin(a));
     colors.push(.13*t,.066*t,.024*t);
    }
   }
  }
  // The few debris fragments wedged behind the gravel fan retain their
  // curled blade, centre fold and stalk. Use the same draw as the gravel.
  function fragment(x,z,angle,length,width,tone){
   const a=Math.sin(angle),b=Math.cos(angle);
   const samples=[0,.13,.33,.57,.82,1],span=[.04,.63,1,.85,.56,.015];
   const point=(i,side)=>{
    const t=samples[i],s=t-.5;
    const u=length*s,v=width*(span[i]*side*(1+.13*Math.sin(i*28+side))+s*s*.7);
    const X=x+a*u+b*v,Z=z+b*u-a*v;
    const height=.00036+length*(s*s*.38+.034*(1-Math.abs(side))+.055*Math.max(0,side*s));
    return [X,plan.surface(X,Z)+height,Z];
   };
   const tri=(a,b,c,k)=>{
    for(const p of [a,b,c]){
     grit.push(...p);colors.push(k*tone,k*tone*.45,k*tone*.15);
    }
   };
   for(let i=0;i<5;i++)for(const side of [-1,1]){
    const l=point(i,0),r=point(i,side),L=point(i+1,0),R=point(i+1,side);
    const val=.14+.045*side+.03*Math.cos(i*3+z);
    tri(l,L,r,val);tri(L,R,r,val*.84);
   }
   const foot=point(0,0),end=[foot[0]-a*.016,foot[1]-.004,foot[2]-b*.016];
   tri(foot,[foot[0]+.0018*b,foot[1],foot[2]-.0018*a],end,.098);
  }
  const basins=drains.map(d=>{
   const {x,z,sump:h,grate:g}=d.site;
   const w=h.width/2-h.wall-.001,l=h.length/2-h.wall-.001;
   const pool=point(x-w,d.floor,z-l);
   quad(pool,point(x-w,d.floor,z+l),point(x+w,d.floor,z+l),point(x+w,d.floor,z-l));
   const streams=[];
   for(let i=0;i<g.count-1;i++)for(const side of [-1,1]){
    const X=x+side*.083,Z=g.firstCenterZ+(i+.5)*g.pitch;
    const r=point(X-.01,0,Z,.23,.28,.30);
    quad(r,point(X-.01,-.45,Z,.05,.07,.08),point(X+.01,-.45,Z,.07,.10,.12),point(X+.01,0,Z,.21,.26,.28));
    streams.push({X,Z,r});
   }
   // Triangular gravel fan, curled litter and a few retained fragments
   // in the galvanized strainer, clear of the frame and curb face.
   const sign=x<256?-1:1;
   for(let i=0;i<53;i++){
    const u=i/53,X=x+sign*(.266-(1-u)*.19*(.5+.5*Math.sin(i*31)));
    const Z=z-.463-.42*u;
    chip(X,plan.surface(X,Z),Z,.003+.007*(i%7)/7,.35+.17*(i%5));
   }
   fragment(x+sign*.113,z-.60,sign*1.14,.084,.019,1.19);
   fragment(x+sign*.222,z-.72,sign*2.68,.108,.026,1.04);
   fragment(x+sign*.195,z-.82,sign*1.90,.054,.013,.87);
   for(let i=0;i<24;i++)chip(x+.108*Math.sin(i*4),-.475,z+.27*Math.cos(i*13),.02,.5+i%4*.21);
   return {d,pool,streams};
  });
  const fixed=grit.length/3;
  for(const {d,streams} of basins)for(const {X,Z} of streams){
   const first=grit.length/3;
   for(let k=-2;k<=2;k++)chip(X+k*.025,-.005,Z+.005*Math.cos(k+Z),.019,.74+.21*Math.cos(k*Z));
   plugs.push({d,first,last:grit.length/3});
  }
  function batch(name,positions,paint,liquid){
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setAttribute('color',new THREE.Float32BufferAttribute(paint,liquid?4:3));
   if(liquid)geometry.setIndex(indices);
   geometry.computeVertexNormals();
   const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:liquid?.12:.91,
    side:THREE.DoubleSide,transparent:liquid,depthWrite:!liquid});
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name=name;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  const debris=batch('Verve trapped grit',grit,colors,false);
  const draw=new THREE.BufferAttribute(Uint16Array.from({length:grit.length/3},(_,i)=>i),1);
  debris.geometry.setIndex(draw.setUsage(THREE.DynamicDrawUsage));
  const water=batch('Verve ponding and falling water',pos,rgba,true);
  const {position,color}=water.geometry.attributes;
  position.setUsage(THREE.DynamicDrawUsage);color.setUsage(THREE.DynamicDrawUsage);
  let previous=-1;
  function update(t){
   let ponded=false,stored=false;
   for(const v of surface){
    const h=v.cell.litres/(1000*v.cell.area);
    const alpha=.32*clamp((h-.0008)/.009);
    position.setY(v.index,v.y+h);color.setW(v.index,alpha);
    if(alpha)ponded=true;
   }
   for(const {d,pool,streams} of basins){
    const y=level(d);
    if(d.sumpL>0)stored=true;
    for(let i=pool;i<pool+4;i++){
     position.setY(i,Math.min(y,d.site.sump.top-.001));color.setW(i,d.sumpL?.76:0);
    }
    for(let k=0;k<streams.length;k++){
     const {X,Z,r}=streams[k],open=k>=Math.round(streams.length*d.blockage);
     const v=open?clamp(Math.sqrt(d.inflowLps/8)):0;
     const spread=(.004+.034*v)*(.88+.12*Math.sin(t*9+Z*34));
     for(let i=0;i<4;i++){
      const end=i===1||i===2;
      position.setXYZ(r+i,X+(i<2?-1:1)*spread*(end?.55:1),end?Math.max(-.47,y):0,Z);
      color.setW(r+i,v*(end?.34:.67));
     }
    }
   }
   // Draw only the submerged portion after the street dries.
   water.visible=ponded||stored;
   const start=ponded?0:roadCount;
   water.geometry.setDrawRange(start,indices.length-start);
   position.needsUpdate=color.needsUpdate=true;
   const count=basins[0].streams.length;
   const state=Math.round(drains[0].blockage*count)*(count+1)+Math.round(drains[1].blockage*count);
   if(previous!==state){
    let next=fixed;
    plugs.forEach(({d,first,last},k)=>{
     if(k%count<Math.round(d.blockage*count))for(let i=first;i<last;i++)draw.array[next++]=i;
    });
    debris.geometry.setDrawRange(0,next);draw.needsUpdate=true;previous=state;
   }
  }
  update(0);return {group,update};
 }
 return Object.freeze({create});
})();
