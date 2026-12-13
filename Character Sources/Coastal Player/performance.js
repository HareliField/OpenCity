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
