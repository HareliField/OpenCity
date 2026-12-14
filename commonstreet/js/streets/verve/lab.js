/* Included only in the Verve preview Workshop. All dimensions are metres.
 * The selected station's centre is the origin. Keep the survey axes, crossfall
 * and every mechanical connection. No city, road supports or physics world. */
globalThis.VerveLab=(()=>{
 const plan=VerveWorksPlan,cover=plan.cover,inlet=plan.drains.find(d=>d.id==='east-inlet');
 const fixtures=new WeakMap();
 const common={
  category:'Verve inspection lab',studio:true,span:1.55,lamps:[],
  relight({key,fill,rim},sky){
   const low=sky==='sunset',cloud=sky==='cloud';
   key.position.set(-3,low?1.4:4,-2.1);
   key.shadow.normalBias=.00035;key.shadow.bias=-.000025;
   key.shadow.camera.far=16;key.shadow.camera.updateProjectionMatrix();
   fill.intensity=cloud?1.34:low?.76:1.08;
   rim.intensity=cloud?.28:.5;
  },
  // Orbit the measured target. The survey position and lens are exact at
  // 16:9. On narrow screens widen the lens to keep the part in frame.
  cameraAt(root,index,camera,yaw,pitch,zoom){
   const [,eye,aim,fov]=this.views[index];
   const target=new THREE.Vector3().fromArray(aim);
   const orbit=new THREE.Spherical().setFromVector3(camera.position.fromArray(eye).sub(target));
   orbit.theta+=yaw;orbit.phi=THREE.MathUtils.clamp(orbit.phi-pitch,.002,Math.PI-.002);
   camera.position.setFromSpherical(orbit).add(target);
   camera.fov=THREE.MathUtils.clamp(2*Math.atan(Math.tan(fov*Math.PI/360)*zoom/Math.min(1,camera.aspect))*180/Math.PI,10,103);
   camera.near=.008;camera.far=30;camera.lookAt(target);camera.updateProjectionMatrix();
  },
  connect(root,el,refresh){
   const fixture=fixtures.get(root),slider=el('verveLift'),toggle=el('verveToggle');
   const {limit,sample}=fixture;
   el('verveControls').hidden=false;
   el('verveLabel').textContent=sample?'Gap per course':'Vertical travel';
   el('verveWorkLabel').textContent=sample?'Total depth':'Lift work';
   slider.max=String(Math.round(limit*1000));
   const mount=el('verveStage'),cycle=el('verveCycle');
   mount.hidden=!!sample;
   let height=0,target=0,staged=false,elapsed=null;
   function set(value,phase){
    const reading=fixture.set(value,staged);
    const running=elapsed!==null;
    mount.disabled=running||reading.lift>0||target!==0;
    mount.textContent=staged?'Remove hoist':'Fit hoist';
    cycle.disabled=mount.disabled;
    toggle.disabled=slider.disabled=running;
    height=reading.lift;
    slider.value=String(Math.round(height*1000));
    el('verveTravel').textContent=slider.value+' mm';
    el('verveMass').textContent=reading.kg.toFixed(1)+' kg';
    el('verveWork').textContent=sample?Math.round(reading.depth*1000)+' mm':reading.workJ.toFixed(1)+' J';
    el('verveState').textContent=sample?(height?'Separated':'Bonded'):
     phase|| (reading.seated?(staged?'Attached':'Seated'):height===limit?'Raised':target===height?'Held':target>height?'Lifting':'Lowering');
    toggle.textContent=target>0?(sample?'Reassemble':'Lower'):(sample?'Separate':'Lift');
    refresh();
   }
   slider.oninput=()=>set(target=Number(slider.value)/1000);
   toggle.onclick=()=>{target=target>0?0:limit;set(height);};
   mount.onclick=()=>{
    if(!mount.disabled&&!sample){staged=!staged;set(0);}
   };
   cycle.onclick=()=>{
    if(cycle.disabled)return;
    staged=!sample;elapsed=0;set(0);
   };
   el('verveReset').onclick=()=>{elapsed=null;staged=false;set(target=0);};
   set(0);
   return dt=>{
    if(elapsed!==null){
     const frame=VerveIronwork.cycleAt(elapsed+=dt,limit);
     if(frame.done)elapsed=null;
     set(frame.lift,frame.phase);return;
    }
    if(height===target)return;
    const step=limit*dt/2.4;
    set(height<target?Math.min(target,height+step):Math.max(target,height-step));
   };
  },
  // Save four controlled views without disturbing the operator's setting.
  beginProof(root){
   const f=fixtures.get(root),saved=root.userData.reading;
   return {show:i=>f.set(i===2?f.limit:0),restore:()=>f.set(saved.lift,saved.rigged)};
  }
 };

 // Cut just the near wall of the concrete enclosure. The plane clears both
 // pipe sockets and the basket. The movable casting and seat remain intact.
 function section(site,d){
  const round=d===cover,wall=site.getObjectByName(round?'Sanitary riser':'Catch basin');
  const x=round?-.27:.17,h=round?d.chamber:d.sump;
  const plane=new THREE.Plane(new THREE.Vector3(round?1:-1,0,0),Math.abs(x));
  const material=wall.material.clone();
  wall.material=material;
  const full=plane.constant;
  material.clippingPlanes=[plane];
  // Find the cut extents on the actual top triangles. Using analytic
  // circle chords would leave slivers on the polygonal shaft.
  const g=wall.geometry,p=g.attributes.position,zs=[];
  let floor=Infinity;
  for(let i=0;i<g.index.count;i++){
   const a=g.index.getX(i),b=g.index.getX(i%3===2?i-2:i+1);
   if(p.getY(a)>h.bottom+.001)floor=Math.min(floor,p.getY(a));
   if(Math.abs(p.getY(a)-h.top)>1e-6||Math.abs(p.getY(b)-h.top)>1e-6)continue;
   const u=(x-p.getX(a))/(p.getX(b)-p.getX(a));
   if(u>=0&&u<=1)zs.push(Math.abs(p.getZ(a)+u*(p.getZ(b)-p.getZ(a))));
  }
  const outer=Math.max(...zs),inner=Math.min(...zs);
  const pos=[],uv=[];
  function face(a,b,y,Y){
   for(const [v,z] of [[y,a],[Y,a],[Y,b],[y,a],[Y,b],[y,b]]){
    pos.push(x,v,z);uv.push(z,v);
   }
  }
  face(-outer,outer,h.bottom,floor);
  face(-outer,-inner,floor,h.top);face(inner,outer,floor,h.top);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const cap=new THREE.Mesh(geo,VerveSection.materials().concrete);
  cap.name='Concrete section';cap.receiveShadow=true;site.add(cap);
  // Use a single shader variant. Moving the plane past the outer wall
  // restores the uncut mesh without changing materials or recompiling.
  return cut=>{plane.constant=cut?full:1;cap.visible=cut;};
 }

 // Keep the aggregate scale continuous across narrow courses and cut ends.
 function metricUV(g,dx=0,dz=0){
  const {position,uv,normal}=g.attributes;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i)+dx,z=position.getZ(i)+dz;
   uv.setXY(i,normal.getX(i)?z:x,normal.getY(i)?z:position.getY(i));
  }
 }

 // Small neutral block around the actual inlet. The feet of the inspection
 // hoist extend beyond the basin, so continue the level gutter under them.
 function surround(site,d){
  const {frame:f,sump:h}=d,a=f.width/2,c=f.length/2,w=h.width/2,l=h.length/2+.07;
  const concrete=VerveSection.materials().concrete;
  for(const s of [-1,1]){
   for(const [x,z,width,length] of [[s*(w+a)/2,0,w-a,2*c],[0,s*(l+c)/2,2*w,l-c]]){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,-h.top,length),concrete);
    metricUV(mesh.geometry,x,z);
    mesh.name='Gutter sample';mesh.position.set(x,h.top/2,z);
    mesh.receiveShadow=true;site.add(mesh);
   }
  }
 }
 function fitting(d){
  const round=d===cover,h=round?d.chamber:d.sump;
  const {x,y,z,maxLift}=VerveIronwork.inspect(d.id);
  // Match utility-cover and rain-grate in survey.js, including their aim
  // offsets. These cameras inspect the sample, without its neighbourhood.
  const local=([u,v,w])=>[u-x,v-y,w-z];
  const survey=round?['Survey',local([251.86,1.42,354.95]),local([253.09,.092,356]),45]:
   ['Survey',local([262.94,.82,339.3]),local([263.71,.027,340.63]),48];
  const outlet=h.bottom-y+(round?.37:.40);
  return {...common,
   title:round?'Verve sewer cover':'Verve storm grate',
   note:'Use Hoist, then Fit hoist and Full cycle. Cutaway exposes the '+(round?'riser and steps.':'basket and basin.')+' Mass and lift work are estimates for the casting.',
   size:round?[2*h.outerRadius,y-h.bottom,2*h.outerRadius]:[h.width,y-h.bottom,h.length],
   liveGeometry:true,sectionPlanes:true,
   views:[
    round?['Face',[-1.06,1.08,-.29],[0,-.045,0],45]:['Face',[-.95,.93,-.50],[0,-.053,0],44],
    round?['Detail',[-.396,.254,.099],[0,-.004,.084],40]:['Detail',[-.32,.28,-.40],[0,-.016,-.22],38],
    ['Hoist',[-2.28,1.36,-.86],[0,.55,0],49],
    round?['Cutaway',[-2.16,.02,-.52],[0,-.51,0],41]:['Cutaway',[1.92,.095,-.54],[0,-.37,0],41],
    round?['Outlet',[-1.62,outlet+.32,-.68],[0,outlet,0],42]:
     ['Outlet',[1.44,outlet+.20,-.45],[-.08,outlet,0],42],
    survey
   ],
   proof:[0,1,2,3],
   station(root,i){fixtures.get(root).cut(i===3||i===4);},
   build(){
    const root=VerveIronwork.build('markings');
    const site=root.getObjectByName(d.id);
    for(const other of [...root.children])if(other!==site)root.remove(other);
    root.position.set(-x,-y,-z);
    root.name=d.id+' inspection';
    // Clone only the local finishes whose highlights need softening. Keep
    // the casting's oxide, vertex colours, relief and shared grain maps.
    for(const m of site.children){
     if(!['steel','iron'].includes(m.userData.material))continue;
     m.material=m.material.clone();
     m.material.roughness=Math.max(.74,m.material.roughness);
     m.material.metalness=Math.min(.28,m.material.metalness);
     m.castShadow=true;
    }
    if(!round)surround(site,d);
    const cut=section(site,d);
    const set=(lift,staged=false)=>{
     const state=VerveIronwork.service(root,d.id,lift,true,{staged});
     root.userData.reading=state;
     return state;
    };
    fixtures.set(root,{limit:maxLift,cut,set});
    cut(false);root.updateMatrixWorld(true);set(0);
    return root;
   }
  };
 }

 // A square metre in a single plane of the southbound lane. Sample all
 // four corners from the installed column, keeping grade through each lift.
 const sampleX=254.5,sampleZ=352;
 const depth=plan.layers.reduce((n,row)=>n+row.thickness,0);
 const paving={...common,title:'Verve paving section',size:[1,depth,1],
  note:'One square metre from the southbound lane. Separate the compacted fill, gravel, stone, binder and wearing course. Mass excludes the gaps.',
  views:[
   ['Section',[-1.14,.68,-1.94],[0,-.35,0],39],
   ['Aggregate',[-.32,.17,-.91],[0,-.066,-.48],35],
   ['Layers',[-1.12,.68,-2.18],[0,-.18,0],43],
   ['Profile',[0,-.25,-2.1],[0,-.27,0],39]
  ],proof:[0,1,2,3],
  build(){
   const root=new THREE.Group(),mats=VerveSection.materials();
   const y=plan.surface(sampleX,sampleZ);
   root.name='Southbound pavement sample';
   let kg=0;
   for(const row of plan.layers){
    const g=new THREE.BoxGeometry(1,1,1),{position}=g.attributes;
    for(let i=0;i<position.count;i++){
     const x=position.getX(i),z=position.getZ(i);
     const column=plan.column(sampleX+x,sampleZ+z).find(c=>c.id===row.id);
     const v=(position.getY(i)>0?column.top:column.bottom)-y;
     position.setY(i,v);
    }
    metricUV(g);
    g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,mats[row.material==='asphalt'?'course':row.material]);
    mesh.name=row.id;mesh.userData.kg=row.kgM2;kg+=row.kgM2;
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
   }
   const limit=.10;
   function set(lift){
    lift=Math.max(0,Math.min(limit,lift));
    root.children.forEach((m,i)=>m.position.y=i*lift);
    return root.userData.reading={kg,lift,depth:depth+lift*(root.children.length-1)};
   }
   fixtures.set(root,{limit,sample:true,set});set(0);
   return root;
  }
 };
 const spade={
  category:common.category,title:'Verve garden spade',studio:true,span:1.3,lamps:[],
  note:'The same spade used at the west service cut. Inspect the blade, ash shaft, socket and ribbed D grip.',
  size:[.186,1.115,.085],relight:common.relight,cameraAt:common.cameraAt,
  build:()=>VerveDigMotion.tool(),proof:[0,1,2,3],
  views:[['Face',[.30,.59,1.56],[0,.56,0],42],
   ['Profile',[1.50,.62,.32],[0,.56,0],43],
   ['Blade',[-.25,.29,.47],[0,.166,0],41],
   ['Handle',[.16,1.065,.38],[0,1.035,0],36]]
 };
 return {layouts:{'verve-cover':fitting(cover),'verve-grate':fitting(inlet),'verve-paving':paving,
  ...globalThis.VerveDigMotion&&{'verve-spade':spade}}};
})();
