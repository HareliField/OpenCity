/* Ten fingers. The woven cardigan, both wrist targets and ten individual
 * pivoting samples follow the same local clock at the Verve colour station. */
globalThis.SukiMossman = (() => {
  const id = 'AH-R0101';
  const base = 'assets/residents/coastal-cast/'+id+'/';
  let live;

  function start(actor,scene,packet) {
    const find = n=>scene.getObjectByName(n);
    const face = find('Suki');
    const head = find('Head'), knot = find('Knot');
    const coat = find('Cardigan');
    const pivot = actor.fan = find('Fan');
    const origin = pivot.position.clone();
    actor.swatches = Array.from({length:10},(_,i)=>find('Swatch'+String(i+1).padStart(2,'0')));
    const {fps,order,frames,tag,units,shades} = coat.userData;
    // A planted diagonal stance presents the lacquer to the aisle while
    // preserving both palm targets, the cabinet origin and the shoe plane.
    find('Root').rotation.y = coat.userData.aisleYaw;
    actor.shades = shades;
    const joints = order.map(find);
    const points = coat.geometry.getAttribute('position');
    const initial = points.array.slice();
    const n = initial.length;
    if (packet.byteLength!==4+2*n*frames.length || new DataView(packet).getUint32(0,true)!==tag) {
      throw new Error('Suki needs the matching knit track');
    }
    const delta = new Int16Array(packet,4);
    points.setUsage(THREE.DynamicDrawUsage);
    coat.geometry.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
    scene.traverse(m=>{
      if (!m.isMesh) return;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
    });
    let elapsed=0, clock=0, attention=0, gaze=0, eyes=0, arrival=6, hold=0;
    let greeted=false, waiting=false;
    const ease=(a,b,x)=>{
      const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
      return t*t*(3-2*t);
    };
    function tick(dt,{near=false,yaw=0,wind=0}={}) {
      dt = Number.isFinite(dt) ? Math.max(0,Math.min(.12,dt)) : 0;
      elapsed+=dt;
      arrival+=dt;
      if (near && !greeted && arrival>2) {
        arrival=0;
        waiting=true;
      }
      if (!near) {
        waiting=false;
        hold=0;
      }
      greeted=!!near;
      if (waiting && clock/fps>3.82 && clock/fps<4.24) {
        hold=1.41;
        waiting=false;
      }
      hold=Math.max(0,hold-dt);
      // Slow the offer as the customer looks. The wrist, shoulders and
      // fingers continue to settle through the recorded movement.
      const pace = 1-.49*ease(.02,.54,hold);
      clock=(clock+dt*fps*pace)%frames.length;
      const a=Math.floor(clock),b=(a+1)%frames.length,alpha=clock-a;
      const phase = actor.phase = clock/fps;
      const read = j=>frames[a][j]+alpha*(frames[b][j]-frames[a][j]);
      pivot.position.set(origin.x+read(0),origin.y+read(1),origin.z+read(2));
      for (let i=0;i<joints.length;i++){
        const j=i*3+3;
        joints[i].rotation.set(read(j),read(j+1),read(j+2));
      }
      const target = Math.max(-.92, Math.min(.65,Number.isFinite(yaw)?yaw:0));
      const interest = near ? Math.max(1-ease(.67,1.53,arrival),ease(.01,.46,hold)) : 0;
      attention+=(interest-attention)*(1-Math.exp(-6.7*dt));
      gaze+=(target-gaze)*(1-Math.exp(-5.2*dt));
      eyes+=(target-eyes)*(1-Math.exp(-31*dt));
      const turn = ease(2.92,3.88,phase)*(1-ease(4.31,5.55,phase));
      const readFan = ease(.28,1.47,phase)*(1-ease(2.65,3.29,phase));
      head.rotation.y+=(gaze+.17*turn-head.rotation.y)*attention;
      head.rotation.x+=(.021-head.rotation.x)*attention+.06*ease(.25,.44,arrival)*(1-ease(.44,.76,arrival));
      const blink=1-ease(.014,.098,Math.min(Math.abs(arrival-.085),Math.abs(elapsed%3.89-2.79)));
      const shape=face.morphTargetInfluences;
      shape[0]=blink;
      shape[1]=attention*.88+.09*turn;
      shape[2]=readFan*(1-attention)*(1-blink);
      shape[3]=(1-blink)*Math.min(1,Math.max(-1,(eyes-gaze)*1.42+.18*eyes-.34*readFan-.29*turn));
      actor.activity = hold?'offer':attention>.48?'welcome': phase>=1.92&&phase<=2.6?'turquoise':
        phase>=3.4&&phase<=4.58?'offer':phase>.41&&phase<1.92?'spread':'compare';
      knot.rotation.z+=Math.min(3,Math.max(-3,Number.isFinite(wind)?wind:0))*.003*Math.cos(4*elapsed);
      for(let i=0;i<n;i++){
        const p=delta[n*a+i],q=delta[n*b+i];
        points.array[i]=initial[i]+(p+alpha*(q-p))/units;
      }
      points.needsUpdate=true;
      coat.geometry.computeVertexNormals();
    }
    tick(0);
    return tick;
  }

  function acquire() {
    if (live) return null;
    const root=new THREE.Group();
    root.name='Suki Mossman';
    root.userData.residentId=id;
    const abort=new AbortController();
    let packageOwner,animate;
    const actor=live={
      root,activity:'loading',phase:0,swatches:[],fan:null,
      update(dt,cue){ animate?.(dt,cue); },
      release(){
        if (live!==actor) return;
        live=null;
        abort.abort();
        root.parent?.remove(root);
        root.clear();
        packageOwner?.dispose();
        actor.swatches=[];
        actor.fan=packageOwner=animate=null;
        actor.activity='released';
      }
    };
    const model = ResidentAssets.load(base+'suki.glb').then(asset=>{
      if (live===actor) packageOwner=asset;
      else asset.dispose();
    });
    const cache = fetch(base+'jacket.bin',{signal:abort.signal}).then(response=>{
      if(!response.ok) throw new Error('Cardigan load failed ('+response.status+')');
      return response.arrayBuffer();
    });
    actor.ready=Promise.all([model,cache]).then(([,bytes])=>{
      if (live!==actor) return null;
      animate=start(actor,packageOwner.scene,bytes);
      root.add(packageOwner.scene);
      return actor;
    }).catch(error=>{
      if (live!==actor) return null;
      actor.release();
      throw error;
    });
    return actor;
  }
  return {id,acquire};
})();
