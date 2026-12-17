/* On foot only. A guided crossing has two checked endpoints. Once the
 * trailing foot clears the edge we release into the ordinary gravity path. */
globalThis.Traversal=(()=>{
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const gravity=9.81,pre=.145;
 function windows(pos){
  let best=null,score=1.55;
  function opening(box,axis,bottom,top,lo,hi){
   if(bottom>pos.y+1.83||bottom<pos.y-.18||top-bottom<.92||hi-lo<.53)return;
   const normal=axis==='x'?'z':'x',plane=(box[normal+'0']+box[normal+'1'])/2;
   const sign=Math.sign(plane-pos[normal]),mid=clamp(pos[axis],lo+.26,hi-.26);
   const d=Math.hypot(pos[normal]-plane,pos[axis]-mid);
   if(!sign||d>=score)return;
   const to={[normal]:plane+sign*.72,[axis]:mid},at=bottom+.39;
   const entry={[normal]:plane-sign*.35,[axis]:mid};
   // Trace both shoulders through the aperture. A missing pane behind a
   // closed overlapping slider is still obstructed.
   for(const offset of [-.21,.21]){
    if(rayWorld(entry.x+(axis==='x'?offset:0),entry.z+(axis==='z'?offset:0),
     to.x+(axis==='x'?offset:0),to.z+(axis==='z'?offset:0),at,at,.035)<1)return;
   }
   if(rayWorld(pos.x,pos.z,entry.x,entry.z,pos.y+1.27,at,.045)<1||!clear(to,bottom))return;
   best={label:'Climb through',to,top:bottom,entry,window:true};score=d;
  }
  function check(h){
   for(const s of h.sashes||[]){
    if(s.phase<.85||s.target!==1)continue;
    const lo=s.area[s.axis+'0'];
    opening(s.area,s.axis,s.y0+.09,s.h-.09,lo,lo+s.travel*s.phase);
   }
   for(const p of h.parts||[])if(p.paneKey&&p.damage?.missing){
    const axis=p.x1-p.x0>p.z1-p.z0?'x':'z';
    opening(p,axis,p.y0,p.h,p[axis+'0'],p[axis+'1']);
   }
  }
  nearbyConstruction(pos.x,pos.z,2,b=>{
   for(const g of b.lightsGlazing||[])if(rectDistance(g,pos.x,pos.z)<1.55)check(g);
   for(const s of b.structures||[])if(rectDistance(s,pos.x,pos.z)<1.55)
    for(const l of s.levels)if(l.y0<=pos.y+.3&&l.h>pos.y+.75)check(l);
  });
  return best;
 }
 function clear(to,top){
  const y=groundY(to.x,to.z,top);
  if(y>top+.28)return false;
  const probe=new THREE.Vector3(to.x,Math.max(y,top),to.z);
  // A low obstruction beneath an opening can still occupy the landing.
  if(top-y>.25&&top-y<2.1&&rayWorld(to.x,to.z,to.x,to.z,y+.16,top,.12)<1)return false;
  collideWorld(probe,.36,{feet:probe.y,startX:probe.x,startZ:probe.z,dx:0,dz:0,dt:0});
  return Math.hypot(probe.x-to.x,probe.z-to.z)<.015;
 }
 function on(row,p,extra=0){
  const {x,z,yaw=0,spec}=row,c=Math.cos(yaw),s=Math.sin(yaw);
  return Math.abs(c*(p.x-x)-s*(p.z-z))<=spec.w/2+extra&&
   Math.abs(s*(p.x-x)+c*(p.z-z))<=spec.d/2+extra;
 }
 function obstacle(p){
  const {pos,yaw}=p,fx=Math.sin(yaw),fz=Math.cos(yaw);
  let best=null,score=1.34;
  function consider(row){
   const {x,z,y,yaw=0,spec:{w,h,d}}=row,top=y+h;
   if(top<pos.y+.29||top>pos.y+1.86||y>pos.y+1.15||Math.max(w,d)<.46)return;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const u=c*(pos.x-x)-s*(pos.z-z),v=s*(pos.x-x)+c*(pos.z-z);
   const du=clamp(u,-w/2,w/2)-u,dv=clamp(v,-d/2,d/2)-v;
   const dist=Math.hypot(du,dv);
   if(dist<.05||dist>score)return;
   const nx=(du*c+dv*s)/dist,nz=(dv*c-du*s)/dist;
   if(nx*fx+nz*fz<.48)return;
   const span=du&&dv?Math.min(w,d):du?w:d,vault=span<.74;
   const travel=dist+(vault?span+.55:Math.min(.55,span/2));
   const to={x:pos.x+nx*travel,z:pos.z+nz*travel};
   if(!vault&&!on(row,to,.001))return;
   // Do not turn a nearby closed sash into an ordinary vault prompt.
   if(vault&&y<pos.y+.25&&rayWorld(pos.x,pos.z,to.x,to.z,top+.20,top+.20,.07)<1)return;
   const at=top+.34;
   if(rayWorld(pos.x,pos.z,to.x,to.z,at,at,.14)<1||!clear(to,top))return;
   if(dist===score&&best&&top<=best.top)return;
   score=dist;best={label:vault?'Vault':'Mantle',to,top,support:vault?null:row};
  }
  for(const o of globalThis.CityObjects?.nearby?.(pos.x,pos.z,3)||[])if(o.spec&&!o.held)consider(o);
  const a=cellKey(pos.x-1.4,pos.z-1.4),b=cellKey(pos.x+1.4,pos.z+1.4);
  for(let i=Math.floor(a/N);i<=Math.floor(b/N);i++)for(let j=a%N;j<=b%N;j++){
   const block=blocks[i*N+j];
   for(const list of [block.bld,block.residual])for(const r of list){
    if(r.x0>pos.x+1.4||r.x1<pos.x-1.4||r.z0>pos.z+1.4||r.z1<pos.z-1.4||
       r.construction||r.glazing||r.walkIgnore||r.moving||r.obb||r.radius||r.glass||!(r.h>pos.y+.28&&r.h<=pos.y+1.86))continue;
    consider({x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,y:r.y0||0,
     spec:{w:r.x1-r.x0,d:r.z1-r.z0,h:r.h-(r.y0||0)}});
   }
  }
  return best;
 }
 function interaction(p){
  if(p.jump||p.down||p.car||p.inWater)return null;
  const plan=windows(p.pos)||obstacle(p);
  if(!plan)return null;
  return {label:plan.label,key:'X',hot:true,fn(){
   const {x,y,z}=p.pos;
   p.jump={base:y,t:0,plan,from:{x,z},duration:.72+.20*Math.max(0,plan.top-y)};
   p.pace=0;p.landing=0;
  }};
 }
 function jump(p){p.jump={base:p.pos.y,t:0,vy:3.65,pre};p.landing=0;}
 function reset(p){p.jump=p.support=null;p.landing=0;}
 function advance(p,dt){
  const pos=p.pos;
  p.landing=Math.max(0,(p.landing||0)-dt);
  let j=p.jump;
  if(j?.plan){
   const {plan,from}=j,{to,top,entry}=plan;
   const t=Math.min(1,(j.t+=dt)/j.duration),f=smooth((t-.25)/.68);
   p.pace=0;p.yaw=Math.atan2(to.x-from.x,to.z-from.z);
   for(const k of ['x','z']){
    const start=entry?lerp(from[k],entry[k],smooth(t/.34)):from[k];
    pos[k]=lerp(start,to[k],f);
   }
   pos.y=lerp(j.base,top+.065,smooth((t-.1)/.36))+.065*Math.sin(Math.PI*f);
   if(t<1)return;
   p.support=plan.support;p.jump=j={t:0,base:top,vy:0,fall:true};
  }
  let y=groundY(pos.x,pos.z,pos.y);
  if(p.support){
   const r=p.support,top=r.y+r.spec.h;
   if(!on(r,pos)||top>pos.y+.35)p.support=null;
   else y=Math.max(y,top);
  }
  if(!j&&pos.y-y>.39)j=p.jump={t:0,base:pos.y,vy:0,fall:true};
  if(!j){pos.y=y;return;}
  j.t+=dt;
  if(j.pre&&j.t<=j.pre)return;
  const step=Math.min(dt,j.t-(j.pre||0));
  const next=pos.y+j.vy*step-.5*gravity*step*step;
  if(next>pos.y&&rayWorld(pos.x,pos.z,pos.x,pos.z,pos.y+1.55,next+1.62,.04)<1){j.vy=0;return;}
  j.vy-=gravity*step;
  if(next>y){pos.y=next;return;}
  p.jump=null;p.landing=.24;pos.y=y;
  const drop=j.base-y;
  if(drop>1.65){
   // Damage is based on the change of supporting level, excluding the
   // launch impulse. A lethal drop must still be lethal with full armour.
   damagePlayer(drop>=9?p.hp+(p.armor||0):Math.ceil((drop-1.65)*13));
  }
 }
 // Both rigs are driven in world axes. Fitted joints have matrixAutoUpdate
 // disabled. Restore their samples before the next animation mixer tick.
 const saved=[];
 function unpose(){
  for(const [b,q,v,m] of saved){b.quaternion.copy(q);b.position.copy(v);b.matrix.copy(m);b.matrixWorldNeedsUpdate=true;}
  saved.length=0;
 }
 function pose(p){
  const j=p.jump,c=p.c;
  if((!j&&!p.landing)||!c.root.visible||c.body||p.car||p.down)return;
  const t=j?.t||0,load=j?.pre&&t<pre?Math.sin(Math.PI*t/pre):0;
  const impact=!j?Math.sin(Math.PI*p.landing/.24):0;
  const tuck=j?.plan?Math.sin(Math.PI*smooth(t/j.duration)):
   j?.fall ? .58*smooth(t/.25) : j?smooth((t-pre)/.18)*(.42+.58*smooth((j.vy+3.7)/2)):0;
  const bend=load+impact,weight=Math.min(1,bend+tuck*1.6);
  if(!weight)return;
  const rig=c.model.visible?c.model:c.root.children.find(node=>node!==c.model&&node.getObjectByName('Bip01_Pelvis'));
  if(!rig)return;
  const bone=name=>rig.getObjectByName(BMAP[name]);
  const hip=bone('Hips');if(!hip)return;
  const sx=Math.sin(p.yaw),cz=Math.cos(p.yaw);
  const save=b=>saved.push([b,b.quaternion.clone(),b.position.clone(),b.matrix.clone()]);
  const v=new THREE.Vector3(),base=new THREE.Vector3(),q=new THREE.Quaternion(),parent=q.clone();
  function direct(a,b,f,y,l=0){
   const joint=bone(a),end=bone(b);if(!joint||!end)return;
   save(joint);
   const dir=new THREE.Vector3(sx*f-cz*l,y,cz*f+sx*l).normalize();
   end.getWorldPosition(v).sub(joint.getWorldPosition(base)).normalize();
   q.setFromUnitVectors(v,dir).multiply(joint.getWorldQuaternion(parent));
   joint.parent.getWorldQuaternion(parent).invert();
   joint.quaternion.slerp(parent.multiply(q),weight);
   joint.updateMatrix();
  }
  save(hip);
  hip.getWorldPosition(v);v.y-=.16*bend+(j?.plan?.29:.038)*tuck;
  hip.position.copy(hip.parent.worldToLocal(v));hip.updateMatrix();
  direct('Spine','Spine2',.45*bend+(j?.plan?1.4:.24)*tuck,1);
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const lead=k===1;
   direct(side+'UpLeg',side+'Leg',.67*bend+tuck,-.86+(lead?1.24:.85)*tuck,k*.12);
   direct(side+'Leg',side+'Foot',-.66*bend-(lead?.4:.94)*tuck,-.9,k*.06);
   direct(side+'Arm',side+'ForeArm',-.85*load+.75*impact+(lead?.9:.5)*tuck,
    j?.plan?-.74:-.86+(lead?1.24:.91)*tuck,k*(.27+.5*tuck));
   direct(side+'ForeArm',side+'Hand',.43-load*.95,j?.plan?-.8:-.6+1.55*tuck,k*.12);
  }
  rig.updateWorldMatrix(true,true);
 }
 function nearStair(pos){
  const block=blockOf(pos.x,pos.z);
  return block?.structures?.some(s=>s.core&&withinRect(s.core.approach,pos.x,pos.z))||
   CITY_WORKS.flights.some(f=>rectDistance(f,pos.x,pos.z)<.75&&pos.y>=f.from-.35&&pos.y<f.to+.42);
 }
 // Retain the same cab, power circuit, floor calls, sliding gates and
 // collision bodies used by the municipal buildings. Reserve the footprint
 // before ground furniture, then check each setback after tower generation.
 function reserve(s,settings){
  if(!s?.core||s.pitched||s.warehouse||settings.bank||settings.hospital||
   !s.levels[0].tier.kind||s.levels.length<2||
   (s.block.liftSite&&!s.levels[0].tier.floors)||
   (settings.rooms===false&&!s.levels[0].tier.floors)||s.levels.some(l=>l.h-l.y0<2.96))return;
  const c=s.core,compact=!!s.levels[0].tier.floors;
  if(compact){
   // Group both circulation routes in the middle corridor. Move the
   // switchback as a whole before either ceiling or roof is cut.
   const axis=c.alongX?'x':'z';
   const delta=Math.max(0,s[axis+'0']+7.46-c.v0);
   if(c.v1+c.landing+delta>s[axis+'1']-1.65)return;
   c.v0+=delta;c.v1+=delta;
   for(const r of [c.opening,c.approach]){
    r[axis+'0']+=delta;r[axis+'1']+=delta;
   }
  }
  const offset=c.v0-5.48;
  const x=c.alongX?offset:c.uc-1.6,z=c.alongX?c.uc-2.05:offset;
  if(x<s.x0+1.95||z<s.z0+1.95||x+3.2>s.x1-3||z+4.52>s.z1-2||
   c.u1-c.uc<1.24)return;
  const r={x0:x,x1:x+3.2,z0:z,z1:z+3.3};
  s.block.liftSite=s;s.shaft=r;
  // Compact storefronts use the stair approach as their furnishing exclusion.
  const a=c.approach;
  a.x0=Math.min(a.x0,x-.52);a.x1=Math.max(a.x1,x+3.72);
  a.z0=Math.min(a.z0,z-.52);a.z1=Math.max(a.z1,z+4.70);
  return r;
 }
 function install(block){
  // Generated tower roofs have a 35 cm wide trim wall. Keep its playable
  // edge aligned with the final setback, after extendStoreys has run.
  for(const shell of block.structures||[]){
   if(shell.pitched||shell.warehouse||!shell.levels[0].tier.kind)continue;
   const {rect:r,h:y0}=shell.levels.at(-1),h=y0+.75;
   for(const [x0,x1] of [[r.x0-.15,r.x0+.2],[r.x1-.2,r.x1+.15]])
    block.bld.push({x0,x1,z0:r.z0,z1:r.z1,y0,h});
   for(const [z0,z1] of [[r.z0-.15,r.z0+.2],[r.z1-.2,r.z1+.15]])
    block.bld.push({x0:r.x0-.15,x1:r.x1+.15,z0,z1,y0,h});
  }
  for(const s of block.structures||[])if(s.shaft)fitLift(s);
 }
 function fitLift(s){
  const r=s.shaft,levels=[];
  for(const l of s.levels){
   if(l.rect.x0>r.x0-.85||l.rect.z0>r.z0-.85||l.rect.x1<r.x1+.85||
      l.rect.z1<r.z1+1.32||l.h-l.y0<2.96)break;
   levels.push(l.y0);
  }
  if(levels.length<2){s.shaft=null;return;}
  s.lift=buildLift(r,levels,levels.map((_,i)=>i?'FLOOR '+(i+1):'STREET'));
 }
 return {interaction,jump,reset,advance,pose,unpose,nearStair,reserve,install};
})();
