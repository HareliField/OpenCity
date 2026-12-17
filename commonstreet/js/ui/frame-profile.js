/* Opt-in local measurements. Keep wall time separate from clamped simulation time.
   A frame's presentation interval is known at the beginning of the NEXT frame. */
(() => {
 const lab=globalThis.StreetLab;
 if (!lab&&qp.get('profile') !== '1') return;
 const panel = document.createElement('pre');
 panel.id = 'frameProfile';
 panel.setAttribute('aria-label', 'Frame timing');
 if(!lab)document.body.append(panel);
 // r128 replaces renderer.info on context restore. Read the current
 // counters, and retain the interrupted interval in the exported log.
 let info = renderer.info,rendererRestarts=0;
 let start, split, previous, settings, warm, nextPrint, sequence=0;
 // Minimum number of completed frames in any two consecutive seconds.
 // The count in (t, t+2s] can only fall as an existing frame exits the
 // left edge. Evaluate every such edge, including the start of a stall.
 // A pause or output size change starts a new contiguous sequence.
 function minimumTwoSeconds(rows){
  let minimum=Infinity;
  for(let start=0;start<rows.length;){
   let end=start+1;
   while(end<rows.length&&rows[end].sequence===rows[start].sequence)end++;
   let next=start,span=0;
   for(let i=start;i<end;i++){
    while(next<end&&span+rows[next].ms<=2000.000001)span+=rows[next++].ms;
    if(next===end&&span<1999.999999)break;
    minimum=Math.min(minimum,(next-i)/2);
    if(!minimum)return 0;
    span-=rows[i].ms;
   }
   start=end;
  }
  return Number.isFinite(minimum)?minimum:null;
 }
 const samples = [];
 // Keep controller samples apart from the rolling on-screen history.
 // Never grow unbounded if a run is interrupted or the display is very fast.
 const maximum=32768;
 let capture=null;
 // Sections end at the named mark. A long frame can contain several
 // substeps, so accumulate every visit under the same name. Only a timed
 // capture requests this detail. Normal play never creates a phase log.
 let phaseMs=null,phaseStart=0;
 function phase(key){
  if(!phaseMs)return;
  const now=performance.now();
  phaseMs[key]=(phaseMs[key]||0)+now-phaseStart;
  phaseStart=now;
 }
 // Render counters are cumulative in Three across secondary cameras.
 // Publication intervals and CPU submission costs use different clocks.
 let passes=null,submit=0,calls=0,tris=0;
 function markPass(key){
  if(!passes)return;
  const now=performance.now(),r=info.render;
  passes[key]={ms:now-submit,calls:r.calls-calls,tris:r.triangles-tris};
  globalThis.VerveLens?.timing(key,passes[key]);
  submit=now;calls=r.calls;tris=r.triangles;
 }
 function restart(){
  reset();
  capture={active:true,truncated:false,segments:[],rows:[]};
 }
 function report(offset,limit=0){
  if(!capture)return null;
  const {rows,segments,active,truncated}=capture;
  function summarizeRange(rows){
   if(!rows.length)return null;
   const ms=rows.map(r=>r.ms).sort((a,b)=>a-b);
   const sum=key=>rows.reduce((n,r)=>n+r[key],0);
   const n=ms.length,seconds=sum('ms')/1000;
   const round=v=>Math.round(v*100)/100;
   const at=q=>round(ms[Math.ceil(q*n)-1]);
   const stages={};
   const keys=new Set();
   for(const row of rows)if(row.stages)for(const key in row.stages)keys.add(key);
   for(const key of keys){
    let total=0,peak=0,slow=0,missed=0;
    for(const r of rows){
     const value=r.stages?.[key]||0;
     total+=value;peak=Math.max(peak,value);
     if(r.ms>1000/30){slow+=value;missed++;}
    }
    stages[key]={mean:round(total/n),max:round(peak),meanSlow:missed?round(slow/missed):null};
   }
   const passes={};
   for(const r of rows)if(r.passes)for(const k in r.passes){
    const a=passes[k]??={frames:0,ms:0,calls:0,tris:0},v=r.passes[k];
    if(v.calls)a.frames++;
    a.ms+=v.ms;a.calls+=v.calls;a.tris+=v.tris;
   }
   for(const p of Object.values(passes)){
    p.ms=round(p.ms/n);p.calls=Math.round(p.calls/n);p.tris=Math.round(p.tris/n);
   }
   return {frames:n,stages,passes,minimumFps2s:minimumTwoSeconds(rows),seconds:round(seconds),fps:seconds?round(n/seconds):null,
    slowerThan24:ms.filter(v=>v>1000/24).length,slowerThan30:ms.filter(v=>v>1000/30).length,
    slowerThan50:ms.filter(v=>v>20).length,over60Budget:ms.filter(v=>v>1000/60).length,p50:at(.5),p95:at(.95),p99:at(.99),worst:at(1),
    update:round(sum('update')/n),draw:round(sum('draw')/n),
    calls:Math.round(sum('calls')/n),triangles:Math.round(sum('tris')/n)};
  }
  const summary={active,truncated,settings:segments.map(s=>({...s})),
   all:summarizeRange(rows),warm:summarizeRange(rows.filter(r=>!r.warming))};
  if(limit){
   summary.rows=rows.slice(offset,offset+limit).map(r=>({...r,resources:r.resources?{...r.resources}:undefined,stages:{...r.stages},
    passes:Object.fromEntries(Object.entries(r.passes||{}).map(([k,p])=>[k,{...p}]))}));
   summary.nextOffset=offset+limit<rows.length?offset+limit:null;
  }
  return summary;
 }
 // Build the file after the last interval. Do not stringify work inside
 // the measured loop or keep a second, unbounded history of samples.
 function exportSample(){
  if(!capture||capture.active||!capture.rows.length)throw Error('Finish a timed run before saving measurements');
  const summary=report();
  const district=globalThis.DistrictTest?.key||'city';
  const json=JSON.stringify({format:'commonstreet-timing-1',district,unit:'ms',
   warmupSeconds:4,...summary,rows:capture.rows});
  return {json,frames:summary.all.frames,truncated:summary.truncated};
 }
 function reset() {
  previous = null;
  sequence++;
  settings = '';
  warm = 0;
  nextPrint = 0;
  samples.length = 0;
 }
 function summarize() {
  const ms = samples.map(s => s.ms).sort((a,b) => a-b);
  const mean = key => samples.reduce((n,s) => n+s[key], 0) / samples.length;
  const p = q => ms[Math.ceil(ms.length*q)-1].toFixed(1);
  const minimum=minimumTwoSeconds(samples);
  const slow = ms.filter(n => n > 1000/30).length;
  return [
   settings + ' · ' + ms.length + ' frames · ' + (ms.length * mean('ms') / 1000).toFixed(1) + ' s',
   (1000/mean('ms')).toFixed(1) + ' fps · ' + slow + ' slower than 30 fps',
   'Lowest 2 s · ' + (minimum===null?'measuring':minimum.toFixed(1)+' fps'),
   'ms  p50 ' + p(.50) + '  p95 ' + p(.95) + '  worst ' + p(1),
   'JS ms  update ' + mean('update').toFixed(1) + '  draw ' + mean('draw').toFixed(1),
   Math.round(mean('calls')) + ' draws · ' + Math.round(mean('tris')/1000) + 'k triangles/frame'
  ].join('\n');
 }
 function pause() {
  lab?.pause();
  // Exclude pauses, including the interval straddling a hidden browser tab.
  if(previous)sequence++;
  previous = null;
  phaseMs=passes=null;
 }
 document.addEventListener('visibilitychange', pause);
 reset();
 window.commonstreetFrameProfile = {
  pause,restart,report,phase,markPass,exportSample,
  finish(){
   pause();
   if(capture)capture.active=false;
   if(samples.length)panel.textContent=summarize();
   else panel.textContent=settings+' · sample ended before warmup';
  },
  begin(elapsed) {
   start = performance.now();
   const mode = GRAPHICS_LEVELS[QUALITY.level] + ' · ' + canvas.width + '×' + canvas.height;
   if (settings !== mode) {
    if(capture?.active){
     if(capture.segments.length<256)capture.segments.push({mode,first:capture.rows.length});
     else capture.truncated=true;
    }
    reset();
    settings = mode;
    panel.textContent = settings + ' · warming up';
   }
   phaseMs=lab||capture?.active?{}:null;phaseStart=start;
   if (!previous) return;
   lab?.frame({...previous,ms:elapsed*1000},mode);
   if(capture?.active){
    if(capture.rows.length<maximum)capture.rows.push({...previous,ms:elapsed*1000,warming:warm<4});
    else capture.truncated=true;
   }
   if(lab&&!capture?.active)return;
   if (warm < 4) {
    warm += elapsed;
    return;
   }
   samples.push({...previous, ms: elapsed*1000});
   if (samples.length > 360) samples.shift();
   if (start >= nextPrint) {
    panel.textContent = summarize();
    nextPrint = start+1000;
   }
  },
  draw() {
   phase('hud');
   split = performance.now();
   // Otherwise the final fullscreen pass replaces all geometry counters.
   if(info!==renderer.info){
    info=renderer.info;
    rendererRestarts++;
   }
   info.autoReset = false;
   info.reset();
   if(phaseMs){passes={};submit=split;calls=tris=0;globalThis.VerveLens?.timing('begin');}
  },
  end() {
   markPass('compose');
   previous = {sequence,update: split-start, draw: performance.now()-split,
    calls: info.render.calls, tris: info.render.triangles};
   if(phaseMs&&typeof player!=='undefined'&&player){
    const p=player.car?.pos||player.pos;
    previous.speed=Math.abs(player.car?.speed??player.spd??0);
    previous.x=p.x;previous.y=p.y;previous.z=p.z;previous.car=!!player.car;
   }
   if(phaseMs&&renderer.info.memory){
    const {memory,programs}=renderer.info;
    previous.resources={textures:memory.textures,geometries:memory.geometries,programs:programs?.length};
    if(rendererRestarts)previous.resources.contextRestores=rendererRestarts;
    if(capture?.active&&globalThis.VerveSite&&programs?.length){
     const last=programs[programs.length-1];
     previous.resources.latest=last.id;
     if(capture.rows.at(-1)?.resources?.latest!==last.id){
      previous.resources.variant=last.name||'unknown';
      if(typeof scene!=='undefined'&&renderer.renderLists&&renderer.properties){
       const l=renderer.renderLists.get(scene,0);
       for(const {object:o,material:m} of [...l.opaque,...l.transparent]){
        if(renderer.properties.get(m).currentProgram!==last)continue;
        previous.resources.subject=[o.name?.slice(0,52),o.parent?.name?.slice(0,48),
         m.name?.slice(0,60),o.geometry?.attributes?.position?.count,o.count,o.userData?.partKind,
         !!o.isSkinnedMesh,!!o.isInstancedMesh];break;
       }
      }
      previous.resources.material=last.cacheKey?.split(',').slice(-2).join(',').slice(-115);
     }
    }
   }
   if(phaseMs){previous.stages=phaseMs;previous.passes=passes;phaseMs=passes=null;}
   info.autoReset = true;
  }
 };
})();
