/* HDR, one world sample per display pixel at the exact High dimensions.
 * A/B inspection against the four-coverage-sample render target. The
 * direction follows local contrast so a seam is not blurred lengthwise. */
globalThis.VerveLens=(()=>{
 if(!globalThis.VerveSite)return null;
 const edge=qp.get('lens')!=='coverage';
 const measure=qp.get('timings')==='gpu'&&typeof renderer!=='undefined'&&renderer.capabilities.isWebGL2;
 const gl=measure?renderer.getContext():null;
 const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2');
 const pending=[];
 let query=null;
 // Diagnostic only. Poll available results on later frames. Never wait
 // for GPU completion or convert submission costs into GPU times.
 function timing(key,pass){
  if(!ext)return;
  if(query){
   gl.endQuery(ext.TIME_ELAPSED_EXT);
   pending.push({query,pass});query=null;
  }
  if(key==='compose')return;
  if(key==='begin'){
   const invalid=gl.getParameter(ext.GPU_DISJOINT_EXT);
   while(pending.length&&(invalid||gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE))){
    const record=pending.shift();
    if(!invalid)record.pass.gpu=gl.getQueryParameter(record.query,gl.QUERY_RESULT)/1e6;
    gl.deleteQuery(record.query);
   }
  }
  if(pending.length>240)return;
  query=gl.createQuery();
  if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
 }
 // The reflection render list is replaced by the main eye later in
 // the same frame. Attribute a newly requested program while its actual
 // draw is still available. Keep only the last change per camera.
 let latest=null;
 const variants=[];
 function note(world,eye){
  if(qp.get('profile')!=='1'||!renderer.info.programs?.length)return;
  const last=renderer.info.programs.at(-1);
  if(last.id===latest)return;
  latest=last.id;
  const list=renderer.renderLists.get(world,0);
  for(const {object:o,material:m} of [...list.opaque,...list.transparent]){
   if(renderer.properties.get(m).currentProgram!==last)continue;
   const line={id:last.id,eye,code:last.name,mesh:o.name.slice(0,60),group:o.parent?.name?.slice(0,60),
    material:m.name.slice(0,60),vertices:o.geometry?.attributes?.position?.count,instances:o.count,
    skin:!!o.isSkinnedMesh,tag:o.userData?.partKind};
   variants.push(line);if(variants.length>8)variants.shift();
   break;
  }
 }
 // The far hydrant first comes into view through a storefront while
 // moving. Its model stays owned by the normal streaming system. Ask
 // for one block-local template at startup. Its early draw is confined
 // to the off-screen warm-up, never the running scene.
 let hydrant=null,prepared=0,loan=null;
 function request(){
  if(hydrant||typeof PROPS==='undefined'||!PROPS.list.some(p=>p.t==='hydrant'&&!p.kit))return;
  if(globalThis.CityTextures?.before||typeof sceneryPool==='undefined'){
   hydrant=requestScenery('cast-hydrant')?.then(template=>{fixture=template;});
  }else{
   const current=sceneryPool.acquire('cast-hydrant');
   loan=current;
   hydrant=current?.ready.then(template=>{if(current===loan)fixture=template;});
  }
 }
 function streetItems(r,world,cam){
  const template=fixture;
  if(!template)return;
  const node=modelInstance(template,[.51,.83,.43]);
  node.position.set(256,0,352);
  cam.position.set(256,.8,353.25);cam.lookAt(256,.41,352);cam.updateMatrixWorld();
  world.add(node);node.updateMatrixWorld(true);
  try{r.render(world,cam);prepared++;}
  finally{world.remove(node);}
 }
 let fixture=null;
 // Pay for local material programs while Play still shows the block's
 // progress. Rehearse both sides without relocating any physical owner,
 // advancing a clock, painting the screen, or altering the simulation.
 async function prepare(r,world,eye){
  try{await warmStreet(r,world,eye);}
  finally{
   if(loan){loan.release();loan=null;fixture=null;hydrant=null;}
  }
 }
 async function warmStreet(r,world,eye){
  if(QUALITY.level!==2)return;
  globalThis.VervePaving?.prime?.();
  // In a connected city the complete scene holds thirty blocks' worth
  // of future shops and fittings. Three.compile visits invisible objects
  // too. Prime the actual street views below without compiling the city.
  if(!globalThis.CompactCity)r.compile(world,eye);
  try{globalThis.VerveOcclusion?.select(world,eye);}finally{globalThis.VerveOcclusion?.restore();}
  const previous=r.getRenderTarget(),cam=eye.clone(),auto=r.shadowMap.autoUpdate;
  let restore=VerveSite.ground?.warm();
  try{
   r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;
   r.setRenderTarget(PP.main||previous);
   world.updateMatrixWorld(true);
   for(const sign of [-1,1]){
    cam.position.set(256,2.15,352-21*sign);
    cam.lookAt(256,1.48,352+16*sign);cam.updateMatrixWorld();
    r.render(world,cam);
   }
   if(globalThis.VerveFittingView){
    cam.position.set(251,1.4,367.4);cam.lookAt(238.1,.8,367.4);cam.fov=56;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    try{VerveFittingView.select(world,cam);r.render(world,cam);}
    finally{VerveFittingView.restore();}
   }
   streetItems(r,world,cam);
   restore?.();restore=null;world.updateMatrixWorld(true);
  }finally{restore?.();r.shadowMap.autoUpdate=auto;r.setRenderTarget(previous);}
  await settled(r);
 }
 // Finish only paused setup. A lost context or slow driver cannot block
 // the title or a new take. No frame within a timed run waits on a fence.
 async function settled(r){
  if(!r.capabilities.isWebGL2)return;
  const api=r.getContext(),fence=api.fenceSync(api.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return;
  const until=performance.now()+1300;
  try{
   api.flush();
   while(api.clientWaitSync(fence,0,0)===api.TIMEOUT_EXPIRED&&performance.now()<until)
    await new Promise(resolve=>setTimeout(resolve,16));
  }finally{api.deleteSync(fence);}
 }
 const contour=`
 float toneAt(vec3 c){
  float y=dot(c,vec3(.25,.66,.09));
  return sqrt(y/(y+.43));
 }
 vec3 resolvedPixel(){
  vec3 color=texture2D(t,vUv).rgb;
  float l=toneAt(color);
  vec2 dx=vec2(imageTexel.x,0.),dy=vec2(0.,imageTexel.y);
  vec3 lcol=texture2D(t,vUv-dx).rgb,rcol=texture2D(t,vUv+dx).rgb;
  vec3 bcol=texture2D(t,vUv-dy).rgb,tcol=texture2D(t,vUv+dy).rgb;
  float L=toneAt(lcol),R=toneAt(rcol),B=toneAt(bcol),U=toneAt(tcol);
  float lo=min(l,min(min(L,R),min(B,U))),hi=max(l,max(max(L,R),max(B,U)));
  float range=hi-lo;
  if(range<max(.044,.112*hi))return color;
  float lt=toneAt(texture2D(t,vUv-dx+dy).rgb);
  float rt=toneAt(texture2D(t,vUv+dx+dy).rgb);
  float lb=toneAt(texture2D(t,vUv-dx-dy).rgb);
  float rb=toneAt(texture2D(t,vUv+dx-dy).rgb);
  vec2 n=vec2(R-L+.5*(rt+rb-lt-lb),U-B+.5*(lt+rt-lb-rb));
  float contrast=length(n);
  if(contrast<.32*range)return color;
  vec2 tangent=vec2(-n.y,n.x)/max(abs(n.x),abs(n.y));
  vec2 du=tangent*imageTexel;
  vec3 a=texture2D(t,vUv-du*.63).rgb,b=texture2D(t,vUv+du*.63).rgb;
  vec3 subpixel=.5*(a+b);
  vec3 farPair=.5*(texture2D(t,vUv-1.53*du).rgb+texture2D(t,vUv+1.53*du).rgb);
  float keep=1.-smoothstep(.075,.35,abs(toneAt(farPair)-l)/range);
  float steps=abs(.25*(L+R+B+U)-l)/range;
  float amount=smoothstep(.045,.30,steps)*smoothstep(.035,.12,range);
  vec3 edge=mix(subpixel,farPair,.24*keep);
  return mix(color,edge,.69*amount);
 }`;
 function apply(final){
  if(!edge)return;
  const fragment=final.fragmentShader;
  const a=fragment.indexOf('float lightAt('),b=fragment.indexOf('void main(){vec3 c=resolvedPixel()',a);
  if(a<0||b<=a)return;
  final.fragmentShader=fragment.slice(0,a)+contour+'\n'+fragment.slice(b);
  final.needsUpdate=true;
 }
 function report(){
  if(typeof PP==='undefined'||!PP.main)return null;
  const m=PP.main;
  return {width:m.width,height:m.height,scale:QUALITY.scale,quality:QUALITY.level,
   sunPrograms:globalThis.VerveSunFilter?.count?.()||0,radiance:globalThis.VerveRadiance?.report(),early:!!globalThis.VerveDepth?.enabled(m),
   backdrop:globalThis.VerveBackdrop?.report(),atlas:globalThis.VervePaving?.atlas?.(),variants:variants.slice(),streetItems:prepared,aoChannels:4,mirrors:globalThis.VerveFrame?.report?.(),
   skin:globalThis.VerveSkinPass?.report?.(),instances:globalThis.VerveShells?.report?.(),
   fittings:globalThis.VerveFittingView?.report?.(),
   timer:measure?ext?'GPU':'unavailable':'off',
   filter:m.isWebGLMultisampleRenderTarget?'coverage':edge?'contour':'directional',
   samples:m.samples||1,shadow:QUALITY.shadow,occlusion:[PP.occlusion.width,PP.occlusion.height],
   reflection:REFL.rt?[REFL.rt.width,REFL.rt.height]:null};
 }
 return {edge,apply,report,timing,prepare,settled,note,request};
})();
