/* At the Coastal Vinyl counter. The album, wrists and coat share the same
 * sampled clock. Looking toward a shopper does not unpin either hand. */
globalThis.IvyKnight = (() => {
  const id = 'AH-R0384';
  const home = 'assets/residents/coastal-cast/'+id+'/';
  let current;

  // The cotton neckline is on the chest joint, inside the baked nylon.
  // Turn the last two courses in towards the neck and taper the raised
  // back over each shoulder. Keep the original fit below the binding.
  function fitBinding(tee) {
    const {position:p,uv}=tee.geometry.attributes;
    for(let i=0;i<p.count;i++){
      const course=Math.round(uv.getY(i)/.06);
      if(p.getY(i)<1.39 || course<25 || course>26)continue;
      const u=uv.getX(i)*2*Math.PI;
      const turn=course===26?.006:.0017;
      const rise=.007*Math.max(0,-Math.cos(u))**2-.004*Math.sin(u)**2;
      p.setXYZ(i,p.getX(i)-turn*Math.sin(u),p.getY(i)+rise*(course===26?1:.46),
        p.getZ(i)-turn*Math.cos(u));
    }
    tee.geometry.computeVertexNormals();
  }

  // Thumb and index keep the edge pinched. Transfer the load to the wood
  // before uncurling the remaining fingers, then grip again before lift.
  function presentation(object,ease) {
    fitBinding(object('RoseTee'));
    // The scan has opposing normals at a compressed UV seam around the
    // nape. Blend to the local neck radius inside that patch only.
    const {position:p,normal:n}=object('Ivy').geometry.attributes;
    const radial=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let j=0;j<p.count;j++){
      if(p.getY(j)>1.47||p.getZ(j)>-.03)continue;
      radial.set(p.getX(j),0,p.getZ(j)+.045);
      const weight=ease(1.47,1.465,p.getY(j))*ease(-.03,-.042,p.getZ(j))*ease(.055,.05,radial.length());
      if(!weight)continue;
      normal.fromBufferAttribute(n,j).lerp(radial.normalize(),weight).normalize();
      n.setXYZ(j,normal.x,normal.y,normal.z);
    }
    const hands=['R','L'].map((s,i)=>({
      sign:i?1:-1,thumb:object('Thumb'+s+'1'),ring:object('Ring'+s+'2'),
      little:object('Little'+s+'2'),middle:object('Middle'+s+'2')
    }));
    return t=>{
      for(const {sign,thumb,ring,little,middle} of hands){
        const time=(t>4?t-6:t)+.041*sign;
        const open=ease(-.92,-.56,time)*(1-ease(.08,.44,time));
        const trail=ease(-.83,-.38,time)*(1-ease(.14,.49,time));
        thumb.rotation.y=sign*(.042-.005*open);
        middle.rotation.y=sign*.018*open;
        ring.rotation.y=sign*.038*open;
        little.rotation.y=sign*.157*trail;
        little.rotation.z=sign*.064*trail;
      }
    };
  }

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
    let glance=Infinity, glanceLimit=0,lookDown=0;
    const ease = (a,b,t) => {
      const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    lease.album = object('LandingLight');
    lease.record = record;
    const present=typeof location!=='undefined' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
      && new URLSearchParams(location.search).get('vinyl')==='review' ? presentation(object,ease) : null;

    function update(dt,{near=false,yaw=0,wind=0}={}) {
      dt = Number.isFinite(dt) ? Math.max(0,Math.min(.12,dt)) : 0;
      elapsed += dt;
      attention += dt;
      if (near && !visitor && attention>2.5) {
        requested = true;
        glance=0;
        glanceLimit=.62+.16*Math.abs(Number.isFinite(yaw)?Math.sin(yaw):0);
        attention = 0;
      }
      if (!near) {requested=false;glance=Infinity;}
      visitor = !!near;
      const follow = 1-Math.exp(-5.3*dt);
      const limit=present ? .56 : .70;
      const targetYaw = Math.max(-limit,Math.min(limit,Number.isFinite(yaw) ? yaw : 0));
      eyes += (targetYaw-eyes)*(1-Math.exp(-28*dt));
      // The guest leaving removes the look weight. Keep the last bearing
      // during that fade so the two filters do not double the return speed.
      if(!present||near)gaze += follow*(targetYaw-gaze);
      // Only pause after the bottom edge is supported by the wood.
      const waiting = present ? at/hz>5.65 || at/hz<.08 : at/hz>5.15 || at/hz<.36;
      if (waiting && requested) {
        // A visitor who arrived halfway through the read gets a brief
        // second look as the sleeve settles on the counter.
        if(present&&attention>1.75){glance=0;glanceLimit=.43;}
        stopped = 1.75;
        requested = false;
      }
      stopped = Math.max(0,stopped-dt);
      if (!near) stopped = 0;
      const focus = present ? 1-ease(glanceLimit,glanceLimit+.39,glance) :
        near ? Math.max(1-ease(1.15,2.3,attention),ease(.03,.47,stopped)) : 0;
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
      present?.(at/hz);
      const nod = present?0:ease(.21,.48,attention)*(1-ease(.48,.85,attention));
      head.rotation.y += (gaze-head.rotation.y)*interest + .026*Math.sin(2.43*elapsed)*(1-interest);
      head.rotation.x += (.024-head.rotation.x)*interest + .081*nod;
      waves.rotation.z += .004*Math.sin(elapsed*4.3)*Math.max(-4,Math.min(4,Number.isFinite(wind)?wind:0));
      // The eyes leave the guest before the chin. Keep the sleeve at
      // rest while the clerk checks its face, independent of visitor yaw.
      const release=present&&near?ease(glanceLimit-.11,glanceLimit+.11,glance)*ease(.15,.59,stopped):0;
      lookDown+=(release-lookDown)*-Math.expm1(-10*dt);
      const settle=present?Math.min(1,lookDown+.22*(1-interest)*ease(.18,.44,stopped)):0;
      if(present){
        head.rotation.x+=.167*settle+.008*Math.sin(1.93*elapsed)*(1-interest);
        head.rotation.y=THREE.MathUtils.clamp(head.rotation.y,-.61,.61);
      }
      const shiftBlink=present?Math.abs(glance-glanceLimit-.04):Infinity;
      const blink = 1-ease(.014,.104,Math.min(shiftBlink,present?Infinity:Math.abs(attention-.09),
        Math.abs(elapsed%3.72-2.91)));
      glance+=dt;
      const read = ease(.31,1.23,at/hz)*(1-ease(4.17,4.91,at/hz))*(1-interest);
      const scan = .62*ease(1.74,1.89,at/hz)-.29-.55*ease(2.48,2.63,at/hz);
      const saccade = ((eyes-gaze)*1.8 + .16*eyes)*(present?Math.max(focus,interest):1) +
        read*scan - .14*lookDown;
      face.morphTargetInfluences[0] = blink;
      face.morphTargetInfluences[1] = interest*(.86+.14*nod);
      face.morphTargetInfluences[2] = Math.max(read,.66*lookDown)*(1-blink);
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
