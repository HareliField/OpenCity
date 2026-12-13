/* Local, bounded review footage. Record only the game's own WebGL canvas.
 * No microphone, system audio, desktop, account, upload or external library. */
globalThis.MotionCapture=(()=>{
 function format(){
  if(typeof MediaRecorder!=='function')return null;
  return ['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp8','video/webm'].find(
   type=>MediaRecorder.isTypeSupported(type));
 }
 function session(canvas,save,status){
  const type=format();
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
 return {session};
})();
