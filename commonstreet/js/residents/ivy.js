/* At the Coastal Vinyl counter. The album, wrists and coat share the same
 * sampled clock. Looking toward a shopper does not unpin either hand. */
globalThis.IvyKnight = (() => {
  const id = 'AH-R0384';
  const home = 'assets/residents/coastal-cast/'+id+'/';
  let current;

  function show(lease,model,packet) {
    const object = name => model.getObjectByName(name);
    const coat = object('Windbreaker'),record = object('Record');
    const head = object('Head'),waves = object('Waves'),face = object('Ivy');
    const centre = record.position.clone();
    const {track,bones,hz,revision,units} = coat.userData;
    const refs = bones.map(object);
    const coord = coat.geometry.getAttribute('position');
    const rest = coord.array.slice();
    const deltas = new Int16Array(packet,4);
    if (new DataView(packet).getUint32(0,true)!==revision || deltas.length!==track.length*rest.length) {
      throw new Error('The windbreaker needs its matching performance');
    }
    coord.setUsage(THREE.DynamicDrawUsage);
    coat.geometry.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
    model.traverse(node=>{
      if (!node.isMesh) return;
      node.castShadow = node.receiveShadow = true;
      node.frustumCulled = false;
    });
    let at = 0, gaze = 0, interest = 0, elapsed = 0, attention = 10;
    let stopped = 0, visitor = false, requested = false, eyes = 0;
    const ease = (a,b,t) => {
      const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    lease.album = object('LandingLight');
    lease.record = record;

    function update(dt,{near=false,yaw=0,wind=0}={}) {
      dt = Number.isFinite(dt) ? Math.max(0,Math.min(.12,dt)) : 0;
      elapsed += dt;
      attention += dt;
      if (near && !visitor && attention>2.5) {
        requested = true;
        attention = 0;
      }
      if (!near) requested=false;
      visitor = !!near;
      const follow = 1-Math.exp(-5.3*dt);
      const targetYaw = Math.max(-.70,Math.min(.70,Number.isFinite(yaw) ? yaw : 0));
      eyes += (targetYaw-eyes)*(1-Math.exp(-28*dt));
      gaze += follow*(targetYaw-gaze);
      // Only pause after the bottom edge is supported by the wood.
      const waiting = at/hz>5.15 || at/hz<.36;
      if (waiting && requested) {
        stopped = 1.75;
        requested = false;
      }
      stopped = Math.max(0,stopped-dt);
      if (!near) stopped = 0;
      const focus = near ? Math.max(1-ease(1.15,2.3,attention),ease(.03,.47,stopped)) : 0;
      interest += (focus-interest)*follow;
      if (stopped===0) at = (at+dt*hz)%track.length;
      const f = Math.floor(at), k = (f+1)%track.length, a = at-f;
      const mix = (x,y) => x+(y-x)*a;
      const left = track[f], right = track[k];
      const sample = i => mix(left[i],right[i]);
      record.position.copy(centre);
      record.position.x += sample(0);
      record.position.y += sample(1);
      record.position.z += sample(2);
      for (let i=0;i<refs.length;i++) {
        const j = 3*(i+1);
        refs[i].rotation.set(sample(j),sample(j+1),sample(j+2));
      }
      const nod = ease(.21,.48,attention)*(1-ease(.48,.85,attention));
      head.rotation.y += (gaze-head.rotation.y)*interest + .026*Math.sin(2.43*elapsed)*(1-interest);
      head.rotation.x += (.024-head.rotation.x)*interest + .081*nod;
      waves.rotation.z += .004*Math.sin(elapsed*4.3)*Math.max(-4,Math.min(4,Number.isFinite(wind)?wind:0));
      const blink = 1-ease(.014,.104,Math.min(Math.abs(attention-.09),Math.abs(elapsed%3.72-2.91)));
      const read = ease(.31,1.23,at/hz)*(1-ease(4.17,4.91,at/hz))*(1-interest);
      const scan = .62*ease(1.74,1.89,at/hz)-.29-.55*ease(2.48,2.63,at/hz);
      const saccade = (eyes-gaze)*1.8 + .16*eyes + read*scan;
      face.morphTargetInfluences[0] = blink;
      face.morphTargetInfluences[1] = interest*(.86+.14*nod);
      face.morphTargetInfluences[2] = read*(1-blink);
      face.morphTargetInfluences[3] = Math.max(-1,Math.min(1,saccade))*(1-blink);
      const n = rest.length;
      for (let i=0;i<n;i++) coord.array[i]=rest[i]+mix(deltas[n*f+i],deltas[n*k+i])/units;
      coord.needsUpdate = true;
      coat.geometry.computeVertexNormals();
      lease.activity = stopped>0 ? 'offer' : interest>.4 ? 'acknowledge' :
        at/hz<.54 || at/hz>=5.06 ? 'counter' : at/hz<1.88 ? 'lift' : at/hz<3.68 ? 'read' : 'lower';
      lease.phase = at/hz;
    }
    update(0);
    return update;
  }

  function acquire() {
    if (current) return null;
    const root = new THREE.Group();
    root.name = 'Ivy Knight';
    root.userData.residentId = id;
    const stop = new AbortController();
    let asset,advance;
    const lease = {
      root, activity:'loading', phase:0, album:null, record:null,
      update(dt,cue) { advance?.(dt,cue); },
      release() {
        if (current!==lease) return;
        current = null;
        stop.abort();
        root.parent?.remove(root);
        root.clear();
        asset?.dispose();
        asset = advance = lease.album = lease.record = null;
        lease.activity = 'released';
      }
    };
    current = lease;
    const load = async () => {
      const result = await ResidentAssets.load(home+'ivy.glb');
      if (current===lease) asset=result;
      else result.dispose();
    };
    const coat = async () => {
      const response = await fetch(home+'nylon.bin',{signal:stop.signal});
      if (!response.ok) throw new Error('Windbreaker unavailable ('+response.status+')');
      return response.arrayBuffer();
    };
    lease.ready = Promise.all([load(),coat()]).then(([,packet])=>{
      if (current!==lease) return null;
      advance = show(lease,asset.scene,packet);
      root.add(asset.scene);
      return lease;
    }).catch(error=>{
      if (current!==lease) return null;
      lease.release();
      throw error;
    });
    return lease;
  }
  return {id,acquire};
})();
