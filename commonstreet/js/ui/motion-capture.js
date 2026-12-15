/* Local, bounded review footage. Record only the game's own WebGL canvas.
 * No microphone, system audio, desktop, account, upload or external library. */
globalThis.MotionCapture=(()=>{
 function format(canvas){
  if(typeof MediaRecorder!=='function')return null;
  // A 1440 x 990 Workshop canvas is 5,580 macroblocks per frame.
  // Do not request level 3.1 (3,600 at 30 Hz) for a larger surface.
  const across=Math.ceil(canvas.width/16),down=Math.ceil(canvas.height/16);
  const blocks=across*down;
  const profile=blocks<=3600&&Math.max(across,down)<=169?'1F':
   blocks<=8192&&Math.max(across,down)<=256?'28':null;
  const choices=['video/webm;codecs=vp8','video/webm'];
  // Large nonstandard captures can report success from the AVC encoder
  // with a corrupt first intra frame. Prefer VP8 for these inspection sheets.
  if(profile==='1F')choices.unshift('video/mp4;codecs=avc1.42E01F');
  else if(profile)choices.push('video/mp4;codecs=avc1.42E0'+profile);
  return choices.find(type=>MediaRecorder.isTypeSupported(type));
 }
 function session(canvas,save,status){
  let type=format(canvas);
  let clip=null,recorder=null,url=null,reason='';
  const supported=!!type&&typeof canvas.captureStream==='function';
  save.disabled=true;
  function reset(){
   if(url)URL.revokeObjectURL(url);
   url=null;clip=null;reason='';save.disabled=true;
  }
  function info(){
   return {supported,recording:!!recorder,ready:!!clip,bytes:clip?.size||0,reason};
  }
  function record(seconds,title,done){
   if(!supported)throw Error('Canvas video recording is unavailable in this browser.');
   if(recorder)throw Error('A recording is in progress');
   if(!Number.isFinite(seconds)||seconds<1||seconds>8)throw Error('Record 1–8 seconds');
   // The canvas can be resized between takes, including a quality change.
   type=format(canvas);
   if(!type)throw Error('No compatible video format for this canvas size.');
   reset();
   const stream=canvas.captureStream(30);
   const close=()=>stream.getTracks().forEach(t=>t.stop());
   const pieces=[];
   let timer,bytes=0,finished=false;
   const stop=()=>{
    clearTimeout(timer);
    if(recorder?.state==='recording')recorder.stop();
    close();
   };
   function finish(){
    if(finished)return;
    finished=true;close();clearTimeout(timer);
    recorder=null;
    if(!reason&&bytes>0){
     const ext=type.startsWith('video/mp4')?'mp4':'webm';
     clip=new Blob(pieces,{type});
     url=URL.createObjectURL(clip);
     save.onclick=()=>{
      const link=document.createElement('a');
      link.download='commonstreet-'+title+'.'+ext;link.href=url;link.click();
     };
     save.disabled=false;
     status.textContent='Ready · '+(bytes/1048576).toFixed(1)+' MB · silent';
    }else{
     reason=reason||'No frames were recorded';
     status.textContent=reason;
    }
    done?.(info());
   }
   try{
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5500000});
    recorder.ondataavailable=e=>{
     if(!e.data?.size||finished)return;
     if(bytes+e.data.size>12*1024*1024){reason='Clip exceeded 12 MiB';stop();return;}
     pieces.push(e.data);bytes+=e.data.size;
    };
    recorder.onstop=finish;
    recorder.onerror=e=>{reason=e.error?.message||'Recording failed';stop();finish();};
    recorder.start(500);
    status.textContent='Recording '+seconds+' s · silent';
    timer=setTimeout(stop,seconds*1000);
   }catch(e){close();recorder=null;throw e;}
   return info();
  }
  return {info,record,reset};
 }
 // Record a fixed-step study without relying on the real-time encoder
 // to keep up with the renderer. The file is an elementary Motion JPEG
 // stream in simulation order. Its rate says nothing about GPU throughput.
 async function sequence(canvas,draw){
  const {width,height}=canvas,frames=[];
  let bytes=0;
  for(let i=0;i<60;i++){
   if(width!==canvas.width||height!==canvas.height)throw Error('Frame size changed. Repeat the study.');
   draw(i);
   const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
   if(!image||image.type!=='image/jpeg'||!image.size)throw Error('Missing JPEG at frame '+i);
   if((bytes+=image.size)>48*1024*1024)throw Error('Study exceeded 48 MiB');
   frames.push(image);
  }
  return new Blob(frames,{type:'video/x-motion-jpeg'});
 }
 return {session,sequence};
})();
