// Compare every actual suspension query with Cannon's full scan, including result order.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({window:{},assert});
const run=source=>vm.runInContext(source,context);
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
run(read('lib/cannon.js')+'\nconst CANNON=window.CANNON;');
run(read('js/environment/weather.js')+'\n'+read('js/environment/weather-cover.js'));
run('const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();');
run(read('js/vehicles/phys.js'));
run(read('js/vehicles/cargen.js').split('const CARGEO=')[0]);
run(`
 physInit();
 const car={spec:CARSPEC.sport,pos:new CV(),vel:new CV(),h:0,speed:3,driver:'ai'};
 physCarOn(car);
 const bp=PH.w.broadphase,query=bp.aabbQuery,stock=CANNON.SAPBroadphase.prototype.aabbQuery;
 const deck=physBox(-38,4,-.12,0,-12,12);
 for(let i=-80;i<=80;i+=2)physBox(i,i+.5,0,1,15,17);
 const far=physBox(-100,-99,0,1,0,1).aabb,overlaps=far.overlaps;
 let checks=0,farTests=0;
 far.overlaps=function(box){farTests++;return overlaps.call(this,box);};
 bp.aabbQuery=function(world,box,result=[]){
  const before=farTests;
  const actual=query.call(this,world,box,result);
  assert.equal(farTests,before,'suspension should skip the distant box');
  const expected=stock.call(this,world,box);
  assert.equal(farTests,before+1);
  assert.equal(actual,result);
  assert.deepEqual(actual.map(b=>b.id),expected.map(b=>b.id));
  checks++;
  return actual;
 };
 for(let frame=0;frame<45;frame++){
  if(frame===15)physRemove(deck);
  if(frame===30)physBox(-2,2,-.08,.04,-5,5);
  physStep(PHYS_DT);
 }
 assert.equal(checks,45*4);
 // The full city removes PH.ground, then lays overlapping finite plates.
 // Even when the first sorted body is a long floor, skip distant runs.
 physRemove(PH.ground);
 const floor=physBox(-4096,4096,-.13,0,-4060,4050);
 physBox(-42,42,-.1,0,-9,9);
 const before=checks;
 for(let frame=0;frame<20;frame++){
  if(frame===5)physRemove(floor);
  if(frame===10)physBox(-4096,4096,-.13,0,-4096,4096);
  physStep(PHYS_DT);
 }
 assert.equal(checks-before,80);
 // AABB overlap results, including ties and the first finite body, must
 // match for a query away from the car as well.
 bp.sortList();bp.collisionPairs(PH.w,[],[]);
 bp.wheelQueries=true;
 for(const x of [4,4100,0,-34,51]){
  const q=new CANNON.AABB({lowerBound:new CV(x,-.1,1),upperBound:new CV(x+1,.1,2)});
  assert.deepEqual(query.call(bp,PH.w,q).map(b=>b.id),stock.call(bp,PH.w,q).map(b=>b.id));
 }
 bp.wheelQueries=false;
 bp.aabbQuery=query;
 // A query between steps must see newly streamed geometry and subsequent motion.
 const box=new CANNON.AABB({lowerBound:new CV(8,1,0),upperBound:new CV(9,2,1)});
 const pane=physBox(9,10,1,2,0,1);
 assert(bp.aabbQuery(PH.w,box).includes(pane));
 pane.position.x+=5;pane.aabbNeedsUpdate=true;
 assert(!bp.aabbQuery(PH.w,box).includes(pane));
`);
console.log('Suspension candidates match Cannon across flush, removed and raised surfaces.');
