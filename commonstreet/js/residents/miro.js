/* One body for Miro's market shift. The caller owns the resident and the shift.
 * The inspection take and the Field Jacket bake share a clock in actor space.
 * Head and eyelid reactions continue while the hands pause to listen. */
globalThis.MiroQuade = (() => {
  const id = 'AH-R0046';
  const path = 'assets/residents/coastal-cast/' + id + '/';
  let owner = null;

  function performanceFor(model, buffer, lease) {
    const head = model.getObjectByName('Head');
    const neck = model.getObjectByName('Neck');
    const arm = model.getObjectByName('ArmR');
    const restNeck = neck.position.clone();
    const skin = model.getObjectByName('Miro');
    const coat = model.getObjectByName('Denim');
    const token = model.getObjectByName('Zip');
    const {fps, frames, joints, anchor, revision} = coat.userData;
    const samples = new DataView(buffer);
    const xyz = coat.geometry.getAttribute('position');
    const size = xyz.array.length;
    if (samples.getUint32(0, true) !== revision ||
        buffer.byteLength !== 4 + 2 * frames.length * size) {
      throw new Error('Miro’s stock check needs the matching jacket bake');
    }
    const cloth = new Int16Array(buffer, 4);
    const bones = joints.map(name => model.getObjectByName(name));
    const position = xyz.array, rest = position.slice();
    xyz.setUsage(THREE.DynamicDrawUsage);
    coat.geometry.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
    model.traverse(o => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.castShadow = o.receiveShadow = true;
      }
    });
    const clamp = (x, hi) => Math.max(-hi, Math.min(x, hi));
    const ease = (a, b, x) => {
      const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
      return u*u*(3-2*u);
    };
    let elapsed = 0, frame = 0, speed = 1;
    let engaged = false, look = 0, hello = 8, focus = 0;
    function update(dt, {near = false, yaw = 0, wind = 0} = {}) {
      dt = Number.isFinite(dt) ? Math.min(.12, Math.max(0, dt)) : 0;
      elapsed += dt;
      if (near && !engaged && hello > 3.2) hello = 0;
      hello += dt;
      engaged = !!near;
      const attention = engaged ? 1-ease(1.65, 3.4, hello) : 0;
      focus += (attention-focus) * (1-Math.exp(-6*dt));
      look += (clamp(Number.isFinite(yaw) ? yaw : 0, 1.04)-look) * (1-Math.exp(-8*dt));
      speed += (1-.87*focus-speed) * (1-Math.exp(-4*dt));
      frame = (frame + dt*speed*fps) % frames.length;
      lease.activity = focus > .28 ? 'acknowledge' :
        frame > .55*fps && frame < 4.63*fps ? 'count' : 'idle';
      const a = Math.floor(frame), b = (a+1)%frames.length, t = frame-a;
      const mix = (x, y) => x+(y-x)*t;
      for (let i = 0; i < bones.length; i++) {
        const u = frames[a], v = frames[b], j = 3*i;
        bones[i].rotation.set(mix(u[j],v[j]), mix(u[j+1],v[j+1]), mix(u[j+2],v[j+2]));
      }
      const lift = ease(-.34, -1.12, arm.rotation.x);
      neck.position.copy(restNeck);
      neck.position.x += .010*lift;
      neck.position.y += .017*lift;
      neck.position.z += .012*lift;
      head.rotation.x -= .074*lift;
      const nod = ease(.25, .47, hello) * (1-ease(.47, .86, hello));
      head.rotation.y += (look-head.rotation.y)*focus + .093*Math.sin(elapsed*1.16)*(1-focus);
      head.rotation.x += (.045-head.rotation.x)*focus + .139*nod + .014*Math.cos(elapsed*1.7);
      const blink = Math.min(Math.abs((elapsed+1.1)%3.85-1.94), Math.abs(hello-.17));
      skin.morphTargetInfluences[0] = 1-ease(.014, .098, blink);
      skin.morphTargetInfluences[1] = focus*(.62+.38*nod);

      for (let i = 0; i < size; i++) {
        position[i] = rest[i] + mix(cloth[a*size+i], cloth[b*size+i]) / 80000;
      }
      xyz.needsUpdate = true;
      coat.geometry.computeVertexNormals();
      // The token and its cord ride the zip stop, including during a pause.
      token.position.fromArray(position, 3*anchor);
      const draft = clamp(Number.isFinite(wind) ? wind : 0, 6);
      token.rotation.z = .052*Math.sin(elapsed*4.3)+.018*draft*Math.sin(elapsed*3.2);
      token.rotation.x = -.065-.05*Math.sin(elapsed*3.9);
    }
    update(0);
    return update;
  }

  function acquire() {
    if (owner) return null;
    const root = new THREE.Group();
    root.name = 'Miro Quade';
    root.userData.residentId = id;
    const abort = new AbortController();
    let loaded = null, advance = null;
    function release() {
      if (owner !== lease) return;
      owner = null;
      lease.activity = 'released';
      abort.abort();
      root.parent?.remove(root);
      root.clear();
      loaded?.dispose();
      loaded = advance = null;
    }
    const lease = {root, release, activity: 'loading', update(dt, cue) { advance?.(dt, cue); }};
    owner = lease;
    const body = ResidentAssets.load(path+'miro.glb').then(asset => {
      if (owner === lease) loaded = asset;
      else asset.dispose();
    });
    const fabric = fetch(path+'jacket.bin', {signal:abort.signal}).then(response => {
      if (!response.ok) throw new Error('Miro jacket load failed ('+response.status+')');
      return response.arrayBuffer();
    });
    lease.ready = Promise.all([body, fabric]).then(([,buffer]) => {
      if (owner !== lease) return null;
      advance = performanceFor(loaded.scene, buffer, lease);
      root.add(loaded.scene);
      return lease;
    }).catch(error => {
      if (owner !== lease) return null;
      release();
      throw error;
    });
    return lease;
  }

  return {id, acquire};
})();
