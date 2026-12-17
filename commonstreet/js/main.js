/* ================= player, input, HUD, loop, boot ================= */
const SPAWN={hospital:null,police:null};
const STREET_START={x:CELL*4-HALF-1.88,z:CELL*5+HALF+10,yaw:0};
function makePlayerChar(){return makeChar(ROLE.player?ROLE.player[0]:pickChar('m'),{gun:1,shadow:true});}
function nearestCar(r){let best=null,bd=r;for(const c of cars){if(c.dead||Math.abs(c.pos.y-player.pos.y)>1.05)continue;const d=dist2(c.pos,player.pos);if(d<bd&&rayWorld(player.pos.x,player.pos.z,c.pos.x,c.pos.z,player.pos.y+1,c.pos.y+1)>=1){bd=d;best=c;}}return best;}
function canReachPlace(pos,at,radius){
 if(dist2(pos,at)>=radius)return false;
 const y=groundY(at.x,at.z);
 return Math.abs(pos.y-y)<1.05&&rayWorld(pos.x,pos.z,at.x,at.z,pos.y+1,y+1)>=1;
}
function nearPlace(){return places.find(p=>p.door&&!p.road&&canReachPlace(player.pos,p.interact||p.door,2.4));}
function actionCtx(){if(state!=='play'||shopOpen||player.down>0||player.jump)return null;if(player.car){
  const car=player.car;
  if(!car.dead&&Math.hypot(car.vel.x,car.vel.z)<.8){
   const service=places.find(p=>p.road&&canReachPlace(car.pos,p.road,3));
   if(service&&(service.kind==='chop'&&!wanted||service.kind==='spray'&&wanted>0&&wanted<=3&&player.cash>=250*wanted))
    return {label:service.kind==='chop'?'SELL CAR':'RESPRAY',hot:true,fn:()=>serviceCar(service,car)};
   const shutter=doorInteraction(car.pos,4.1,'shutter');
   if(shutter?.label==='OPEN DOOR')return shutter;
  }
  return {label:'EXIT',fn:toggleCar};
 }if(robbing)return{label:'ROB…',fn:()=>{}};
 if(globalThis.Fitness?.active)return Fitness.interaction(player);
 if(globalThis.Retail?.held){
  const purchase=Retail.action(player.pos);
  if(purchase)return purchase;
  return doorInteraction(player.pos,1.83)||null;
 }
 const retail=!globalThis.Handling?.held&&!globalThis.CycleRide?.current&&globalThis.Retail?.action(player.pos);if(retail)return retail;
 const handle=!globalThis.CycleRide?.current&&globalThis.Handling?.interaction(player);
 if(handle)return handle;
 const groundWork=globalThis.VerveSite?.ground?.interaction(player);
 if(groundWork)return groundWork;
 const cycle=globalThis.CycleRide?.interaction(player);if(cycle)return cycle;
 const residentAction=globalThis.WashHouse?.interaction(player.pos);if(residentAction)return residentAction;
 const launch=globalThis.CoastTransit?.interaction(player);if(launch)return launch;
 const local=globalThis.CompactFacilities?.interaction?.(player);if(local)return local;
 const fitness=globalThis.Fitness?.interaction(player);if(fitness)return fitness;
 const serviceAction=worksAction(player.pos);if(serviceAction)return serviceAction;
 const vault=globalThis.Traversal?.interaction(player);
 if(vault?.label==='Climb through')return vault;
 const doorway=doorInteraction(player.pos,1.83);if(doorway)return doorway;
 const tailor=globalThis.JuniperTailor?.interaction(player.pos);if(tailor)return tailor;
 const atlas=globalThis.AtlasDesk?.interaction(player.pos);if(atlas)return atlas;
 const hospital=globalThis.CivicLobby?.interaction(player.pos);if(hospital)return hospital;
 const unitFixture=suiteFixtureAction(player.pos);if(unitFixture)return unitFixture;
 const windowAction=constructionWindowAction(player.pos);if(windowAction)return windowAction;
 const p=nearPlace();if(p){if(p.kind==='police')return {label:'CASE DESK',hot:1,fn:()=>openPoliceDesk(p.office,globalThis.CompactCity?'Watch':undefined)};if(p.kind==='store'||p.kind==='bank')return p.cd>0?{label:'CLOSED',fn:()=>toast('ALREADY HIT — COME BACK LATER',1500)}:{label:'ROB',fn:()=>startRob(p),hot:1};
  if(p.kind==='hospital')return{label:'HEAL',fn:()=>{if(player.hp>=100)toast('YOU ARE FINE',1000);else if(player.cash<100)toast('NEED $100',1000);else{player.cash-=100;player.hp=100;toast('PATCHED UP −$100',1400);}},hot:1};}
 const ticketDesk=roadsideTicketAction(player.pos);if(ticketDesk)return ticketDesk;
 const c=nearestCar(4.5);
 if(c){const fitting=c.components&&vehicleServiceAction(c,player.pos);if(fitting)return fitting;
  if(dist2(c.pos,player.pos)<3.6)return{label:'ENTER',fn:toggleCar,hot:1};}
 return hqInteraction(player.pos)||meetDepartmentPerson()||globalThis.ResidentCast?.interaction(player.pos,player.yaw,peds)||propInteraction(player.pos)||{label:'ACTION',fn:()=>{}};}
function useContextAction(toss=false){
 const a=actionCtx();
 if(!a)return;
 if(a.carry)a.fn(!!(globalThis.Handling?.held&&toss));
 else a.fn();
}
function carDoorSpot(c){
 const base=c.pos.y;
 for(const side of [1,-1]){
  const distance=c.spec.W/2+.65;
  const x=c.pos.x+side*distance*Math.cos(c.h),z=c.pos.z-side*distance*Math.sin(c.h);
  const y=groundY(x,z,base),at=new V3(x,y,z);
  if(Math.abs(y-base)>.85||rayWorld(c.pos.x,c.pos.z,x,z,base+1,y+1,.18)<1)continue;
  collideWorld(at,.36);
  if(Math.hypot(at.x-x,at.z-z)<.32&&cars.every(o=>o===c||!bodyInsideCar(o,at,.28)))return at;
 }
 return null;
}
function serviceCar(place,c){
 if(c!==player.car||c.dead)return;
 if(place.kind==='chop'){
  const pay=Math.round(c.spec.val*(.35+.65*c.hp/c.max)/10)*10;
  player.cash+=pay;player.pos.copy(c.pos);player.c.root.position.copy(c.pos);player.c.root.visible=true;player.car=null;
  removeCar(c);toast(`+$${pay} SOLD FOR PARTS`,2200);beep(1400,.1,.15,'sine');
 }else{
  const price=250*wanted;
  player.cash-=price;heat=wanted=evadeT=0;resetDispatch();repairCar(c,pick(carColors));
  toast(`FRESH PAINT −$${price} · COPS LOST`,2000);
 }
}
function toggleCar(){
 if(player.car){
  const c=player.car,at=carDoorSpot(c);
  if(!at){toast('DOOR BLOCKED',1000);return;}
  c.driver=null;c.ai=null;player.car=null;player.pace=player.turn=0;setCarLights(c,false);
  player.pos.copy(at);player.yaw=camYaw=c.h;player.c.root.position.copy(at);player.c.root.rotation.y=c.h;player.c.root.visible=true;
  const speed=Math.hypot(c.vel.x,c.vel.z);
  if(speed>9){damagePlayer(speed*.6);knockPlayer(c.vel.x*.8,1.5,c.vel.z*.8);}return;
 }
 const c=nearestCar(3.6);if(!c)return;
 const at=carDoorSpot(c);if(!at){toast('DOOR BLOCKED',1000);return;}
 reportVehicleEntry(c);
 PoliceDepartment.touch(player,c,c.pos,'Vehicle contact');
 if(c.driver==='ai'){const driver=ejectPed(at.x,at.z,c.pos.x,c.pos.z,at.y,globalThis.ResidentCast?.releaseCar(c));
  registerIncident('Vehicle theft',c.pos,{vehicle:c,eyewitness:driver});crime(20,c.pos.x,c.pos.z,false,{kind:'Vehicle theft',eyewitness:driver,vehicle:c});toast('CARJACKED!',1300);scare(c.pos.x,c.pos.z,15);}
 else if(c.driver==='police'){const observer=c.officer;leavePoliceVehicle(c,at);registerIncident('Vehicle theft',c.pos,{vehicle:c,eyewitness:observer});crime(34,c.pos.x,c.pos.z,true,{kind:'Vehicle theft',vehicle:c});toast('STOLE A COP CAR!',1300);}
 else if(c.type==='police'||c.type==='swat'){crime(29,c.pos.x,c.pos.z,false,{kind:'Vehicle theft',vehicle:c});toast('STOLE A COP CAR!',1300);}
 else{toast(c.type==='sport'?'NICE RIDE':'HOTWIRED',900);crime(11,c.pos.x,c.pos.z,false,{kind:'Vehicle theft',vehicle:c});if(Math.random()<.35){beep(900,.2,.12);beep(700,.2,.12);}}
 c.driver='player';c.ai=null;c.route=null;c.block=false;c.closure=null;c.stationFleet=null;c.keep=false;player.car=c;player.c.root.visible=false;player.c.aim=0;if(player.c.gun)player.c.gun.visible=false;camYaw=c.h;if(!c.phys)physCarOn(c);c.body.wakeUp();setCarLights(c,false);}
function knockPlayer(vx,vy,vz){if(player.car||player.down>0)return;globalThis.Handling?.drop();globalThis.CoastTransit?.leave(player);globalThis.CycleRide?.leave(player);player.down=2.6;ragdoll(player.c,vx,vy,vz);}
function cycleWeapon(){
 if(globalThis.Retail?.held)return;
 const order=Object.keys(WEAP).filter(k=>k==='fist'||player.own[k]&&player.ammo[k]>0);
 player.weapon=order[(order.indexOf(player.weapon)+1)%order.length];
}
function paintGear(w){
 const icons={
  fist:'M8 13V6q2-3 4 0V4q2-3 4 0v1q2-3 4 0v2q2-2 4 1v7l-4 6h-9l-5-7q-1-4 3-3l6 2-1 2-4-1z',
  pistol:'M2 6h26v5H15l-1 4H9l-1 5H3l2-9H2zm8 5-1 3h4l1-3z',
  smg:'M1 6h22v3h6v2h-9l1 8h-4l-2-7h-5l-2 7H4l2-8H1z',
  shotgun:'M0 12l8-4h24v2H20v2H9l-8 5z',
  rifle:'M0 9h15V6h3v3h9v2h5v1H18l2 5-4 1-2-6h-3l-1 5H7l1-5-8 2z',
  sniper:'M0 11l7-2h5V7H9V5h10v2h-4v2h7v1h10v1H17v3h-4v-2H9l-1 3H6l1-3-7 4z'
 };
 $('wep').innerHTML='<kbd>Z</kbd>'+Object.keys(WEAP).filter(k=>k==='fist'||player.own[k]).map(k=>
  '<span class="'+(w===k?'selected':'')+'" title="'+WEAP[k].n+'"><svg viewBox="0 0 32 24" fill="currentColor" fill-rule="evenodd"><path d="'+icons[k]+'"/></svg>'+
  (k==='fist'?'Fists':(player.optics?.[k]?'⊕ ':'')+player.ammo[k])+'</span>').join('');
 $('wep').setAttribute('aria-label',WEAP[w].n+(w==='fist'?'':' · '+player.ammo[w])+' · Z to switch');
}
function playerAttack(){if(globalThis.Retail?.held)return;if(player.fireCd>0||shopOpen||player.down>0)return;const w=player.weapon,car=player.car;
 if(w==='fist'&&!car){player.fireCd=WEAP.fist.rate;player.c.punch=0;player.c.guard=1;player.guardT=1.5;let best=null,bd=2.1;const yaw=player.yaw;const cand=[];
  for(const p of peds)if(!p.dead)cand.push([p,'ped']);for(const arr of[cops,gang,guards,departmentPeople])for(const u of arr)if(!u.dead)cand.push([u,'unit']);
  for(const[o,k]of cand){const dx=o.pos.x-player.pos.x,dz=o.pos.z-player.pos.z,d=Math.hypot(dx,dz);if(d<bd&&Math.abs(o.pos.y-player.pos.y)<1.4&&rayWorld(player.pos.x,player.pos.z,o.pos.x,o.pos.z,player.pos.y+1.4,o.pos.y+1.4)>=1&&Math.abs(wrapA(Math.atan2(dx,dz)-yaw))<1.1){bd=d;best=[o,k,dx,dz];}}
  if(best){const[o,k,dx,dz]=best;player.yaw=Math.atan2(dx,dz);player.pendingPunch={at:time+.12,land:()=>{if(o.dead||state!=='play'||player.down>0||player.car||shopOpen||player.weapon!=='fist'||o.pos.distanceTo(player.pos)>2.1||rayWorld(player.pos.x,player.pos.z,o.pos.x,o.pos.z,player.pos.y+1.4,o.pos.y+1.4)<1)return;noise(.12,240,.6);emit(o.pos.x,o.pos.y+1.55,o.pos.z,0,1,0,.15,.15,.4,0xffffff,true);if(k==='ped')hitPed(o,20,dx,dz,true);else hitUnit(o,20,dx,dz,true);}};}else if(globalThis.Glazing?.strike){
   player.pendingPunch={at:time+.12,land:()=>{
    if(state!=='play'||player.down||player.car||player.weapon!=='fist')return;
    const start=player.pos.clone();start.y+=1.28;
    const hit=Glazing.strike(start,start.clone().add(new V3(Math.sin(yaw)*1.22,0,Math.cos(yaw)*1.22)));
    if(hit)crime(11,hit.x,hit.z,false,{kind:'Broken window'});
    else if(globalThis.WashHouse?.hit())noise(.12,240,.6);else noise(.08,600,.15);
   }};
  }else if(globalThis.WashHouse?.hit())noise(.12,240,.6);else noise(.08,600,.15);return;}
 const W2=WEAP[w==='fist'?'pistol':w];if(w!=='fist'&&player.ammo[w]<=0){toast('OUT OF AMMO',900);player.weapon='fist';return;}
 if(w==='fist'&&car){toast('SWITCH TO A GUN TO DRIVE-BY',1000);player.fireCd=.5;return;}
 player.fireCd=W2.rate;player.ammo[w]--;lastShot=time;const yaw=car?car.h:player.yaw,fx=Math.sin(yaw),fz=Math.cos(yaw);
 const o=car?new V3(car.pos.x+fx*(car.spec.L/2+.4),car.pos.y+1.2,car.pos.z+fz*(car.spec.L/2+.4)):new V3(player.pos.x+fx*.7-Math.cos(yaw)*.25,player.c.root.position.y+1.42,player.pos.z+fz*.7+Math.sin(yaw)*.25);
 if(!car&&globalThis.Glazing?.strike){
  // A pane between the chest and muzzle also stops a point-blank shot.
  const start=player.pos.clone();start.y+=1.42;
  const far=globalThis.AimView?.active?new V3(0,0,1).unproject(camera).sub(camera.position).normalize().multiplyScalar(W2.range).add(camera.position):start.clone().add(new V3(fx*W2.range,0,fz*W2.range));
  const hit=Glazing.strike(start,far);
  if(hit){tracer(start,hit);player.c.aim=.6;noise(.16,2600,.45);reportGunfire(player);if(!player.ammo[w])cycleWeapon();return;}
 }
 let best=null,bs=1e9;const cone=car?.3:.55;
 const cons=(x,z,y,obj,kind)=>{const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d>(kind==='heli'?80:W2.range)||d<.4)return;const a=Math.abs(wrapA(Math.atan2(dx,dz)-yaw));const focused=globalThis.AimView?.active;
  if(!focused&&a>(kind==='heli'?.9:cone))return;
  const sc=focused?AimView.score(x,y,z,kind==='car'?1.1:kind==='heli'?1.7:.49):d*(1+a*2.5)*(kind==='unit'?.6:kind==='car'?1.4:kind==='heli'?.8:1);if(sc<bs&&rayWorld(o.x,o.z,x,z,o.y,y)>=1){bs=sc;best={x,y,z,obj,kind};}};
 for(const p of peds)if(!p.dead&&p.c.root.visible)cons(p.pos.x,p.pos.z,p.pos.y+1.3,p,'ped');for(const arr of[cops,gang,guards,departmentPeople])for(const u of arr)if(!u.dead)cons(u.pos.x,u.pos.z,u.pos.y+1.3,u,'unit');
 for(const c of cars)if(c!==car&&!c.dead)cons(c.pos.x,c.pos.z,c.pos.y+1,c,'car');for(const h of helis)if(!h.dead)cons(h.pos.x,h.pos.z,h.pos.y,h,'heli');
 if(best&&!car&&!globalThis.AimView?.active)player.yaw=Math.atan2(best.x-player.pos.x,best.z-player.pos.z);if(!car)player.c.aim=.6;const pel=W2.pel||1;
 for(let k=0;k<pel;k++){let end;
  if(best&&(globalThis.AimView?.active&&k===0||Math.random()<W2.acc*(pel>1?.8:1))){end=new V3(best.x+rnd(-.25,.25),best.y+rnd(-.2,.2),best.z+rnd(-.25,.25));const dx=best.x-o.x,dz=best.z-o.z;
   if(best.kind==='ped'){hitPed(best.obj,W2.dmg,dx,dz,false);emit(end.x,end.y,end.z,0,1,0,.25,.3,.6,0x5a0808,false);}
   else if(best.kind==='car'){damageCar(best.obj,W2.dmg*.28,true);emit(end.x,end.y,end.z,rnd(-3,3),rnd(1,4),rnd(-3,3),.25,.12,.08,0xffe080,true,10);if(best.obj.phys){best.obj.body.wakeUp();best.obj.body.applyImpulse(new CV(fx*60,0,fz*60),new CV(end.x-best.obj.body.position.x,end.y-best.obj.body.position.y,end.z-best.obj.body.position.z));}
    if(best.obj.driver==='police'||best.obj.type==='police')crime(28,best.obj.pos.x,best.obj.pos.z,true,{kind:'Assault on patrol',threat:true});else if(best.obj.driver==='ai')crime(4,best.obj.pos.x,best.obj.pos.z);}
   else if(best.kind==='heli'){best.obj.hp-=W2.dmg;emit(end.x,end.y,end.z,0,0,0,.2,.6,.2,0xffe080,true);if(best.obj.hp<=0&&!best.obj.dead){best.obj.dead=true;best.obj.playerCaused=true;best.obj.vel.set(rnd(-3,3),2,rnd(-3,3));crime(80,player.pos.x,player.pos.z,true,{kind:'Attack on air support',threat:true});toast('CHOPPER DOWN!',1500);}}
   else{hitUnit(best.obj,W2.dmg,dx,dz,false);emit(end.x,end.y,end.z,0,1,0,.25,.3,.6,0x5a0808,false);}}
  else if(globalThis.AimView?.active){
   const far=new V3(0,0,1).unproject(camera).sub(camera.position).normalize().multiplyScalar(W2.range).add(camera.position);
   end=o.clone().lerp(far,rayWorld(o.x,o.z,far.x,far.z,o.y,far.y));
  }
  else{const a=yaw+rnd(-.06,.06)*(pel>1?3:1),L=W2.range;const ex=o.x+Math.sin(a)*L,ez=o.z+Math.cos(a)*L,f=rayWorld(o.x,o.z,ex,ez,o.y,o.y);end=new V3(o.x+(ex-o.x)*f,o.y+rnd(-.5,.3),o.z+(ez-o.z)*f);if(f<1)for(let q=0;q<3;q++)emit(end.x,end.y,end.z,rnd(-2,2),rnd(1,3),rnd(-2,2),.3,.15,.08,0xffd090,true,9);}
  globalThis.WashHouse?.contactTrace(o,end);tracer(o,end);}
 emit(o.x,o.y,o.z,0,0,0,.05,.5,1,0xffd070,true);muzzleL.position.copy(o);muzzleL.intensity=12;noise(w==='shotgun'?.35:.16,w==='shotgun'?1600:2600,.5);scare(player.pos.x,player.pos.z,30);
 reportGunfire(player);if(player.ammo[w]<=0){toast('OUT OF AMMO',900);cycleWeapon();}}
function staffRobbablePlaces(){
 for(const p of places){
  if(p.kind!=='store'&&p.kind!=='bank'&&p.kind!=='gunshop')continue;
  const base=p.interact||p.door,yaw=SIDEANG[p.side],fx=Math.sin(yaw),fz=Math.cos(yaw);
  const spot=p.kind==='gunshop'?new V3(base.x-fx*3.56+fz*4.54,0,base.z-fz*3.56-fx*4.54):new V3(base.x-fx*1.16+fz*1.52,0,base.z-fz*1.16-fx*1.52);
  collideWorld(spot,.32);spot.y=groundY(spot.x,spot.z);
  p.clerk=makeChar(pickChar(p.kind==='bank'?'mb':'clerk'),{});
  globalThis.ResidentCast?.assign({c:p.clerk},p.kind==='bank'?'bank':'clerk');
  p.clerk.root.position.copy(spot);p.clerk.yaw=yaw;p.clerk.root.rotation.y=yaw;
  if(p.kind!=='bank')continue;
  for(const side of [-1,1]){
   const guard=spawnUnit('guard',base.x+fz*side*4.5,base.z-fx*side*4.5,'guard');
   if(guard){guard.station=p;guard.hostile=false;}
  }
 }
}
function startRob(p){if(player.weapon==='fist'){toast('PULL OUT A GUN FIRST',1400);return;}robbing={p,t:0,beep:0};registerIncident('Robbery',p.interact||p.door,{handContact:true,alarm:true});crime(p.heat,p.door.x,p.door.z,true,{kind:'Robbery',threat:true});scare(p.door.x,p.door.z,30);
 clerk=p.clerk;if(clerk)clerk.hands=1;
 toast(p.kind==='bank'?'THE ALARM IS RINGING!':'HANDS UP! EMPTY THE REGISTER!',1600);
}
function updRob(dt){if(!robbing)return;const p=robbing.p;const at=p.interact||p.door;
 if(player.car||player.down>0||player.weapon==='fist'||!canReachPlace(player.pos,at,3.4)||state!=='play'){robbing=null;toast('ROBBERY ABANDONED',1400);if(clerk)clerk.hands=0;return;}
 robbing.t+=dt;robbing.beep-=dt;player.c.aim=.3;if(robbing.beep<=0){robbing.beep=.45;beep(robbing.t%.9<.45?1250:950,.25,.12);}
 if(robbing.t>=p.time){const cash=rint(p.cash[0],p.cash[1]);player.cash+=cash;toast(`+$${cash.toLocaleString()} SCORED!`,2200);if(p.heat2)crime(p.heat2,p.door.x,p.door.z,true,{kind:'Vault breached',threat:true});p.cd=p.kind==='bank'?300:150;robbing=null;if(clerk)clerk.hands=0;}}
$('shopX').addEventListener('click',()=>{shopOpen=false;$('shop').style.display='none';});
function gameOver(kind){if(state!=='play')return;globalThis.Retail?.release();globalThis.Handling?.drop();globalThis.CoastTransit?.leave(player);globalThis.CycleRide?.leave(player);if(policeDesk.open)policeDesk.close();if(kind==='BUSTED')PoliceDepartment.book(player.personId);shopOpen=false;$('shop').style.display='none';player.pendingPunch=null;state='dead';deadT=4.5;deadKind=kind;globalThis.commonstreetAgentEvent?.('gameOver',{kind});const b=$('big');b.textContent=kind;b.className='show'+(kind==='BUSTED'?' busted':'');robbing=null;
 if(kind==='BUSTED')player.c.hands=1;else if(!player.car&&!player.c.body)ragdoll(player.c,rnd(-1,1),1,rnd(-1,1));noise(.8,300,.4);}
function respawn(){globalThis.Traversal?.reset(player);globalThis.VerveSite?.ground?.clear(player);globalThis.Handling?.drop();globalThis.CoastTransit?.leave(player);globalThis.CycleRide?.leave(player);globalThis.PlayerStudy?.detach();state='play';$('big').className='';const busted=deadKind==='BUSTED';const lost=busted?Math.round(player.cash*.3):Math.min(player.cash,200);player.cash-=lost;
 if(player.car){const car=player.car;player.car=null;car.driver=null;setCarLights(car,false);}player.hp=100;player.arrestT=0;player.grabbedBy=null;player.blows=0;player.down=0;player.pace=0;player.turn=0;heat=0;wanted=0;evadeT=0;resetDispatch();
 if(busted){player.own={pistol:true};player.optics={};player.ammo={pistol:12,smg:0,shotgun:0,rifle:0,sniper:0};player.weapon='fist';player.armor=0;}
 const sp=busted?SPAWN.police:SPAWN.hospital;camInit=false;player.pos.set(sp.x,groundY(sp.x,sp.z),sp.z);player.yaw=sp.yaw;camYaw=sp.yaw;removeChar(player.c);player.c=makePlayerChar();dressPlayerHands();if(player.outfit)globalThis.Retail?.outfit(player.outfit);
 for(const u of cops.slice())removeUnit(u,cops);for(const g of gang)g.hostile=false;
 for(const c of cars.slice())if((c.type==='police'||c.type==='swat')&&!c.keep&&dist2(c.pos,player.pos)<150)removeCar(c);for(const h of helis.slice())removeHeli(h);if(clerk){clerk.hands=0;clerk=null;}
 toast(busted?`BUSTED · BAIL −$${lost} · WEAPONS TAKEN`:`HOSPITAL BILL −$${lost}`,2600);}
/* ================= input ================= */
let cameraMode=globalThis.CompactCity&&qp.get('walk')==='eye'?1:0;
let stepPhase=0;
function cycleCamera(){
 if(globalThis.CompactCity&&!player.car)cameraMode=cameraMode===1?0:cameraMode===0?2:1;
 else cameraMode=(cameraMode+1)%(player.car?.steeringWheel?4:3);
 camInit=false;
}
const keys={};const inp={jx:0,jy:0,fire:false,sprint:false};let joyId=null,joyC=[0,0],dragId=null,dragX=0,dragY=0;
const soundButton=$('sound'),cityMap=$('cityMap');
soundButton.addEventListener('click',async e=>{
 if(e.detail>0)soundButton.blur();
 const enabled=soundButton.getAttribute('aria-pressed')==='false';
 if(enabled&&!ac)initAudio();
 if(!ac){toast('Sound unavailable');return;}
 if(enabled&&ac.state!=='running'){
  soundButton.disabled=true;
  try{await ac.resume();}
  catch(e){toast('Sound unavailable');return;}
  finally{soundButton.disabled=false;}
 }
 master.gain.value=enabled ? .55 : 0;
 if(!enabled)globalThis.Soundscape?.mute();
 soundButton.setAttribute('aria-pressed',String(enabled));
 soundButton.title=enabled?'Sound on':'Sound off';
 $('soundState').textContent=soundButton.title;
});
let autoMove=null,firePressed=false,pendingKey=null,choice=null;
function travelKey(code){
 if(code==='ShiftLeft'||code==='ShiftRight'){
  if(player.car){
   if(autoMove?.car===player.car)autoMove=null;
   else autoMove={car:player.car,run:false,yaw:player.yaw};
  }else if(autoMove&&!autoMove.car&&autoMove.run)autoMove=null;
  else autoMove={car:null,run:true,yaw:player.yaw};
 }else if(['ArrowDown','KeyE'].includes(code)||code==='KeyX'&&player.car)autoMove=null;
}
function checkTravel(play){
 if(!autoMove)return;
 if(!play||player.down||player.car!==autoMove.car||player.inWater||inp.jy||
    globalThis.CoastTransit?.active||globalThis.CycleRide?.current||globalThis.Fitness?.active)autoMove=null;
}
function primaryLabel(){
 if(player.car)return 'Handbrake';
 if(globalThis.CycleRide?.current)return 'Boost';
 if(globalThis.Handling?.held)return 'Toss';
 if(player.jump||player.inWater||player.down||player.c.body||robbing||globalThis.Handling?.busy||
    globalThis.CoastTransit?.active||globalThis.Fitness?.active||globalThis.VerveSite?.ground?.busy)return '';
 return globalThis.Traversal?.interaction(player)?.label||'Jump';
}
function primaryAction(){
 const label=primaryLabel();
 if(label==='Jump')Traversal.jump(player);
 else if(label&&label!=='Toss'&&!player.car&&!globalThis.CycleRide?.current)Traversal.interaction(player)?.fn();
 if(label==='Toss')useContextAction(true);
}
function actionAvailable(label){return !!label&&label!=='ACTION'&&label!=='ROB…'}
function menuItems(code){
 const items=[],a=actionCtx(),primary=primaryLabel();
 if(actionAvailable(a?.label))items.push([a.label,()=>useContextAction()]);
 if(primary&&!player.car&&!globalThis.CycleRide?.current)items.push([primary,primaryAction]);
 if(player.car&&a?.label!=='EXIT')items.push(['Exit vehicle',toggleCar]);
 if(a?.label==='Climb through'){
  const close=constructionWindowAction(player.pos);
  if(close)items.push([close.label,close.fn]);
 }
 if(player.car)items.push(['Camera',cycleCamera]);
 else if(globalThis.Retail)items.push(['Bag',Retail.bag]);
 if(!player.jump&&!player.down&&!player.inWater&&!globalThis.CycleRide?.current&&!globalThis.Fitness?.active&&!globalThis.CoastTransit?.active){
  items.push([player.car?'Auto drive':'Auto run',()=>travelKey('ShiftLeft')]);
 }
 items.push(['Map',()=>$('mapOpen').click()]);
 return items;
}
function drawChoice(){
 const bar=$('choiceList');
 bar.replaceChildren(...choice.items.map(([text],i)=>{
  const el=document.createElement('span');el.textContent=text;
  el.setAttribute('aria-selected',String(choice.index===i));el.setAttribute('role','option');return el;
 }));
 $('choiceTitle').textContent='Actions';
 $('choicePanel').hidden=false;
}
function closeChoice(){
 if(pendingKey)clearTimeout(pendingKey.timer);
 pendingKey=null;choice=null;$('choicePanel').hidden=true;
}
function startChoice(code){
 if(pendingKey)return;
 pendingKey={code,timer:setTimeout(()=>{
  pendingKey=null;
  if(state!=='play'||shopOpen||cityMap.open||player.down||caseCamera.enabled)return;
  if(code==='KeyC')autoMove=null;
  choice={code,items:menuItems(code),index:0};
  for(const k in keys)keys[k]=false;
  firePressed=false;drawChoice();
 },320)};
}
function releaseKey(code){
 keys[code]=false;
 if(pendingKey?.code!==code)return;
 closeChoice();
 if(state!=='play'||shopOpen||cityMap.open||caseCamera.enabled)return;
 if(actionAvailable(actionCtx()?.label)){
  autoMove=null;
  useContextAction();
 }
}
addEventListener('keydown',e=>{
 const code=e.code;
 if(e.repeat)return;
 if(shopOpen&&(code==='Escape'||code==='KeyB')){$('shopX').click();return;}
 if(state!=='play'||cityMap.open||shopOpen||caseCamera.enabled||e.metaKey||e.altKey||e.target.isContentEditable||
    /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||code==='Space'&&e.target instanceof HTMLButtonElement)return;
 if(choice){
  e.preventDefault();
  if(code==='Escape')closeChoice();
  else if(code==='Enter'||code===choice.code){
   const run=choice.items[choice.index][1];closeChoice();run();
  }else if(code.startsWith('Arrow')){
   const n=choice.items.length;
   choice.index=(choice.index+n+(['ArrowLeft','ArrowUp'].includes(code)?-1:1))%n;
   drawChoice();
  }
  return;
 }
 if(code==='ControlLeft'||code==='ControlRight')return;
 if(e.ctrlKey)return;
 if(code==='Space'||code.startsWith('Arrow'))e.preventDefault();
 keys[code]=true;
 travelKey(code);
 if(code==='Space')firePressed=true;
 globalThis.AimView?.press?.(code);
 if(code==='KeyC')startChoice(code);
 if(code==='KeyZ'&&!player.down)cycleWeapon();
 if(code==='KeyB')globalThis.Retail?.bag();
 if(code==='KeyX')primaryAction();
 if(code==='KeyE'&&player.car)toggleCar();
 if(code==='KeyV')cycleCamera();
 if(code==='BracketLeft'||code==='BracketRight')togglePlayerSignal(player.car,code==='BracketLeft'?-1:1);
 if(code==='KeyH')toggleHUD();
});
function toggleHUD(){
 const clean=$('ui').classList.toggle('cleanView');
 $('hudMode').textContent=clean?'Show HUD':'Hide HUD';
}
$('viewMode').addEventListener('click',cycleCamera);
for(const [id,direction] of [['signalLeft',-1],['signalRight',1]])$(id).addEventListener('click',()=>togglePlayerSignal(player.car,direction));
$('hudMode').addEventListener('click',toggleHUD);
$('leaveCar').addEventListener('click',()=>{if(state==='play'&&player.car)toggleCar();});
addEventListener('keyup',e=>releaseKey(e.code));addEventListener('blur',resetGameControls);
function resetGameControls(){
 closeChoice();autoMove=null;firePressed=false;
 globalThis.AimView?.reset();
 for(const k in keys)keys[k]=false;
 inp.fire=inp.sprint=false;inp.jx=inp.jy=0;joyId=dragId=null;knob.style.transform='';
 document.querySelectorAll('#btns .down').forEach(b=>b.classList.remove('down'));
}
const joy=$('joy'),knob=$('knob');
function moveJoy(e){let dx=e.clientX-joyC[0],dy=e.clientY-joyC[1];const R=joy.clientWidth*.38,l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}inp.jx=dx/R;inp.jy=-dy/R;knob.style.transform=`translate(${dx}px,${dy}px)`;}
joy.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;const r=joy.getBoundingClientRect();joyC=[r.left+r.width/2,r.top+r.height/2];try{joy.setPointerCapture(e.pointerId);}catch(_){}moveJoy(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e);});const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;inp.jx=inp.jy=0;knob.style.transform='';};joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
canvas.addEventListener('pointerdown',e=>{if(dragId!==null)return;dragId=e.pointerId;dragX=e.clientX;dragY=e.clientY;try{canvas.setPointerCapture(e.pointerId);}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==dragId)return;if(globalThis.AimView?.active){AimView.drag(e.clientX-dragX,e.clientY-dragY);dragX=e.clientX;dragY=e.clientY;return;}lookYaw=clamp(lookYaw-(e.clientX-dragX)*.008,-Math.PI,Math.PI);lookPitch=clamp(lookPitch+(e.clientY-dragY)*.005,-.35,.6);dragX=e.clientX;dragY=e.clientY;});
const dragEnd=e=>{if(e.pointerId===dragId)dragId=null;};canvas.addEventListener('pointerup',dragEnd);canvas.addEventListener('pointercancel',dragEnd);
function holdBtn(el,on,off){el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('down');try{el.setPointerCapture(e.pointerId);}catch(_){}on();});const up=()=>{el.classList.remove('down');off&&off();};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());}
holdBtn($('bFire'),()=>inp.fire=true,()=>inp.fire=false);holdBtn($('bSprint'),()=>inp.sprint=true,()=>inp.sprint=false);holdBtn($('bAct'),()=>useContextAction(inp.sprint));holdBtn($('bWep'),()=>{if(state==='play')cycleWeapon();});
$('bag')?.addEventListener('click',()=>globalThis.Retail?.bag());
$('wep').addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(!e.repeat)$('wep').click();}});
$('wep').addEventListener('click',()=>{if(state==='play')cycleWeapon();});
/* ================= minimap ================= */
const mm=$('mm'),mg=mm.getContext('2d'),MMB=document.createElement('canvas'),MAP_SCALE=800/(S+70);
MMB.width=Math.ceil((W+150+HALF)*MAP_SCALE);MMB.height=Math.ceil((FREIGHT.z1+88)*MAP_SCALE);
function buildMinimapBase(){const g=MMB.getContext('2d'),k=MAP_SCALE;g.fillStyle='#6a707a';g.fillRect(0,0,MMB.width,MMB.height);g.fillStyle='#cdb68a';g.fillRect((W+HALF+HALF)*k,0,56*k,MMB.height);g.fillStyle='#1d5866';g.fillRect((W+62+HALF)*k,0,MMB.width,MMB.height);
 const DC={oldtown:'#3a2f2c',midtown:'#2d3038',downtown:'#262a33',docks:'#30302a',suburb:'#2e3a2c',beach:'#3a3036'};
 for(const B of blocks){
  if(B.omitted)continue;
  g.fillStyle=B.park?'#3d5a35':DC[B.dist]||'#262b33';
  g.fillRect((B.x0+HALF)*k,(B.z0+HALF)*k,(B.x1-B.x0)*k,(B.z1-B.z0)*k);
  g.fillStyle='rgba(255,255,255,.09)';
  for(const R of B.bld)g.fillRect((R.x0+HALF)*k,(R.z0+HALF)*k,(R.x1-R.x0)*k,(R.z1-R.z0)*k);
  if(B.diagonalPaths){
   const {x,z,half}=B.diagonalPaths;
   const u=(x+HALF)*k,v=(z+HALF)*k,r=half*k;
   g.beginPath();
   g.moveTo(u-r,v-r);g.lineTo(u+r,v+r);
   g.moveTo(u-r,v+r);g.lineTo(u+r,v-r);
   g.strokeStyle='#9da58b';g.lineWidth=1.65;g.stroke();
  }
 }
 if(globalThis.DistrictTest){
  if(DistrictTest.key==='ridge')drawGradeRoads(g,k);
  if(DistrictTest.compact)drawHarborMap(g,k);
  else if(DistrictTest.key!=='pier')return;
 }
 g.fillStyle='#b99670';g.fillRect((W+37+HALF)*k,(W*.42-4+HALF)*k,113*k,8*k);
 if(globalThis.DistrictTest)return;
 globalThis.Peninsula?.draw(g,k);
 drawGradeRoads(g,k);
 drawFreightMap(g,k);
 drawHarborMap(g,k);drawDockYardMap(g,k);
}
const MICON={store:['$','#ffd040'],bank:['B','#ffd040'],gunshop:['G','#ff8a30'],hospital:['H','#ff4060'],police:['P','#4a8aff'],chop:['C','#40ff80'],spray:['R','#40a8ff']};
function drawMap(){const Wd=300,k=Wd/(globalThis.DistrictTest?128:240),pp=player.car?player.car.pos:player.pos,px=pp.x,pz=pp.z,yaw=camYaw+lookYaw,rot=yaw-Math.PI,cs=Math.cos(rot),sn=Math.sin(rot);
 mg.save();mg.fillStyle='#1a1d22';mg.fillRect(0,0,Wd,Wd);mg.beginPath();mg.arc(150,150,150,0,7);mg.clip();mg.save();mg.translate(150,150);mg.rotate(rot);mg.drawImage(MMB,(-HALF-px)*k,(-HALF-pz)*k,MMB.width*k/MAP_SCALE,MMB.height*k/MAP_SCALE);mg.restore();
 const Tm=(x,z,cr)=>{let dx=(x-px)*k,dz=(z-pz)*k;let X=dx*cs-dz*sn,Y=dx*sn+dz*cs;const l=Math.hypot(X,Y);if(cr&&l>cr){X*=cr/l;Y*=cr/l;}return[150+X,150+Y];};
 const dot=(x,z,c,r,cr=135)=>{if(Math.hypot(x-px,z-pz)*k>cr)return;const[X,Y]=Tm(x,z,cr);mg.fillStyle=c;mg.beginPath();mg.arc(X,Y,r,0,7);mg.fill();mg.lineWidth=3;mg.strokeStyle='#000';mg.stroke();};const fl=Math.floor(time*6)%2;
 for(const c of cars)if(c.driver==='police')dot(c.pos.x,c.pos.z,wanted>0?(fl?'#ff3b3b':'#3b8bff'):'#6fa0ff',8);if(wanted>0)for(const c of cops)if(!c.dead)dot(c.pos.x,c.pos.z,'#3b8bff',5);
 for(const g of gang)if(!g.dead&&g.hostile)dot(g.pos.x,g.pos.z,'#40d040',5);for(const h of helis)if(!h.dead)dot(h.pos.x,h.pos.z,'#ffffff',7);
 mg.font='bold 17px Inter,sans-serif';mg.textAlign='center';mg.textBaseline='middle';
 const rimSlots=new Map(),nearby=[];
 for(const p of places){
  const at=p.road||p.interact||p.door,range=Math.hypot(at.x-px,at.z-pz)*k;
  if(range<=117){nearby.push({p,xy:Tm(at.x,at.z,0)});continue;}
  const angle=Math.atan2(at.z-pz,at.x-px)+rot,slot=(Math.round(angle*18/(2*Math.PI))+36)%18;
  if(!rimSlots.has(slot)||rimSlots.get(slot).range>range){
   const direction=slot*2*Math.PI/18;
   rimSlots.set(slot,{p,range,xy:[150+135*Math.cos(direction),150+135*Math.sin(direction)]});
  }
 }
 for(const {p,xy:[X,Y]} of [...rimSlots.values(),...nearby]){
  const [ch,col]=MICON[p.kind];mg.fillStyle=p.cd>0?'#555':col;mg.beginPath();mg.arc(X,Y,12,0,7);mg.fill();mg.strokeStyle='#000';mg.lineWidth=3;mg.stroke();mg.fillStyle='#111';mg.fillText(ch,X,Y+1);
 }
 const hx=HARBOR.quay.x1,hz=(HARBOR.approach.z0+HARBOR.approach.z1)/2;
 if(Math.hypot(hx-px,hz-pz)*k<=128){
  const [x,y]=Tm(hx,hz,128);
  dot(hx,hz,'#abe1df',10,128);
  mg.font='bold 15px Arial,sans-serif';mg.fillStyle='#193335';mg.fillText('⚓︎',x,y+1);
 }
 const gx=FREIGHT.gates[1].x,gz=FREIGHT.z0+10;
 if(Math.hypot(gx-px,gz-pz)*k<=128){
  const [x,y]=Tm(gx,gz,128);
  dot(gx,gz,'#e6c57e',10,128);
  mg.fillStyle='#263133';mg.fillRect(x-5.5,y-3.5,11,7);
  mg.fillStyle='#e6c57e';
  for(const d of [-2.6,0,2.6])mg.fillRect(x+d-.38,y-2.35,.76,4.7);
 }
 // A heading tick follows true north as the small map rotates.
 mg.restore();mg.save();mg.translate(150,150);mg.rotate(rot);mg.translate(0,-138);mg.rotate(-rot);
 mg.fillStyle='#fcdfad';mg.font='800 18px system-ui,sans-serif';mg.textAlign='center';mg.textBaseline='middle';
 mg.lineWidth=3;mg.strokeStyle='#142125';mg.strokeText('N',0,0);mg.fillText('N',0,0);mg.restore();
 mg.save();mg.translate(150,150);mg.rotate(yaw-(player.car?player.car.h:player.yaw));mg.fillStyle='#fff';mg.strokeStyle='#000';mg.lineWidth=3;mg.beginPath();mg.moveTo(0,-15);mg.lineTo(10,11);mg.lineTo(0,5);mg.lineTo(-10,11);mg.closePath();mg.stroke();mg.fill();mg.restore();}
function relocatePlayer(at,yaw){
 globalThis.Traversal?.reset(player);
 globalThis.VerveSite?.ground?.cancel();
 globalThis.Handling?.drop();
 globalThis.PlayerStudy?.detach();
 globalThis.CoastTransit?.leave(player);globalThis.CycleRide?.leave(player);
 globalThis.Fitness?.leave(player);
 const car=player.car;
 refreshPhysicalWorld(at.x,at.z);
 if(car){
  positionChassis(car,at.x,at.z,yaw,0,at.y);car.body.wakeUp();physCarRead(car);syncCarMesh(car);
 }else{
  if(player.c.body)releaseRagdoll(player.c);
  player.c.root.position.copy(at);player.c.root.rotation.y=yaw;player.c.yaw=yaw;
 }
 player.pos.copy(car?car.pos:at);player.yaw=yaw;player.down=player.pace=player.turn=player.spd=0;player.pendingPunch=null;
 TRAFFIC_PATROL.drive=null;
 camInit=false;camYaw=yaw;lookYaw=lookPitch=0;
 step(1/30,{forward:0,turn:0,fire:false,sprint:false});
}
/* ================= HUD ================= */
let hudCache={};const starEls=[...$('stars').children];
function locationLabel(sx,sz,street,height=0){
 if(globalThis.LanternLane&&sx>136&&sx<248&&Math.abs(sz-288)<7)return 'Lantern Lane';
 if(height>.35){
  const deck=sampleGrade(sx,sz,height);
  if(deck?.section.name)return deck.section.name;
 }
 if(sz>W+HALF)return inDockYard(sx,sz)?HARBOR.name:'Port of Asphalt';
 if(sx<=W+HALF)return street;
 if(sz>=HARBOR.basin.z0)return HARBOR.name;
 return Math.abs(sz-COVE.z)<42?'Lighthouse Cove':'Pier Beach';
}
function hud(){const set=(k,v,f)=>{if(hudCache[k]!==v){hudCache[k]=v;f(v);}};
 set('conditions',(autoMove?(autoMove.car?'Auto drive':autoMove.run?'Auto run':'Auto walk')+' · ':'')+weather.clockText+' · '+weather.description+' · '+Math.round(globalThis.CoastalGround?.air(player.pos).airC??weather.temperature)+'°C',v=>$('conditions').textContent=v);
 set('cockpit',!!(player.car&&cameraMode===3),v=>$('ui').classList.toggle('cockpit',v));
 set('equipment',!!(globalThis.CoastTransit?.active||globalThis.Fitness?.active||globalThis.CycleRide?.current||globalThis.Handling?.held||globalThis.Handling?.busy),
  v=>$('ui').classList.toggle('equipment',v));
 const sx=player.pos.x,sz=player.pos.z,i=clamp(Math.round(sx/CELL),0,N),j=clamp(Math.round(sz/CELL),0,N);
 const street=Math.abs(sx-i*CELL)<Math.abs(sz-j*CELL)?STREET_NAMES.ns[i]:STREET_NAMES.ew[j];
 const location=locationLabel(sx,sz,street,player.pos.y);
 set('street',location,v=>$('streetName').textContent=v.replace(/\b[A-Z]+\b/g,word=>word[0]+word.slice(1).toLowerCase()));
 set('cash',player.cash,v=>$('cash').textContent='$'+v.toLocaleString());set('hp',Math.max(0,Math.round(player.hp)),v=>$('hp').style.width=v+'%');
 set('ar',Math.round(player.armor),v=>{$('arbar').style.display=v>0?'block':'none';$('ar').style.width=v+'%';});
 set('car',player.car?Math.round(player.car.hp/player.car.max*100):-1,v=>{$('carbar').style.display=v<0?'none':'block';if(v>=0)$('chp').style.width=v+'%';});
 set('model',player.car?.spec.modelName||'',v=>{$('vehicleName').textContent=v;});
 set('indicator',player.car?.playerSignal?.direction||0,v=>{
  $('signalLeft').setAttribute('aria-pressed',String(v<0));$('signalRight').setAttribute('aria-pressed',String(v>0));
 });
 set('spd',player.car?Math.round(Math.abs(player.car.speed)*3.6):-1,v=>{$('speedo').style.display=v<0?'none':'block';if(v>=0)$('speedo').firstChild.textContent=v;});
 set('roadLimit',player.car?TRAFFIC_PATROL.limit:null,v=>{$('roadLimit').textContent=v?' · LIMIT '+v:'';});
 set('w',wanted,v=>starEls.forEach((s,i)=>s.classList.toggle('on',i<v)));const L=wanted,nxt=L<5?TH[L+1]:WANTED_MAX;
 set('heat',Math.round(L<5?(heat-TH[L])/(nxt-TH[L])*100:100),v=>$('heat').firstChild.style.width=clamp(v,0,100)+'%');
 set('ev',L>0?Math.min(100,Math.round(evadeT/searchTime(L)*100)):0,v=>{$('evade').style.opacity=v>0?1:0;$('evade').firstChild.style.width=v+'%';});set('blink',L>0&&evadeT>1,v=>$('stars').classList.toggle('blink',v));
 const w=player.weapon;
 if(w!=='fist')player.c.gun?.userData?.show?.(w,!!player.optics?.[w]);
 set('wep',w+Object.values(player.ammo).join('/')+Object.keys(player.optics||{}).join('/')+!!player.car,()=>{paintGear(w);$('leaveCar').hidden=!player.car;$('bFire').disabled=w==='fist'&&!!player.car;$('bFire').textContent=w==='fist'?(player.car?'UNARMED':'PUNCH'):'SHOOT';});
 const a=actionCtx(),carrying=!!globalThis.Handling?.held;
 const label=carrying&&!globalThis.Handling?.busy&&a?.carry&&inp.sprint?'TOSS':a?.label;
 set('act',label||'',v=>{
  const available=actionAvailable(v);
  $('interaction').hidden=!available;
  $('bAct').hidden=!available;
  if(available){
   $('actionName').textContent=v;
   $('bAct').textContent=v;
  }
 });set('hot',!!(a&&a.hot),v=>$('bAct').classList.toggle('hot',v));set('spr',player.car?'DRIFT':carrying?'TOSS':globalThis.CycleRide?.current?'BOOST':'SPRINT',v=>$('bSprint').textContent=v);
 const obj=player.arrestT>0?'Cuffing · break away':robbing?'Stay nearby':L>0?(LAW.seen?'In pursuit':LAW.checked.size<2?'Searching nearby':'Search expanding'):'';
 set('obj',obj,v=>$('obj').textContent=v);
 set('prog',robbing?Math.round(robbing.t/robbing.p.time*100):-1,v=>{$('prog').style.display=v<0?'none':'block';if(v>=0){$('prog').lastChild.firstChild.style.width=v+'%';$('prog').firstChild.textContent=robbing.p.kind==='bank'?'CRACKING THE VAULT…':'EMPTYING THE REGISTER…';}});}
/* ================= main loop ================= */
const clock=new THREE.Clock();const camPos=new V3();let camInit=false,mmT=0,lodT=0,poseDrop=0;
function cameraClearance(ax,ay,az,bx,by,bz){
 const hit=cameraSight(ax,ay,az,bx,by,bz,.18);
 return hit<1?Math.max(0,hit-.015):1;
}
// Interior stock and shelving can leave their authored footprint. Query
// only nearby active bodies. Never add the original footprint to the walls
// or a moved case would obstruct the view twice. Carried items stay visible.
function cameraSight(ax,ay,az,bx,by,bz,pad){
 let hit=rayWorld(ax,az,bx,bz,ay,by,pad);
 if(typeof PROPS==='undefined'||!PROPS.active?.size)return hit;
 const dx=bx-ax,dy=by-ay,dz=bz-az;
 const reach=Math.hypot(dx,dy,dz)*.5+pad;
 const cx=ax+dx*.5,cy=ay+dy*.5,cz=az+dz*.5;
 const bottom=Math.min(ay,by)-pad,top=Math.max(ay,by)+pad;
 let from,ray;
 for(const p of PROPS.active){
  const b=p.body;
  if(!b||p.held||p.riding||!b.collisionResponse||b.boundingRadius<.15)continue;
  const q=b.position,r=b.boundingRadius+reach;
  if((q.x-cx)**2+(q.y-cy)**2+(q.z-cz)**2>r*r)continue;
  if(b.aabbNeedsUpdate)b.updateAABB();
  const {lowerBound:a,upperBound:h}=b.aabb;
  if(a.y>top||h.y<bottom)continue;
  from??=new V3(ax,ay,az);ray??=new V3(dx,dy,dz);
  const at=traceBox(from,ray,a,h,pad);
  // A rider or a seated player may be inside the broad bounds of the
  // equipment. The real wall and camera-to-subject ray remain in force.
  if(at>0&&at<hit)hit=at;
 }
 return hit;
}
// Bring the eye just inside foreground sign housings when the player is
// still. Ease back as speed rises to keep more of the path in view.
function walkingBoom(speed){
 const u=Math.min(1,Math.abs(speed||0)/4.5);
 return 3.78+.77*u*u*(3-2*u);
}
// Retail ceilings are drawn and registered for rain, but aren't walls.
// Pair each shop floor with its own cover once. The threshold projects
// 11 cm farther than the cover. Ignore unrelated awnings and upper floors.
const shopCovers=new WeakMap();
function clearShopCeiling(at,focusY,eye){
 const floors=blocks[cellKey(eye.x,eye.z)]?.shopFloors;
 if(!floors||eye.y<=focusY)return;
 let limit=eye.y;
 for(const floor of floors){
  if(!shopCovers.has(floor))shopCovers.set(floor,weatherCeilings.find(c=>
   Math.abs(c.x0-floor.x0)<.12&&Math.abs(c.x1-floor.x1)<.12&&
   Math.abs(c.z0-floor.z0)<.12&&Math.abs(c.z1-floor.z1)<.12));
  const c=shopCovers.get(floor);
  if(!c)continue;
  const under=c.h-.15-.18; // slab thickness and the usual boom clearance
  if(focusY>=under||eye.y<=under)continue;
  // Only the part of the boom above the safe height can cross the slab.
  // Ease out over the edge instead of snapping to full length on a turn.
  const t=(under-focusY)/(eye.y-focusY),x=lerp(at.x,eye.x,t),z=lerp(at.z,eye.z,t);
  const gap=Math.max(c.x0-Math.max(x,eye.x),Math.min(x,eye.x)-c.x1,
   c.z0-Math.max(z,eye.z),Math.min(z,eye.z)-c.z1);
  limit=Math.min(limit,under+Math.max(0,gap-.18));
 }
 if(limit<eye.y){
  const t=(limit-focusY)/(eye.y-focusY);
  eye.set(lerp(at.x,eye.x,t),limit,lerp(at.z,eye.z,t));
 }
}
// The subject of a gym or cycling action is lower than a standing head.
function followOffset(site,ride,handling){
 if(site==='press-bench')return .91;
 if(site==='spin-bike')return .55;
 if(site==='treadmill')return .36;
 if(ride)return .42;
 return handling?.busy ? .45 : handling?.held ? .15 : 0;
}
// The receiving aisle can leave only a handspan behind the head. Pick a
// clear sightline once. Keep its world bearing while the player turns,
// folding it up over the shoulder before the player can face the camera.
const aisleView={bearing:null,weight:0};
function shopShoulder(at,focusY,eye,yaw,back,gy){
 if(back>=1.15||player.down||
    globalThis.CycleRide?.current||globalThis.Fitness?.currentSite)return 0;
 const room=shopAt(at);
 if(!(globalThis.MarketStock&&room?.ferris||globalThis.CoffeePickup&&room?.mare))return 0;
 const previous=aisleView.bearing;
 let best=1.3,goal=null;
 for(const angle of previous===null?[yaw+1.51,yaw-1.51]:[previous]){
  const x=at.x-Math.sin(angle)*2.3,z=at.z-Math.cos(angle)*2.3,y=gy+2.22+.7*lookPitch;
  const f=cameraClearance(at.x,focusY,at.z,x,y,z);
  if(f*2.3<=best)continue;
  const p=new V3(lerp(at.x,x,f),lerp(focusY,y,f),lerp(at.z,z,f));
  if(camInit&&cameraClearance(camPos.x,camPos.y,camPos.z,p.x,p.y,p.z)<1)continue;
  goal=p;best=f*2.3;aisleView.bearing=angle;
 }
 if(!goal)return 0;
 const u=clamp((1.15-back)/.52,0,1),amount=u*u*(3-2*u);
 const fold=clamp(-Math.cos(yaw-aisleView.bearing)*1.35,0,1);
 if(fold>0){
  const high=eye.clone();high.y=gy+2.58+.35*lookPitch;
  if(cameraClearance(at.x,focusY,at.z,high.x,high.y,high.z)===1)goal.lerp(high,fold);
 }
 // Two clear directions can straddle a narrow upright.
 goal.lerp(eye,1-amount);
 if(amount<1||fold>0){
  if(cameraClearance(at.x,focusY,at.z,goal.x,goal.y,goal.z)<1)return 0;
  if(camInit&&cameraClearance(camPos.x,camPos.y,camPos.z,goal.x,goal.y,goal.z)<1)return 0;
 }
 eye.copy(goal);
 return amount;
}
// An unobstructed goal and an unobstructed last eye can be on opposite
// sides of a corner. Test the interpolated boom, especially during a turn.
function constrainEye(at,focusY,eye,goal){
 if(eye.distanceToSquared(goal)<.0064)return false;
 const hit=cameraSight(at.x,focusY,at.z,eye.x,eye.y,eye.z,.135);
 if(hit>=1)return false;
 const t=Math.max(0,hit-.01);
 eye.set(lerp(at.x,eye.x,t),lerp(focusY,eye.y,t),lerp(at.z,eye.z,t));
 return true;
}
function updateDrivingLight(){
 const car=player.car;
 for(let i=0;i<drivingLights.length;i++){
  const lamp=drivingLights[i];
  lamp.intensity=car&&!car.dead?8*weather.headlights:0;
  if(lamp.intensity<=0)continue;
  const nose=car.spec.L*.5+.06,side=(i===0?-1:1)*car.spec.W*.33;
  lamp.position.set(side,.62,nose).applyQuaternion(car.mesh.quaternion).add(car.mesh.position);
  lamp.target.position.set(side*1.4,.14,nose+18).applyQuaternion(car.mesh.quaternion).add(car.mesh.position);
  lamp.distance=Math.min(HEADLIGHT_RANGE,(car.headlightReach??HEADLIGHT_RANGE)+.85);
 }
}
function updateMarkers(){
 const cleanView=$('ui').classList.contains('cleanView');
 for(const m of markerObjs){
  const at=m.p.road||m.p.interact||m.p.door,d=Math.hypot(at.x-player.pos.x,at.z-player.pos.z);
  const close=d<27&&!cleanView;
  // Keep the interaction and the map destination. A distant cylinder
  // behind a desk used to add its colour to the entire public room.
  if((m.p.kind==='hospital'&&globalThis.HospitalityReview)||
     (m.p.kind==='bank'&&globalThis.BranchDetails)){
   if(m.p.label)m.p.label.visible=false;
   m.beam.visible=false;
   m.ring.visible=close&&!player.car&&!player.down&&d<2.4&&canReachPlace(player.pos,at,2.4);
   m.ring.scale.set(.33,.33,1);
   m.ring.material.opacity=.28;
   continue;
  }
  if(m.p.label)m.p.label.visible=close&&d>7;
  m.beam.visible=close;
  m.ring.visible=close;
  m.beam.material.opacity=m.p.cd>0?.02:.055+.024*Math.sin(time*3);
  m.ring.material.opacity=m.p.cd>0?.19:.55;
 }
}
function moveCamera(dt,agentInput=null){
 /* camera */
 if(dragId===null&&!agentInput?.looking&&!globalThis.AimView?.active){lookYaw*=Math.exp(-4*dt);lookPitch*=Math.exp(-4*dt);}
 const tgt=player.car?player.car.pos:player.pos;if(player.car){const c=player.car;const vh=Math.hypot(c.vel.x,c.vel.z)>4&&c.speed>0?Math.atan2(c.vel.x,c.vel.z):c.h;camYaw=lerpA(camYaw,lerpA(c.h,vh,.5),1-Math.exp(-4.5*dt));}else camYaw=lerpA(camYaw,player.yaw,1-Math.exp(-9*dt));
 if(cameraMode===3 && !player.car?.steeringWheel)cameraMode=0;
 const aerial=cameraMode===2, low=cameraMode===1,car=player.car,yawC=camYaw+lookYaw;
 const speed=car?Math.hypot(car.vel.x,car.vel.z):0;
 const posture=followOffset(globalThis.Fitness?.currentSite?.id,globalThis.CycleRide?.current,globalThis.Handling);
 if(!camInit||aerial||car)poseDrop=0;
 else poseDrop=lerp(poseDrop,posture,1-Math.exp(-(posture>poseDrop?5.2:3.9)*dt));
 const boat=!car&&!aerial&&globalThis.CoastTransit?.active;
 const dist=aerial?25:boat?7.8:car?((low?4.7:6.25)+car.spec.L*.39+Math.min(speed,45)*.047):low?3:walkingBoom(player.spd);
 const height=aerial?35.0:(boat?3.4:car?(low?.87:2.02)+car.spec.r*.47:low?1.42:2.16)+lookPitch*2.65;
 const gy=car?Math.max(0,car.mesh.position.y):Math.max(groundY(tgt.x,tgt.z,player.pos.y),player.c.root.position.y);
 const cx=tgt.x-Math.sin(yawC)*dist,cz=tgt.z-Math.cos(yawC)*dist;
 const focusY=gy+(car?1.15:1.62-.68*poseDrop);
 const f=cameraClearance(tgt.x,focusY,tgt.z,cx,height+gy,cz);
 const want=new V3(lerp(tgt.x,cx,f),lerp(focusY,height+gy,f),lerp(tgt.z,cz,f));
 const walking=cameraMode===0&&!car&&!boat&&!caseCamera.enabled;
 if(!camInit)aisleView.bearing=null;
 const review=walking&&!(player.c.aim>0)&&(globalThis.MarketStock||globalThis.CoffeePickup);
 const shoulder=review?shopShoulder(tgt,focusY,want,yawC,dist*f,gy):0;
 if(!shoulder)aisleView.bearing=null;
 if(walking)clearShopCeiling(tgt,focusY,want);
 if(!camInit){camPos.copy(want);aisleView.weight=shoulder;camInit=true;}
 const assisted=review&&(shoulder||aisleView.weight>.001);
 const ease=assisted?Math.min(1-Math.exp(-8*dt),6*dt/Math.max(.01,camPos.distanceTo(want))):
  1-Math.exp(-(f<.99?23:aerial?4.8:car?8:11)*dt);
 camPos.lerp(want,ease);
 aisleView.weight=assisted?lerp(aisleView.weight,shoulder,ease):0;
 if(assisted){
  // A fast opposite orbit can cut straight through the head.
  const radius=Math.hypot(camPos.x-tgt.x,camPos.z-tgt.z);
  const above=gy+1.65+.92*Math.min(1,aisleView.weight*2)-.52*radius;
  if(above>camPos.y&&cameraClearance(tgt.x,focusY,tgt.z,camPos.x,above,camPos.z)===1)camPos.y=above;
 }
 if(cameraMode!==3&&!caseCamera.enabled)constrainEye(tgt,focusY,camPos,want);
 if(walking)clearShopCeiling(tgt,focusY,camPos);
 // A tread or landing can squeeze the follow boom down to a few
 // centimetres. Look down over the shoulder where headroom permits.
 const tightStair=walking&&Math.hypot(camPos.x-tgt.x,camPos.z-tgt.z)<.64&&globalThis.Traversal?.nearStair(tgt);
 if(tightStair){
  const top=gy+2.31;
  const rise=cameraClearance(tgt.x,focusY,tgt.z,tgt.x,top,tgt.z);
  camPos.y=Math.max(camPos.y,lerp(focusY,top,rise));
 }
 camera.position.copy(camPos);
 if(shake>0){
  camera.position.x+=Math.sin(time*34)*shake*.20;
  camera.position.y+=Math.sin(time*41)*shake*.14;
  shake=Math.max(0,shake-dt*1.8);
 }
 const ahead=aerial?29:low?5:3.0;
 camera.up.set(0,1,0);
 const aim=aerial?3:car?1.06:1.43-poseDrop*(1+ahead/dist);
 const side=aisleView.weight,lead=ahead/(1+7*side),viewYaw=yawC-side*lookYaw;
 const level=lerp(gy+aim-lookPitch*1.3,gy+1.03-.5*lookPitch,side);
 camera.lookAt(tgt.x+Math.sin(viewYaw)*lead,level,tgt.z+Math.cos(viewYaw)*lead);
 if(cameraMode===3 && car.seatedDriver){
  const rotation=car.mesh.quaternion,head=car.seatedDriver.bones[BMAP.Head];
  car.mesh.worldToLocal(head.getWorldPosition(camera.position));
  camera.position.y=clamp(camera.position.y+.085,car.spec.r-.245,car.spec.r-.185);
  camera.position.z+=car.hero?.coastal ? .117 : .15;car.mesh.localToWorld(camera.position);
  const yaw=clamp(lookYaw,-1.35,1.35),pitch=clamp((car.hero?.coastal ? -.17 : -.10)-lookPitch,-.65,.30);
  want.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).applyQuaternion(rotation);
  camera.up.applyQuaternion(rotation);camera.lookAt(want.add(camera.position));
 }
 const eyes=tightStair&&camPos.y<gy+2.05||globalThis.CompactCity&&low&&!car&&!boat&&!caseCamera.enabled&&!player.down&&
   !globalThis.Fitness?.currentSite&&!globalThis.CycleRide?.current&&!globalThis.Handling?.held&&!player.inWater;
 if(eyes){
  const stride=Math.min(1,Math.abs(player.spd)/1.5);
  stepPhase=(stepPhase+dt*Math.min(11.7,Math.abs(player.spd)*3.65))%(2*Math.PI);
  const shift=.012*stride*Math.sin(stepPhase),sx=Math.sin(yawC),cz=Math.cos(yawC);
  const eyeY=player.pos.y+1.614+.019*stride*Math.sin(2*stepPhase);
  camera.position.set(tgt.x+.083*sx+shift*cz,eyeY,tgt.z+.083*cz-shift*sx);
  camera.lookAt(tgt.x+sx*4,eyeY-.094-2.89*lookPitch,tgt.z+cz*4);
 }
 const near=eyes?.045:.12;
 if(globalThis.PlayerStudy?.display)PlayerStudy.display.visible=!(tightStair&&eyes);
 if(player.c.model&&globalThis.Traversal&&!globalThis.PlayerStudy?.display){
  if(tightStair&&eyes){player.c.model.visible=false;player.c.stairHidden=true;}
  else if(player.c.stairHidden){player.c.model.visible=true;player.c.stairHidden=false;}
 }
 if((globalThis.CompactCity||globalThis.Traversal)&&Math.abs(camera.near-near)>.001){camera.near=near;camera.updateProjectionMatrix()}
 if(globalThis.CompactCity)camera.userData.pedestrianEye=!!eyes;
 const baseFov=eyes?64:cameraMode===3?72:innerWidth<innerHeight?68:low?53:56;
 const focus=globalThis.AimView?.active;
 if(focus)AimView.frame(gy);
 const fov=focus?(AimView.scoped?25:46):baseFov+(aerial?4:car?Math.min(speed,46)*.17:0);
 if(Math.abs(fov-camera.fov)>.01){
  camera.fov=dt===0?fov:lerp(camera.fov,fov,1-Math.exp(-(focus?15:5)*dt));
  camera.updateProjectionMatrix();
 }
 globalThis.WashHouse?.portrait(camera);
 updateCaseCamera(dt);
 sky.position.copy(camera.position);
 const viewTarget=caseCamera.focus||tgt;
 sun.position.copy(viewTarget).addScaledVector(keyDirection,250);
 sun.target.position.copy(viewTarget);
 if(POST){PP.final.uniforms.hurt.value=Math.max(0,hurtT>0?hurtT*2.5:0)+(player.hp<30&&state==='play'?(.3+.2*Math.sin(time*5)):0);hurtT-=dt;}
 return tgt;
}
function step(dt,agentInput=null){
 const phase=globalThis.commonstreetFrameProfile?.phase;
 globalThis.Traversal?.unpose();
 globalThis.PierReview?.unpose();
 globalThis.StockStride?.unpose();
 globalThis.PavementPose?.restore();time+=dt;WATERT.value=time;
 weather.advance(dt);applyWeatherLight();globalThis.VerveSite?.step(dt);
 advanceSashes(dt,player.pos);animateRefrigerators(dt,player.pos);updateCityWorks(dt,player.pos);globalThis.SeabrightHall?.update(dt,player.pos);globalThis.PalmHospitality?.update(dt,player.pos);updateCityMachines(dt,player.pos);updateCoveBeacon(dt);updateSupplyLights();updateForestLOD(dt);
 refreshPhysicalWorld(player.pos.x,player.pos.z);streamBuildingFittings(player.pos);retireSuiteTaps();
 phase?.('environment');
 const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),ky=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);const play=state==='play'&&!shopOpen&&!caseCamera.enabled;
 checkTravel(play&&!agentInput);
 if(player.car||player.down||state!=='play'||player.inWater)globalThis.Traversal?.reset(player);
 const jx=play?(agentInput?.turn??clamp(inp.jx+kx,-1,1)):0;
 const jy=play?(agentInput?.forward??(autoMove?1:clamp(inp.jy+ky,-1,1))):0;
 const fire=play&&(agentInput?.fire??(firePressed||inp.fire||keys.Space));
 const sprint=play&&(agentInput?.sprint??(inp.sprint||(player.car?keys.KeyX:keys.ShiftLeft||keys.ShiftRight||autoMove?.run||globalThis.CycleRide?.current&&keys.KeyX)));
 firePressed=false;
 const riding=globalThis.CoastTransit?.active||globalThis.CycleRide?.step(dt,player,play,jx,jy,sprint);
 const exercising=!riding&&globalThis.Fitness?.step(dt,player,play,jx,jy);
 const wasAiming=globalThis.AimView?.active;
 globalThis.AimView?.tick(play&&!shopOpen&&!exercising&&!riding&&!globalThis.Handling?.held&&!globalThis.Handling?.busy&&!caseCamera.enabled,agentInput?0:dt);
 if(autoMove&&wasAiming&&!globalThis.AimView?.active)player.yaw=autoMove.yaw;
 if(player.pendingPunch&&time>=player.pendingPunch.at){player.pendingPunch.land();player.pendingPunch=null;}player.fireCd-=dt;if(fire&&!exercising&&!riding&&!globalThis.Handling?.held&&!globalThis.Handling?.busy)playerAttack();updLights(time);
 lodT-=dt;if(lodT<=0){lodT=.5;physLOD();}
 phase?.('controls');
 /* controls before physics */
 for(const c of cars){if(c.dead){c.wreckT+=dt;if(c.burn>0){c.burn-=dt;if(Math.random()<dt*35)emit(c.pos.x+rnd(-.6,.6),c.pos.y+1.3,c.pos.z+rnd(-.6,.6),rnd(-.5,.5),rnd(2,4),rnd(-.5,.5),rnd(.4,.8),.8,1.8,pick([0xff8a20,0xffb040]),true);if(Math.random()<dt*24)emit(c.pos.x,c.pos.y+1.8,c.pos.z,rnd(-.5,.5),rnd(2,4),rnd(-.5,.5),2.2,1.5,5.5,0x302a28,false);if(c.burn<=0)explode(c);}
   else if(c.wreckT<15&&Math.random()<dt*10)emit(c.pos.x,c.pos.y+1.4,c.pos.z,rnd(-.3,.3),rnd(1.5,3),rnd(-.3,.3),2.5,1,4,0x3a3634,false);if(c.phys)physCarControl(c,0,0,true,dt);continue;}
  if(c.hp<c.max*.4&&Math.random()<dt*13){const fx=Math.sin(c.h),fz=Math.cos(c.h);emit(c.pos.x+fx*c.spec.L*.36,c.pos.y+c.spec.hb+.1,c.pos.z+fz*c.spec.L*.36,rnd(-.3,.3),rnd(1,2.5),rnd(-.3,.3),1.6,.6,2.5,c.hp<c.max*.2?0x333030:0x9a9a9a,false);}
  if(c===player.car){drive(c,jy,-jx,sprint,dt);}
  else if(workingPortAt(c.pos)&&(c.driver==='ai'||c.driver==='police'&&(!wanted||!c.dispatched)))driveToFreightExit(c,dt);
  else if(c.driver==='scene')driveSceneCar(c,dt);
  else if(c.driver==='ai'||c.driver==='scene return')aiTraffic(c,dt);
  else if(c.driver==='police'){if(wanted>0){aiPolice(c,dt);}else{c.siren=false;c.route=null;c.dispatched=false;aiTraffic(c,dt);}}
  else if(c.phys)physCarControl(c,0,0,true,dt);
  updateVehicleSnow(c,dt);if(c.components)updateVehicleAssembly(c,dt);
  updateTurnLamps(c,time);
  if(c.bar){
   const responding=c.siren&&(c.sceneFileId&&c.driver!=='player'||(wanted>0||c.block)&&(c.driver==='police'||c.block));
   const on=responding||c.driver==='police'&&time<c.ticketLightsUntil,f=(time*7|0)%2;
   c.bar.r.material=on&&f?SIREN.onR:SIREN.offR;c.bar.b.material=on&&!f?SIREN.onB:SIREN.offB;
  }
 }
 globalThis.WashHouse?.tick(dt);
 globalThis.JuniperTailor?.update(dt,player.pos);
 globalThis.AtlasDesk?.update(dt);
 globalThis.MareCoffee?.update(dt,player.pos);
 globalThis.CivicLobby?.update(dt,player.pos);
 globalThis.DoorReach?.unpose();
 globalThis.Handling?.unpose();globalThis.VerveSite?.ground?.unpose();
 phase?.('traffic');
 physStep(dt);updateDoorMeshes();
 phase?.('physics');
 for(const c of cars){if(c.phys)physCarRead(c);syncCarMesh(c);if(c.spec.form==='roadster'){updateSeatedDriver(c);updateRoadsterDials(c);}else if(c.hero?.coastal)CoastalCoupe.driver(c);c.mesh.visible=dist2(c.pos,player.pos)<230;if(dist2(c.pos,player.pos)<70)updateHeadlights(c,dt);}
 updateDrivingLight();

 applyCarHits();
 wheelBegin();for(const c of cars)pushWheels(c,dt);wheelEnd();
 phase?.('vehicleDisplay');
 /* player on foot */
 if(player.car){player.pos.copy(player.car.pos);player.yaw=player.car.h;}
 else if(globalThis.VerveSite?.ground?.recovery.busy){
  updChar(player.c,0,dt,true);VerveSite.ground.recovery.step(dt,player);
 }
 else if(player.down>0){player.down=Math.max(0,player.down-dt);const b=player.c.body;if(b)player.pos.set(b.position.x,b.position.y-.55,b.position.z);updChar(player.c,0,dt,true);if(player.down<=0&&state==='play'){releaseRagdoll(player.c);collideWorld(player.pos,.4);player.c.root.position.set(player.pos.x,groundY(player.pos.x,player.pos.z,player.pos.y),player.pos.z);}}
 else if(!exercising&&!riding&&!(state==='dead'&&deadKind==='WASTED')){
  const yawTarget=Math.abs(jx)>.12?-jx*(Math.abs(jy)>.3?2.28:2.85):0;
  player.turn=lerp(player.turn||0,yawTarget,1-Math.exp(-14*dt));
  if(globalThis.Handling?.busy||globalThis.VerveSite?.ground?.busy)player.turn=0;
  // Keep automatic travel on its heading while the camera turns independently.
  if(autoMove&&globalThis.AimView?.active)autoMove.yaw+=player.turn*dt;
  else{
   player.yaw+=player.turn*dt;
   if(autoMove)autoMove.yaw=player.yaw;
  }
  const groundPace=globalThis.VerveSite?.ground?.pace(player.pos)??globalThis.CoastalGround?.pace(player.pos)??1;
  let pace=0;
  if(jy>.12)pace=(globalThis.PlayerStudy?.speed(jy,sprint)??(sprint?6.9:3.9))*Math.min(1,jy*1.2);
  else if(jy<-.12)pace=(globalThis.PlayerStudy?.speed(jy,sprint)??-1.85)*Math.min(1,-jy);
  pace*=groundPace*(pace>0?(sprint?1.16:1.07):1);
  if(pace>0&&globalThis.StreetImpacts)pace*=1-StreetImpacts.wet(player.pos)*(sprint?.085:.027);
  if(globalThis.AimView?.active)pace=clamp(pace,-1.4,1.65);
  if(globalThis.Handling?.held){
   pace=clamp(pace,-2.2,2.2);
   player.pace=clamp(player.pace||0,-2.2,2.2);
  }
  if(globalThis.Handling?.busy||globalThis.VerveSite?.ground?.busy)pace=player.pace=0;
  player.pace=lerp(player.pace||0,pace,1-Math.exp(-(pace?8:14)*dt));
  const heading=autoMove?.yaw??player.yaw,speed=player.pace,dx=Math.sin(heading)*speed*dt,dz=Math.cos(heading)*speed*dt;
  const sx=player.pos.x,sz=player.pos.z;
  player.pos.x+=dx;player.pos.z+=dz;
  const hitWall=!player.jump?.plan&&collideWorld(player.pos,.36,{dx,dz,dt,startX:sx,startZ:sz});
  if(hitWall){
   const actual=Math.min(Math.abs(speed),Math.hypot(player.pos.x-sx,player.pos.z-sz)/Math.max(dt,.001));
   player.pace=Math.sign(speed)*actual;
  }
  const spd=player.pace;
  const hit=carHitsBody(player.pos,.3,sx,sz);if(hit&&state==='play'&&hit!==player.car){damagePlayer(Math.hypot(hit.vel.x,hit.vel.z)*1.8);shake=.6;knockPlayer(hit.vel.x*1.1,2+Math.abs(hit.speed)*.2,hit.vel.z*1.1);scare(player.pos.x,player.pos.z,10);if(hit.driver==='ai')hit.wait=2;}
  for(const c of cars){if(c===player.car||!bodyInsideCar(c,player.pos,.3))continue;const dx=player.pos.x-c.pos.x,dz=player.pos.z-c.pos.z;const fx=Math.sin(c.h),fz=Math.cos(c.h);const f=dx*fx+dz*fz,l=dx*fz-dz*fx;const hl=c.spec.L/2+.3,hw=c.spec.W/2+.3;if(Math.abs(f)<hl&&Math.abs(l)<hw){const pf=hl-Math.abs(f),pl=hw-Math.abs(l);if(pf<pl){player.pos.x+=fx*Math.sign(f)*pf;player.pos.z+=fz*Math.sign(f)*pf;}else{player.pos.x+=fz*Math.sign(l)*pl;player.pos.z-=fx*Math.sign(l)*pl;}}}
  player.spd=Math.abs(spd);player.guardT-=dt;player.c.guard=player.guardT>0?1:0;
  const R=player.c.root,airborne=!!player.jump;
  if(globalThis.Traversal)Traversal.advance(player,dt);
  else player.pos.y=groundY(player.pos.x,player.pos.z,player.pos.y);
  R.position.set(player.pos.x,airborne||player.jump?player.pos.y:lerp(R.position.y,player.pos.y,Math.min(1,dt*12)),player.pos.z);
  player.c.yaw=player.yaw;player.c.back=spd<0;player.c.carryGun=player.weapon!=='fist'&&!globalThis.Handling?.held;
  updChar(player.c,spd<0?1.2:spd,dt,true,globalThis.StockStride?.begin(player,dt,sx,sz,play));
  if(play&&!player.jump)globalThis.PierReview?.footing(player);
  if(play&&!player.jump&&!hitWall)globalThis.VerveSite?.ground?.footing(player,dt,pace);
  }
 globalThis.Handling?.tick(dt,player,play&&!riding&&!exercising&&!robbing&&!shopOpen);
 globalThis.TideFlorist?.fitHandle?.(dt,player);
 globalThis.CoastalGround?.step(player,dt);globalThis.StreetImpacts?.frame(dt);
 if(state==='play'&&player.hp<=0)gameOver('WASTED');
 if(state==='dead'){deadT-=dt;if(player.c.body){const b=player.c.body;player.pos.set(b.position.x,b.position.y-.55,b.position.z);}updChar(player.c,0,dt,true);if(deadT<=0)respawn();}
 if(play&&!player.car&&player.weapon!=='fist'&&player.c.aim>0)for(const p of peds){if(p.mode!=='walk'&&p.mode!=='stand')continue;const dx=p.pos.x-player.pos.x,dz=p.pos.z-player.pos.z,d=Math.hypot(dx,dz);if(d<12&&Math.abs(wrapA(Math.atan2(dx,dz)-player.yaw))<.5&&los(player.pos,p.pos)){p.mode='cower';p.c.talk=0;p.cowerT=rnd(3,6);}}
 phase?.('movement');
 player.arrestContact=false;updPeds(dt);updUnits(cops,dt);player.arrestT=player.arrestContact?player.arrestT+dt:0;if(!player.arrestContact)player.grabbedBy=null;
 if(state==='play'&&player.arrestT>=1.05)gameOver('BUSTED');
 updUnits(gang,dt);updUnits(guards,dt);updHelis(dt);if(!globalThis.DistrictTest)manage(dt);updParts(dt);updPickups(dt);updRob(dt);
 phase?.('crowd');
 updProps(dt,player.pos.x,player.pos.z);updateStreetLighting(dt,player.pos.x,player.pos.z);updateInteriors(dt,caseCamera.focus?.x??player.pos.x,caseCamera.focus?.z??player.pos.z,caseCamera.focus?.y??player.pos.y);updateOutdoorModels(dt,player.pos.x,player.pos.z);for(const p of places)if(p.clerk){
  const root=p.clerk.root,distance=dist2(root.position,player.pos);
  const visible=updatePersonVisibility(root,root.position,distance,65);
  if(visible)updChar(p.clerk,0,dt,true);
 }
 for(const T of tracers)if(T.l.visible){T.t-=dt;if(T.t<=0)T.l.visible=false;}muzzleL.intensity=Math.max(0,muzzleL.intensity-dt*150);boomL.intensity=Math.max(0,boomL.intensity-dt*25);
 phase?.('scenery');
 /* wanted */
 if(state==='play'&&!globalThis.DistrictTest){updateStreetEncounter(dt);updateDepartment(dt);updateTrafficPatrol(dt);updateLaw(dt);}
 globalThis.ResidentCast?.tick(dt,caseCamera.focus||player.pos,QUALITY.level>=2?9:5);
 if(globalThis.PavementPose)for(const p of peds)PavementPose.apply(p);
 globalThis.ShopShifts?.update(dt,player.pos);
 phase?.('residents');
 if(globalThis.PlayerStudy){
  const site=exercising?globalThis.Fitness.currentSite:null;
  PlayerStudy.tick(dt,player,{play,riding,exercising,site,station:site?.id});
 }
 globalThis.CoastTransit?.tick(dt,player);
 globalThis.CompactFacilities?.tick?.(dt,player);
 globalThis.VerveSite?.ground?.actors(dt,player,peds);
 globalThis.DoorReach?.tick(dt,player,play&&!riding&&!exercising&&!robbing&&!shopOpen);
 if(play&&!riding&&!exercising)globalThis.Traversal?.pose(player);
 if(play)globalThis.Retail?.tick();
 if(player.c.gun&&!player.car&&player.c.carryGun&&player.c.aim<=0&&!player.down&&!player.c.body){
  const g=player.c.gun,hand=globalThis.PlayerStudy?.hand||player.c.bones.RightHand;
  g.visible=true;
  if(hand)hand.getWorldPosition(g.position);
  else g.position.copy(player.pos).add(new V3(-.37*Math.cos(player.yaw),.84,.37*Math.sin(player.yaw)));
  g.rotation.set(.69,player.yaw-.85,0,'YXZ');g.translateY(.058);g.translateZ(.037);
 }
 phase?.('outfit');
 updateMarkers();
 const tgt=moveCamera(dt,agentInput);
 phase?.('camera');
 if(ac&&master.gain.value)globalThis.Soundscape.frame(dt,player,camera,cars,helis,weather,weatherCover,jy,
  play&&!riding&&!exercising,wanted,player.car?enginePitch(Math.abs(player.car.speed)):0);
 if(player.car)player.car.sliding=false;
 if(toastT>0){toastT-=dt;if(toastT<=0)toastEl.classList.remove('on');}if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').classList.remove('on');}
 phase?.('effects');
}
const graphicsControls=[$('graphicsHud')];
let graphicsElapsed=0,graphicsFrames=0,graphicsSlowFrames=0,graphicsGrace=1;
function syncGraphicsControls(){
 const autoLabel=QUALITY.scale<1?'Auto · 80%':`Auto · ${GRAPHICS_LEVELS[QUALITY.level]}`;
 for(const control of graphicsControls){
  if(!globalThis.VerveSite)control.options[0].textContent=graphicsMode==='auto'?autoLabel:'Auto';
  control.value=graphicsMode;
 }
}
function resetGraphicsSample(){
 graphicsElapsed=graphicsFrames=graphicsSlowFrames=0;
 graphicsGrace=1;
}
function setGraphics(level,scale=1,modeChanged=false){
 if(modeChanged||level!==QUALITY.level||scale!==QUALITY.scale){
  QUALITY.level=level;
  QUALITY.scale=scale;
  applyQuality();
  if(sun.shadow.mapSize.x!==QUALITY.shadow){
   sun.shadow.map?.dispose();
   sun.shadow.map=null;
   sun.shadow.mapSize.setScalar(QUALITY.shadow);
  }
  resize();
 }
 syncGraphicsControls();
}
for(const control of graphicsControls){
 if(globalThis.VerveSite){
  // The dedicated street server starts this inspection at q=2. Keep
  // test and free play matched without modifying the saved city choice.
  control.add(new Option('High','2'));
  control.disabled=true;
  continue;
 }
 control.add(new Option('Auto','auto'));
 GRAPHICS_LEVELS.forEach((label,level)=>control.add(new Option(label,String(level))));
 control.addEventListener('change',()=>{
  graphicsMode=control.value;
  control.blur();
  resetGraphicsSample();
  setGraphics(graphicsMode==='auto'?1:Number(graphicsMode),1,true);
 });
}
syncGraphicsControls();
document.addEventListener('visibilitychange',resetGraphicsSample);
function sampleGraphics(elapsed){
 // Keep High's resolution, cast and geometry. Spread secondary views across
 // slow frames instead of redrawing all three cameras at the same time.
 if(QUALITY.level===2&&globalThis.CityView?.full){
  graphicsFrames++;
  if(elapsed>.04)graphicsSlowFrames++;
  if(graphicsFrames>=12){
   if(graphicsSlowFrames>=6)QUALITY.busy=true;
   else if(graphicsSlowFrames<=1)QUALITY.busy=false;
   graphicsFrames=graphicsSlowFrames=0;
  }
 }
 if(graphicsMode!=='auto'||QUALITY.level===0)return;
 if(QUALITY.mobileAuto){
  if(QUALITY.busy)return;
  graphicsElapsed+=elapsed;
  graphicsFrames++;
  if(elapsed>.04)graphicsSlowFrames++;
  // Keep the tighter budget for the rest of the visit.
  // Avoid repeatedly reallocating render targets during a slow frame.
  if(elapsed>.1||graphicsSlowFrames>=3||graphicsElapsed>=.6&&graphicsElapsed/graphicsFrames>.04)
   QUALITY.busy=true;
  if(graphicsElapsed>=.6)resetGraphicsSample();
  return;
 }
 if(graphicsGrace>0){graphicsGrace-=elapsed;return;}
 graphicsElapsed+=elapsed;
 graphicsFrames++;
 if(elapsed>.05)graphicsSlowFrames++;
 if(graphicsElapsed<1.2||graphicsFrames<3)return;
 const average=graphicsElapsed/graphicsFrames;
 const overloaded=graphicsSlowFrames>=3||average>1/30;
 graphicsElapsed=graphicsFrames=graphicsSlowFrames=0;
 if(!overloaded)return;
 resetGraphicsSample();
 if(QUALITY.scale===1&&average<=1/24)setGraphics(1,.8);
 else setGraphics(0);
}
function loop(){
 requestAnimationFrame(loop);
 const elapsed=clock.getDelta();
 const meter=window.commonstreetFrameProfile;
 if(choice||globalThis.CoastalDisplay?.blocked||globalThis.CityTextures?.blocked||document.hidden||cityMap.open||window.commonstreetAgent?.paused||window.frameElement?.dataset?.paused==='true'){meter?.pause();return;}
 if(state==='play')meter?.begin(elapsed);
 // Give the next render a chance after a stall instead of running a long backlog of city updates.
 const dt=Math.min(elapsed,.10);
 if((state==='play'||state==='dead')&&dt>0){
  const steps=Math.ceil(dt/.05);for(let i=0;i<steps;i++)step(dt/steps,window.commonstreetAgent?.cue?.(dt/steps));hud();mmT-=dt;
  if(mmT<=0){mmT=1/12;drawMap();}
  if(state==='play')sampleGraphics(elapsed);
 }
 if(state==='play'||state==='dead'){
  if(state==='play')meter?.draw();
  renderFrame(time);
  if(state==='play')meter?.end();
 }
}
/* ================= boot ================= */
function setLoad(t,p){
 $('load').textContent=t;
 if(p!=null){
  const percent=clamp(Math.round(p*100),0,100);
  $('lbar').firstChild.style.width=percent+'%';
  $('lbar').setAttribute('aria-valuenow',String(percent));
 }
}
function initGame(){
 const district=globalThis.DistrictTest;
 prepareAirLight();
 buildMinimapBase();buildMarkers();
 if(!district){initializePoliceLives();installTrafficPosts();}
 const hp=places.find(p=>p.kind==='hospital'),pp=places.find(p=>p.kind==='police');
 SPAWN.hospital=district?.start||{x:hp.door.x+Math.sin(SIDEANG[hp.side])*.6,z:hp.door.z+Math.cos(SIDEANG[hp.side])*.6,yaw:SIDEANG[hp.side]};SPAWN.police=district?.start||{x:pp.door.x+Math.sin(SIDEANG[pp.side])*.6,z:pp.door.z+Math.cos(SIDEANG[pp.side])*.6,yaw:SIDEANG[pp.side]};
 const stationVisit=qp.get('visit')==='police';
 const shopVisit=qp.get('visit')==='wash-house'&&globalThis.WashHouse?.destination();
 const visit=qp.get('visit');
 const gunStore=visit==='lock-load'&&places.find(p=>p.kind==='gunshop');
 const hill=visit==='bluffs'&&globalThis.Bluffs?.stops[0];
 const start=district?.start||hill||(gunStore?{x:gunStore.interact.x,z:gunStore.interact.z,yaw:SIDEANG[gunStore.side]+Math.PI}:null)||shopVisit|| (stationVisit?{x:pp.door.x,z:pp.door.z,yaw:SIDEANG[pp.side]+Math.PI}:STREET_START);
 player={pos:new V3(start.x,0,start.z),yaw:start.yaw,hp:100,armor:0,cash:250,car:null,fireCd:0,arrestT:0,spd:0,guardT:0,down:0,weapon:'fist',own:{pistol:true,smg:false,shotgun:false},ammo:{pistol:36,smg:0,shotgun:0},c:null};
 player.personId='ah-player';PoliceDepartment.identify(player);player.gloves=false;
 player.c=makePlayerChar();dressPlayerHands();camYaw=player.yaw;
 if(district){
  player.pos.y=groundY(start.x,start.z,.17);player.c.root.position.copy(player.pos);
  district.seed();if(district.compact){globalThis.CompactFacilities?.start?.();globalThis.StreetWardrobe?.populate();}state='title';return;
 }
 for(let k=0;k<QUALITY.peds;k++){const p={c:null,pos:new V3(),mode:'walk',t:0,R:null,dir:1,spd:1.4,fleeT:0,fv:new V3(),downT:0,hp:60,cash:0,dead:false};peds.push(p);placePed(p,nearBlock(0,140),k%5===0,{visible:true});}
 updProps(.5,player.pos.x,player.pos.z);
 seedNeighborhoodWalkers();staffRobbablePlaces();globalThis.StreetWardrobe?.populate();
 {const s=spawnCar('sport',CELL*4-HALF+1.9,STREET_START.z+2.75,0,null);paintCar(s,0x711b29);s.keep=true;s.heroWanted=true;
  // This is the first car on screen. Prepare the fitted panels before Play.
  globalThis.CoastalCoupe?.mount(s,scene);
 }
 {const c=spawnCar('hatch',CELL*2+5.9,CELL*4+31,Math.PI,null);paintCar(c,0xa27a27);c.keep=true;}
 {const c=spawnCar('van',CELL*2+5.9,CELL*4+39,Math.PI,null);paintCar(c,0x20334b);c.keep=true;}
 parkServiceVehicles(hp,'amb',1);for(const station of places.filter(p=>p.kind==='police'))parkServiceVehicles(station,'police',2);
 {const s=spawnCar('sedan',RIVERSIDE_PARKING.x,RIVERSIDE_PARKING.z,Math.PI/2,null);paintCar(s,0x662934);s.keep=true;s.heroWanted=true;s.heroAsset='maroon-saloon';}
 parkReferenceVehicles();
 addNeighborhoodCars();
 for(let k=0;k<(typeof trafficPopulation==="function"?trafficPopulation()-2:20);k++)spawnTraffic(20,185);for(let k=0;k<12;k++)spawnParked();for(const P of PARKED)spawnParked(P.x,P.z,P.h);for(let k=0;k<2;k++)spawnPolice();
 for(const p of places)if(p.kind==='hospital')for(const s of[-1,1]){const q=dropPickup('health',p.door.x+Math.cos(SIDEANG[p.side])*s*3,p.door.z-Math.sin(SIDEANG[p.side])*s*3,0);q.fixed=true;}
 {const q=dropPickup('armor',CELL*2.5,CELL*2.5+20,0);q.fixed=true;}
 {const court=blocks.find(B=>B.gang);if(court)for(let k=0;k<4;k++)spawnUnit('gang',court.gang.x+rnd(-10,10),court.gang.z+rnd(-6,6),'gang');}
 state='title';}
// Prime just the opening block behind the launch art. This is also used in
// controller mode, so no input, appointments or physics clocks may advance.
async function settleFirstBlock(pending,limit=1200){
 if(!pending.length)return;
 let timer;
 try{
  await Promise.race([
   Promise.allSettled(pending),
   new Promise(resolve=>{timer=setTimeout(resolve,limit);})
  ]);
 }finally{clearTimeout(timer);}
}
async function prepareFirstBlock(){
 const {pos,c}=player;
 pos.y=groundY(pos.x,pos.z,pos.y);
 c.root.position.copy(pos);c.yaw=player.yaw;
 updChar(c,0,0,true);
 globalThis.PlayerStudy?.tick(0,player,{play:true});
 refreshPhysicalWorld(pos.x,pos.z);
 streamBuildingFittings(pos);
 globalThis.SeabrightHall?.update(0,pos);
 globalThis.PalmHospitality?.update(0,pos);
 updateDoorMeshes();
 updateForestLOD(0,true);
 updateInteriors(0,pos.x,pos.z,pos.y);
 updateOutdoorModels(0,pos.x,pos.z);
 for(const car of cars){
  syncCarMesh(car);
  car.mesh.visible=dist2(car.pos,pos)<230;
 }
 wheelBegin();for(const car of cars)pushWheels(car,0);wheelEnd();
 globalThis.ResidentCast?.tick(0,pos,QUALITY.level>=2?9:5);
 globalThis.ShopShifts?.update(0,pos);
 updateMarkers();
 moveCamera(0);
 setLoad('Fitting the first block…',.97);
 // Snapshot only requests already made by the active district. The hard
 // timeout also covers a missing asset or an offline local connection.
 if(globalThis.VerveSite)fittingTemplate('seat');
 globalThis.VerveLens?.request();
 const pending=Array.from(sceneryModels.values());
 const fullHigh=globalThis.CityView?.full&&QUALITY.level===2;
 const wash=globalThis.WashHouse?.destination?.();
 if(globalThis.VerveSite||fullHigh&&wash&&Math.hypot(wash.x-pos.x,wash.z-pos.z)<45)
  pending.push(globalThis.WashHouse?.prime?.());
 for(const s of globalThis.ShopShifts?.records||[]){
  if(s.live?.actor?.ready)pending.push(s.live.actor.ready);
 }
 // Let compressed fixture downloads finish before a blocking shader compile.
 const compressedStreet=globalThis.VerveSite&&globalThis.CityTextures?.stats?.().loaded>0;
 await settleFirstBlock(pending,globalThis.CityView?.full?80:compressedStreet?2000:1200);
 if(globalThis.VerveSite||fullHigh)streamBuildingFittings(pos);
 globalThis.VerveSite?.ground?.prime(player);
 globalThis.ShopShifts?.update(0,pos);
 setLoad('Checking the street view…',.99);
 if(globalThis.CityView?.full)await yieldToBrowser();
 renderFrame(0);
 if(globalThis.CityView?.full&&renderer.getContext().isContextLost())
  throw Error('Graphics memory unavailable. Close other game tabs and reload.');
 if(globalThis.VerveLens){
  await VerveLens.prepare(renderer,scene,camera);renderFrame(0);
 }
}
async function boot(){globalThis.StreetLab?.start();resize();state='loading';setLoad('Loading city…',0);
 const district=globalThis.DistrictTest;
 setLoad('Loading city & people…',.1);
 const decorationsReady=district?Promise.resolve([]):loadDecorations();
 await Promise.all([CityView.prepareReview(district),loadSky(),loadSceneryCatalog(),globalThis.ResidentCast?.load(),
  globalThis.ResidentMotion?.load(),(!district||district.key==='verve')&&globalThis.CoastalCoupe?.prepare?.()]);
 // The server advertises its optional texture cache on this response.
 // A previous visit may have cached the list before the cache existed.
 const response=await fetch('models/cast.json',{cache:'no-store'});
 const cast=await response.json();
 await globalThis.CityTextures?.prepare(response);
 const lowSet=['Male_Adult_07','Police_Male_01','Police_Male_02','Police_Male_03','Police_Male_07','Medical_Female_01','Military_Male_01','Security_Male_01','Male_Adult_10','Male_Adult_03','Medical_Male_01','Male_Adult_01','Male_Adult_04','Male_Adult_08','Business_Male_01','Female_Adult_01','Female_Adult_03','Female_Adult_07','Business_Female_01','Sports_Male_01','Sports_Female_01'];
 const names=Object.keys(cast).filter(n=>district?district.cast.has(n):QUALITY.level>=2||lowSet.includes(n));
 const L=new THREE.GLTFLoader();
 globalThis.CityTextures?.attach(L);
 const ld=u=>new Promise((res,rej)=>L.load(u,res,undefined,rej));
 setLoad('Loading animations…',.25);
 initMaterials();
 // Required GLTF promises cover their own dependencies. Surface maps
 // upload as they arrive; unrelated requests must never gate entry.
 const fitting=new URLSearchParams(qp);
 fitting.set('study','player');
 // The live fitter can attach on any tick. Overlap the large fabric and
 // driving transfers with construction, keeping review routes deterministic.
 const fittedPlayer=PlayerStudy.prepare(fitting);
 const [anim,streetScene]=await Promise.all([
  ld('models/anim_x.json'),StreetWardrobe.load(ld,!district)
 ]);
 setLoad('Rigging people…',.38);await yieldToBrowser();
 addAnimSource('x',anim,0,null);
 // All twenty scans use the same animation bind. Retain the game's role keys.
 addTemplate('street',{scene:streetScene},'m','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'});
 for(const n of names){TPL[n]={...TPL.street,role:cast[n]};CAST[n]=cast[n];}
 for(const n in CAST){const r=CAST[n];(ROLE[r]=ROLE[r]||[]).push(n);if(/Business_Male/.test(n))(ROLE.mb=ROLE.mb||[]).push(n);if(/Business_Female/.test(n))(ROLE.fb=ROLE.fb||[]).push(n);if(/Construction/.test(n))(ROLE.work=ROLE.work||[]).push(n);}
 if(!ROLE.clerk)ROLE.clerk=ROLE.m;for(const r of['cop','swat','army','guard','gang','medic','beach'])if(!ROLE[r])ROLE[r]=ROLE.m;
 if(district||qp.get('agent')==='1')await fittedPlayer;
 state='building';setLoad('Building streets…',.55);await yieldToBrowser();
 await buildCityRest(decorationsReady,district);
 setLoad('Organizing streets…',.83);await yieldToBrowser();
 CityView.indexCity(mergeGeos);prepareShopFields();plantVergeGrasses();
 setLoad('Preparing collisions…',.87);await yieldToBrowser();
 physInit();indexStatic();physWorld();installWorksPhysics();initProps();initParts();initTracers();initSkids();initCarLenses();initWheels(district?192:512);
 setLoad('Placing residents…',.91);await yieldToBrowser();
 initGame();initWeatherCover();setCityEnvironment();
 setLoad('Opening the street…',.95);await yieldToBrowser();
 await prepareFirstBlock();
 globalThis.StreetLab?.ready();setLoad('Ready',1);}
async function buildCityRest(decorationsReady,district=null){
 const coastReady=district&&!district.compact&&district.key!=='cape'?null:loadCoveLayout();SEED=4242;initAwnings();initSigns();initStreetMaterials();initPaving();initInteriors();initWorksMaterials();initRetailFascias();initShopArchitecture();
 const streetBounds=district?.roadBounds||district?.bounds||worksRect(W/2-(S+40)/2,W/2+(S+40)/2,W/2-10-(S+20)/2,W/2-10+(S+20)/2);
 if(globalThis.Peninsula&&!district)streetBounds.z0=-HALF;
 const asph=new THREE.Mesh(worksGroundMesh(streetBounds,-.009,7,0,0),MAT.asphalt);asph.receiveShadow=true;scene.add(asph);
 setSurfaceRepeat(MAT.asphalt,1);
 for(let i=0;i<N;i++){
  for(let j=0;j<N;j++){SEED=4242+i*7381+j*7793+i*j*127;
  const x0=i*CELL+HALF,x1=(i+1)*CELL-HALF,z0=j*CELL+HALF,z1=(j+1)*CELL-HALF;const B={i,j,x0,x1,z0,z1,bld:[],park:false,dist:districtOf(i,j)};blocks.push(B);
  if(district&&!district.block(i,j)){B.omitted=true;continue;}
  if(globalThis.Bluffs?.reserve(B))continue;
  streetProps(B);streetDetails(B);if(globalThis.CompactFacilities?.build(B)||buildWorksBlock(B)||buildAuthoredBlock(B)||reserveGradeBlock(B)||globalThis.Peninsula?.garden(B))continue;const sp=SPECIAL[i+','+j];if(sp&&sp.kind==='park'){B.park=true;park(B);continue;}if(sp){special(B,sp);continue;}
  const R={x0:x0+SW,x1:x1-SW,z0:z0+SW,z1:z1-SW};if(B.dist==='docks'&&(i+j)%3===0){warehouses(B,{x0:R.x0,x1:R.x1,z0:R.z0,z1:(R.z0+R.z1)/2-1});containers(R.x0+1,R.x1-1,(R.z0+R.z1)/2+1,R.z1-1);continue;}fillDistrict(B,R,B.dist);}
  for(let j=0;j<N;j++){const b=blocks[i*N+j];if(b.omitted)continue;planUpperRooms(b);globalThis.Traversal?.install(b);installFireEscapes(b);}
  finishBuildingProxies(i%4===3||i===N-1);
  if(i%4===3)flushBuckets();
  setLoad('Building streets…',.55+.2*(i+1)/N);
  await yieldToBrowser();
 }
 if(!district||district.compact||district.key==='water')buildWorksGallery();
 if(district){
  // The supply graph is shared. Only the pump district has underground plant.
  buildServiceGraph();updateServiceGraph(0);
  if(district.key==='quay'){
   sampleBeachRelief();
   buildCoastalWater(district.bounds);
   buildHarbor();
  }
  if(district.coast){
   sampleBeachRelief();await coastReady;
   buildBeachSection(district);
   if(district.compact)buildHarbor();
  }
  district.delimit();
 }else{
  installCityServices();sampleBeachRelief();buildCityDetail();await coastReady;
  beach();skyline();buildFreightTerminal();buildDockYard();installDecorations(await decorationsReady);
 }
 setLoad('Connecting roads…',.79);await yieldToBrowser();
 globalThis.Bluffs?.build();
 finishCityDetail();
 if(!district||district.key==='ridge')buildGradeRoads();
 buildStreetNetwork(district);
 if(globalThis.VerveSite&&!district?.compact)VerveSightlines.install(district);
 if(district?.compact)globalThis.CompactFacilities?.finish?.();
 finishStreetDetails();flushBuckets();
 for(const m of scene.children)if(m.isMesh&&m.material===ATLAS.neon)m.renderOrder=2;
 plantTrees();buildTrafficLights(district);flushBuckets();initializeDoorMeshes();
}
function yieldToBrowser(){
 return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
}
const startTime=$('startTime'),startWeather=$('startWeather');
if(hasCustomHour){
 startTime.add(new Option(weather.clockText,'custom'));startTime.value='custom';
}else if(['sunrise','sunset','night','noon'].includes(qp.get('light')))startTime.value=qp.get('light');
for(const [key,front] of Object.entries(WEATHER_FRONTS))startWeather.add(new Option(front.label,key));
if(Object.hasOwn(WEATHER_FRONTS,qp.get('weather')))startWeather.value=launchFront;
function enterCity(){
 if(state!=='title')return;
 const hour=startTime.value==='custom'?launchHour:startingHour(startTime.value,weather.day);
 setCityEnvironment(hour,startWeather.value||'clouds',true);
 $('start').style.display='none';$('ui').hidden=false;$('touchViews').hidden=false;
 resetGraphicsSample();clock.getDelta();state='play';
 const selected=qp.get('resident');if(selected)ResidentDirectory.meet(selected);
 canvas.focus({preventScroll:true});
}
window.__game={department:PoliceDepartment,cityWorks:CITY_WORKS,services:CITY_SERVICES,step,ff(n){for(let i=0;i<n;i++){step(1/30);}renderFrame(time);},scene,renderer,camera,sun,PH,get player(){return player},cars,peds,cops,gang,helis,places,PROPS,get heat(){return heat},set heat(v){heat=v},get wanted(){return wanted},get state(){return state},keys,inp,toggleCar,startRob,TPL,QUALITY};
state='menu';
CommonstreetLaunch.bind({
 button:$('play'),progress:$('launchProgress'),status:$('load'),
 settings:document.querySelector('[data-dialog="gamePreferences"]'),
 dialogs:document.querySelectorAll('#start [data-dialog]'),
 preload:qp.get('agent')==='1',
 build:async()=>{await boot();loop();},enter:enterCity,retry:()=>location.reload()
});
