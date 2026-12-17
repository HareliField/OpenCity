// Optional offline integration check. See docs/audio-playtest.md.
// No sound device is opened. Write a WAV only when given a fresh output path.
const {OfflineAudioContext}=require('node-web-audio-api'),fs=require('fs');
require('../js/environment/soundscape.js');
const assert=require('node:assert/strict');
const rate=48000,secs=12,ac=new OfflineAudioContext(2,secs*rate,rate),master=ac.createGain(),noise=ac.createBuffer(1,3*rate,rate);
master.gain.value=0;
let seed=19;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
Soundscape.init(ac,master,noise);
const p={pos:{x:0,y:0,z:0},spd:0},camera={matrixWorld:{elements:[1,0,0]}};
const car={driver:'ai',pos:{x:-5,y:0,z:0},speed:20},w={snow:0,rain:0,wetness:0,snowCover:0,gust:0,strikeAngle:.3,strikeMetres:760};
function tick(i){
 const t=i/30;
 if(i===30)master.gain.value=.55;
 if(i===330){master.gain.value=0;Soundscape.mute();}
 car.pos.x=(t-2)*16;
 if(i===90){car.driver='police';car.siren=true;}
 if(i===150){w.rain=.93;w.wetness=.95;w.gust=10;p.spd=3;}
 if(i===210){p.car=car;car.siren=false;}
 if(i===240){p.car=null;p.spd=4;w.rain=0;w.snow=1;w.snowCover=.81;w.wetness=.04;}
 w.thunderDue=i===195;
 if(i>=270)p.spd=0;
 if(i===300)for(let j=0;j<30;j++)Soundscape.event('metal',{x:1,z:0},1);
 if(i>=270&&i<300&&i%3===0)Soundscape.event(['bell','glass','wood','splash','eat','buy','kick','crash','ceramic','click'][(i-270)/3]);
 Soundscape.frame(1/30,p,camera,t<5?[car]:[],[],w,null,1,true,1,.6);
}
for(let i=1;i<30*secs;i++)ac.suspend(i/30).then(()=>{tick(i);return ac.resume()});
// Let the native offline context register the suspension points before rendering.
new Promise(resolve=>setTimeout(resolve,50)).then(()=>ac.startRendering()).then(out=>{
 const L=out.getChannelData(0),R=out.getChannelData(1);
 const wav=Buffer.alloc(44+L.length*4);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 console.log('second, left RMS, right RMS, peak, largest sample change');
 for(let n=0;n<secs;n++){
 let l=0,r=0,peak=0,jump=0;for(let i=n*rate;i<(n+1)*rate;i++){
 l+=L[i]**2;r+=R[i]**2;peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));jump=Math.max(jump,Math.abs(L[i]-(L[i-1]||0)),Math.abs(R[i]-(R[i-1]||0)));
 wav.writeInt16LE(L[i]*32767,44+i*4);wav.writeInt16LE(R[i]*32767,46+i*4);
 }
 assert(Number.isFinite(l+r+peak+jump));
 assert(peak<.8);
 if(n===0||n===11)assert.equal(peak,0);
 else assert(peak>.01);
 if(n===1)assert(l>4*r);
 if(n===2)assert(r>4*l);
 if(n===7)assert(Math.min(l,r)>rate*.0004);
 console.log(n,...[Math.sqrt(l/rate),Math.sqrt(r/rate),peak,jump].map(x=>x.toFixed(5)));
 }
 if(process.argv[2])fs.writeFileSync(process.argv[2],wav,{flag:'wx'});
});
