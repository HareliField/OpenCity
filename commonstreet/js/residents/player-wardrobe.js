/* The isolated fitting room and the live player use the same retargeter and materials. */
globalThis.PlayerWardrobe = (() => {
  const playerURL = 'assets/residents/coastal-player/player.glb';
  const state = new WeakMap();
  const defaults = {shirt:true, jacket:true, pants:true, socks:true, shoes:true};
  const mask = {shirt:1, jacket:2, pants:4, socks:8, shoes:16};

  function load(name, ld) {
    const original = () => ld('models/' + name + '.json');
    if (name !== 'Male_Adult_07') return original();
    return ld(playerURL).catch(error => {
      console.warn('Player wardrobe unavailable', error);
      return original();
    });
  }

  function dress(actor, changes = {}) {
    const v = state.get(actor.model);
    if (!v) return;
    Object.assign(v.flags, changes);
    if (v.flags.jacket && !actor.allowUnsupported) v.flags.shirt=true;
    const active = Object.keys(mask).reduce((n,k) => n | (v.flags[k] ? mask[k] : 0), 0);
    for (const m of v.parts) {
      const {layer, zones} = m.userData;
      if (layer) m.visible = !!v.flags[layer];
      if (zones) {
        const index = [];
        const source = v.indices.get(m);
        for (const [bits, start, count] of zones) {
          if (!(bits & active)) {
            for (let j=start; j<start+count; j++) index.push(source[j]);
          } else if (m===v.bare && (bits&1) && v.flags.shirt && !v.flags.jacket) {
            // The jersey has a wider neck opening. Restore the original
            // upper-chest triangles below that rim, including both sides.
            const p=m.geometry.attributes.position;
            for(let j=start;j<start+count;j+=3){
              const a=source[j],b=source[j+1],c=source[j+2];
              if(p.getY(a)+p.getY(b)+p.getY(c)>3*1.45 &&
                 Math.abs(p.getX(a)+p.getX(b)+p.getX(c))<3*.145)index.push(a,b,c);
            }
          }
        }
        m.geometry.setIndex(index);
      }
    }
  }

  // Lower-cost companion to the offline Fabric Lab solve. Only the bottom
  // rows of the field jacket run live. Solve in pre-skin coordinates so the
  // wrist, knee and gait transformations are still owned by the player mixer.
  function hemSolver(mesh, spine) {
    const [columns, rows] = mesh.userData.hem, count = columns * rows;
    mesh.geometry = mesh.geometry.clone();
    const attribute = mesh.geometry.attributes.position;
    const p = attribute.array.subarray(0,3*count);
    const rest = p.slice(), old = p.slice(), mobility = new Float32Array(count);
    const links = [];
    for (let i=0; i<count; ++i) {
      const a = 3*i;
      mobility[i] = 1-Math.floor(i/columns)/(rows-1);
      function connect(other, stiffness) {
        const b = 3*other;
        const length = Math.hypot(p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]);
        const total = mobility[i]+mobility[other];
        if (total) links.push([a,b,length,stiffness*mobility[i]/total,stiffness*mobility[other]/total]);
      }
      if (i%columns) connect(i-1,.88);
      if (i>=columns) connect(i-columns,.9);
      if (i>=columns && i%columns) connect(i-columns-1,.32);
      if (i>=2*columns) connect(i-2*columns,.14);
    }
    let ready=false;
    const last = new THREE.Vector3(), velocity = new THREE.Vector3();
    const position = new THREE.Vector3(), speed = new THREE.Vector3(), acceleration = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    return dt => {
      spine.getWorldPosition(position);
      if (!ready || dt<=0 || dt>.1 || position.distanceToSquared(last)>.25) {
        ready=true;
        last.copy(position); velocity.setScalar(0);
        old.set(rest); p.set(rest); attribute.needsUpdate=true;
        return;
      }
      speed.subVectors(position,last).multiplyScalar(1/dt);
      acceleration.subVectors(speed,velocity).multiplyScalar(-1/dt).clampLength(0,12);
      acceleration.applyQuaternion(mesh.getWorldQuaternion(rotation).invert());
      last.copy(position); velocity.copy(speed);
      const steps=Math.ceil(dt*100), h=dt/steps;
      for(let k=0;k<steps;k++){
        for(let i=0;i<count-columns;i++){
          const a=3*i, free=mobility[i];
          // Relative acceleration, gravity, air damping and elastic return.
          for(let j=0;j<3;j++){
            const q=a+j, x=p[q];
            const force = acceleration.getComponent(j) - (j===1 ? 2.5 : 0);
            p[q]=x+(x-old[q])*Math.exp(-12*h)+(force*free-195*(x-rest[q]))*h*h;
            old[q]=x;
          }
        }
        for(let it=0;it<3;it++) {
          for(let i=0;i<links.length;i++){
            const l=links[i], a=l[0], b=l[1];
            const x=p[b]-p[a], y=p[b+1]-p[a+1], z=p[b+2]-p[a+2];
            const s=1-l[2]/Math.sqrt(x*x+y*y+z*z+1e-16);
            p[a]+=x*s*l[3]; p[a+1]+=y*s*l[3]; p[a+2]+=z*s*l[3];
            p[b]-=x*s*l[4]; p[b+1]-=y*s*l[4]; p[b+2]-=z*s*l[4];
          }
          // A fitted inner envelope limits inward motion over the tee.
          for(let i=0;i<count-columns;i++) {
            const a=3*i, x=rest[a], z=rest[a+2];
            const inv=1/Math.sqrt(x*x+z*z);
            const inward=((p[a]-x)*x+(p[a+2]-z)*z)*inv;
            if(inward<-.006) {
              p[a]-=(inward+.006)*x*inv;
              p[a+2]-=(inward+.006)*z*inv;
            }
          }
        }
      }
      attribute.needsUpdate=true;
    };
  }

  const smooth = (a,b,x)=>{
    const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  // Mark takeoff and landing by the change of support between metatarsal
  // rollover and heel strike. Heights are inferred for the in-place source.
  function flight(phase) {
    for(const [start,end] of [[.135,.335],[.595,.807]]) {
      if(phase>start && phase<end) {
        const span=(end-start)*.7, t=(phase-start)*.7;
        return 4.905*t*(span-t) + .034*Math.sin(Math.PI*t/span)**2;
      }
    }
    return 0;
  }
  function soleCloud(sole) {
    const a=new THREE.Vector3(), points=[];
    for(const id of sole.userData.sole) {
      sole.boneTransform(id,a);
      points.push(a.x,a.y,a.z);
    }
    return points;
  }
  function walkSupport(phase) { return phase>=.382 && phase<.875?0:1; }
  function lowest(p,foot=-1) {
    const start=foot===1?p.length/2:0,end=foot<0?p.length:start+p.length/2;
    let id=start;
    for(let i=start+3;i<end;i+=3)if(p[i+1]<p[id+1])id=i;
    return id;
  }
  // Integrate the velocity of the same material point through each support
  // interval. At heel-to-toe transfer change the point, preserving position.
  // Return the linear component for travel and the residual for the mixer.
  function solveTravel(model,mixer,clip,sole) {
    const samples=160, dt=clip.duration/samples, poses=[];
    const run=clip.name==='run';
    mixer.stopAllAction();
    mixer.clipAction(clip).reset().play();
    for(let i=0;i<=samples;i++){
      mixer.setTime(i===samples ? 0 : i*dt);
      model.updateMatrixWorld(true);
      poses.push(soleCloud(sole));
    }
    let total=0, n=0;
    const deltas=[];
    for(let i=0;i<samples;i++){
      if(run && flight((i+.5)/samples)>0) {deltas.push(null);continue;}
      const a=poses[i],b=poses[i+1],k=lowest(a,run?-1:walkSupport((i+.5)/samples));
      const d=[a[k]-b[k],a[k+2]-b[k+2]];
      deltas.push(d); total+=d[1]; n++;
    }
    const speed=total/(n*dt);
    let x=0, z=0;
    const path=[[0,0]];
    for(const delta of deltas){
      x+=delta ? delta[0] : 0;
      z+=delta ? delta[1]-dt*speed : 0;
      path.push([x,z]);
    }
    for(let i=0;i<=samples;i++) path[i][0]-=i*x/samples;
    const mean=path.reduce((s,p)=>[s[0]+p[0]/path.length,s[1]+p[1]/path.length],[0,0]);
    mixer.stopAllAction();
    return {speed, lateralDrift:x, offset:phase=>{
      const u=phase*samples,k=Math.min(samples-1,Math.floor(u)),t=u-k;
      return [0,1].map(j=>path[k][j]*(1-t)+path[k+1][j]*t-mean[j]);
    }};
  }
  // Shorten the swing leg with two-bone IK rather than raising the pelvis
  // just because a toe in flight briefly becomes the lowest point.
  function liftSwing(ankle,lift) {
    const knee=ankle.parent, thigh=knee.parent;
    const p=thigh.getWorldPosition(new THREE.Vector3()),k=knee.getWorldPosition(new THREE.Vector3());
    const e=ankle.getWorldPosition(new THREE.Vector3());
    const ankleOrientation=ankle.getWorldQuaternion(new THREE.Quaternion());
    const upper=k.distanceTo(p), lower=e.distanceTo(k);
    const target=e.clone();target.y+=lift;
    const dir=target.clone().sub(p).normalize();
    const length=Math.min(target.distanceTo(p),upper+lower-.000001);
    const y=(length*length+upper*upper-lower*lower)/(2*length);
    const front=k.clone().sub(p);
    front.addScaledVector(dir,-front.dot(dir)).normalize();
    const wanted=p.clone().addScaledVector(dir,y).addScaledVector(front,Math.sqrt(Math.max(0,upper*upper-y*y)));
    function aim(joint,child,dest) {
      const origin=joint.getWorldPosition(new THREE.Vector3());
      const a=child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
      const b=dest.clone().sub(origin).normalize();
      const q=new THREE.Quaternion().setFromUnitVectors(a,b);
      q.multiply(joint.getWorldQuaternion(new THREE.Quaternion()));
      joint.quaternion.copy(joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q);
    }
    aim(thigh,knee,wanted);
    aim(knee,ankle,target);
    ankle.quaternion.copy(knee.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(ankleOrientation);
  }
  // Respect the volume behind the knee, even when a captured heel comes
  // very close to the thigh. Redistribute excess flexion through the calf.
  function limitBend(joint,child,limit) {
    const origin=joint.getWorldPosition(new THREE.Vector3());
    const a=origin.clone().sub(joint.parent.getWorldPosition(new THREE.Vector3())).normalize();
    const b=child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
    const angle=a.angleTo(b);
    const excess=angle-limit;
    if(excess<=0)return;
    const axis=b.cross(a).normalize();
    axis.applyQuaternion(joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    joint.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,excess));
  }
  function longPose(clip,idle) {
    // BakeClip includes the raw terminal key at duration - epsilon. Retain it
    // exactly, easing from the stationary torso over 3/4 second, then holding.
    const tracks=clip.tracks.map(t=>{
      const from=idle.tracks.find(s=>s.name===t.name);
      const n=t.getValueSize(), values=[], times=[];
      for(let i=0;i<=18;i++) {
        const s=smooth(0,18,i);
        times.push(i/24);
        if(n===4){
          const a=new THREE.Quaternion().fromArray(from.values);
          a.slerp(new THREE.Quaternion().fromArray(t.values,t.values.length-4),s);
          values.push(...a.toArray());
        } else {
          for(let j=0;j<n;j++)values.push(from.values[j]*(1-s)+s*t.values[t.values.length-n+j]);
        }
      }
      times.push(2);
      values.push(...values.slice(-n));
      return new t.constructor(t.name,times,values);
    });
    return new THREE.AnimationClip(clip.name,2,tracks);
  }
  function eyelids(mesh) {
    const attr=mesh.geometry.attributes.position.clone();
    mesh.geometry.setAttribute('position',attr);
    const points=[];
    for(let i=0;i<attr.count;i++) {
      const x=Math.abs(attr.getX(i))-.0315,y=attr.getY(i),z=attr.getZ(i);
      if(Math.abs(x)>.023 || z<.048 || Math.abs(y-1.697)>.018)continue;
      const curve=1.695+.0017*(x/.018)**2;
      const pull=smooth(.022,.012,Math.abs(x))*smooth(.018,.008,Math.abs(y-1.697));
      points.push([i,y,z,(curve-y)*pull,.0008*pull]);
    }
    let previous=0;
    return closure=>{
      if(previous===closure)return;
      for(const [id,y,z,dy,dz] of points) {
        attr.setY(id,y+dy*closure);attr.setZ(id,z+dz*closure);
      }
      attr.needsUpdate=true;
      previous=closure;
    };
  }

  function bind(actor) {
    const model = actor.model, parts = [], indices = new Map();
    let root, shoes, bare, socks;
    model.traverse(o => {
      if (o.name === 'Bip01') root = o;
      if (!o.isSkinnedMesh || !o.userData.coastal) return;
      if (o.userData.zones) {
        const g = new THREE.BufferGeometry();
        for (const [k,a] of Object.entries(o.geometry.attributes)) g.setAttribute(k,a);
        indices.set(o,o.geometry.index.array);
        o.geometry = g;
      }
      if (o.userData.sole) shoes = o;
      if (o.userData.stockings) socks=o;
      if (o.userData.bare) bare=o;
      parts.push(o);
    });
    const jacket = parts.find(o=>o.userData.hem);
    const arms = ['L','R'].map(s=>model.getObjectByName('Bip01_'+s+'_UpperArm'));
    const hands = [];
    for (const [side,code] of [[1,'L'],[-1,'R']]) {
      const hand=model.getObjectByName('Bip01_'+code+'_Hand');
      if (!hand) continue;
      const joints=[];
      for(let digit=1;digit<=4;digit++) {
        for(const [segment,angle] of [['',.13],['1',.20],['2',.13]]) {
          const joint=model.getObjectByName('Bip01_'+code+'_Finger'+digit+segment);
          joints.push({joint,rest:joint.quaternion.clone(),angle:angle*(.77+.115*digit)});
        }
      }
      hands.push({side,hand,joints});
    }
    const feet=['L','R'].map(s=>model.getObjectByName('Bip01_'+s+'_Foot'));
    const head=model.getObjectByName('Bip01_Head');
    const v = {feet,head,hands,bare,socks,parts, indices, root, shoes, arms, flags:{...defaults}, lift:0};
    // The mixer elides a write for an unchanged input. Retain the raw motion
    // so repeated pause/scrub steps cannot compound a wardrobe correction.
    if(bare) v.blink=eyelids(bare);
    v.transforms = [...feet.flatMap(f=>[f,f.parent,f.parent.parent]),head,...arms.flatMap(a=>[a,a.children[0]]),...hands.map(x=>x.hand)].filter(Boolean).map(o=>({
      joint:o, raw:o.quaternion.clone(), last:o.quaternion.clone()
    }));
    if (jacket) v.fabric = hemSolver(jacket,model.getObjectByName("Bip01_Spine1"));
    state.set(model,v);
    dress(actor);
    return v;
  }

  // BEGIN performance.js
// Inserted in PlayerWardrobe.step after the sleeve clearance and hand pass.
// Derive everything from the sample, so a scrub and a pause reproduce the pose.
function applyPerformance(actor, v, dt, strength) {
  const Q = THREE.Quaternion;
  if (!v.performance) {
    const rig = v.bare.skeleton;
    const headIndex = rig.bones.indexOf(v.head);
    const headBind = new Q().setFromRotationMatrix(rig.boneInverses[headIndex]).normalize().invert();
    const eyes = ['LEye','REye'].map(key=>actor.model.getObjectByName('Bip01_'+key));
    const thumbs = ['L','R'].map(side=>actor.model.getObjectByName('Bip01_'+side+'_Finger0'));
    const chest = actor.model.getObjectByName('Bip01_Spine2');
    for (const joint of [chest,...eyes,...thumbs,...v.arms.map(arm=>arm.parent)]) {
      v.transforms.push({joint,raw:joint.quaternion.clone(),last:joint.quaternion.clone()});
    }
    v.performance = {headBind,eyes,thumbs,chest};
  }
  const {headBind,eyes,thumbs,chest} = v.performance;
  const model = actor.model.getWorldQuaternion(new Q());
  const rotation = (x,y,z) => new Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
  // All angles are relative to the character's forward direction, independent
  // of the mirrored bind axes and of the camera or actor's world heading.
  function turn(joint, q) {
    const basis = joint.parent.getWorldQuaternion(new Q()).invert().multiply(model);
    joint.quaternion.premultiply(basis.clone().multiply(q).multiply(basis.invert()));
  }
  const from = actor.weights && Object.keys(actor.weights)[0];
  const phase = key => from ? (key===from ? actor.startPhase ?? actor.phase : 0) : actor.phase;
  const pulse = (t,a,b,c,d) => smooth(a,b,t)*smooth(d,c,t);
  const idle = strength('idle'), yes = strength('agree'), no = strength('headshake');
  const walk = strength('walk'), run = strength('run');
  const t = phase('idle'), a = phase('agree'), n = phase('headshake');
  const stride = 2*Math.PI*phase('walk'), sprint = 2*Math.PI*phase('run');
  const glance = idle*pulse(t,.245,.36,.56,.75);
  const listen = yes*pulse(a,.07,.33,.44,.8);
  const shrug = no*pulse(n,.04,.22,.34,.69);
  // Ease the backward lean of this particular retarget without touching the
  // support chain. Let the upper chest settle twice during each stride.
  const lean = walk*(.049+.009*Math.cos(2*stride-.7));
  turn(chest,rotation(lean,0,0));
  turn(v.head,rotation(.044*walk-lean+.025*run+.035*glance,
    .138*glance-.037*walk*Math.sin(stride-.35),-.029*glance+.022*walk));

  // The source looks over one shoulder. Steer the face in bind space during
  // the refusal, leaving the original anticipation and recovery at each end.
  if (no) {
    const beat = (n-.10)*Math.PI*8.8;
    const envelope = pulse(n,.075,.16,.49,.77);
    const yaw = .49*envelope*Math.sin(beat);
    const target = rotation(.063+.049*shrug,yaw,.024-.055*envelope*Math.sin(beat-.52));
    const basis = v.head.parent.getWorldQuaternion(new Q()).invert().multiply(model);
    v.head.quaternion.slerp(basis.multiply(target).multiply(headBind),no*pulse(n,.02,.094,.81,.95));
  }
  // The eyes are landmarks on continuous skin. Lead each glance briefly,
  // release the offset as the head catches up, and leave the jaw untouched.
  const lead = idle*pulse(t,.211,.236,.308,.376)-idle*pulse(t,.53,.553,.614,.73);
  const gaze = rotation(.045*listen, .135*lead-.088*no*pulse(n,.12,.19,.47,.75)*
    Math.cos((n-.10)*Math.PI*8.8),0);
  for (const eye of eyes) {
    eye.quaternion.premultiply(headBind.clone().invert().multiply(gaze).multiply(headBind));
  }

  for (const [i,arm] of v.arms.entries()) {
    const side = i ? -1 : 1;
    const {hand,joints} = v.hands[i];
    const reach = -side*walk*Math.sin(stride-.1);
    const trail = -side*walk*Math.sin(stride-.52);
    const response = i ? listen+.38*shrug : .28*listen+shrug;
    // Lift the shoulder a few millimetres. Compensate the child rotation so
    // the elbow keeps the lateral clearance established by the sleeve pass.
    const lift = .037*response+.018*reach+.016*glance;
    const raise = rotation(0,0,side*lift);
    turn(arm.parent,raise);
    turn(arm,raise.invert());
    turn(arm,rotation(-lean-.035*reach-.057*response-.019*glance,0,0));
    const relax = side*(.059*idle+.092*(yes+no));
    turn(arm.children[0],rotation(-.061*trail-.205*response-.054*glance,0,-relax));
    turn(hand,rotation(.081*trail+.066*response,0,0));

    // Curl the little finger more than the index. Leave the thumb clear of
    // the fingers and vary the grip slightly as the forearm comes forward.
    const grip = .95+.14*walk+.10*trail-.29*response-.14*glance+
      run*(-.58-.15*side*Math.sin(sprint-.4));
    for (const {joint,angle} of joints) joint.rotateZ(angle*grip);
    thumbs[i].rotateZ(.088+.073*run-.025*response);
  }
  // Keep the running elbow down and behind the shoulder instead of
  // splaying it horizontally. Rotate each segment around its own joint.
  for (const [i,upper] of v.arms.entries()) {
    const side=i?-1:1;
    const fore=upper.children[0],palm=fore.children[0];
    const location=o=>actor.model.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    const shoulder=location(upper),oldE=location(fore),oldW=location(palm);
    const u=oldE.clone().sub(shoulder),d=oldW.clone().sub(oldE);
    const abduction=side*oldE.x;
    const trailing=smooth(-.055,-.235,u.z)*run;
    const relax=idle+walk+.75*(yes+no);
    const elbow=oldE.clone();
    const narrow=Math.max(0,abduction-.26)*(.66*relax+.72*run);
    elbow.x-=side*narrow;
    elbow.y-=.118*trailing;
    elbow.z+=.045*trailing;
    const armTarget=elbow.sub(shoulder).normalize();
    turn(upper,new Q().setFromUnitVectors(u.clone().normalize(),armTarget));
    const e=location(fore),w=location(palm);
    const desired=oldW.clone();
    const nearWaist=smooth(.275,.085,Math.abs(oldW.z));
    const limit=.252+.029*nearWaist;
    desired.x-=side*Math.max(0,oldW.x*side-limit)*(.78*relax+.8*run);
    desired.y-=.024*trailing;
    desired.z+=.034*trailing;
    turn(fore,new Q().setFromUnitVectors(w.sub(e).normalize(),desired.sub(e).normalize()));
  }
}
  // END performance.js
  function step(actor, dt) {
    const v = state.get(actor.model) || bind(actor);
    if (!v.shoes || !v.root) return;
    for (const {joint,raw,last} of v.transforms) {
      if (joint.quaternion.equals(last)) joint.quaternion.copy(raw);
      else raw.copy(joint.quaternion);
    }
    const name=actor.motion, phase=actor.phase||0, time=actor.time||0;
    const strength=which=>actor.weights ? actor.weights[which]||0 : Number(name===which);
    const running=strength('run');
    const nod=name==='agree' ? .19*Math.sin(phase*Math.PI*4)*Math.sin(Math.PI*phase) : 0;
    const turn=name==='headshake' ? .295*Math.sin(phase*Math.PI*5)*Math.sin(Math.PI*phase) : 0;
    const look=name==='idle' ? .051*Math.sin(phase*2*Math.PI) : 0;
    const down=.047-.195*strength('sad_pose')*smooth(0,.75,name==='sad_pose'?time:0)+.054*running;
    const parent=v.head.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    const local=parent.multiply(actor.model.getWorldQuaternion(new THREE.Quaternion()));
    const move=new THREE.Quaternion().setFromEuler(new THREE.Euler(down+nod,look+turn,0,'YXZ'));
    v.head.quaternion.premultiply(local.clone().multiply(move).multiply(local.invert()));
    const blinkTime=(time+.38)%3.32;
    actor.closure=smooth(.96,1.034,blinkTime)*smooth(1.157,1.055,blinkTime)*.92;
    v.blink?.(actor.closure);
    // The mocap was captured without these sleeves. Keep elbows clear of the waist.
    const rotation = new THREE.Quaternion();
    const axis = new THREE.Vector3(0,0,1);
    for (const [i,arm] of v.arms.entries()) {
      const side = i ? -1 : 1;
      const wrist = arm.children[0].children[0];
      const p = actor.model.worldToLocal(wrist.getWorldPosition(new THREE.Vector3()));
      const amount = Math.max(0,Math.min(.147,(.331-p.x*side)*1.65)) *
        Math.max(0,1-Math.max(0,Math.abs(p.z)-.09)*3.4);
      const parent = arm.parent.getWorldQuaternion(new THREE.Quaternion());
      const z = axis.clone().applyQuaternion(actor.model.getWorldQuaternion(new THREE.Quaternion()))
        .applyQuaternion(parent.invert());
      arm.quaternion.premultiply(rotation.setFromAxisAngle(z,side*amount));
      const elbow=arm.children[0];
      const pos=actor.model.worldToLocal(elbow.getWorldPosition(new THREE.Vector3()));
      if(running>0) {
        // Preserve the elbow bend while steering a wide back swing past the ribs.
        const sh=actor.model.worldToLocal(arm.getWorldPosition(new THREE.Vector3()));
        const prior=pos.clone().sub(sh);
        const dx=side*Math.max(.305,Math.min(.337,side*pos.x))-sh.x;
        const inset=Math.sqrt(Math.max(1e-5,prior.lengthSq()-dx*dx)/Math.max(1e-5,prior.y**2+prior.z**2));
        const target=new THREE.Vector3(dx,prior.y*inset,prior.z*inset);
        const basis=parent.clone().multiply(actor.model.getWorldQuaternion(new THREE.Quaternion()));
        const turn=rotation.setFromUnitVectors(prior.normalize(),target.normalize());
        turn.slerp(new THREE.Quaternion(),1-running);
        arm.quaternion.premultiply(basis.clone().multiply(turn).multiply(basis.invert()));
        if(running>=1)continue;
      }
      const clear=smooth(.145,.048,Math.abs(pos.z));
      const elbowWidth=.292+.018*(strength('agree')+strength('headshake'));
      const opening=Math.min(.125,Math.max(0,(elbowWidth-side*pos.x)*3.25))*clear*(1-running);
      arm.quaternion.premultiply(rotation.setFromAxisAngle(z,side*opening));
    }
    for (const foot of v.feet) limitBend(foot.parent,foot,1.945);
    for (const arm of v.arms) limitBend(arm.children[0],arm.children[0].children[0],1.83);
    // Sweep the returning hand outside the front quarter of the hip.
    // Turn the forearm about its elbow, preserving both segment lengths.
    if(running>0)for(const [i,arm] of v.arms.entries()){
      const side=i===0?1:-1,elbow=arm.children[0],wrist=elbow.children[0];
      const at=actor.model.worldToLocal(elbow.getWorldPosition(new THREE.Vector3()));
      const point=actor.model.worldToLocal(wrist.getWorldPosition(new THREE.Vector3()));
      const need=Math.max(0,.306-point.x*side)*smooth(.239,.062,point.z)*running;
      if(need>0){
        const start=point.sub(at);
        const end=start.clone();end.x+=side*need;
        const local=arm.getWorldQuaternion(new THREE.Quaternion()).invert()
          .multiply(actor.model.getWorldQuaternion(new THREE.Quaternion()));
        const rotate=rotation.setFromUnitVectors(start.normalize(),end.normalize());
        elbow.quaternion.premultiply(local.clone().multiply(rotate).multiply(local.invert()));
      }
    }
    // Relax the fingers around the palm, preserving the thumb gap.
    for (const {side,hand,joints} of v.hands) {
      const roll = (side===1 ? -.40 : .34) + running*side*.28;
      hand.rotateX(roll);
      for(const {joint,rest,angle} of joints) {
        joint.quaternion.copy(rest);
        joint.rotateZ(angle*(1.28+2.07*running+.37*strength('walk')));
      }
    }

    applyPerformance(actor,v,dt,strength);
    // Ground the lower sole.
    actor.model.position.set(0,0,0);
    actor.model.updateMatrixWorld(true);
    const floor = actor.model.worldToLocal.bind(actor.model);
    const pt = new THREE.Vector3();
    const shoe = v.flags.shoes ? v.shoes : v.flags.socks ? v.socks : v.bare;
    const position=shoe.geometry.attributes.position;
    const height=[Infinity,Infinity];
    for (const id of shoe.userData.sole || shoe.userData.stockings || shoe.userData.bare) {
      pt.fromBufferAttribute(position,id);
      const side=pt.x>0?0:1;
      if (shoe.applyBoneTransform) shoe.applyBoneTransform(id,pt);
      else shoe.boneTransform(id,pt);
      height[side]=Math.min(height[side],floor(pt.applyMatrix4(shoe.matrixWorld)).y);
    }
    let min=Math.min(...height);
    if (name==='walk'&&!actor.fade) {
      const support=walkSupport(phase), swing=1-support;
      min=height[support];
      const elapsed=(phase+(support===0?1-.382:1-.875))%1;
      const desired=.023*Math.sin(Math.PI*elapsed*2)**2;
      const lift=min+desired-height[swing];
      if (lift>0)liftSwing(v.feet[swing],lift);
    }
    for (const {joint,last} of v.transforms) last.copy(joint.quaternion);
    const gap=actor.fade?actor.fade[1]:(name==='run'?flight(phase):0);
    v.lift = gap-min;
    const [x,z]=actor.fade?actor.fade[0]:actor.travel?.[name]?.offset(phase)||[0,0];
    actor.model.position.set(x,v.lift,z);
    actor.model.updateMatrixWorld(true);
    if (v.fabric) v.fabric(v.flags.jacket ? dt : 0);
  }

  // Native Fabric Lab caches live next to the GLB. Their positions are
  // in actor coordinates, with one discrete sample every 1/24 second.
  // All dimensions are metres in the Coastal Player's standing cut.
  // Use the original pattern to keep the waist adjustment off swinging arms.
  function silhouette(cut,name) {
    const delta=new Float32Array(4*cut.count);
    const coat=name==='Field',shirt=name==='Crew';
    for(let i=0;i<cut.count;i++){
      const x=cut.getX(i),y=cut.getY(i),z=cut.getZ(i),side=Math.abs(x);
      const sleeve=(coat&&i>=1357)||(name==='Crew'&&i>=1326);
      const torso=sleeve?0:(coat||shirt)?1:smooth(.255,.202,side);
      const waist=torso*smooth(.64,.89,y)*smooth(1.29,1.015,y);
      const seat=torso*smooth(.69,.87,y)*smooth(1.09,.94,y)*smooth(.01,-.125,z);
      const cap=smooth(1.225,1.415,y)*smooth(1.56,1.46,y)*
        smooth(.052,.185,side)*smooth(.366,.249,side);
      const chest=smooth(1.14,1.34,y)*smooth(1.56,1.45,y)*smooth(.32,.24,side);
      // Keep the collar against the nape and carry the back panel down
      // past the lumbar hollow instead of ballooning over the waistband.
      const back=torso*smooth(-.025,-.135,z),front=torso*smooth(.02,.14,z);
      const lumbar=back*smooth(.995,1.11,y)*smooth(1.3,1.135,y);
      const neck=back*smooth(1.42,1.59,y);
      const jacket=coat||shirt;
      const hem=front*smooth(.81,.91,y)*smooth(1.23,.95,y);
      delta[4*i]=-.067*x*waist+Math.sign(x)*cap*(coat?.015:.013);
      delta[4*i+1]=cap*(coat?.011:.009)-.024*neck+(jacket?.014:0)*hem;
      delta[4*i+2]=(coat?.039:shirt?.034:.017)*seat-.045*z*waist
        -.019*lumbar+.029*neck-(coat?.037:shirt?.024:.012)*hem
        +chest*(-front*.016+back*.008);
      delta[4*i+3]=torso*smooth(1.39,1.005,y);
    }
    return delta;
  }

  async function resolvedCloth(actor, url, digest, liveFit) {
    const loader=new THREE.FileLoader().setResponseType('arraybuffer');
    const source=new URL('fabric.bin',new URL(url,document.baseURI));
    const raw=await loader.loadAsync(source.href);
    const size=new DataView(raw).getUint32(0,true);
    const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,size)));
    if(meta.version!==2 || meta.dataBytes!==raw.byteLength-size-4)throw new Error('Unsupported or incomplete player performance');
    if(meta.sha256!==digest)throw new Error('Player mesh and motion cache are different revisions');
    const ground=new Float32Array(raw,4+size+meta.ground,Object.values(meta.clips).reduce((sum,clip)=>sum+clip[1],0));

    const values=new Int16Array(raw,4+size);
    const parts=Object.entries(meta.parts).filter(([key])=>key!=="Lining").map(([name,[base,count]])=>{
      const mesh=actor.model.getObjectByName(name);
      if (count!==mesh.geometry.attributes.position.count)throw new Error('Mismatched cloth '+name);
      const geometry=mesh.geometry=mesh.geometry.clone();
      const {skinIndex,skinWeight,position}=geometry.attributes;
      // The cache already includes articulated surface motion. Keep the
      // skeleton binding for scene placement, applying the inverse root below.
      const weights=new Float32Array(4*count);
      for(let i=0;i<count;i++)weights[4*i]=1;
      geometry.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(4*count),4));
      geometry.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));
      return {name,mesh,base,count,skinIndex,skinWeight,cut:position.clone(),shape:liveFit?silhouette(position,name):null};
    });
    // Body and trousers are skinned normally. Apply their offsets once,
    // in bind space, without modifying the shared GLB or its UVs.
    if(liveFit)for(const name of ['Body','Twill']){
      const g=actor.model.getObjectByName(name).geometry;
      const pos=g.attributes.position,shape=silhouette(pos,name);
      if(name==='Twill'){
        // The bench and saddle fits use the original contact surface.
        g.userData.seatedCut=pos.clone();
        // Ease the trouser crease over the knee. Adjacent points along
        // each pattern column share a smooth thigh-to-shin transition.
        const {skinWeight,skinIndex}=g.attributes;
        const raw=pos.clone();
        for(let i=0;i<pos.count;i++){
          const y=raw.getY(i);
          if(y<.31||y>.78)continue;
          const side=raw.getX(i)>0?73:77;
          const f=smooth(.385,.621,y);
          const bend=smooth(.31,.425,y)*smooth(.78,.59,y);
          // Original influences are not sorted by joint. Preserve every
          // weight at the ends of the blend, including the shared inseam.
          const weights=new Map();
          for(let j=4*i;j<4*i+4;j++){
            const joint=skinIndex.array[j];
            weights.set(joint,(weights.get(joint)||0)+skinWeight.array[j]*(1-bend));
          }
          weights.set(side,(weights.get(side)||0)+f*bend);
          weights.set(side+1,(weights.get(side+1)||0)+(1-f)*bend);
          const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
          const sum=list.reduce((total,[,w])=>total+w,0);
          for(let j=0;j<4;j++){
            skinIndex.array[4*i+j]=list[j]?.[0]||0;
            skinWeight.array[4*i+j]=(list[j]?.[1]||0)/sum;
          }
          if(y>.65)continue;
          for(const axis of [0,2]){
            const j=i*3+axis,a=raw.array;
            const mean=(a[j-192]+2*a[j-96]+2*a[j+96]+a[j+192])/6;
            pos.array[j]+=.78*bend*(mean-a[j]);
          }
        }
      }
      for(let i=0;i<pos.count;i++){
        for(let axis=0;axis<3;axis++)pos.array[3*i+axis]+=shape[4*i+axis];
      }
      pos.needsUpdate=true;
    }
    const skeleton=parts[0].mesh.skeleton;
    const fitting=state.get(actor.model);
    const binds=skeleton.boneInverses.map(m=>m.clone().invert());
    const parents=skeleton.bones.map(b=>skeleton.bones.indexOf(b.parent));
    const worlds=binds.map(()=>new THREE.Matrix4());
    const inverse=new THREE.Matrix4();
    const samples=Object.values(meta.clips).reduce((n,[start,count])=>Math.max(n,start+count),0);
    const table=new Float32Array(raw,4+size+meta.matrices,16*skeleton.bones.length*samples);
    const eyes=new Float32Array(raw,4+size+meta.eyelids,samples);
    const position=new THREE.Vector3();
    // The returning hand passes the side seam during acceleration. Even
    // when both endpoint takes are clear the intervening wrist can cut
    // inside the hip. Guide the hand out from its current actor-space
    // location, then distribute the same correction along the sleeve.
    function sideClearance(keys){
      const shifts=[0,0];
      if(!keys&&!walkClearance)return shifts;
      for(const [index,upper] of [36,55].entries()){
        const side=index===0?1:-1;
        const elbow=worlds[upper+1].elements,hand=worlds[upper+2].elements;
        const ease=smooth(.245,.085,Math.abs(hand[14]))*smooth(1.205,1.045,hand[13]);
        const amount=((keys?(keys.sprint+.5*keys.start):0)*Math.max(0,.328-side*hand[12])+.011*walkClearance)*ease;
        if(amount<=0)continue;
        const shift=side*Math.min(.05,amount);
        shifts[index]=shift;
        const dx=hand[12]-elbow[12],dy=hand[13]-elbow[13],dz=hand[14]-elbow[14];
        const r=1/Math.max(.02,dx*dx+dy*dy+dz*dz);
        const dot0=dx*elbow[12]+dy*elbow[13]+dz*elbow[14];
        for(let i=upper+1;i<upper+18;i++){
          const transform=worlds[i],e=transform.elements,bone=skeleton.bones[i];
          if(i===upper+1){
            for(let c=0;c<16;c+=4)e[c]+=shift*r*(dx*e[c]+dy*e[c+1]+dz*e[c+2]-(c===12?dot0:0));
          }else e[12]+=shift;
          bone.matrix.copy(worlds[parents[i]]).invert().multiply(transform);
          bone.matrix.decompose(bone.position,bone.quaternion,bone.scale);
          bone.matrixWorldNeedsUpdate=true;
        }
      }
      return shifts;
    }
    // Preserve the volume of a rotating sleeve through the overlap between
    // gaits. A straight blend through two wrist orientations would shrink
    // the cuff onto the hand. Let the fabric slide slightly toward the elbow.
    function supportSleeves(buffer,walkRun,idleWalk,shifts) {
      const room=walkRun*1.00+idleWalk*.42;
      if(room<=.0001 && !shifts[0] && !shifts[1])return;
      for(const start of [1357,2317]) {
        const centers=[];
        for(let row=15;row<24;row++){
          const center=new THREE.Vector3();
          for(let j=0;j<40;j++)center.add(position.fromArray(buffer,3*(start+40*row+j)));
          centers[row]=center.multiplyScalar(1/40);
        }
        const direction=centers[16].clone().sub(centers[23]).normalize();
        for(let row=16;row<24;row++) {
          const t=smooth(15,22,row)*room;
          const center=centers[row];
          for(let j=0;j<40;j++) {
            const id=3*(start+40*row+j);
            position.fromArray(buffer,id).sub(center);
            position.multiplyScalar(1+.25*t).add(center).addScaledVector(direction,.013*t);
            position.x+=shifts[start===1357?0:1]*smooth(12,23,row);
            position.toArray(buffer,id);
          }
        }
      }
    }

    function supportJersey(buffer,running,starting) {
      const room=running+.32*starting;
      for(const start of [1326,1686])for(let row=4;row<9;row++){
        const center=new THREE.Vector3();
        for(let j=0;j<40;j++)center.add(position.fromArray(buffer,3*(start+40*row+j)));
        center.multiplyScalar(1/40);
        const scale=1+.126*room*smooth(3,8,row);
        for(let j=0;j<40;j++) {
          const k=3*(start+40*row+j);
          position.fromArray(buffer,k).sub(center).multiplyScalar(scale).add(center).toArray(buffer,k);
        }
      }
      // Broaden the inside folds of both short sleeves while the arm
      // moves from a hanging swing to the higher elbow position.
      if(running>0){
        const raw=buffer.slice();
        for(const start of [1326,1686])for(let row=1;row<6;row++)for(let j=0;j<40;j++){
          const w=.61*running*smooth(.1,-.87,Math.sin(-Math.PI/4-j*Math.PI/20));
          for(let k=0;k<3;k++) {
            const at=3*(start+40*row+j)+k;
            const mean=(raw[at-120]+raw[at+120]+raw[j===0?at+117:at-3]+raw[j===39?at-117:at+3])*.25;
            buffer[at]+=w*(mean-raw[at]);
          }
        }
      }
      for(let row=0;row<5;row++)for(let j=0;j<48;j++) {
        const col=3*(1326-(row+1)*48+j);
        const t=smooth(12,21,24-Math.abs(24-j))*smooth(5,0,row)*room;
        buffer[col+1]+=.003*t;
        buffer[col+2]-=.007*t;
      }
    }
    let current;
    function surface(a,b,mix,wrap,keys) {
      current={a,b,mix,wrap,keys};
      let floorSample=0;
      if(keys)for(const [at,influence] of keys)floorSample+=ground[at]*influence;
      const w=1-mix;
      // For LBS, interpolating the complete skinning matrices exactly
      // interpolates a fixed bind-space point. Interpolating joint rotations
      // instead would put a swinging wrist on a different arc than its cuff.
      actor.model.position.set(0,0,0);
      actor.closure=eyes[a]*w+eyes[b]*mix;
      if(keys)actor.closure=keys.reduce((v,[at,influence])=>v+eyes[at]*influence,0);
      fitting.blink(actor.closure);
      // Dampen horizontal travel only in the walk component of the blend.
      // Keep the recorded vertical weight transfer and foot contacts.
      const [walkStart,walkCount]=meta.clips.walk;
      const isWalk=index=>index>=walkStart&&index<walkStart+walkCount;
      const walking=!liveFit?0:keys?keys.reduce((sum,[at,k])=>sum+(isWalk(at)?k:0),0):
        (isWalk(a)?w:0)+(isWalk(b)?mix:0);
      let dx=0,dz=0;
      for(let i=0;i<skeleton.bones.length;i++) {
        const bone=skeleton.bones[i],m=worlds[i],parent=parents[i];
        const left=(a*skeleton.bones.length+i)*16,right=(b*skeleton.bones.length+i)*16;
        for(let j=0;j<16;j++) m.elements[j]=table[left+j]*w+table[right+j]*mix;
        if(keys){
          m.elements.fill(0);
          for(const [at,influence] of keys){
            const start=(at*skeleton.bones.length+i)*16;
            for(let j=0;j<16;j++)m.elements[j]+=table[start+j]*influence;
          }
        }
        if(i===0)inverse.copy(m).invert();
        m.multiply(binds[i]);
        const e=m.elements;
        if(liveFit&&i===1){
          dx=-.54*walking*e[12];
          dz=-.36*walking*(e[14]+.01);
        }
        if(i>=1&&i<=3){
          const weight=i===1?1:i===2?.95:.52;
          e[12]+=dx*weight;e[14]+=dz*weight;
        }else if(walking&&(i===73||i===77)){
          // Fade the hip translation to zero at each knee.
          const knee=binds[i+1].elements,thigh=binds[i].elements;
          const height=thigh[13]-knee[13];
          for(let c=0;c<16;c+=4){
            const influence=(binds[i].elements[c+1]-(c===12?knee[13]:0))/height;
            e[c]+=dx*influence;e[c+2]+=dz*influence;
          }
        }
        bone.matrixAutoUpdate=false;
        if(parent<0)bone.matrix.copy(m);
        else bone.matrix.copy(worlds[parent]).invert().multiply(m);
        bone.matrix.decompose(bone.position,bone.quaternion,bone.scale);
        bone.matrixWorldNeedsUpdate=true;
      }
      // The final interval has no next recorded key. Ease the sleeve fold
      // through a contact-checked midpoint correction, leaving both end
      // samples unchanged. The same piecewise linear join is swept in tests.
      const shifts=sideClearance(keys);
      const peak=1-Math.abs(2*mix-1);
      for (const {name,mesh,base,count,shape} of parts) {
        const key=name==='Crew'&&fitting.flags.jacket?'Lining':name;
        const start=meta.parts[key][0],correction=wrap&&meta.wrap[wrap]?.[key];
        const pos=mesh.geometry.attributes.position;
        const left=start+a*3*count,right=start+b*3*count;
        for(let j=0;j<3*count;j++) {
          const delta=correction ? values[correction+j]*peak : 0;
          pos.array[j]=(values[left+j]*w+values[right+j]*mix+delta)/meta.units;
        }
        if(keys) {
          pos.array.fill(0);
          for(const [at,influence] of keys){
            const begin=start+at*3*count, k=influence/meta.units;
            for(let j=0;j<3*count;j++)pos.array[j]+=values[begin+j]*k;
          }
        }
        if(keys&&key==='Crew') supportJersey(pos.array,keys.sprint,keys.start);
        if(name==='Field') supportSleeves(pos.array,keys?.sprint||0,keys?.start||0,shifts);
        // Recorded cloth bypasses skinning, so match the same correction
        // after sampling and before converting to the root's local space.
        if(shape)for(let j=0,k=0;j<count*3;j+=3,k+=4){
          pos.array[j]+=shape[k]+dx*shape[k+3];
          pos.array[j+1]+=shape[k+1];
          pos.array[j+2]+=shape[k+2]+dz*shape[k+3];
        }
        pos.applyMatrix4(inverse);
        pos.needsUpdate=true;
        mesh.geometry.computeVertexNormals();
      }
      actor.root.updateWorldMatrix(true,false); actor.root.updateMatrixWorld(true);
      // A planted sole can momentarily lift when support passes from heel
      // to toe. Translate the complete actor together, preserving clearance
      // and measured flight, rather than changing one surface independently.
      const shoe=fitting.flags.shoes?fitting.shoes:fitting.flags.socks?fitting.socks:fitting.bare;
      const points=shoe.userData.sole || shoe.userData.stockings || shoe.userData.bare;
      let low=Infinity;
      inverse.copy(actor.root.matrixWorld).invert();
      for (const index of points) {
        shoe.boneTransform(index,position);
        low=Math.min(low,position.applyMatrix4(shoe.matrixWorld)
          .applyMatrix4(inverse).y);
      }
      const lift=fitting.flags.shoes ? (keys?floorSample:ground[a]*w+ground[b]*mix) : 0;
      actor.model.position.y=lift-low;
      actor.root.updateMatrixWorld(true);
    }
    // Track the same material point through a heel-to-toe transfer.
    // The caller can move or rotate any parent of the preview group.
    const sole=fitting.shoes;
    const outsole=sole.userData.sole;
    const feet=[0,1].map(()=>({old:new Float64Array(outsole.length*3),next:new Float64Array(outsole.length*3),
      offset:new THREE.Vector3(),low:1,ready:false}));
    const delta=new THREE.Vector3(),origin=new THREE.Vector3(),actorRotation=new THREE.Quaternion();
    const oldOrigin=new THREE.Vector3(),localFromWorld=new THREE.Quaternion();
    const previousRotation=new THREE.Quaternion(),turnDelta=new THREE.Quaternion();
    let support=-1, previousMotion=0;
    function releaseSoles() {
      support=-1;previousMotion=0;
      for(const foot of feet) {
        foot.ready=false;foot.low=1;foot.offset.setScalar(0);
      }
    }
    function lockSoles(dt,amount,belt) {
      actor.root.getWorldPosition(origin);
      actor.root.getWorldQuaternion(actorRotation);
      localFromWorld.copy(actorRotation).invert();
      const reset=origin.distanceTo(oldOrigin)>.42 || !fitting.flags.shoes;
      oldOrigin.copy(origin);
      const stopping=amount<previousMotion-.0001;
      turnDelta.copy(previousRotation).invert().premultiply(actorRotation);
      const turn=actorRotation.angleTo(previousRotation);
      previousRotation.copy(actorRotation);
      previousMotion=amount;
      for(let side=0;side<2;side++) {
        const state=feet[side];
        let min=Infinity,nearest=0;
        const begin=side*outsole.length/2,end=begin+outsole.length/2;
        for(let j=begin;j<end;j++) {
          sole.boneTransform(outsole[j],position);
          position.applyMatrix4(sole.matrixWorld).toArray(state.next,3*j);
          if(position.y<min){min=position.y;nearest=3*j;}
        }
        state.height=min-origin.y;state.nearest=nearest;
        let midX=0,midZ=0;
        for(let j=begin;j<end;j++) {
          midX+=state.next[j*3]-origin.x;
          midZ+=state.next[j*3+2]-origin.z;
        }
        state.radius=Math.hypot(midX,midZ)/(end-begin);
      }
      if(stopping&&support<0){
        // Keep the nearer supporting foot grounded, recover the trailing
        // foot in a short step. An airborne foot cannot take support early.
        const cost=f=>f.radius+Math.max(0,f.height-.025)*6;
        support=cost(feet[0])<cost(feet[1])?0:1;
      } else if(!stopping)support=-1;
      for(let side=0;side<2;side++){
        const state=feet[side],nearest=state.nearest;
        const begin=side*outsole.length/2,end=begin+outsole.length/2;
        // Start rolling off the rear toe as soon as the other heel takes
        // weight. Keep the tip clear while the recovering leg swings through.
        const lift=amount*smooth(.0005,.006,state.height)*(1-smooth(.013,.055,state.height))*
          (1-smooth(.003,.012,feet[1-side].height))*.026;
        const vertical=stopping ? (side===support ? -state.height :
          Math.max(lift,.047*Math.sin(Math.PI*amount)-state.height)) : lift;
        const height=state.height+vertical;
        const inset=new THREE.Vector3((side===0?-1:1)*(.095*(1-amount)-.028*amount),0,0).applyQuaternion(actorRotation);
        if(reset||!state.ready)state.offset.setScalar(0);
        else if(amount<.001&&!stopping&&turn>1e-6) {
          // A standing pivot carries both soles with the body. Retiring
          // the previous world lock avoids twisting the shins past each other.
          state.offset.applyQuaternion(turnDelta).multiplyScalar(Math.exp(-Math.min(1.75*turn,5*dt)));
        }else{
          delta.fromArray(state.old,nearest).sub(position.fromArray(state.next,nearest)).sub(inset);
          // The contact surface of a treadmill travels under a stationary parent.
          if(belt)delta.addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(actorRotation),-belt);
          delta.y=0;
          const contact=height<.005 && state.low<(stopping?.024:.008);
          if(contact)state.offset.copy(delta).clampLength(0,stopping||amount<.99?.285:.18);
          else state.offset.multiplyScalar(Math.exp(-dt*(stopping?31:24)));
          if(!stopping&&amount>.98&&lift>0) {
            // Limit the releasing toe's horizontal velocity by its clearance.
            // Ease from a stationary contact into free swing over several ticks.
            const limit=dt*(.25+6.8*smooth(.001,.010,state.height));
            state.offset.sub(delta).clampLength(0,limit).add(delta);
          } else if(amount<.999&&height>.002&&Math.min(height,state.low)<.02) {
            // A command can switch direction on the same frame as toe-off.
            const limit=dt*(1.8+4.8*smooth(.002,.024,Math.min(height,state.low)));
            state.offset.sub(delta).clampLength(0,limit).add(delta);
          }
        }
        const first=73+side*4;
        delta.copy(state.offset).add(inset).applyQuaternion(localFromWorld);
        const sign=side===0?1:-1;
        const ankleX=worlds[first+2].elements[12];
        delta.x=sign*Math.max(.051,sign*(ankleX+delta.x))-ankleX;
        delta.applyQuaternion(actorRotation);
        state.offset.copy(delta).sub(inset);
        for(let j=begin;j<end;j++){
          state.next[j*3]+=delta.x;
          state.next[j*3+2]+=delta.z;
        }
        const swap=state.old;state.old=state.next;state.next=swap;
        state.low=height;state.ready=true;
        delta.applyQuaternion(localFromWorld);delta.y=vertical;
        // Distribute the horizontal correction continuously along the limb.
        // The sole stays rigid; the hip is the fixed end of the lever.
        const hip=worlds[first].elements[13],ankle=worlds[first+2].elements[13];
        const inverseHeight=1/Math.max(.42,hip-ankle);
        for(let i=first;i<first+4;i++){
          const m=worlds[i],e=m.elements;
          if(i>=first+2){
            e[12]+=delta.x;e[13]+=delta.y;e[14]+=delta.z;
          }else{
            for(let col=0;col<4;col++){
              const j=col*4,w=((col===3?hip:0)-e[j+1])*inverseHeight;
              e[j]+=delta.x*w;e[j+1]+=delta.y*w;e[j+2]+=delta.z*w;
            }
          }
          const joint=skeleton.bones[i];
          joint.matrix.copy(worlds[parents[i]]).invert().multiply(m);
          joint.matrix.decompose(joint.position,joint.quaternion,joint.scale);
          joint.matrixWorldNeedsUpdate=true;
        }
      }
      actor.root.updateMatrixWorld(true);
    }
    let walkClearance=0;
    function stride(clock,walk,run,moving,running,dt,belt){
      walkClearance=moving*(1-running);
      const keys=[];
      for(const [name,time,weight] of [['idle',clock,1-moving],['walk',walk,moving*(1-running)],['run',run,moving*running]]){
        if(weight<1e-7)continue;
        const duration=meta.duration[name],u=(time%duration)*24;
        const [start,count]=meta.clips[name],i=Math.min(count-1,Math.floor(u));
        const wrap=i===count-1;
        const mix=wrap?(u-i)/(duration*24-i):u-i;
        keys.push([start+i,(1-mix)*weight],[wrap?start:start+i+1,mix*weight]);
      }
      if(keys.length===2) {
        const name=moving<.001?'idle':running>.999?'run':'walk';
        const time=name==='idle'?clock:name==='run'?run:walk;
        this.sample(name,time);
      } else {
        keys.sprint=4*running*(1-running);
        keys.start=4*moving*(1-moving);
        surface(0,0,0,null,keys);
      }
      walkClearance=0;
      lockSoles(dt,moving,belt);
    }
    return {
      stride,releaseSoles,clips:meta.clips, duration:meta.duration, digest:meta.sha256,
      // Keep the original per-corner binding for live action adjustments.
      // The calibrated samples overwrite these surfaces on every new tick.
      actionLayers:parts,
      refresh() {if(current)surface(current.a,current.b,current.mix,current.wrap,current.keys);},
      sample(name,time) {
        const duration=meta.duration[name];
        const held=name.endsWith('_pose');
        const t=held?Math.max(0,Math.min(time,duration)):((time%duration)+duration)%duration;
        const [offset,count]=meta.clips[name],u=t*24;
        const i=Math.min(count-1,Math.floor(u)),a=offset+i;
        if(i<count-1)surface(a,a+1,u-i);
        else if(held)surface(a,a,0);
        else surface(a,offset,Math.min(1,(u-i)/(24*duration-i)),name);
      },
      bridge(from,to,weight) {
        const name=from+'-to-'+to,track=meta.clips[name];
        if(!track) throw new Error('No calibrated transition '+name);
        const [offset,count]=track;
        const u=Math.max(0,Math.min(1,weight))*(count+1);
        const k=Math.min(count,Math.floor(u));
        surface(offset+k-1,offset+k,u-k);
      }
    };
  }
  async function preview({url=playerURL, animation='models/anim_x.json',native=true,liveFit=false,allowUnsupported=false}={}) {
    const loader = new THREE.GLTFLoader();
    globalThis.CityTextures?.attach(loader);
    const file=new THREE.FileLoader().setResponseType('arraybuffer');
    const [buffer,motion]=await Promise.all([file.loadAsync(url),loader.loadAsync(animation)]);
    const asset=await new Promise((resolve,reject)=>loader.parse(buffer,'',resolve,reject));
    const digest=native?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),n=>n.toString(16).padStart(2,'0')).join(''):'';

    const model = asset.scene, root = new THREE.Group();
    root.add(model);
    model.updateMatrixWorld(true);
    model.traverse(o => { if (o.isMesh) {o.frustumCulled=false;o.castShadow=true;} });
    const key = 'coastalPreview';
    addAnimSource(key,motion,0,null);
    const src=ANIM[key], bones=nodeMap(model), rest=alignRest(bones,src);
    const clips={};
    for(const name of Object.keys(src.clips)) clips[name]=bakeClip(src,name,model,bones,rest,24);
    delete ANIM[key];
    const mixer = new THREE.AnimationMixer(model);
    const actor = {model,root,allowUnsupported};
    const fitting=bind(actor);
    for(const name of ['sad_pose','sneak_pose'])clips[name]=longPose(clips[name],clips.idle);

    actor.travel={};
    for(const name of ['walk','run']) actor.travel[name]=solveTravel(model,mixer,clips[name],fitting.shoes);
    actor.native=native ? await resolvedCloth(actor,url,digest,liveFit) : null;
    if(actor.native){
      fitting.fabric=null;
      for(const key of Object.keys(clips))clips[key].duration=actor.native.duration[key];
    }
    let active,lastTime;
    function pose(name,time) {
      const clip=clips[name];
      if (!clip) throw new Error('Unknown player motion '+name);
      if(actor.native){
        actor.motion=name;actor.time=time;
        return actor.native.sample(name,time);
      }
      if (active!==name) {
        mixer.stopAllAction();
        const action=mixer.clipAction(clip).reset();
        if (name.endsWith('_pose')) {
          action.setLoop(THREE.LoopOnce,1);
          action.clampWhenFinished=true;
        }
        // The recorded take entered non-idle clips after a 12-key blend.
        // Reproduce its calibrated target influence even on a cold start.
        action.setEffectiveWeight(name==='idle'?1:smooth(0,1,12/13)).play();
        active=name;
        lastTime=time;
      }
      actor.motion=name;
      actor.time=time;
      const held=name.endsWith('_pose');
      const sample=held?Math.min(clip.duration-1e-5,time):time;
      actor.phase=held ? sample/clip.duration : (sample/clip.duration)%1;
      mixer.setTime(sample);
      step(actor,Math.min(.08,Math.max(0,time-lastTime)));

      lastTime=time;
    }
    // Blend two frozen mixer samples in local quaternion space, preserving
    // leg support and root travel when a performance changes clips.
    function transition(from, time, to, t, duration=.5) {
      if(actor.native)return actor.native.bridge(from,to,t);
      const weight=smooth(0,1,t);
      active=null;
      mixer.stopAllAction();
      for(const [key,at,w] of [[from,time,1-weight],[to,0,weight]]) {
        const a=mixer.clipAction(clips[key]).reset();
        a.time=at%clips[key].duration;
        a.setEffectiveWeight(w).play();
      }
      mixer.update(0);
      const phase=(time/clips[from].duration)%1;
      const end=actor.travel[from]?.offset(phase)||[0,0], start=actor.travel[to]?.offset(0)||[0,0];
      actor.fade=[end.map((v,i)=>v*(1-weight)+start[i]*weight),from==='run'?flight(phase)*(1-weight):0];
      actor.weights={[from]:1-weight,[to]:weight}; actor.startPhase=phase;
      actor.time=time+t*duration;
      actor.motion=t<.5?from:to;
      actor.phase=t<.5?phase:0;
      step(actor,1/24);

      actor.fade=null;actor.weights=null;
    }
    // Use a continuous gait phase measured in strides. The two sources
    // have different right-foot midstance keys, so align those before mixing.
    const drive={phase:0,moving:0,running:0,clock:0};
    function resetDrive() {
      drive.phase=drive.moving=drive.running=drive.clock=0;
      actor.native?.releaseSoles();
      pose('idle',0);
    }
    function advance(dt,speedMPS,beltSpeed=0) {
      if(!Number.isFinite(dt)||dt<0||!Number.isFinite(speedMPS)||!Number.isFinite(beltSpeed))throw new RangeError('Finite time and speed required');
      if(!actor.native)throw new Error('Speed control requires the calibrated performance');
      const elapsed=Math.min(dt,.12);
      const speed=Math.abs(speedMPS);
      const idle=speed<.10;
      const step=actor.travel.walk.speed*clips.walk.duration;
      const stride=actor.travel.run.speed*clips.run.duration;
      const before=drive.moving;
      function follow(old,target,rate){
        return old+Math.max(-rate*elapsed,Math.min(rate*elapsed,target-old));
      }
      drive.clock+=elapsed;
      drive.moving=follow(drive.moving,smooth(.08,.84,speed),idle?8.8:7.7);
      drive.running=follow(drive.running,smooth(1.92,2.93,speedMPS),7.7);
      if(before<.001&&drive.moving>0)drive.phase=speedMPS>=0?.018:.045;
      const metres=step*(1-drive.running)+stride*drive.running;
      drive.phase=(drive.phase+1+(idle?0:speedMPS*elapsed/metres))%1;
      const wt=drive.phase*clips.walk.duration;
      const rt=((drive.phase+1-.055)%1)*clips.run.duration;
      const blendingIdle=drive.moving>.001&&drive.moving<.999;
      const blendingRun=drive.running>.001&&drive.running<.999;
      let motion=drive.moving<=.001?'idle':drive.running>=.999?'run':'walk';
      if(blendingIdle)motion='idle-to-walk';
      else if(blendingRun)motion='walk-to-run';
      const time=motion==='idle'?drive.clock%clips.idle.duration:motion==='run'?rt:wt;
      actor.native.stride(drive.clock,wt,rt,drive.moving,drive.running,elapsed,beltSpeed*elapsed);
      return {motion,time,rate:speedMPS/metres,referenceSpeed:actor.travel[motion]?.speed||0,transition:blendingIdle||blendingRun};
    }
    function dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      root.parent?.remove(root);
      model.traverse(o => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        for(const t of Object.values(o.material)) if(t?.isTexture) t.dispose();
        o.material.dispose();
        o.skeleton?.dispose?.();
      });
      state.delete(model);
    }
    pose('idle',0);
    return {root, clips, pose, advance, resetDrive, transition, travel:actor.travel, digest,
      actionLayers:actor.native?.actionLayers, get closure(){return actor.closure;},
      blink(amount){actor.closure=amount;fitting.blink(amount);},
      step:dt=>actor.native?pose(actor.motion,actor.time+dt):step(actor,dt),
      dress: flags=>{dress(actor,flags);actor.native?.refresh();return {...fitting.flags};},dispose};
  }
  return {load, preview, dress, step};
})();
