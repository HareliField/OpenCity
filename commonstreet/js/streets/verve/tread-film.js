/* Verve wet-road study. The existing finite-volume grid owns all water.
 * Here the tread transfers mobile film towards its shoulders. A narrow
 * short-lived footprint and spray show how that volume moved inside each
 * coarse cell. They are not additional reservoirs. Distances in metres. */
globalThis.VerveTreadFilm=(()=>{
 const plan=VerveWorksPlan,box=plan.bounds,W=128,H=384,density=8,N=144;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 function create(cells,locate,group,soil){
  const surfaces=new WeakMap(),carried=new Float32Array(W*H);
  const width=1/density,active=new Set();
  let time=0,litres=0,contacts=0,steps=0,lastUpdate=-1,sprayIndex=0,drops=0;
  // Cache the survey projection once. Red stores square-root encoded
  // mobile depth, green the tread trace, blue validity, alpha exposure.
  const pixels=new Uint8Array(W*H*4),index=new Int16Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)index[j*W+i]=locate(box.x0+(i+.5)*width,box.z0+(j+.5)*width);
  const wetMap=new THREE.DataTexture(pixels,W,H,THREE.RGBAFormat);
  wetMap.minFilter=wetMap.magFilter=THREE.LinearFilter;wetMap.generateMipmaps=false;
  wetMap.needsUpdate=true;wetMap.name='Verve • runback and tyre displacement';
  const points=new Float32Array(N*6),vertices=new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage);
  const sprayData=new THREE.BufferGeometry().setAttribute('position',vertices);
  const spray=new THREE.LineSegments(sprayData,new THREE.LineBasicMaterial({
   color:0xbac7cf,opacity:.43,transparent:true,depthWrite:false}));
  spray.visible=spray.frustumCulled=false;spray.name='Verve • tyre spray';
  group.add(spray);
  const beads=Array.from({length:N},()=>({age:1}));
  const pixel=(x,z)=>clamp(Math.floor((z-box.z0)*density),0,H-1)*W+clamp(Math.floor((x-box.x0)*density),0,W-1);
  const tissue=(x,z)=>soil()?.grid.contains(x,z);
  function sprayAt(x,z,nx,nz,speed,h){
   if(h<.00031||speed<3)return;
   // Deterministic alternating shoulder, narrow fan and gravity return.
   const t=++drops,s=t%2?-1:1,v=(.3+.8*Math.min(1,h*210))*(.68+.32*Math.sin(t*3.87));
   const vx=s*nx*(.48+v),vz=s*nz*(.48+v);
   const q=beads[sprayIndex++%N];
   q.age=0;q.x=x+s*nx*.11;q.z=z+s*nz*.11;q.dx=vx;q.dz=vz;
   q.y=plan.surface(x,z)+h+.012;q.dy=Math.min(2.34,speed*v*.17);
  }
  function stamp(x,z,dx,dz,k){
   const i0=Math.floor((x-box.x0)*density),j0=Math.floor((z-box.z0)*density);
   for(let j=Math.max(0,j0-1);j<=Math.min(H-1,j0+1);j++)
    for(let i=Math.max(0,i0-1);i<=Math.min(W-1,i0+1);i++){
     const px=box.x0+(i+.5)*width-x,pz=box.z0+(j+.5)*width-z;
     const across=Math.abs(px*dz-pz*dx),along=Math.abs(px*dx+pz*dz);
     const amount=k*clamp((.155-across)*11)*clamp((.16-along)*9);
     const id=j*W+i;
     if(amount>carried[id]){carried[id]=amount;active.add(id);}
    }
  }
  function touch(wheel,p,dt){
   const c=cells[locate(p.x,p.z)];
   if(!c||!Number.isFinite(dt)||dt<=0||dt>.12||!Number.isFinite(p.y)||
      Math.abs(p.y-plan.surface(p.x,p.z))>.055||tissue(p.x,p.z)||!(wheel.suspensionForce>0)){
    surfaces.delete(wheel);return;
   }
   const prev=surfaces.get(wheel);
   if(!prev){surfaces.set(wheel,{x:p.x,z:p.z,t:time,next:.025});return;}
   const vx=p.x-prev.x,vz=p.z-prev.z,dist=Math.hypot(vx,vz),gap=time-prev.t;
   prev.x=p.x;prev.z=p.z;prev.t=time;
   const speed=dist/dt;
   if(speed>73||gap>.125){prev.next=.025;return;}
   if(dist<.0001)return;
   const dx=vx/dist,dz=vz/dist;
   // March in physical order at a fixed spatial pitch. Splitting a long
   // segment at a new video frame must not create another wet patch.
   const spacing=.05;
   let advance=prev.next;
   for(;advance<=dist+1e-10;advance+=spacing){
    const x=p.x+(advance-dist)*dx,z=p.z+(advance-dist)*dz;
    const cell=cells[locate(x,z)];if(!cell||tissue(x,z))continue;
    const h=cell.litres/(1000*cell.area);
    const mobile=Math.max(0,h-.00012);
    if(!mobile)continue;
    const id=pixel(x,z),load=clamp(wheel.suspensionForce/2800);
    const swept=Math.min(mobile,.006)*1000*.208*spacing*load;
    if(!(swept>0))continue;
    const fresh=1-.72*(carried[id]||0);
    const shoulder=(sign)=>{
     const u=x+sign*dz*.21,v=z-sign*dx*.21;
     if(tissue(u,v))return;
     const other=cells[locate(u,v)];
     if(!other||other===cell)return;
     // Split each impulse symmetrically. A shoulder in the same cell
     // only changes the sub-cell footprint, not the water balance.
     const q=Math.min(.5*swept*fresh,Math.max(0,cell.litres-.12*cell.area));
     cell.litres-=q;other.litres+=q;litres+=q;
    };
    shoulder(-1);shoulder(1);
    stamp(x,z,dx,dz,load*clamp(mobile/.00062));
    if((contacts&1)===0)sprayAt(x,z,dz,-dx,speed,h);
    contacts++;
   }
   prev.next=advance-dist;
  }
  function tick(dt,rain,elapsed){
   if(!Number.isFinite(dt)||dt<=0)return;
   time+=dt;
   const fading=active.size;
   const decay=Math.exp(-dt*(.56+2*rain));
   for(const id of active){
    carried[id]*=decay;
    if(carried[id]<.002){carried[id]=0;active.delete(id);}
    pixels[id*4+1]=Math.round(255*carried[id]);
   }
   if(elapsed!==lastUpdate){
    // Cells are much larger than a tread. Refresh their projection
    // at the solver rate, without a CPU readback or a new render pass.
    for(let i=0;i<index.length;i++){
     const c=cells[index[i]];if(!c)continue;
     pixels[4*i]=Math.round(255*Math.sqrt(clamp(c.litres/(12*c.area))));
     pixels[4*i+2]=255;pixels[4*i+3]=c.exposed?255:0;
    }
    lastUpdate=elapsed;wetMap.needsUpdate=true;steps++;
   }else if(fading)wetMap.needsUpdate=true;
   let total=0;
   for(const p of beads){
    const t=p.age+=dt;if(t>=.55||t*4.905>=p.dy)continue;
    const x=p.x+t*p.dx,z=p.z+t*p.dz,y=p.y+t*(p.dy-4.905*t);
    if(locate(x,z)<0||y<plan.surface(x,z))continue;
    vertices.setXYZ(total++,x,y,z);
    const t2=Math.max(0,t-.012);
    vertices.setXYZ(total++,p.x+t2*p.dx,p.y+t2*(p.dy-4.905*t2),p.z+t2*p.dz);
   }
   spray.visible=total>0;sprayData.setDrawRange(0,total);if(total)vertices.needsUpdate=true;
  }
  function shade(shader){
   const needle='if(vWP.y<.27 && pud>.001)';
   if(!shader.fragmentShader.includes(needle))return;
   shader.uniforms.verveFilm={value:wetMap};
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
    '#include <common>\\nuniform sampler2D verveFilm;').replace(needle,`
     vec2 filmAt=(vWP.xz-vec2(248.,328.))/vec2(16.,48.);
     if(all(greaterThanEqual(filmAt,vec2(0.)))&&all(lessThanEqual(filmAt,vec2(1.)))){
      vec4 state=texture2D(verveFilm,filmAt);
      float depthMM=12.*state.r*state.r;
      float standing=smoothstep(.32,1.82,depthMM);
      float seal=state.b*facingUp;
      float traced=1.-.78*state.g;
      // Retain the city's fine aggregate only in the unfilled hollows.
      float micro=.17*pud*state.a;
      pud=mix(pud,max(micro,standing*(.84+.16*grain))*traced,seal);
      damp=mix(damp,max(damp*state.a,clamp(depthMM*2.,0.,1.)),seal);
     }
     `+needle);
  }
  function report(){return {movedL:litres,contacts,marks:active.size,drops,airborne:sprayData.drawRange.count/2,steps};}
  sprayData.setDrawRange(0,0);
  return {tick,touch,shade,report};
 }
 return {create};
})();
