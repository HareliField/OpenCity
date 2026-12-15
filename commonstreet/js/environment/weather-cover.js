// Highest surface open to the sky, shared by precipitation, paving and tyres.
// Each RG texel is a height in sixteenths of a metre. Zero also shelters the cellar.
const WEATHER_MAP_SIZE=1024, WEATHER_CELL=1.5, WEATHER_ORIGIN=-96;
const WEATHER_GRID={x:WEATHER_ORIGIN,z:WEATHER_ORIGIN,step:WEATHER_CELL,
 width:WEATHER_MAP_SIZE,depth:WEATHER_MAP_SIZE,offset:0,dx:1,dz:WEATHER_MAP_SIZE};
// Local hospitality trial. Refine two whole-cell strips across the arcade
// frontages. The strips select resolution only. All cover still comes from
// the same city registrations, including holes and overlapping decks.
const WEATHER_DETAIL=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return null;
 const params=new URLSearchParams(url.search);
 if(params.get('district')!=='diner'||params.get('hospitality')!=='review')return null;
 // Two 512 x 128 strips share the last 128 rows of uCover. Turn the
 // east frontage sideways so x always runs along the long texture axis.
 const step=WEATHER_CELL/64,width=WEATHER_MAP_SIZE/2,rows=128;
 const strips=[
  {x:609,z:624,step,width,depth:rows,offset:WEATHER_MAP_SIZE**2,dx:1,dz:WEATHER_MAP_SIZE},
  {x:625.5,z:594,step,width:rows,depth:width,offset:WEATHER_MAP_SIZE**2+width,dx:WEATHER_MAP_SIZE,dz:1}
 ];
 return {rows,strips};
})();
const weatherCeilings=[];
class WeatherCoverMap {
 constructor() {
  this.rows=WEATHER_MAP_SIZE+(WEATHER_DETAIL?.rows||0);
  this.pixels=new Uint8Array(WEATHER_MAP_SIZE*this.rows*4);
 }
 cell(v) { return Math.floor((v-WEATHER_ORIGIN)/WEATHER_CELL); }
 heightAt(x,z) {
  const col=this.cell(x),row=this.cell(z);
  if (col<0||row<0||col>=WEATHER_MAP_SIZE||row>=WEATHER_MAP_SIZE) return 0;
  let i=(row*WEATHER_MAP_SIZE+col)*4;
  if(WEATHER_DETAIL){
   for(const s of WEATHER_DETAIL.strips){
    const u=(x-s.x)/s.step,v=(z-s.z)/s.step;
    if(u>=0&&u<s.width&&v>=0&&v<s.depth){
     i=(s.offset+Math.floor(u)*s.dx+Math.floor(v)*s.dz)*4;
     break;
    }
   }
  }
  return (this.pixels[i]*256+this.pixels[i+1])/16;
 }
 // BA records the vector from the texel centre to the catch basin, in 1/32 m.
 // This keeps a round falloff narrower than the existing 1.5 m cover grid.
 stampDrain(x,z) {
  for(let r=this.cell(z)-2;r<=this.cell(z)+2;r++)for(let c=this.cell(x)-2;c<=this.cell(x)+2;c++){
   if(c<0||r<0||c>=WEATHER_MAP_SIZE||r>=WEATHER_MAP_SIZE)continue;
   const dx=x-WEATHER_ORIGIN-(c+.5)*WEATHER_CELL,dz=z-WEATHER_ORIGIN-(r+.5)*WEATHER_CELL;
   const i=(r*WEATHER_MAP_SIZE+c)*4;
   if(dx*dx+dz*dz>3.7**2)continue;
   this.pixels[i+2]=128+Math.round(dx*32);
   this.pixels[i+3]=128+Math.round(dz*32);
  }
 }
 drainAt(x,z) {
  const c=this.cell(x),r=this.cell(z);
  if(c<0||r<0||c>=WEATHER_MAP_SIZE||r>=WEATHER_MAP_SIZE)return 0;
  const i=(r*WEATHER_MAP_SIZE+c)*4;
  const dx=x-WEATHER_ORIGIN-(c+.5)*WEATHER_CELL-(this.pixels[i+2]-128)/32;
  const dz=z-WEATHER_ORIGIN-(r+.5)*WEATHER_CELL-(this.pixels[i+3]-128)/32;
  return 1-weatherRamp(.36,2.4,Math.hypot(dx,dz));
 }
 stamp(r,heightAt) {
  this.stampGrid(r,heightAt,WEATHER_GRID);
  if(!WEATHER_DETAIL)return;
  for(const s of WEATHER_DETAIL.strips){
   if(r.x1<s.x||r.z1<s.z||r.x0>=s.x+s.width*s.step||r.z0>=s.z+s.depth*s.step)continue;
   this.stampGrid(r,heightAt,s);
  }
 }
 stampGrid(r,heightAt,{x:ox,z:oz,step,width,depth,offset,dx,dz}) {
  const left=Math.max(0,Math.floor((r.x0-ox)/step)),right=Math.min(width-1,Math.floor((r.x1-ox)/step));
  const top=Math.max(0,Math.floor((r.z0-oz)/step)),bottom=Math.min(depth-1,Math.floor((r.z1-oz)/step));
  const cx=(r.x0+r.x1)*.5,cz=(r.z0+r.z1)*.5;
  const flat=heightAt?0:Math.round(r.h*16);
  // Only fill texels contained by a round obstacle. A pole or small rock
  // otherwise casts a square one-and-a-half-metre snow-free patch beside it.
  const radius=r.radius===undefined?Infinity:Math.max(0,r.radius-step*Math.SQRT1_2);
  for (let row=top;row<=bottom;row++) {
   const z=oz+(row+.5)*step;
   if (z<r.z0||z>r.z1) continue;
   for (let col=left;col<=right;col++) {
    const x=ox+(col+.5)*step;
    if (x<r.x0||x>r.x1||(x-cx)**2+(z-cz)**2>=radius*radius) continue;
    const h=heightAt?Math.round(heightAt(x,z,step)*16):flat, i=(offset+row*dz+col*dx)*4;
    if (h<=this.pixels[i]*256+this.pixels[i+1]) continue;
    this.pixels[i]=h>>8; this.pixels[i+1]=h&255;
   }
  }
 }
}
function buildWeatherCover() {
 const map=new WeatherCoverMap();
 globalThis.CoastalGround?.stampDrains(map);
 for (const b of blocks) for (const r of b.bld){
  if(r.construction){for(const l of r.levels)map.stamp({...l.rect,h:l.h});}
  else if(r.obb && r.normal?.y>.1){
   const n=r.normal,p=r.obb.p;
   const slope=(Math.abs(n.x)+Math.abs(n.z))*.5;
   map.stamp(r,(x,z,step)=>p.y+(r.obb.h*.5-n.x*(x-p.x)-n.z*(z-p.z)-slope*step)/n.y);
  }else map.stamp(r);
 }
 for (const r of weatherCeilings) map.stamp(r);
 for (const floor of CITY_WORKS.floors) map.stamp({...floor,h:floor.y});
 for (const deck of STREET.steps) if(deck.y>.35) map.stamp({...deck,h:deck.y});
 for (const r of STATIC) if (!r.obb && !r.convex && r.h>.35) map.stamp(r);
 for (const r of CITY_WORKS.pitchedRoofs||[]) map.stamp(r,(x,z)=>{
  const inset=Math.min(x-r.x0,r.x1-x,z-r.z0,r.z1-z,r.run);
  return r.eave+r.rise*Math.max(0,inset)/r.run;
 });
 stampCoveRoof(map);
 for (const route of GRADE_ROADS.routes) for (const s of route.sections) {
  const pad=s.half+.2;
  map.stamp({x0:Math.min(s.a.x,s.b.x)-pad,x1:Math.max(s.a.x,s.b.x)+pad,
   z0:Math.min(s.a.z,s.b.z)-pad,z1:Math.max(s.a.z,s.b.z)+pad},(x,z)=>{
    const q=gradeCoordinates(s,x,z);
    return q.along>=-.06&&q.along<=1.06&&q.range<=pad?q.height:0;
   });
 }
 return map;
}
