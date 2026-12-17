/* Local Palm and St Mary study. The live room still owns the site,
 * transactions, pressure, furniture solver, emitter field and clock. */
globalThis.HospitalityReview=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('hospitality')!=='review')return null;
 const T=THREE,steel=0xbcbfb5,brass=0xbb9557,cream=0xf6ead1,ink=0x253234;
 const used=1010,wiped=1011,single=1012,capacity=6;
 const tableMode=v=>v===used?'used':v===wiped?'wiped':v===single?'single':null;
 function furnish(site,p){
  if(p.kind!=='diner-table')return false;
  const {X,y,Z}=site,x=X+p.x,z=Z+p.z;
  // Leave two places laid for an early rush. The smaller tables further
  // inside use the same table master and keep their original breakpoints.
  const variant=p.z===32.92&&p.x===11.24?used:p.z===32.92&&p.x===21.35?p.n:
   Math.floor(p.x+p.z)%4===0?single:wiped;
  const row=StreetFurniture.furnish(RetailFixtures,p.kind,x,y,z,p.yaw,
   {variant,site:'palm-diner-diner-table-'+p.x+'-'+p.z});
  if(!tableMode(variant))return true;
  row.P.mass=row.mass=variant===wiped?38:variant===used?38.65:40;
  if(variant!==used)return true;
  site.bus=row;
  worksPanel(x-1.02,y,z,()=>row.variant!==used?'TABLE CLEARED':row.moved||row.broken?'TABLE DISTURBED':'CLEAR USED PLATE',()=>{
   if(row.variant!==used)return;
   if(!StreetFurniture.clearPlace(row))return toast('Let the table settle',1200);
   toast('Plate cleared',1200);
  },.64);
  return true;
 }

 // Self-service pass: the steel bed is continuous between the rear hot
 // plate and the counter. The travel envelope is behind covered side rails.
 const origin=plan=>plan.sink.z+.14;
 function travel(plan,elapsed){
  const f=Math.min(1,Math.max(0,(elapsed-1.4)/3.6));
  return origin(plan)+(plan.station.z+.205-origin(plan))*f*f*(3-2*f);
 }
 function blocked(site,from,to,bodies=typeof PH==='undefined'?[]:PH.w?.bodies||[]){
  const {X,y,Z,plan}=site,x=X+plan.station.x;
  const start=Z+travel(plan,from),end=Z+travel(plan,to);
  const min=Math.min(start,end)-.253,max=Math.max(start,end)+.253;
  // Keep the brass guide, crockery and exposed utensil inside a shared
  // clearance volume. Both broad and narrow phase use the same heights.
  const floor=y+1.089,top=y+1.29;
  // Static building compounds include the rail supports themselves.
  for(const body of bodies){
   if(!body.mass||body.isTrigger||!body.collisionResponse)continue;
   const p=body.position,r=body.boundingRadius;
   if(Math.abs(p.x-x)>r+.341||p.z<min-r||p.z>max+r||p.y<floor-r||p.y>top+r)continue;
   if(body.aabbNeedsUpdate)body.updateAABB();
   const {lowerBound:a,upperBound:b}=body.aabb;
   if(a.x<x+.341&&b.x>x-.341&&a.y<top&&b.y>floor&&a.z<max&&b.z>min)return true;
  }
  return false;
 }
 function counter(site,solid){
  const {X,Z,y,plan:{bar,station,sink,diner}}=site;
  site.stock=capacity;site.reserve=diner?12:0;site.returns=0;
  if(diner){
   const x=station.x;
   solid(x-.395,x+.395,sink.z+.445,bar.z-.49,1.145);
   solid(x-.395,x+.395,bar.z-.49,bar.z-.335,1.145,1.04);
   solid(x-.395,x+.395,sink.z-.21,sink.z+.445,1.145,.953);
   solid(bar.x-.22,bar.x+.33,sink.z-.14,sink.z+.236,1.006,.953);
   solid(x-.395,x+.395,bar.z+.335,bar.z+.46,1.089,1.04);
  }else{
   solid(bar.x+.31,bar.x+.81,bar.z-.21,bar.z+.27,1.498,1.04);
   worksPanel(X+bar.x+.54,y,Z+bar.z+1.04,
    ()=>site.returns?'RETURN CUP':'CUP RETURN',()=>{
     if(!site.returns)return toast('Collect a coffee first',1100);
     site.returns--;site.stock++;toast('Cup returned',1100);
    },.56);
  }
  const supply=diner?bar.x-.73:bar.x+1.03;
  if(diner)solid(supply-.207,supply+.207,bar.z-.158,bar.z+.158,1.208,1.04);
  else solid(supply-.152,supply+.152,bar.z-.044,bar.z+.044,1.204,1.04);
  if(diner)worksPanel(X+supply,y,Z+bar.z-1.04,
   ()=>site.reserve?'LOAD BREAKFAST TRAYS':'PANTRY EMPTY',()=>{
    const n=Math.min(site.reserve,capacity-site.stock);
    if(!n)return toast(site.reserve?'Pass fully stocked':'Pantry empty',1200);
    site.reserve-=n;site.stock+=n;toast('Loaded '+n+' trays',1200);
   },.64);
 }
 function lamps(plan,u,h,v){
  const service=Math.abs(v-plan.bar.z)<.5;
  if(service)return {intensity:1.97,reach:4.6};
  if(h>3)return {};
  return {intensity:1.05+.22*(Math.floor(u+v)%4),reach:4.25,colour:plan.diner?0xffcf92:0xffdfb7};
 }
 function additions(root,draw,plan,grain){
  const {station:{x,z},sink,bar,diner}=plan,d=root.userData;
  const a=draw.frame(x,z),b=draw.frame(bar.x,z);
  if(diner){
   const rear=origin(plan)-z,start=sink.z-z-.21,end=-.335;
   const line=draw.frame(x,sink.z);
   // Short, lower hot-plate insert leaves a clear path into the warmer.
   line.metal(steel,0,1.021,.1175,.79,.136,.655,0);
   const prep=draw.frame(bar.x+.055,sink.z);
   prep.box(0x995b37,0,.975,.048,.55,.044,.376,1,grain);
   prep.metal(steel,-.074,1.001,.052,.134,.008,.172,1);
   prep.metal(steel,.049,1.001,.052,.112,.008,.039,1);
   prep.box(0x784028,.167,1.001,.052,.124,.008,.039,1,grain);
   const from=sink.z+.445-z,to=-.49;
   a.metal(steel,0,1.04,(to+from)/2,.784,.098,to-from,0);
   a.box(0x4d6056,0,.49,(to+from)/2,.713,.982,to-from,0,grain);
   for(const sign of [-1,1]){
    a.metal(steel,sign*.373,1.117,(start+end)/2,.044,.056,end-start,0);
    for(let i=0;i<6;i++){
     const at=from+(i+.5)*(to-from)/6;
     a.metal(0x969e97,sign*.359,.5,at,.012,.857,(to-from)/6-.016);
     a.metal(ink,sign*.371,.807,at,.018,.034,.181,2);
    }
   }
   for(const [u,w] of [[-.4125,.155],[.3975,.125]])
    a.metal(steel,0,1.064,u,.787,.05,w,0);
   const heat=d.plateHeat=new T.Mesh(new T.BoxGeometry(.687,.018,.012),new T.MeshStandardMaterial({color:0x4d2c20,emissive:0xff641b}));
   heat.name='Pass thermostat';heat.position.set(x,1.103,z+rear-.282);root.add(heat);
   line.metal(ink,0,1.103,-.161,.716,.028,.028,1);
   // Warm task light and order tag are attached to the underside of the hood.
   a.add('box','lamp',cream,0,1.447,.16,.72,.014,.048,1);
   a.box(cream,-.265,1.478,.336,.114,.139,.006,1);
   for(let i=0;i<4;i++)a.box(0x6c6359,-.271,1.504-i*.022,.34,.077-i*.007,.004,.002,2);
  }else{
   // Glazed return slot, painted chute and two steel guides. The return
   // station is west of the working brewer, clear of the pressure gauge.
   b.box(0x1e414b,.56,1.073,.03,.5,.066,.48);
   for(const s of [-1,1])b.metal(brass,.56+s*.235,1.302,.03,.03,.392,.48,1);
   b.box(ink,.56,1.302,-.189,.45,.392,.042,1);
   b.metal(brass,.56,1.474,.03,.448,.048,.48,1);
   b.face([842,130,171,78],.56,1.395,.271,.377,.172,1);
   b.box(0x224950,.56,1.395,.26,.407,.181,.02,1);
   for(let j=0;j<4;j++)b.rod(steel,.41+j*.101,1.117,.028,.022,.42,2,Math.PI/2);
   for(let i=0;i<11;i++){
    const u=-1.1+.018*i;
    b.metal(i%2?0xb28c57:0x806437,u,.192,.601,.018,.014,.004,2);
   }
  }
  // The last visible entry in the magazine is the next one issued.
  const supply=diner?bar.x-.73:bar.x+1.03,parts=d.magazine=new T.Group();
  parts.name=diner?'Service tray stock':'Clean cup stock';root.add(parts);
  parts.position.set(supply,1.04,z);
  const stack=draw.frame(0,0,0,parts);
  for(let i=0;i<capacity;i++){
   if(diner)stack.metal(i%2?0x9b9788:steel,0,.014+i*.028,0,.414,.028,.316,1);
   else stack.add('cup','glaze',cream,(i%3-1)*.108,.041+(i>2?.082:0),0,.087,.082,.087,1);
  }
 }
 function sync(site){
  const d=site.root.userData;
  for(const m of d.magazine.children){m.count=d.tier?site.stock:0;m.visible=m.count>0;}
  if(site.lit?.uniforms)site.lit.uniforms.shopPower.value=Number(d.powered);
  if(site.blocked&&d.powered){
   d.indicator.material.color.setHex(0xd53c18);
   d.indicator.material.emissive.copy(d.indicator.material.color);
  }
  if(d.plateHeat){
   d.plateHeat.material.emissiveIntensity=d.powered&&site.s.paid&&!site.blocked&&site.s.elapsed<1.4?1.8:0;
   d.tray.position.z=travel(site.plan,site.s.elapsed);
  }
 }
 function returnSign(g){
  g.fillStyle='#203b43';g.fillRect(840,128,176,82);
  g.fillStyle='#f5e1b4';g.textAlign='center';g.font='bold 22px Georgia';g.fillText('CUP RETURN',928,162,160);
  g.font='18px Georgia';g.fillText('The Arcade',928,189,151);
 }
 return {tableMode,furnish,travel,blocked,counter,lamps,additions,sync,returnSign,used,wiped};
})();
