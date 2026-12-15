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
  }

  // Fit in bind space, normal to each radius bone. The bent scan was
  // pinched at the wrist. Ease its cross section into the palm, then turn
  // the last courses of the knit back inside a gathered, double cuff.
  function fitCuffs(object,ease) {
    const tee=object('RoseTee'), {position,uv}=tee.geometry.attributes;
    const shell=object('Windbreaker').geometry.attributes;
    const body=object('Ivy').geometry;
    const {position:skin,normal}=body.attributes;
    const adjusted=new Set();
    const dye=new THREE.BufferAttribute(new Float32Array(position.count*3).fill(1),3);
    const radial=new THREE.Vector3(), n=new THREE.Vector3();
    const edges=[];
    for(const side of ['R','L']){
      const hand=object('Hand'+side);
      const wrist=hand.getWorldPosition(new THREE.Vector3());
      const axis=hand.position.clone().normalize();
      function section(attr,i) {
        radial.fromBufferAttribute(attr,i).sub(wrist);
        const along=radial.dot(axis);
        radial.addScaledVector(axis,-along);
        return along;
      }
      for(let i=0;i<skin.count;i++){
        if(skin.getZ(i)<.25||skin.getZ(i)>.36||skin.getX(i)*wrist.x<=0)continue;
        const along=section(skin,i);
        const fit=ease(-.037,-.019,along)*ease(.041,.009,along);
        if(!fit)continue;
        const r=radial.length();
        radial.normalize();
        const width=.0215+.004*radial.y**2+.003*ease(.005,.026,along);
        adjusted.add(i);
        radial.multiplyScalar((width-r)*fit).add(n.fromBufferAttribute(skin,i));
        skin.setXYZ(i,radial.x,radial.y,radial.z);
      }
      for(let i=0;i<position.count;i++){
        if(position.getZ(i)<.18||position.getX(i)*wrist.x<=0)continue;
        const row=Math.round(uv.getY(i)/.06)-16;
        if(row<0||row>4)continue;
        section(position,i);
        radial.normalize();
        const rib=Math.cos(uv.getX(i)*28*Math.PI);
        const depth=[.056,.032,.014,.009,.012][row];
        const width=[.035,.033,.030,.025,.0226][row]+.004*radial.y**2*ease(0,3,row)
          +.0008*rib*ease(0,2,row)*(row===4?0:1);
        radial.multiplyScalar(width).add(wrist).addScaledVector(axis,-depth);
        position.setXYZ(i,radial.x,radial.y,radial.z);
        const value=(row===4?.56:.94)+.13*rib;
        dye.setXYZ(i,value,.16*value,.18*value);
      }
      // The final nylon course occupies row 1014 of the 1152 px atlas.
      // Include its UV seam copy. The rest of the baked coat runs freely.
      const rim=[];
      for(let i=0;i<shell.position.count;i++){
        if(shell.position.getZ(i)>.22&&shell.position.getX(i)*wrist.x>0&&
          Math.round(shell.uv.getY(i)*1152)===1014)rim.push(i);
      }
      edges.push(()=>{
        wrist.copy(hand.position);
        axis.copy(wrist).normalize();
        for(let bone=hand.parent;bone.isBone;bone=bone.parent){
          wrist.applyQuaternion(bone.quaternion).add(bone.position);
          axis.applyQuaternion(bone.quaternion);
        }
        for(const i of rim){
          const along=section(shell.position,i);
          const depth=Math.min(-.009,along);
          const width=.034+.003*ease(-.012,-.03,depth);
          radial.setLength(width+.13*(radial.length()-.044)).add(wrist).addScaledVector(axis,depth);
          shell.position.setXYZ(i,radial.x,radial.y,radial.z);
        }
      });
    }
    // At grazing angles the old radial approximation pointed behind the
    // palm and left a bright crescent. Average the actual bent triangles
    // across duplicated UV corners, keeping all other scan normals.
    const welded=new Map(),sums=new Map();
    for(const i of adjusted){
      const key=skin.getX(i)+','+skin.getY(i)+','+skin.getZ(i);
      if(!welded.has(key))welded.set(key,new THREE.Vector3());
      sums.set(i,welded.get(key));
    }
    const indices=body.index.array,base=new THREE.Vector3();
    for(let k=0;k<indices.length;k+=3){
      const a=indices[k],b=indices[k+1],c=indices[k+2];
      if(!adjusted.has(a)&&!adjusted.has(b)&&!adjusted.has(c))continue;
      base.fromBufferAttribute(skin,a);
      n.fromBufferAttribute(skin,b).sub(base).cross(radial.fromBufferAttribute(skin,c).sub(base));
      sums.get(a)?.add(n);
      sums.get(b)?.add(n);
      sums.get(c)?.add(n);
    }
    for(const [i,sum] of sums){
      sum.normalize();
      normal.setXYZ(i,sum.x,sum.y,sum.z);
    }
    tee.geometry.setAttribute('color',dye);
    tee.material.vertexColors=true;
    tee.geometry.computeVertexNormals();
    return ()=>{for(const fit of edges)fit();};
  }

  // Put the palms in the record's frame, then intersect the two arm-length
  // spheres. The original elbow supplies the bend direction, including the
  // small asymmetry between the high grip and the low one.
  function followRecord(object,side,ease) {
    const arm=object('Arm'+side),elbow=object('Elbow'+side),hand=object('Hand'+side);
    const record=object('Record'),shell=object('Windbreaker').geometry.attributes;
    const mount=hand.getWorldPosition(new THREE.Vector3()).sub(record.position);
    const pinch=new THREE.Vector3(.150,.054,0),roll=new THREE.Quaternion();
    const albumNormal=new THREE.Vector3(0,0,1);
    const upper=elbow.position.length(),lower=hand.position.length();
    const shoulder=new THREE.Vector3(),oldElbow=new THREE.Vector3(),nextElbow=new THREE.Vector3();
    const target=new THREE.Vector3(),line=new THREE.Vector3(),pole=new THREE.Vector3();
    const parent=new THREE.Quaternion(),humerus=new THREE.Quaternion(),radius=new THREE.Quaternion();
    const swing=new THREE.Quaternion(),bend=new THREE.Quaternion();
    const from=new THREE.Vector3(),to=new THREE.Vector3(),point=new THREE.Vector3();
    // The cut uses 21 rows from 524 to 1014 px. Match the correction
    // across UV duplicates and carry the underarm into the yoke, so the
    // raised knit sleeve doesn't poke through the front shoulder.
    const sleeve=[];
    for(let i=0;i<shell.position.count;i++){
      const row=Math.round((shell.uv.getY(i)*1152-524)*21/490);
      const x=shell.position.getX(i),y=shell.position.getY(i),z=shell.position.getZ(i);
      if(row>21||x*mount.x<=0)continue;
      const yoke=ease(.074,.165,Math.abs(x))*ease(1.044,1.185,y)*
        ease(1.40,1.33,y)*ease(-.08,.018,z);
      const weight=Math.max(yoke,ease(1,7,row));
      if(weight)sleeve.push({i,weight,fore:ease(8,15,row)});
    }
    return (lift,relax)=>{
      parent.identity();
      shoulder.copy(arm.position);
      for(let bone=arm.parent;bone.isBone;bone=bone.parent){
        shoulder.applyQuaternion(bone.quaternion).add(bone.position);
        parent.premultiply(bone.quaternion);
      }
      humerus.multiplyQuaternions(parent,arm.quaternion);
      radius.multiplyQuaternions(humerus,elbow.quaternion);
      oldElbow.copy(elbow.position).applyQuaternion(humerus).add(shoulder);
      target.copy(mount);
      // The low hand steadies the spine. Let the higher wrist settle
      // along the edge and turn around the thumb and index, in board space.
      if(side==='L'){
        roll.setFromAxisAngle(albumNormal,.108*relax);
        target.sub(pinch).applyQuaternion(roll).add(pinch);
        target.y-=.012*relax;
      }
      target.applyQuaternion(record.quaternion).add(record.position);
      line.subVectors(target,shoulder);
      const d=line.length(),along=(upper*upper-lower*lower+d*d)/(2*d);
      line.normalize();
      pole.subVectors(oldElbow,shoulder);
      pole.x+=Math.sign(mount.x)*.012*lift;
      pole.y+=.010*lift;
      pole.addScaledVector(line,-pole.dot(line)).normalize();
      nextElbow.copy(shoulder).addScaledVector(line,along)
        .addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
      swing.setFromUnitVectors(from.subVectors(oldElbow,shoulder).normalize(),
        to.subVectors(nextElbow,shoulder).normalize());
      bend.setFromUnitVectors(from.copy(hand.position).applyQuaternion(radius).normalize(),
        to.subVectors(target,nextElbow).normalize());
      humerus.premultiply(swing);
      radius.premultiply(bend);
      arm.quaternion.multiplyQuaternions(parent.invert(),humerus);
      elbow.quaternion.multiplyQuaternions(humerus.invert(),radius);
      hand.quaternion.multiplyQuaternions(radius.invert(),record.quaternion);
      if(side==='L')hand.quaternion.multiply(roll);
      for(const {i,weight,fore} of sleeve){
        point.fromBufferAttribute(shell.position,i);
        from.subVectors(point,oldElbow);
        to.copy(from).applyQuaternion(bend);
        from.applyQuaternion(swing).lerp(to,fore).add(nextElbow);
        point.lerp(from,weight);
        shell.position.setXYZ(i,point.x,point.y,point.z);
      }
    };
  }

  function presentation(object,ease) {
    const record=object('Record'),rest=record.position.clone();
    const arms=['R','L'].map(side=>followRecord(object,side,ease));
    let offered=0;

    fitBinding(object('RoseTee'));
    const gather=fitCuffs(object,ease);
    // The scan has opposing normals at a compressed UV seam around the
    // nape. Blend to the local neck radius inside that patch only.
    const {position:p,normal:n}=object('Ivy').geometry.attributes;
    const radial=new THREE.Vector3(),normal=new THREE.Vector3(),forward=new THREE.Vector3(0,0,1);
    for(let j=0;j<p.count;j++){
      // Soften the medial ridge and keep the registered irises still.
      const x=Math.abs(p.getX(j)),y=p.getY(j);
      if(y>1.58&&y<1.625&&x<.059&&p.getZ(j)>.04){
        const brow=ease(1.58,1.593,y)*ease(1.625,1.602,y)*ease(.059,.048,x)*
          ease(.04,.055,p.getZ(j));
        const medial=ease(.043,.014,x);
        p.setY(j,y+(.0037*medial-.0011)*brow);
        normal.fromBufferAttribute(n,j).lerp(forward,.30*brow*medial).normalize();
        n.setXYZ(j,normal.x,normal.y,normal.z);
      }
      if(p.getY(j)>1.47||p.getZ(j)>-.03)continue;
      radial.set(p.getX(j),0,p.getZ(j)+.045);
      const weight=ease(1.47,1.465,p.getY(j))*ease(-.03,-.042,p.getZ(j))*ease(.055,.05,radial.length());
      if(!weight)continue;
      normal.fromBufferAttribute(n,j).lerp(radial.normalize(),weight).normalize();
      n.setXYZ(j,normal.x,normal.y,normal.z);
    }
    // Transfer load to the wood before relaxing the grip.
    const hands=['R','L'].map((s,i)=>({
      sign:i?1:-1,thumb:object('Thumb'+s+'1'),ring:object('Ring'+s+'2'),
      outer:object('Little'+s+'1'),little:object('Little'+s+'2'),middle:object('Middle'+s+'2')
    }));
    return (t,dt,stopped,gaze,turn)=>{
      // Lift clear of the wood, then turn the back cover up to read.
      // The lower hand overtakes the higher one. Carry the board forward
      // through the turn so the wrists don't fold back against the arms.
      const lift=ease(0,.104,record.position.y-rest.y);
      record.rotation.set(record.rotation.x*.25+.194*turn,
        record.rotation.y*.54+.080*turn,record.rotation.z-.55*turn,'YXZ');
      record.rotation.reorder('XYZ');
      record.position.x-=.015*turn;
      record.position.z+=.017*lift+.111*turn;
      record.position.y+=.028*turn-.014*lift;
      // Pivot the offered title on its bottom edge.
      offered=THREE.MathUtils.clamp(offered+dt*(stopped>.48?1/.58:-1/.42),0,1);
      const show=ease(0,1,offered);
      if(show>0){
        const tip=.092*show;
        record.rotation.set(-tip,.23*gaze*show,0,'YXZ');
        record.rotation.reorder('XYZ');
        record.position.z+=.014*show;
        record.position.y=rest.y+.1575*(Math.cos(tip)-1)+.0025*Math.sin(tip);
      }
      // Zero is the take seam, inside the supported interval. The 24 Hz
      // board lands at 5 + 2/24 s and first clears the wood after .50 s.
      const time=t>4?t-6:t;
      const settle=ease(-.82,-.35,time)*(1-ease(.015,.42,time));
      // Follow the title as it tips toward the visitor. The high wrist
      // rises a little while the lower fingers steady the moving edge.
      for(const solve of arms)solve(lift,settle*(1-.38*show));
      gather();
      for(const {sign,thumb,ring,outer,little,middle} of hands){
        // First the high little finger uncurls, then its neighbour. The
        // low hand holds its purchase longer, and closes again first.
        const high=sign>0;
        const open=high ? settle : ease(-.66,-.32,time)*(1-ease(0,.30,time))*(1-.58*show);
        const trail=high ? ease(-.89,-.52,time)*(1-ease(.11,.48,time)) :
          ease(-.73,-.36,time)*(1-ease(.02,.39,time));
        // A small squeeze ahead of landing. The pads slide along the
        // printed face while the opposing thumb maintains purchase.
        const press=ease(3.68,4.79,t+.041*sign)*(1-ease(5.10,5.40,t));
        thumb.rotation.y=sign*(.042-.005*open-.003*press);
        middle.rotation.z=sign*.015*press;
        middle.rotation.y=sign*.018*open;
        ring.rotation.z=-sign*.027*press+(high?.105:-.038)*open;
        ring.rotation.y=(high?.185:-.064)*open;
        outer.rotation.z=(high?.158:-.062)*trail;
        outer.rotation.y=(high?.154:-.045)*trail;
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
    const facing=new THREE.Vector3(),basis=new THREE.Quaternion();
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
      const eyeYaw=present&&Number.isFinite(yaw)?THREE.MathUtils.clamp(yaw,-.65,.65):targetYaw;
      if(!present||near)eyes += (eyeYaw-eyes)*(1-Math.exp(-28*dt));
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
      const nod = present?0:ease(.21,.48,attention)*(1-ease(.48,.85,attention));
      head.rotation.y += (gaze-head.rotation.y)*interest + .026*Math.sin(2.43*elapsed)*(1-interest);
      head.rotation.x += (.024-head.rotation.x)*interest + .081*nod;
      waves.rotation.z += .004*Math.sin(elapsed*4.3)*Math.max(-4,Math.min(4,Number.isFinite(wind)?wind:0));
      // The eyes leave the guest before the chin. Keep the sleeve at
      // rest while the clerk checks its face, independent of visitor yaw.
      const release=present&&near?ease(glanceLimit-.11,glanceLimit+.11,glance)*ease(.15,.59,stopped):0;
      // Follow the print back through regrip, even after a short visit.
      const restTime=at/hz>4?at/hz-6:at/hz;
      const check=present?.78*ease(-.55,-.10,restTime)*(1-ease(.055,.30,restTime))*(1-focus)*(1-interest):0;
      lookDown+=(Math.max(release,check)-lookDown)*-Math.expm1(-10*dt);
      const settle=present?Math.min(1,lookDown+.22*(1-interest)*ease(.18,.44,stopped)):0;
      if(present){
        head.rotation.x+=.167*settle+.008*Math.sin(1.93*elapsed)*(1-interest);
        head.rotation.y=THREE.MathUtils.clamp(head.rotation.y,-.61,.61);
      }
      const shiftBlink=present?Math.abs(glance-glanceLimit-.04):Infinity;
      const blink = 1-ease(.014,.104,Math.min(shiftBlink,present?Infinity:Math.abs(attention-.09),
        Math.abs(elapsed%3.72-2.91)));
      glance+=dt;
      // Stop tracking the print just before the chin reaches the guest.
      const printWeight=present ? 1-ease(.03,.88,interest) : 1-interest;
      const read = ease(.31,1.23,at/hz)*(1-ease(4.17,4.91,at/hz))*printWeight;
      const turn=present ? ease(.78,2.32,at/hz)*(1-ease(2.53,4.23,at/hz)) : 0;
      const scan = .62*ease(1.74,1.89,at/hz)-.29-.55*ease(2.48,2.63,at/hz);
      let saccade=(eyes-gaze)*1.8+.16*eyes;
      if(present){
        // The neck and chest pitch forward while reading. Include them
        // when aiming a glance over the sleeve, even halfway through lift.
        head.rotation.x-=(.083+.115*turn)*read;
        head.rotation.z-=.118*turn*read;
        basis.identity();
        for(let bone=head.parent;bone.isBone;bone=bone.parent)basis.premultiply(bone.quaternion);
        // The shift supplies bearing alone. Approximate a standing guest's
        // eye height at the middle of the counter approach.
        facing.set(Math.sin(eyes),-.045,Math.cos(eyes)).applyQuaternion(basis.invert());
        const pitch=Math.atan2(-facing.y,facing.z);
        head.rotation.x+=(pitch-head.rotation.x)*(1-printWeight);
        // A full lateral key moves the iris 3.6 mm over an estimated
        // 12 mm radius. Use only the bearing the head has yet to cover.
        facing.applyQuaternion(basis.copy(head.quaternion).invert());
        saccade=Math.atan2(facing.x,facing.z)*(12/3.6)*Math.max(focus,interest);
      }
      saccade+=read*(scan+.19*turn)-.14*lookDown;
      face.morphTargetInfluences[0] = blink+(present?.065*interest*(1-blink):0);
      face.morphTargetInfluences[1] = interest*(present?.86+.14*ease(.16,.48,glance):.86+.14*nod);
      face.morphTargetInfluences[2] = Math.max((present?.72-.165*turn:1)*read,.66*lookDown)*(1-blink);
      face.morphTargetInfluences[3] = Math.max(-1,Math.min(1,saccade))*(1-blink);
      const n = rest.length;
      for (let i=0;i<n;i++) coord.array[i]=rest[i]+mix(deltas[n*f+i],deltas[n*k+i])/units;
      present?.(at/hz,dt,stopped,gaze,turn);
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
