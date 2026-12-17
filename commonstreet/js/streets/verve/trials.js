/* Optional, local inspection strip. All takes use the existing game
 * controls. The only setup operations are the exposed survey and works
 * commands. Free play and the ordinary controller have no extra buttons. */
globalThis.VerveTrials=(()=>{
 if(!globalThis.VerveSite||VerveSite.revision!=='ground'||qp.get('lab')!=='1'||
    qp.get('profile')!=='1'||qp.get('agent')!=='1')return null;
 let setup=null;
 const choices=[
  ['turn','Running turn',5.6,'mud-back'],['walk','Across the mud',5.2,'mud-walk'],
  ['foot','Heel and toe',5.2,'mud-sole'],['fall','Slip and recover',5.3,'mud-fall'],
  ['stride','Follow the shoes',4.3,'mud-stride'],['brace','Hands and jacket',4.7,'mud-brace'],
  ['dig','Lift a scoop',5.2,'dig'],['dig-edge','Blade contact',4.8,'dig-edge'],
  ['dig-high','Third scoop',5.2,'dig-high'],['impact','Pavement impact',5,'road-event'],
  ['plan','Impact from above',5,'road-plan'],['wheel','Wheel crossing',5.4,'road-wheel'],
  ['axle','Reverse angle',5.4,'road-reverse'],['lip','Tire and rim',5.4,'road-lip'],
  ['plate','Wheel over loose stone',5.4,'road-plates'],['back','Back over the break',5.4,'road-backing'],
  ['rapid','Wheel at speed',4.75,'road-axle'],['sprint','Sprint',6.8],
  ['drive','Drive',5.8],['rolling','60 km/h approach',3.13],
  ['drain','Water at the inlet',5.7,'east-gutter','grate-lip'],
  ['facade','Lighting on the sidewalk',5.6,'studio-threshold','studio-front']
 ];
 if(qp.get('bakery')==='1')choices.push(
  ['bakery','From doorway to case',5.2,'donuts-entry','bakery-trays'],
  ['counter','Across the counter',4.1,'bakery-counter','bakery-trays'],
  ['worktop','Mixer from the staff aisle',5.4,'bakery-mixer'],
  ['sign','Approach from the curb',5.7,'donuts-front','bakery-sign']);
 if(qp.get('estate')==='1')choices.push(
  ['estate','Along the estate',5.8,'wagon-pass','wagon-front'],
  ['roof','Roof and side glass',5.3,'wagon-side','wagon-near']);
 const route={
  turn:[{seconds:.438,forward:1,sprint:true},{seconds:.239,turn:1,forward:1,sprint:true}],
  walk:[{seconds:3.05,forward:.42}],sprint:[{seconds:6.65,forward:1,sprint:true}],
  drive:[{seconds:2.65,forward:1},{seconds:1.66,forward:0},{seconds:1.15,forward:-1}],
  wheel:[{seconds:1.5,forward:.75},{seconds:1.65,forward:0},{seconds:.83,forward:-1}],
  back:[{seconds:3.6,forward:-1},{seconds:1.25,forward:1}],
  rapid:[{seconds:1.82,forward:1},{seconds:1.6,forward:0},{seconds:1.25,forward:-1}],
  rolling:[{seconds:3.12,forward:.35}]
 };
 route.foot=route.stride=route.walk;route.plate=route.axle=route.lip=route.wheel;
 const broken=new Set(['wheel','axle','lip','rapid','plate','back']);
 const drive=new Set(['drive','rolling',...broken]);
 function prepare(id,command){
  const take=choices.find(q=>q[0]===id);
  if(!take)throw Error('Choose a street test');
  const [,label,seconds,station,to]=take;
  const run=(op,c={})=>command({op,...c});
  const survey=station=>run('survey',{station});
  const jump=(x,z,yaw=0)=>run('jump',{x,z,yaw});
  const step=ticks=>run('step',{ticks});
  const work=(action,o={})=>run('works',{action,...o});
  const use=()=>run('act',{action:'interact'});
  survey('clear');
  const prev=run('observe').player;
  if(prev.down>0)step(110);
  if(prev.vehicle){
   jump(249.9,340.85);
   if(use().player.vehicle)throw Error('Exit the car to prepare a new take.');
  }
  work('reset-ground');
  if(broken.has(id)){
   work('impact',{delay:0});step(118);
  }
  if(drive.has(id)){
   jump(248.08,340.85,Math.PI/2);step(6);
   if(!use().player.vehicle)throw Error('Return the parked coupe to the Studio bay, or reload this session.');
   if(id==='drive'||id==='rolling')jump(253.64,id==='drive'?329.9:324.9);
   else jump(id==='plate'?257.89:257.64,id==='rapid'?345.62:id==='back'?359.6:351.5);
   step(12);
   if(id==='rolling')work('rolling');
  }else if(id==='sprint'){
   jump(253.64,329.9);step(12);
  }else if(id.startsWith('dig')){
   jump(250.5,349.20);step(16);
   const count=id==='dig-high'?2:id==='dig-edge'?1:0;
   for(let i=0;i<count;i++){use();step(112);}
  }else if(['walk','foot','turn','fall','stride','brace'].includes(id)){
   if(id==='fall'||id==='brace')jump(250.04,350,-Math.PI/2);
   else jump(id==='turn'?248.05:248.96,350,Math.PI/2);
   step(16);
  }
  if(station)run('survey',{station,...(to?{to,seconds}:{})});
  if(id==='fall'||id==='brace')work('slip');
  if(id==='impact'||id==='plan')work('impact');
  if(id.startsWith('dig'))use();
  return {id,label,seconds,moves:route[id]||[],lookPitch:.1,lookYaw:0};
 }
 function install(){
  const panel=document.getElementById('agent-controller'),meter=window.commonstreetFrameProfile;
  const save=document.getElementById('verve-measurements'),agent=window.commonstreetAgent;
  if(!save||!panel||!agent||!meter||document.getElementById('verve-trial'))return;
  const bar=document.createElement('section');bar.id='verve-trial';
  bar.setAttribute('aria-label','Verve Street lab');bar.hidden=true;
  bar.innerHTML='<div><select aria-label="Street test"></select><button type="button" class="go">Run test</button><button type="button" class="film">Record</button></div><output role="status">High · Sound off</output>';
  const field=bar.querySelector('select'),go=bar.querySelector('.go'),film=bar.querySelector('.film'),status=bar.querySelector('output');
  for(const [id,title] of choices){
   if(id==='rolling'&&DistrictTest.meta.mode!=='quiet')continue;
   field.add(new Option(title,id));
  }
  if([...field.options].some(o=>o.value===qp.get('test')))field.value=qp.get('test');
  document.body.append(bar);
  const show=()=>{
   bar.hidden=state!=='play'||panel.open||!agent.paused;
  };
  document.getElementById('play').addEventListener('click',()=>requestAnimationFrame(show));
  panel.addEventListener('toggle',show);
  let running=false;
  function ready(){
   field.disabled=go.disabled=film.disabled=false;running=false;show();
  }
  async function begin(record){
   if(running||!agent.paused||state!=='play')return;
   if(QUALITY.level!==2||QUALITY.scale!==1){status.textContent='Select High to run this test.';return;}
   if(agent.run({op:'observe'}).sound!=='Sound off'){status.textContent='Turn sound off for the lab.';return;}
   field.disabled=go.disabled=film.disabled=true;running=true;
   status.textContent='Preparing the street…';
   try{
    const began=performance.now();
    const {seconds,moves,lookPitch,lookYaw}=prepare(field.value,cmd=>agent.run(cmd));
    // Let the paused setup draw reach the display before accepting input.
    // The first live interval then counts, exactly like the controller.
    await VerveLens.settled(renderer);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    setup={id:field.value,ms:performance.now()-began};
    agent.run({op:record?'film':'clock',seconds,moves,lookPitch,lookYaw,paused:false});
    bar.hidden=true;
   }catch(e){ready();status.textContent=e.message;console.error('Street test',e);}
  }
  go.onclick=()=>begin(false);film.onclick=()=>begin(true);
  new MutationObserver(()=>{
   if(!running||!agent.paused||save.disabled)return;
   const report=meter.report();
   if(!report?.all||report.active)return;
   const a=report.all,units=a.slowerThan30===1?' interval':' intervals';
   status.textContent=a.fps.toFixed(1)+' fps · '+a.slowerThan30+units+' over 33.33 ms · '+a.worst+' ms worst';
   ready();setup=null;
  }).observe(save,{attributes:true,attributeFilter:['disabled']});
 }
 if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',install);
 return {choices,prepare,get setup(){return setup;}};
})();
