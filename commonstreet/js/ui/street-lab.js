/* Optional city and Verve comparison, one real renderer per page. Track allocations,
   not process RAM. Never block on GPU completion or retain WebGL objects. */
globalThis.StreetLab=(()=>{
 const side=qp.get('bench');
 const full=!!globalThis.CityView?.full;
 if((!full&&qp.get('district')!=='verve')||!['before','after'].includes(side))return null;
 const MB=1048576,gl=renderer.getContext();
 let art=0,targets=0,peak=0,unit=gl.TEXTURE0,rb=null;
 let ledger=new WeakMap();
 const units=new Map();
 function tap(name,fn){
  if(!gl[name])return;
  const call=gl[name].bind(gl);
  gl[name]=function(...args){const result=call(...args);fn(...args);return result;};
 }
 function replace(key,value,target=false){
  if(!key)return;
  const old=ledger.get(key);
  if(old){if(old.target)targets-=old.value;else art-=old.value;}
  if(value){
   ledger.set(key,{value,target});
   if(target)targets+=value;else art+=value;
   peak=Math.max(peak,art+targets);
  }else ledger.delete(key);
 }
 tap('activeTexture',n=>unit=n);
 tap('bindTexture',(type,t)=>{if(type===gl.TEXTURE_2D)units.set(unit,t);});
 tap('deleteTexture',t=>replace(t,0));
 tap('texImage2D',(...a)=>{
  if(a[0]!==gl.TEXTURE_2D||a[1]!==0)return;
  const short=a.length===6,img=short?a[5]:a[8],w=short?img?.width:a[3],h=short?img?.height:a[4];
  const type=short?a[4]:a[7],format=short?a[3]:a[6];
  const channels=format===gl.RED||format===gl.LUMINANCE?1:format===gl.RG?2:4;
  const bytes=format===gl.DEPTH_COMPONENT?4:channels*(type===gl.FLOAT?4:type===gl.HALF_FLOAT?2:1);
  replace(units.get(unit),w*h*bytes,img===null);
 });
 tap('compressedTexImage2D',(type,level,format,w,h,border,data)=>{
  if(type!==gl.TEXTURE_2D)return;
  const key=units.get(unit);
  replace(key,(level?ledger.get(key)?.value||0:0)+data.byteLength);
 });
 tap('generateMipmap',type=>{
  if(type!==gl.TEXTURE_2D)return;
  const key=units.get(unit),old=ledger.get(key);
  if(old&&!old.mips){replace(key,old.value*4/3,old.target);ledger.get(key).mips=true;}
 });
 tap('bindRenderbuffer',(_,obj)=>rb=obj);
 tap('deleteRenderbuffer',obj=>replace(obj,0));
 function storage(_,n,format,w,h){
  const b=format===gl.RGBA16F?8:format===gl.RGBA32F?16:format===gl.DEPTH_COMPONENT16?2:4;
  replace(rb,w*h*b*Math.max(1,n),true);
 }
 tap('renderbufferStorageMultisample',storage);
 tap('renderbufferStorage',(target,...a)=>storage(target,1,...a));
 canvas.addEventListener('webglcontextlost',()=>{
  ledger=new WeakMap();units.clear();unit=gl.TEXTURE0;rb=null;art=targets=0;
 });
 let started=0,boot=0,loaded=0,loading=0,failures=0,slowest=0;
 const models=[];
 function observe(loader){
  const load=loader.load;
  loader.load=function(url,ok,progress,error){
   const begin=performance.now();loading++;
   return load.call(this,url,g=>{
    const ms=performance.now()-begin;
    loading--;loaded++;slowest=Math.max(slowest,ms);
    models.unshift([String(url).split('/').slice(-2).join('/'),ms]);if(models.length>100)models.pop();
    ok?.(g);
   },progress,e=>{loading--;failures++;error?.(e);});
  };
 }
 const status=document.createElement('aside');
 status.id='streetLab';status.hidden=true;
 status.innerHTML='<header><b>'+(full?'CITY':'VERVE')+' / '+(side==='before'?'Original':'512 px')+'</b><button data-action="fold">Hide</button></header>'+
  '<div class="body"><nav><button>Live</button><button>Compare</button><button>Models</button><button>Save</button></nav>'+
  '<div class="chart"></div><div class="note"></div><div class="data"></div>'+
  '<footer><button>Normal</button><button>Clay</button><button>Wire</button><button>Run '+(side==='before'?'after':'before')+'</button></footer></div>';
 document.body.append(status);
 const find=s=>status.querySelector(s);
 let page='Live',view='Normal',next=0,frames=0,longest=0,slow=0,elapsed=0,invalid=false,complete=false;
 const controls={Clay:new THREE.MeshStandardMaterial({color:0xb6b6b6,roughness:.85,side:THREE.DoubleSide}),
  Wire:new THREE.MeshBasicMaterial({color:0x7de6c5,wireframe:true})};
 // r128 requires a separate program for skinned actors, even in diagnostic views.
 const skins={};
 for(const [key,mat] of Object.entries(controls)){
  const skin=mat.clone();skin.skinning=true;skins[key]=skin;
 }
 const direct=renderer.renderBufferDirect;
 renderer.renderBufferDirect=function(eye,world,geometry,material,object,group){
  if(object?.isSkinnedMesh&&material===controls[view])material=skins[view];
  return direct.call(this,eye,world,geometry,material,object,group);
 };
 const rows=[],sample=[],saved={},loads={};
 let lastSample=null;
 let key='',signature='',origin,storageError=false;
 const large=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
 const small=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
 const format=n=>!Number.isFinite(n)?'—':(Math.abs(n)<100?small:large).format(n);
 function metrics(data){
  const ms=data.map(r=>r.ms).sort((a,b)=>a-b);
  const avg=fn=>data.reduce((s,r)=>s+fn(r),0)/data.length;
  const sums=(keys,k)=>avg(r=>keys.reduce((s,id)=>s+(r.passes?.[id]?.[k]||0),0));
  const gpu=keys=>{
   const vals=data.map(r=>keys.map(k=>r.passes?.[k]).filter(p=>p?.calls))
    .filter(ps=>ps.length&&ps.every(p=>Number.isFinite(p.gpu)));
   return vals.length?vals.reduce((n,ps)=>n+ps.reduce((a,p)=>a+p.gpu,0),0)/vals.length:null;
  };
  const shadows=['sunStatic','sunMoving'],reflections=['car','road','glass'];
  const pool=sceneryPool.stats(),textures=CityTextures.stats();
  const combined=data.some(r=>r.passes?.mainAndSun?.calls);
  return {
   'FPS':1000/avg(r=>r.ms),'2D art MiB ≈':art/MB,'Targets MiB ≈':targets/MB,'Peak combined MiB ≈':peak/MB,
   'Frame ms':avg(r=>r.ms),'P95 ms':ms[Math.ceil(ms.length*.95)-1],
   'Longest ms':ms.at(-1),'Below 30 FPS':ms.filter(n=>n>1000/30).length,'Frames':data.length,
   'Game CPU ms':avg(r=>r.update),'Draw CPU ms':avg(r=>r.draw),
   'Draw calls':avg(r=>r.calls),'Triangles':avg(r=>r.tris),
   'Shadow calls':combined?null:sums(shadows,'calls'),'Shadow CPU ms':combined?null:sums(shadows,'ms'),
   'Shadow GPU ms¹':combined?null:gpu(shadows),'Reflection calls':sums(reflections,'calls'),
   'Reflection CPU ms':sums(reflections,'ms'),'Reflection GPU ms¹':gpu(reflections),
   'Main calls incl. fallback':sums(['main','mainAndSun'],'calls'),
   'Main GPU ms¹':gpu(['main','mainAndSun']),
   'Post GPU ms¹':gpu(['compose','bloom','contactLight']),
   'Post calls':sums(['compose','bloom','contactLight'],'calls'),
   'Cars':typeof cars==='undefined'?null:cars.length,'Pedestrians':typeof peds==='undefined'?null:peds.length,
   'Textures':renderer.info.memory.textures,'Geometries':renderer.info.memory.geometries,
   'Programs':renderer.info.programs?.length,'Boot seconds':boot/1000,
   'Models loaded':loaded,'Loading':loading,'Failed loads':failures,'Slowest load ms':slowest,
   'Scenery queued':pool.waiting,'In use':pool.live,'Shared':pool.fixed,'Idle':pool.idle,
   'Released':pool.released,'Canceled':pool.skipped,'Resized':textures.resized,
   'Resize errors':textures.failed,'GPU compressed':textures.loaded,
   'Compressed MiB loaded':textures.bytes/MB
  };
 }
 function comparison(){
  const a=saved.before||{},b=saved.after||{};
  return '<div class="row labels"><span>12 s · spawn</span><span>Before</span><span>After</span><span>Δ</span></div>'+
   Object.keys({...a,...b}).filter(k=>!/[<>&]/.test(k)).map(k=>{
    const diff=a[k]!=null&&b[k]!=null?b[k]-a[k]:null;
    return '<div class="row"><span>'+k+'</span><span>'+format(a[k])+'</span><span>'+format(b[k])+'</span><span>'+(diff>0?'+':'')+format(diff)+'</span></div>';
   }).join('');
 }
 function line(label,value){
  return '<div class="pair"><span>'+label+'</span><strong>'+value+'</strong></div>';
 }
 function show(){
  if(!rows.length||find('.body').hidden)return;
  const m=page==='Live'?metrics(rows):null;
  status.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',[page,view].includes(b.textContent)));
  find('.chart').innerHTML=rows.slice(-75).map(r=>'<i style="height:'+Math.min(100,r.ms*1.5)+'%;background:'+
    (r.ms>1000/30?'#ff8977':r.ms>17?'#ffd481':'#7dd9ba')+'"></i>').join('');
  find('.note').textContent=signature+' · '+CityTextures.stats().codec+' · '+(invalid?'Capture interrupted. Reload to retry.':complete?'12 s saved'+(storageError?' in memory only':''):'Stay still · '+Math.max(0,12-elapsed/1000).toFixed(1)+' s');
  const body=find('.data'),position=body.dataset.page===page?body.scrollTop:0;
  body.dataset.page=page;
  if(page==='Models'){
   body.replaceChildren();
   function entry(label,value){const el=document.createElement('div');el.className='pair';el.textContent=label;
    const v=document.createElement('strong');v.textContent=value;el.append(v);body.append(el);}
   entry('Scenery · estimated MiB','State / users');
   for(const e of sceneryPool.inventory())entry(e.id+' · '+format(e.bytes/MB),e.state+' / '+e.users);
   if(loads.before&&loads.after){
    entry('At spawn · ms','Before / After');
    const latest=Object.fromEntries(loads.after);
    for(const [name,ms] of loads.before)entry(name.split('/').pop(),format(ms)+' / '+format(latest[name]));
   }
   entry('Recent loads','Duration');
   for(const [name,ms] of models)entry(name.split('/').pop(),format(ms)+' ms');
  }else body.innerHTML=(page==='Compare'?comparison():
    line('FPS · recent 180',format(m.FPS))+line('Longest · session',format(longest)+' ms')+
    line('Session frames / slow',frames+' / '+slow)+Object.entries(m).slice(1).map(([k,v])=>line(k,format(v))).join(''))+
    '<p>≈ WebGL 2D uploads and render storage. Excludes buffers, cubes, driver overhead and system RAM. ¹ GPU per active frame when supported. — unavailable. CPU includes pass setup. Values are rounded independently.</p>';
  body.scrollTop=position;
 }
 function frame(row,mode){
  if(!frames){
   signature=mode;
   key=(full?'city-lab-v1/':'verve-lab-v3/')+[mode,qp.get('visit'),qp.get('resident'),qp.get('q'),qp.get('revision'),qp.get('activity'),startTime.value,startWeather.value,qp.get('hour'),qp.get('weather')].join('/');
   origin=[player.pos.x,player.pos.z,camYaw,lookYaw,lookPitch,cameraMode];
   try{
    const last=JSON.parse(localStorage.getItem(key)||'{}');
    Object.assign(saved,last.saved);Object.assign(loads,last.loads);
   }catch{storageError=true;}
  }
  if(status.hidden)status.hidden=false;frames++;longest=Math.max(longest,row.ms);if(row.ms>1000/30)slow++;
  if(rows.length===180)rows.shift();rows.push(row);
  if(!complete&&!invalid){
   if(document.hidden||signature!==mode||view!=='Normal'||Math.hypot(player.pos.x-origin[0],player.pos.z-origin[1],camYaw-origin[2],lookYaw-origin[3],lookPitch-origin[4],cameraMode-origin[5])>.02)invalid=true;
   else{
    elapsed+=row.ms;sample.push(row);
    if(elapsed>=12000){
     complete=true;saved[side]=metrics(sample);
     lastSample=sample.map(r=>({ms:r.ms,calls:r.calls,triangles:r.tris}));sample.length=0;
     loads[side]=models.slice();
     try{localStorage.setItem(key,JSON.stringify({saved,loads}));}catch{storageError=true;}
     if(saved.before&&saved.after)page='Compare';
    }
   }
  }
  if(performance.now()>=next){next=performance.now()+500;show();}
 }
 status.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const action=b.textContent;
  if(b.dataset.action){const body=find('.body');body.hidden=!body.hidden;b.textContent=body.hidden?'Show':'Hide';}
  else if(action.startsWith('Run')){
   const url=new URL(location.href);url.searchParams.set('bench',side==='before'?'after':'before');location.assign(url);return;
  }else if(action==='Save'){
   const a=document.createElement('a');a.download='verve-'+side+'.json';
   a.href=URL.createObjectURL(new Blob([JSON.stringify({key,side,saved,loads,lastSample,live:rows.length?metrics(rows):null,frames,longest,slow,rows,models,inventory:sceneryPool.inventory()})],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }else if(action in controls||action==='Normal'){view=action;rows.length=0;}
  else page=action;
  show();canvas.focus({preventScroll:true});
 };
 return {frame,observe,start(){started=performance.now();},ready(){boot=performance.now()-started;},
  get material(){return controls[view];},pause(){if(frames&&!complete)invalid=true;}};
})();
