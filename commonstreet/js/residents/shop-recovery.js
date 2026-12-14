/* Optional review scene response. Attach once to a ready shop actor.
 * A rising startle cue carries sourceYaw in the same radians as visitor yaw.
 * The stock, swatches and sleeve keep their existing hand and cloth tracks. */
globalThis.ShopRecovery = (() => {
  const fits = new Map([
    // Miro checks the shelf again. Suki steadies the fan. Ivy keeps the
    // record moving towards its support while turning to listen.
    ['AH-R0046', {face:'Miro', turn:.33, settle:1.14, brake:.52}],
    ['AH-R0101', {face:'Suki', turn:.28, settle:1.29, brake:.61}],
    ['AH-R0384', {face:'Ivy', turn:.23, settle:1.45, brake:.27}]
  ]);
  const approaches = new WeakMap();
  const clamp = x => Math.max(-1, Math.min(1, x));
  function ease(a,b,t) {
    const u = Math.min(1, Math.max(0, (t-a)/(b-a)));
    return u*u*(3-2*u);
  }

  function attach(actor) {
    const fit = fits.get(actor?.root?.userData?.residentId);
    if (!fit || approaches.has(actor)) return;
    const head = actor.root.getObjectByName('Head');
    const face = actor.root.getObjectByName(fit.face);
    if (!head || !face?.morphTargetInfluences) return;
    const visitor = {previous: null, cue: null};
    approaches.set(actor, visitor);
    const advance = actor.update;
    let last = false, age = Infinity, bearing = 0;
    actor.update = function(dt, cue = {}) {
      if (actor.activity === 'released') return;
      if (visitor.cue !== null) {
        cue = {...cue, startle:true, sourceYaw:visitor.cue};
        visitor.cue = null;
      }
      const step = Number.isFinite(dt) ? Math.max(0, Math.min(.12,dt)) : 0;
      if (cue.startle && !last && age >= 2.25) {
        age = 0;
        const yaw = Number.isFinite(cue.sourceYaw) ? cue.sourceYaw : cue.yaw;
        bearing = Number.isFinite(yaw) ? clamp(yaw/.7) : 0;
      }
      last = !!cue.startle;
      // Ease off the work for a beat. Only advance the actor once so
      // the grip, wrist, coat and object see exactly the same instant.
      const mid = age + step/2;
      const slow = fit.brake*ease(.045,.18,mid)*(1-ease(.22,.69,mid));
      advance.call(actor,step*(1-slow),cue);
      age += step;
      if (age >= fit.settle) return;

      // The underlying take writes a fresh head rotation and facial weights
      // every step. Blend against that pose, including a concurrent greeting.
      const orient = ease(.09,.39,age)*(1-ease(.52,fit.settle,age));
      const recoil = ease(.035,.14,age)*(1-ease(.14,.45,age));
      const blink = ease(.015,.072,age)*(1-ease(.114,.205,age));
      head.rotation.x -= .073*recoil + .045*orient;
      head.rotation.y += clamp((.7*bearing-head.rotation.y)/fit.turn)*fit.turn*orient;
      head.rotation.z -= .038*recoil*bearing;
      const shape = face.morphTargetInfluences;
      shape[0] = Math.max(shape[0],blink);
      if (shape.length >= 4) {
        const glance = ease(.04,.16,age)*(1-ease(.38,fit.settle-.17,age));
        shape[2] *= (1-glance)*(1-blink);
        shape[3] = (shape[3]*(1-glance) + .74*bearing*glance*(1-shape[0]))*(1-blink);
      }
      actor.activity = age < .36 ? 'startle' : 'recover';
    };
  }
  // Trigger on a fast, visible approach across the personal-space boundary.
  // A blocked line of sight, a teleport or a missed sample breaks the track.
  function approach(actor,dt,visible,distance2,bearing) {
    const v = approaches.get(actor);
    if (!v) return;
    const before = v.previous;
    const d = visible && Number.isFinite(distance2) && distance2 >= 0 ? Math.sqrt(distance2) : null;
    v.previous = d;
    if (d === null || before === null || dt <= 0 || dt > .12 || !Number.isFinite(bearing)) return;
    const closing = (before-d)/dt;
    if (before > 1.85 && d <= 1.85 && closing > 3.2 && closing <= 10) v.cue = bearing;
  }
  return {attach, approach};
})();
