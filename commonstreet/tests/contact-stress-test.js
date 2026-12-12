/* Run with node tests/contact-stress-test.js. Exercise the game's fixed step with shipped Cannon. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const context = vm.createContext({ window: {} });
vm.runInContext(read('lib/cannon.js') + '\nconst CANNON=window.CANNON;', context);
vm.runInContext(read('js/vehicles/phys.js'), context);
const { CANNON: C, PH, PHYS_DT, physInit, physBox, physDyn, physStep } =
 vm.runInContext('({CANNON, PH, PHYS_DT, physInit, physBox, physDyn, physStep})', context);

const failures = [];
let cases = 0;
function check({speed, phase=.5, yaw=0, twist=0, across=0, drift=0, closing=0,
                opening=false, sphere=false, clear=false}){
 cases++;
 PH.accumulator=0;
 physInit();
 // A 58 mm thick panel, or two offset panels leaving a 200 mm gap between them.
 const wall=physBox(-.029,.029,1,3,-.8,.8);
 if(opening){
  wall.removeShape(wall.shapes[0]);
  for(const side of [-1,1]){
   wall.addShape(new C.Box(new C.Vec3(.029,1,.35)),new C.Vec3(0,0,side*.45));
  }
 }
 wall.quaternion.setFromEuler(0,yaw,0);
 wall.aabbNeedsUpdate=true;
 const normal=wall.vectorToWorldFrame(new C.Vec3(1,0,0));
 if(closing){
  wall.type=C.Body.KINEMATIC;
  normal.scale(-closing,wall.velocity);
 }

 // Vary where in the third tick the centres would align in free flight.
 const duration=(2+phase)*PHYS_DT;
 const start=wall.pointToWorldFrame(new C.Vec3(-(speed+closing)*duration,0,across-drift*duration));
 const shape=sphere ? new C.Sphere(.05) : new C.Box(new C.Vec3(.05,.05,.05));
 const prop=physDyn(shape,1,start.x,start.y,start.z);
 prop.quaternion.setFromEuler(0,yaw+twist,0);
 wall.vectorToWorldFrame(new C.Vec3(speed,0,drift),prop.velocity);
 let hit=false, furthest=-Infinity;
 prop.addEventListener('collide',e=>{ if(e.body===wall)hit=true; });
 for(let step=0;step<7;step++){
  physStep(PHYS_DT);
  const distance=prop.position.vsub(wall.position).dot(normal);
  furthest=Math.max(furthest,distance);
 }
 // Even a contact on the far side is a failure. Clear paths should retain free-flight speed.
 const ok=clear ? !hit && furthest>.1 && prop.velocity.dot(normal)>.98*speed : hit && furthest<0;
 if(!ok)failures.push({speed,phase,yaw,twist,across,drift,closing,opening,sphere,clear,hit,furthest});
}

for(const speed of [10,20,30,50,80]){
 for(const phase of [.05,.25,.5,.75,.95]){
  check({speed,phase});
  check({speed,phase,yaw:.63,across:.27});
  check({speed,phase,yaw:-.91,twist:.37,across:-.23});
 }
 check({speed,sphere:true,yaw:.43});
 check({speed,closing:8,yaw:.52});
 check({speed,opening:true,yaw:.71,across:.45});
 check({speed,opening:true,yaw:.71,clear:true});
 // A diagonal pass outside the rotated panel's tip, inside its world-space bounds.
 check({speed,yaw:.77,across:.92,drift:speed*.4,clear:true});
}
assert.equal(failures.length,0,`${failures.length}/${cases} failed, first cases ${JSON.stringify(failures.slice(0,4))}`);
console.log(`Contact stress passed (${cases} cases)`);
