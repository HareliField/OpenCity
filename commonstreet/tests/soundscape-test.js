// Exercise the shipped graph and generated PCM with a silent Web Audio stand-in.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
const param=()=>({
 value:0,
 setTargetAtTime(x){assert(Number.isFinite(x));this.value=x;},
 setValueAtTime(x){this.value=x;},cancelScheduledValues(){}
});
const nodes=[],shots=[];
function node(){
 const n={gain:param(),frequency:param(),Q:param(),playbackRate:param(),pan:param(),
  connect(next){this.next=next;return next;},disconnect(){this.next=null;},
  start(){if(this.buffer&&!this.loop)shots.push(this);},stop(){this.stopped=true;}};
 nodes.push(n);return n;
}
const ac={destination:node(),currentTime:0,sampleRate:48000,
 createGain:node,createBufferSource:node,createBiquadFilter:node,createOscillator:node,
 createStereoPanner:node,createWaveShaper:node,
 createBuffer(channels,n,rate){
  assert.equal(channels,1);const data=new Float32Array(n);
  return {duration:n/rate,getChannelData:()=>data};
 }};
let created=0;
const ctx=vm.createContext({window:{AudioContext:function(){created++;return ac;}}});
const game=source('game');
vm.runInContext(source('environment/soundscape')+'\n'+source('environment/weather')+'\n'+
 game.slice(game.indexOf('/* ---- audio ---- */'),game.indexOf('let player;const distVol=')),ctx);
const mix=ctx.Soundscape;
mix.event('bell');assert.equal(created,0);
const master=vm.runInContext('initAudio();master',ctx);
assert.equal(master.gain.value,0);
assert.equal(nodes.filter(n=>n.next===ac.destination).length,1);
assert.equal(master.next.next,ac.destination);
assert(Math.max(...master.next.curve)<.8);
const p={pos:{x:0,y:0,z:0},spd:0},camera={matrixWorld:{elements:[1,0,0]}};
const w=vm.runInContext("new CoastalWeather(172,10,'clear')",ctx);
const tick=()=>{ac.currentTime+=1/30;mix.frame(1/30,p,camera,[],[],w,null,0,true,0,0);};
tick();mix.event('metal');assert.equal(shots.length,0);
master.gain.value=.55;tick();
const kinds='glass ceramic metal wood plastic electronic bell splash eat click kick buy spark paper crash'.split(' ');
for(const kind of kinds)mix.event(kind,{x:-1,z:0});
assert.equal(shots.length,kinds.length);
for(const s of shots){
 const data=s.buffer.getChannelData(0);
 assert.equal(data[0],0);assert(Math.abs(data.at(-1))<.001);
 assert(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.00001));
 assert(data.some(x=>Math.abs(x)>.95));
 assert(s.next.next.pan.value<0);assert.equal(s.next.next.next,master);
}
mix.event('metal',{x:90,z:0});assert.equal(shots.length,kinds.length);
mix.event('metal',{x:5,z:0});
assert(shots.at(-1).next.next.pan.value>0 && shots.at(-1).next.gain.value<shots[2].next.gain.value);
for(let i=0;i<50;i++)mix.event('metal');
assert.equal(shots.length,20);
master.gain.value=0;mix.mute();assert(shots.every(s=>s.stopped&&!s.next));
master.gain.value=.55;
p.spd=3;w.wetness=.9;
for(let i=0;i<16;i++)tick();
assert.equal(shots.length,22);assert.equal(shots.at(-1).buffer,shots[kinds.indexOf('splash')].buffer);
p.jump=true;for(let i=0;i<30;i++)tick();assert.equal(shots.length,22);
w.thunderDue=true;w.strikeMetres=1150;w.strikeAngle=Math.PI;tick();
assert(shots.at(-1).buffer.duration>4 && shots.at(-1).next.next.pan.value<0);
console.log('Soundscape startup, mute, stereo attenuation, PCM, pool, wet steps and thunder passed.');
