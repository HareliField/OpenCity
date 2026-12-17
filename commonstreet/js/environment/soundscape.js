// Classic script. Only the Sound button constructs a graph. Distances are in metres.
globalThis.Soundscape=(()=>{
 'use strict';
 const unit=x=>Math.max(0,Math.min(1,x)),tau=2*Math.PI;
 let mix;
 // Synthesize mono samples once. Each impact combines a noisy attack, resonant
 // modes and delayed fragments. No Math.random calls in the simulation stream.
 function bank(ac){
  let seed=9381;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rate=24000,samples=new Map();
  // length, noise cutoff, noise decay, resonances (Hz), ring decay, repeats
  const recipes={
   glass:[.75,8700,.028,[1730,2590,4170],.095,10],
   ceramic:[.52,5400,.04,[900,1370,2790],.083,5],
   metal:[.84,2500,.034,[215,457,916,1562],.155,2],
   wood:[.26,1550,.035,[126,375,535],.04,1],
   plastic:[.21,3600,.023,[442,787],.026,2],
   electronic:[.34,5400,.014,[1180,1510],.035,3],
   bell:[1.6,2700,.009,[930,1865,2500],.32,0],
   splash:[.53,5200,.09,[],0,15],
   eat:[.33,4400,.024,[],0,8],
   click:[.06,3400,.008,[700,1410],.006,0],
   kick:[.21,860,.026,[87,150],.049,0],
   buy:[.45,2800,.007,[784,1568],.055,1],
   spark:[.22,9300,.01,[],0,7],
   paper:[.37,6700,.04,[],0,6],
   heel:[.18,1200,.028,[93,206],.021,1],
   crunch:[.31,3900,.035,[],0,13],
   drop:[.097,6300,.01,[1250],.012,0],
   crash:[.65,1980,.089,[68,132,283],.093,4],
   thunder:[4.3,325,.37,[],0,7]
  };
  // Advance each damped partial by a second-order recurrence. This keeps
  // sample construction off the expensive per-sample trigonometry path.
  function partial(data,offset,hz,weight,fade){
   const omega=tau*hz/rate,k=2*fade*Math.cos(omega),r=fade*fade;
   let a=0,b=weight*fade*Math.sin(omega);
   for(let i=offset+1;i<data.length;i++){
    data[i]+=b;
    const next=k*b-r*a;a=b;b=next;
   }
  }
  function burst(data,offset,weight,alpha,fall,attack){
   let low=0;
   for(let i=offset;i<data.length&&weight>.0001;i++){
    low+=alpha*(rand()*2-1-low);
    data[i]+=low*weight*Math.min(1,(i-offset)*attack);
    weight*=fall;
   }
  }
  function normalize(data){
   let peak=.01;
   for(let i=0;i<data.length;i++){
    data[i]*=Math.min(1,i/32,(data.length-i)/480);
    peak=Math.max(peak,Math.abs(data[i]));
   }
   for(let i=0;i<data.length;i++)data[i]/=peak;
  }
  for(const [kind,[length,hz,decay,modes,ring,count]] of Object.entries(recipes)){
   const b=ac.createBuffer(1,Math.floor(length*rate),rate),data=b.getChannelData(0);
   for(let j=0;j<=count;j++){
    const thunder=kind==='thunder',chime=kind==='buy';
    const offset=j===0?0:Math.floor(rate*(chime?.112:length*(j+rand())/(count+1)*.52));
    const weight=j===0?1:chime?1:thunder?.65:.41/(1+.14*j);
    const pitch=!j?1:chime?1.5:.7+rand()*.72;
    const cutoff=hz*(thunder&&j?.29:1),a=1-Math.exp(-tau*cutoff/rate);
    const fall=Math.exp(-1/(rate*decay)),fade=ring?Math.exp(-1/(rate*ring)):0;
    burst(data,offset,weight*(ring?.54:1),a,fall,(thunder?40:900)/rate);
    for(const f of modes)partial(data,offset,f*pitch,weight/modes.length,fade);
   }
   normalize(data);
   samples.set(kind,b);
  }
  return samples;
 }
 function create(ac,master,noise){
  // Unity slope at quiet levels, bounded at high levels even when many
  // collisions share the same frame. The master remains the only mute point.
  const limiter=ac.createWaveShaper();
  limiter.curve=Float32Array.from({length:4097},(_,i)=>.94*Math.tanh((i/2048-1)/.94));
  master.connect(limiter).connect(ac.destination);
  const samples=bank(ac);
  const strips=[];
  function channel(continuous=true){
   const gain=ac.createGain(),pan=ac.createStereoPanner();
   if(continuous)strips.push(gain.gain);
   gain.gain.value=0;gain.connect(pan).connect(master);
   return {gain,pan};
  }
  const pool=Array.from({length:20},()=>channel(false));
  let p,rightX=1,rightZ=0,stride=0,side=1,water=false,dropAt=0;
  const panTo=(dx,dz,d)=>(dx*rightX+dz*rightZ)/Math.max(d,1);
  function play(kind,volume,pan=0,pitch=1){
   const sample=samples.get(kind);
   if(!sample||!master.gain.value||!(volume>.0001)||!Number.isFinite(volume+pan+pitch))return;
   const v=pool.find(v=>!v.source);
   if(!v)return;
   // Web Audio buffer sources are single use. Reuse samples and mixer strips.
   const source=v.source=ac.createBufferSource();
   source.buffer=sample;source.playbackRate.value=Math.max(.52,Math.min(2,pitch));
   v.gain.gain.value=Math.min(.65,volume);v.pan.pan.value=Math.max(-1,Math.min(1,pan));
   source.connect(v.gain);
   source.onended=()=>{source.disconnect();if(v.source===source)v.source=null;};
   source.start();
  }
  function event(kind,pos,volume=1){
   if(!master.gain.value||!p)return;
   const dx=(pos?.x??p.x)-p.x,dz=(pos?.z??p.z)-p.z;
   const d=Math.hypot(dx,dz,(pos?.y??p.y)-p.y);
   play(kind,.33*unit(volume)*unit(1-d/65)/(1+.105*d),panTo(dx,dz,d),kind==='buy'?1:.97+.06*Math.random());
  }
  function target(param,value,smoothing=.065){
   param.setTargetAtTime(value,ac.currentTime,smoothing);
  }
  function loop(type,hz,offset=0){
   const v=channel(),filter=ac.createBiquadFilter();
   filter.type=type;filter.frequency.value=hz;filter.Q.value=.65;
   const source=ac.createBufferSource();
   source.loop=true;source.buffer=noise;
   source.connect(filter).connect(v.gain);source.start(0,offset);
   return (volume,pan,frequency=hz)=>{
    target(v.gain.gain,volume,.12);target(v.pan.pan,pan);target(filter.frequency,frequency,.13);
   };
  }
  function tone(wave){
   const v=channel(),o=ac.createOscillator();
   o.type=wave;o.frequency.value=60;o.connect(v.gain);o.start();
   return (volume,pan=0,hz=60)=>{
    target(v.gain.gain,volume);target(v.pan.pan,pan);target(o.frequency,hz,.036);
   };
  }
  const wind=loop('lowpass',350,.7),rainL=loop('bandpass',2950,.13),rainR=loop('bandpass',3900,.87);
  const road=loop('lowpass',720,.22),spray=loop('bandpass',3400,.41),skid=loop('bandpass',1450,.54);
  const fundamental=tone('triangle'),exhaust=tone('sine'),intake=tone('triangle');
  const rotor=loop('lowpass',180,.67),slush=loop('bandpass',1170,.31),body=loop('lowpass',270,.58);
  const patrol=[tone('sine'),tone('sine')];
  const traffic=Array.from({length:5},(_,i)=>({
   motor:tone('triangle'),tyre:loop('bandpass',650,.025+i*.155),
   siren:i<2?tone('triangle'):null,car:null
  }));
  function frame(dt,player,camera,cars,helis,w,cover,throttle,walking,wanted,rpm){
   if(!master.gain.value)return;
   const t=ac.currentTime,c=player.car;
   p=player.pos;
   const e=camera.matrixWorld.elements;
   rightX=e[0];rightZ=e[2];
   const shelter=cover&&p.y+1.25<cover.heightAt(p.x,p.z)-.22;
   const outside=shelter?.18:c?.54:1;
   const wet=Math.max(shelter?0:w.wetness,globalThis.VerveSite?.sample?.(p.x,p.z)?.wetness||0);
   const snow=shelter?0:w.snowCover;
   wind(outside*(.035+w.gust*.009+w.snow*.04),.18*Math.sin(t*.46),175+w.gust*24);
   rainL(w.rain*.098*outside,-.74,2530+460*Math.sin(t*.56));rainR(w.rain*.095*outside,.74,3200+530*Math.cos(t*.37));
   slush((w.snow*.042+w.rain*.078)*Math.sqrt(outside),.22*Math.cos(t*.8),630+w.rain*560);
   if(w.rain>.04&&t>=dropAt){
    play('drop',outside*w.rain*.074,Math.random()*2-1,.74+Math.random()*.69);
    dropAt=t+(.045+Math.random()*.21)/w.rain;
   }
   if(w.thunderDue){
    const far=unit(w.strikeMetres/3000),a=w.strikeAngle;
    play('thunder',(.62-.32*far)*Math.sqrt(outside),.72*panTo(Math.cos(a),Math.sin(a),1),1.15-.48*far);
   }
   if(player.inWater&&!water)play('splash',.48);
   water=!!player.inWater;
   if(!walking||c||player.down||player.jump)stride=0;
   else if(player.spd>.1){
    stride+=dt*Math.min(3.6,player.spd/(.66+.16*player.spd));
    if(stride>=1){
     stride%=1;side=-side;
     const strength=.11+.095*unit(player.spd/6),pitch=.94+side*.043+Math.random()*.052;
     if(!water)play('heel',strength*(1-.66*snow),side*.16,pitch);
     if(snow>.06&&!water)play('crunch',strength*snow,side*.22,pitch);
     if(water||wet>.09)play('splash',water?.21:strength*wet*(.66+.54*unit(player.spd/6)),side*.23,pitch*1.24);
    }
   }else stride=.65;
   const cycle=globalThis.CycleRide?.current;
   const motor=c||cycle?.motor;
   const speed=Math.abs(c?.speed??cycle?.speed??0),pace=unit(speed/34),load=unit(Math.abs(throttle));
   if(cycle?.motor)rpm=unit(speed/19)*1.3;
   const hz=(38+Math.min(1.35,rpm)*95)*(cycle?.motor?1.55:c?.type==='sport'?1.25:1)+1.1*Math.sin(17*t);
   fundamental(motor?.065+load*.052:0,0,hz);
   exhaust(motor?.055+load*.036:0,-.11,hz*.5);
   intake(motor?.015+load*.039:0,.13,hz*2.01);
   body(motor?.108*load+.046*pace:0,0,154+hz*1.18);
   road(.19*Math.sqrt(pace),-.24,320+920*pace);
   spray(.15*pace*(wet+.15),.34,2200+1750*pace);
   skid((c?.sliding||cycle?.skid)&&speed>5?.17:0,0,1040+pace*970);
   let nearest=160,pan=0;
   for(const h of helis){
    const d=h.pos.distanceTo(camera.position);
    if(d<nearest){nearest=d;pan=panTo(h.pos.x-p.x,h.pos.z-p.z,Math.hypot(h.pos.x-p.x,h.pos.z-p.z));}
   }
   rotor((1-nearest/160)*outside*(.19+.15*Math.sin(t*tau*13)),pan);
   // Keep the same voice across passing vehicles. Distance sorting alone
   // can swap the siren pattern and pan each time two cars cross.
   const nearby=[];
   for(const car of cars){
    if(car===c||car.dead||(!car.driver&&!car.block))continue;
    const dx=car.pos.x-p.x,dz=car.pos.z-p.z,d=Math.hypot(dx,dz,car.pos.y-p.y);
    const siren=car.siren&&(car.sceneFileId&&car.driver!=='player'||(wanted||car.block)&&(car.driver==='police'||car.block));
    if(d<(siren?155:68))nearby.push({car,d,pan:panTo(dx,dz,d),siren});
   }
   nearby.sort((a,b)=>Number(!!b.siren)-Number(!!a.siren)||a.d-b.d);
   nearby.length=Math.min(traffic.length,nearby.length);
   const assigned=[];
   for(const item of nearby){
    const i=traffic.findIndex(v=>v.car===item.car);
    if(i>=0&&!!item.siren===!!traffic[i].siren)assigned[i]=item;
   }
   for(const item of nearby){
    if(assigned.includes(item))continue;
    let i=traffic.findIndex((v,i)=>!assigned[i]&&!!item.siren===!!v.siren);
    if(i<0)i=traffic.findIndex((v,i)=>!assigned[i]);
    assigned[i]=item;
   }
   for(let i=0;i<traffic.length;i++){
    const v=traffic[i],item=assigned[i];
    if(!item){v.motor(0);v.tyre(0,0);v.siren?.(0);patrol[i]?.(0);v.car=null;continue;}
    const {car,d,pan,siren}=item,s=Math.abs(car.speed||0);
    const approach=v.car===car?(v.last-d)/Math.max(dt,.001):0;
    v.car=car;v.last=d;
    const doppler=343/(343-Math.max(-48,Math.min(48,approach)));
    const gain=outside*unit(1-d/68)/(1+d*.115);
    v.motor(gain*.075,pan,(56+Math.min(s,36)*3.8)*doppler);
    v.tyre(gain*unit(s/18)*(.14+.16*w.wetness),pan,560+unit(s/24)*(920+1300*w.wetness));
    const yelp=d<23||i===1,phase=t*(yelp?11.7:2.24)+i;
    const hz=(842+306*Math.sin(phase)+32*Math.sin(phase*2))*doppler;
    const sirenLevel=siren?outside*.073*unit(1-d/155)/(1+d*.035):0;
    v.siren?.(sirenLevel,pan,hz);
    patrol[i]?.(sirenLevel*.23*unit(1-d/105),pan,2.006*hz);
   }
  }
  function mute(){
   for(const v of pool)if(v.source){v.source.stop();v.source.disconnect();v.source=null;}
   for(const gain of strips){gain.cancelScheduledValues(ac.currentTime);gain.setValueAtTime(0,ac.currentTime);}
   for(const v of traffic)v.car=null;
   p=null;stride=0;water=false;dropAt=0;
  }
  return {event,frame,mute};
 }
 return {init(...args){mix=create(...args);},frame(...args){mix?.frame(...args);},
  event(...args){mix?.event(...args);},mute(){mix?.mute();}};
})();
