/* Review-only. Read the timed capture, never the 360-frame overlay or the
 * command log. DOM events supply context without changing the clock, the
 * recorder or the profiler. Nothing is retained across page loads. */
(()=>{
 if(typeof window==='undefined'||typeof document==='undefined'||typeof MutationObserver!=='function'||
  !document.addEventListener||!document.getElementById||typeof qp==='undefined'||
  qp.get('profile')!=='1'||qp.get('agent')!=='1'||!globalThis.VerveReview)return;
 function passage(pass){
  if(!pass)return null;
  const {station,object,frames,seen,sampleErrors,worstMismatch,minSill,nearestGap,minZ,maxZ,touched,minSpeed,maxSpeed,mode}=pass;
  return {station,object,frames,loads:pass.loads,envelopes:pass.envelopes,stoneContacts:pass.stoneContacts,
   drawnChecks:pass.drawnChecks,drawnIntrusion:pass.drawnIntrusion,
   minStoneGap:pass.minStoneGap,minRoadGap:pass.minRoadGap,deepestIntrusion:pass.deepestIntrusion,maxDrop:pass.maxDrop,freeTravel:pass.freeTravel,seen:seen?.slice(),sampleErrors,worstMismatch,minSill,nearestGap,minZ,maxZ,touched,minSpeed,maxSpeed,mode};
 }
 function context(){
  const survey=VerveReview.state(),works=globalThis.VerveSite?.report?.();
  const {id,eye,aim,fov,revision,operatorVisible}=survey;
  const rig=works?.installation;
  return {revision,lens:works?.lens,sun:works?.sun,station:{id,eye:eye?.slice()??null,aim:aim?.slice()??null,fov,operatorVisible},
   run:typeof player!=='undefined'&&player?.pos?{x:player.pos.x,z:player.pos.z,
    vehicle:player.car?.type??null,activity:globalThis.DistrictTest?.meta?.mode,
    walkers:globalThis.DistrictTest?.meta?.walkers,traffic:globalThis.DistrictTest?.meta?.traffic}:null,
   weather:{front:weather.kind,day:weather.day,hour:weather.hour,rain:weather.rain,
    snow:weather.snow,wetness:weather.wetness,lamps:weather.lamps,headlights:weather.headlights},
   works:works?{stage:works.stage,closed:works.closed,
    ground:works.ground?{bed:works.ground.bed,actor:works.ground.actor,transfers:works.ground.transfers,
     marks:works.ground.marks,damage:works.ground.damage}:null,travelDone:works.travelDone,travelPhase:works.travelPhase,
    pass:passage(works.pass),installation:rig?{id:rig.id,lift:rig.lift,seated:rig.seated,rigged:rig.rigged}:null,
    runoff:works.runoff?{rainL:works.runoff.rainL,peakDepthM:works.runoff.peakDepthM}:null}:null};
 }
 function attach(){
  const panel=document.getElementById('agent-controller'),video=panel?.querySelector?.('#agent-film');
  const display=document.getElementById('frameProfile');
  const meter=window.commonstreetFrameProfile,agent=window.commonstreetAgent;
  const form=panel?.querySelector?.('form');
  if(!panel?.addEventListener||!video?.after||!form?.append||!display||!meter?.report||!agent?.run||
   document.getElementById('verve-measurements'))return;
  const save=document.createElement('button'),status=document.createElement('span');
  save.type='button';save.id='verve-measurements';save.textContent='Save measurements';save.disabled=true;
  status.setAttribute('role','status');
  video.after(save);form.append(status);
  let run=null,submitted=null;
  function start(){
   // filmStatus is a read-only controller query. Do not collect its
   // errors, filenames, machine/device data or arbitrary controller input.
   const recording=agent.run({op:'filmStatus'}).recording;
   run={mode:recording?'film':'clock',start:context(),end:null,hidden:!!document.hidden};
   if(globalThis.VerveTrials?.setup)run.setup={...VerveTrials.setup};
   save.disabled=true;status.textContent='';
  }
  panel.addEventListener('submit',()=>{
   submitted=agent.paused?performance.now():null;
  },true);
  panel.addEventListener('submit',()=>{
   if(submitted!==null&&!agent.paused&&meter.report()?.active){
    start();run.submitted=submitted;
   }
  });
  document.addEventListener('visibilitychange',()=>{
   if(run&&!run.end&&document.hidden)run.hidden=true;
  });
  // The profiler writes on first frame, settings changes, occasional
  // rolling updates and finish. Also handle commands sent without a form.
  new MutationObserver(()=>{
   if(!agent.paused){
    if(!run||run.end){
     if(!meter.report()?.active)return;
     start();
    }
    if(run.submitted!==undefined&&run.firstDisplayMs===undefined){
     run.firstDisplayMs=performance.now()-run.submitted;
    }
    return;
   }
   if(!run||run.end)return;
   const stopped=performance.now(),profile=meter.report();
   if(!profile||profile.active)return;
   run.end=context();
   if(run.submitted!==undefined)run.submitToFinishMs=stopped-run.submitted;
   delete run.submitted;
   save.disabled=!profile.all;
   status.textContent=!profile.all?'No complete frame intervals.':profile.truncated?
    'Profiler limit reached. Only the retained intervals are available.':'';
  }).observe(display,{childList:true});
  save.addEventListener('click',()=>{
   if(!run?.end||!agent.paused)return;
   // Read once, after the run, directly from the bounded profiler. The
   // 120-row limit belongs to paginated controller output.
   const data=meter.report(0,32768);
   if(!data?.all||data.active||data.nextOffset!==null||data.rows.length!==data.all.frames){
    status.textContent='No completed measurement is available.';return;
   }
   const slow=[];
   let elapsed=0;
   for(const [index,row] of data.rows.entries()){
    const startMs=elapsed;elapsed+=row.ms;
    if(row.ms>1000/30)slow.push({index,startMs,endMs:elapsed,ms:row.ms,warming:row.warming});
   }
   const report={schema:2,minimumFPS:30,targetFPS:60,...run,settings:data.settings,all:data.all,warm:data.warm,
    truncated:data.truncated,activeMs:elapsed,slow,
    timing:'Raw active wall intervals in ms. Slow times start at the first measured frame and exclude pause and mode boundaries. Form submissions also report elapsed time to the first profiler display update and finish. Encoded video has its own timeline.',
    rows:data.rows};
   const a=document.createElement('a'),id=run.start.station.id||'player';
   a.download='verve-'+run.start.revision+'-'+id+'-'+run.mode+'.json';
   const url=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));
   a.href=url;
   try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});
 else attach();
})();
