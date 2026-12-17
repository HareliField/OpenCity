/* Mavis compares an unlabelled quay with the facing register. The fingertip,
 * curved paper and coat run on the same clock. The desk owns no duplicate book. */
globalThis.MavisYeo=(()=>{
  const id='AH-R0061';
  const folder='assets/residents/coastal-cast/'+id+'/';
  // The shop scripts precede core.js. Resolve the trial at acquisition so
  // the workshop and the live street can use the same fitted performance.
  function trialHands(){
    const params=typeof qp!=='undefined'?qp:typeof location!=='undefined'?new URLSearchParams(location.search):null;
    return params?.get('staff')==='trial'&&globalThis.MavisHands;
  }
  let active;

  function take(lease,model,buffer,hands) {
    const find=name=>model.getObjectByName(name);
    const coat=find('Raincoat'), face=find('Mavis'), head=find('Head');
    const puff=find('Puff'), pull=find('Zip'), neck=find('Neck'), collar=neck.position.clone();
    lease.atlas=find('Atlas');
    lease.page=find('Leaf');
    const {order,hz,frames,tag,anchor,units,leafUnits}=coat.userData;
    const bones=order.map(find);
    const delta=new Int16Array(buffer,4);
    function driver(mesh,begin,scale){
      const p=mesh.geometry.attributes.position;
      const rest=p.array.slice(),n=rest.length;
      p.setUsage(THREE.DynamicDrawUsage);
      mesh.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
      return {
        end:begin+n*frames.length,values:p.array,
        update(a,b,k,correct){
          for(let j=0;j<n;j++){
            const left=delta[begin+a*n+j],right=delta[begin+b*n+j];
            p.array[j]=rest[j]+(left+k*(right-left))/scale;
          }
          if(correct)correct(p.array,phase);
          p.needsUpdate=true;
          if(mesh!==coat||!hands)mesh.geometry.computeVertexNormals();
        }
      };
    }
    const canvas=driver(coat,0,units);
    const page=driver(lease.page,canvas.end,leafUnits);
    if(new DataView(buffer).getUint32(0,true)!==tag||page.end!==delta.length){
      throw new Error('Mavis needs the matching cloth and paper track');
    }
    model.traverse(obj=>{
      if(!obj.isMesh)return;
      obj.frustumCulled=false;
      obj.castShadow=obj.receiveShadow=true;
    });
    const smooth=(a,b,x)=>{
      const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
      return t*t*(3-2*t);
    };
    let phase=0,elapsed=0,pace=1,focus=0,look=0,lead=0,breath=7,jolt=6;
    let seen=false,loud=false,cycle=0;
    const motion=hands?fitReader(model,lease,hands):null;
    const listen=motion&&hands.attention();
    const steady=motion&&hands.steady(model,lease,coat,face);
    const charts=motion&&globalThis.AtlasDesk?.chartTrial?hands.charts(model,lease,coat,face,head):null;
    const turn=t=>smooth(2.94,4.39,t)*(1-smooth(5.31,6.81,t));
    function update(seconds,{near=false,yaw=0,wind=0,startle=false,sourceYaw}={}){
      const dt=Number.isFinite(seconds)?Math.max(0,Math.min(.12,seconds)):0;
      const yaw0=Math.max(-.80,Math.min(.80,Number.isFinite(yaw)?yaw:0));
      elapsed+=dt;
      breath+=dt;
      jolt+=dt;
      if(near&&!seen&&breath>3.2)breath=0;
      if(startle&&!loud&&jolt>1.3)jolt=0;
      seen=!!near;
      loud=!!startle;
      const notice=near?1-smooth(1.21,2.42,breath):0;
      const catchBreath=smooth(0,.088,jolt)*(1-smooth(.16,1.2,jolt));
      const listening=Math.max(notice,catchBreath);
      focus+=(listening-focus)*(1-Math.exp(-6.2*dt));
      look+=(yaw0-look)*(1-Math.exp(-5.4*dt));
      lead+=(yaw0-lead)*(1-Math.exp(-30*dt));
      const flat=phase<2.94||phase>6.81||(phase>4.39&&phase<5.31);
      // A sheet released into its turn has to land. Only slow the search
      // to listen or wait when the atlas is supported by the table.
      const pause=!motion&&flat?Math.max(focus,1-smooth(.18,.81,jolt)):0;
      const rest=smooth(6.92,7.48,phase)*(1-smooth(7.64,8,phase));
      const normal=1-.38*rest*(.63+.37*Math.cos(2.41*cycle))+.024*Math.sin(elapsed*1.78);
      pace+=((1-.92*pause)*normal-pace)*(1-Math.exp(-8*dt));
      const step=dt*Math.max(flat ? .064 : .83,pace);
      const advance=listen?listen.advance(phase,step,dt,charts?.active?0:notice,jolt):step;
      phase+=charts?charts.step(phase,advance,dt):advance;
      if(phase>=frames.length/hz){phase-=frames.length/hz;cycle++;}
      const position=phase*hz;
      const a=Math.floor(position),b=(a+1)%frames.length,k=position-a;
      const read=j=>frames[a][j]+k*(frames[b][j]-frames[a][j]);
      for(let i=0;i<bones.length;i++){
        const j=3*i;
        bones[i].rotation.set(read(j),read(j+1),read(j+2));
      }
      canvas.update(a,b,k,listen?.clasp);
      page.update(a,b,k,listen?.curl);
      pull.position.fromArray(canvas.values,3*anchor);
      pull.rotation.x=-.116-.055*Math.sin(elapsed*4.1);
      pull.rotation.z=.042*Math.cos(elapsed*3.9);
      const blink=Math.min(Math.abs(breath-.125),Math.abs(jolt-.074),Math.abs(elapsed%4.27-2.45));
      const lids=face.morphTargetInfluences;
      const turnPage=turn(phase);
      const track=smooth(.27,1.32,phase)*(1-smooth(2.22,2.69,phase));
      const inhale=smooth(.19,.49,breath)*(1-smooth(.49,1.22,breath));
      const lean=smooth(.077,.16,neck.rotation.x);
      neck.position.copy(collar);
      neck.position.y+=.026*lean;
      neck.position.z+=.027*lean;
      head.rotation.x-=.096*lean;
      head.rotation.y+=(look-head.rotation.y)*focus + .185*catchBreath;
      head.rotation.x+=(.02-head.rotation.x)*focus-.078*catchBreath-.046*inhale;
      head.rotation.z+=.047*catchBreath+.015*Math.sin(1.42*elapsed);
      puff.rotation.z+=.036*catchBreath*Math.sin(14*jolt)+.003*Math.max(-4,Math.min(4,Number.isFinite(wind)?wind:0))*Math.sin(2*elapsed);
      lids[0]=1-smooth(.016,.11,blink);
      lids[1]=notice*(.39+.36*inhale)*(1-catchBreath);
      lids[2]=(1-focus)*(1-lids[0])*(.48+.44*track);
      lids[3]=(1-lids[0])*Math.max(-1,Math.min(1,1.45*(lead-look)+.23*look+.34*track-.23*turnPage));
      const brace=listen?.support(phase,dt,charts);
      motion?.update({brace,support:listen,pressure:listen.pressure,phase,dt,focus,turnPage,track,near,yaw:yaw0,sourceYaw,jolt,breath,
        headPitch:read(bones.indexOf(head)*3)-.096*lean,headYaw:read(bones.indexOf(head)*3+1)});
      lease.phase=phase;
      lease.turn=turnPage;
      steady?.(brace);
      const choice=charts?.pose();
      // Both sleeves have now been fitted to the same fresh coat sample.
      if(hands)coat.geometry.computeVertexNormals();
      motion?.shade();
      lease.activity=choice||(jolt<.33?'startle':jolt<1.24?'recover':focus>.5?'listen':
        phase<.55?'study':phase<2.32?'trace':phase<2.94?'lift':
        phase<4.39?'turn':phase<5.31?'register':phase<6.81?'return':'study');
    }
    update(0);
    return update;
  }

  function acquire(){
    if(active)return null;
    const hands=trialHands();
    const root=new THREE.Group();
    root.name='Mavis Yeo';
    root.userData.residentId=id;
    const controller=new AbortController();
    let asset,perform;
    const lease=active={
      root,phase:0,turn:0,activity:'loading',atlas:null,page:null,
      update(dt,cue){perform?.(dt,cue);},
      release(){
        if(active!==lease)return;
        active=null;
        controller.abort();
        root.parent?.remove(root);
        root.clear();
        asset?.dispose();
        asset=perform=lease.atlas=lease.page=null;
        lease.activity='released';
      }
    };
    const character=ResidentAssets.load(folder+(hands?'mavis-hands.glb':'mavis.glb')).then(model=>{
      if(active===lease)asset=model;
      else model.dispose();
    });
    const paper=fetch(folder+'jacket.bin',{signal:controller.signal}).then(response=>{
      if(!response.ok)throw new Error('Atlas cache unavailable ('+response.status+')');
      return response.arrayBuffer();
    });
    lease.ready=Promise.all([character,paper]).then(([,buffer])=>{
      if(active!==lease)return null;
      perform=take(lease,asset.scene,buffer,hands);
      root.add(asset.scene);
      return lease;
    }).catch(error=>{
      if(active!==lease)return null;
      lease.release();
      throw error;
    });
    return lease;
  }
  // Optional trial only. Fit to the current leaf after its decoded update.
  function ease(a,b,x) {
    const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function fitReader(model,actor,hands) {
    const get=name=>model.getObjectByName(name);
    const body=get('Mavis'),head=get('Head'),neck=get('Neck');
    const {skinIndex}=body.geometry.attributes,faces=body.geometry.index.array;
    const sheet=actor.page.geometry.attributes.position;
    // The matching physical packet has two printed sides, 13 rows by 33 columns.
    if(get('Raincoat').userData.tag!==268733886 || sheet.count!==858)return;
    const tri=new THREE.Triangle(),target=new THREE.Vector3(),closest=new THREE.Vector3();
    const shift=new THREE.Vector3(),basis=new THREE.Quaternion();
    const from=new THREE.Vector3(),to=new THREE.Vector3();
    function hand(label,start,end) {
      const wrist=get('Hand'+label),rest=wrist.position.clone();
      const digits=['Index','Middle','Ring','Little','Thumb'].map(name=>
        [1,2,3].map(i=>get(name+label+i)));
      const pad=body.skeleton.bones.indexOf(digits[0][2]);
      const points=new Map(),surface=[];
      const initial=new THREE.Vector3(),tangent=new THREE.Vector3(),down=new THREE.Vector3();
      const at=i=>{
        if(!points.has(i))points.set(i,new THREE.Vector3());
        return points.get(i);
      };
      for(let j=0;j<faces.length;j+=3){
        const a=faces[j],b=faces[j+1],c=faces[j+2];
        if(skinIndex.getX(a)===pad||skinIndex.getX(b)===pad||skinIndex.getX(c)===pad)
          surface.push([at(a),at(b),at(c)]);
      }
      // Fit the distal pad against both sides of the decoded paper seam. Directions
      // are measured in actor space and mapped back through the dressed forearm.
      function seat(t) {
        model.updateMatrixWorld(true);
        for(const [id,v] of points)body.boneTransform(id,v);
        let best=.012**2;
        shift.set(0,0,0);
        for(const side of [0,429]){
          for(const i of [31,30,29]){
            from.fromBufferAttribute(sheet,i+side);
            to.fromBufferAttribute(sheet,i+side+1);
            const xmin=Math.min(from.x,to.x),xmax=Math.max(from.x,to.x);
            const ymin=Math.min(from.y,to.y),ymax=Math.max(from.y,to.y);
            for(const [a,b,c] of surface){
              const r=Math.sqrt(best);
              if(Math.max(a.z,b.z,c.z)<from.z-r ||
                 Math.max(a.x,b.x,c.x)<xmin-r || Math.min(a.x,b.x,c.x)>xmax+r ||
                 Math.max(a.y,b.y,c.y)<ymin-r || Math.min(a.y,b.y,c.y)>ymax+r)continue;
              tri.a=a;tri.b=b;tri.c=c;
              for(let j=0;j<=34;j++){
                target.lerpVectors(from,to,j/34);
                tri.closestPointToPoint(target,closest);
                const d=closest.distanceToSquared(target);
                if(d<best){best=d;shift.subVectors(target,closest);}
              }
            }
          }
        }
        const distance=Math.sqrt(best);
        const amount=ease(start-.065,start,t)*(1-ease(end,end+.060,t));
        const age=t-start;
        const reserve=ease(.005,.044,age)*(1-ease(.525,.60,age));
        const clearance=.00017+.00018*reserve+(label==='L'?.00016*(1-ease(start+.087,start+.124,t)):0);
        const length=Math.min(.0048,Math.max(0,distance-clearance))*amount;
        shift.setLength(length);
        // Unload the top, roll around the near edge, then support the
        // underside. This is a sliding contact, not a fixed point on the page.
        if(age>-.042&&age<.587){
          initial.copy(shift);
          const load=ease(.025,.119,age)*(1-ease(.382,.56,age));
          const insert=ease(.121,.188,age)*(1-ease(.20,.37,age));
          from.fromBufferAttribute(sheet,31);
          to.fromBufferAttribute(sheet,32);
          tangent.fromBufferAttribute(sheet,30);
          tangent.subVectors(to,tangent).normalize();
          down.set(tangent.y,-tangent.x,0).normalize().multiplyScalar(label==='R'?-1:1);
          let lead=-Infinity;
          for(const p of points.values())lead=Math.max(lead,p.z);
          const depth=.0042*insert;
          // Clip the triangles of the actual pad at the loaded depth. Use
          // the limiting point on the clipped edges, including any point
          // between vertices. Always sample the first fraction of a mm.
          const clip=lead-Math.max(.00028+.00032*ease(.209,.32,age),depth);
          let limit=Infinity;
          for(const triangle of surface)for(let j=0;j<3;j++){
            const a=triangle[j],b=triangle[(j+1)%3];
            if(a.z<clip)continue;
            const low=down.dot(a);
            limit=Math.min(limit,low);
            if(b.z<clip)limit=Math.min(limit,low+(down.dot(b)-low)*(a.z-clip)/(a.z-b.z));
          }
          const roll=ease(.013,.060,age)*(1-ease(.41,.53,age));
          const margin=.00020+roll*(1-insert)*.00042;
          const relief=.00047+.00036*(1-insert)+.00032*ease(.201,.33,age)*(1-ease(.36,.39,age));
          shift.copy(down).multiplyScalar(down.dot(from)-limit+relief);
          shift.z=from.z-lead+depth-margin;
          shift.lerp(initial,1-load);
          if(!depth){
            const approach=ease(-.042,.003,age)*(1-ease(.526,.587,age));
            const recess=from.z-lead-.00012-.00051*ease(.001,.045,age);
            shift.z+=Math.min(0,recess-shift.z)*approach;
          }
        }
        if(shift.lengthSq()>0){
          model.getWorldQuaternion(basis);
          // Lift off from the near side. If the last guide reaches past the
          // edge, a slow frame can otherwise carry the paper through the pad.
          if(t>end-.036){
            let front=-Infinity;
            for(const p of points.values())front=Math.max(front,p.z);
            shift.z=Math.min(shift.z,from.z-.00006-front);
          }
          shift.applyQuaternion(basis);
          wrist.parent.getWorldQuaternion(basis);
          wrist.position.add(shift.applyQuaternion(basis.invert()));
        }
      }
      return function pose(t,recoil,settled,support) {
        wrist.position.copy(rest);
        const grip=ease(start-.21,start+.04,t)*(1-ease(end,end+.22,t));
        const lift=ease(start+.03,start+.39,t)*(1-ease(end-.14,end+.07,t));
        const release=ease(end-.03,end+.10,t)*(1-ease(end+.10,end+.46,t));
        // Keep the loaded index aligned with the book as the other fingers
        // lift in succession. The native thumb is already opposed at rest.
        hands.pose(digits,label,t,grip,lift,release,settled,recoil,support);
        wrist.rotation.x+=hands.rest(label,t,settled);
        const reach=hands.trace(label,t);
        const offset=support.offset;
        if(reach||grip&&offset.lengthSq()){
          model.getWorldQuaternion(basis);
          shift.copy(offset).multiplyScalar(grip).setZ(offset.z*grip+reach).applyQuaternion(basis);
          wrist.parent.getWorldQuaternion(basis);
          wrist.position.add(shift.applyQuaternion(basis.invert()));
        }
        if(t>start-.065 && t<end+.060)seat(t);
      };
    }
    const regard=hands.regard(model,head);
    const shade=hands.contact(model,body,actor.atlas,actor.page);
    const right=hand('R',2.94,3.598),left=hand('L',5.31,5.997);
    let bearing=0,eyes=0,headTurn=0,neckTurn=0,weight=0;
    function update({brace,support,pressure,phase,dt,focus,turnPage,track,near,yaw,sourceYaw,jolt,breath,headPitch,headYaw}){
      if(jolt===0)bearing=Math.max(-.65,Math.min(.65,Number.isFinite(sourceYaw)?sourceYaw:yaw));
      const surprise=ease(.02,.13,jolt)*(1-ease(.36,1.15,jolt));
      const notice=near?1-ease(1.21,2.42,breath):0;
      const goal=yaw*notice+(1-notice)*bearing*surprise;
      const recoil=ease(.055,.18,jolt)*(1-ease(.18,.60,jolt));
      eyes+=(goal-eyes)*(1-Math.exp(-34*dt));
      headTurn+=(goal-headTurn)*(1-Math.exp(-7.5*dt));
      neckTurn+=(headTurn-neckTurn)*(1-Math.exp(-8*dt));
      weight+=(focus-weight)*(1-Math.exp(-12*dt));
      const lids=body.morphTargetInfluences;
      lids[2]=(1-lids[0])*(1-Math.max(notice,surprise,focus))*(.48+.44*track);
      lids[3]=(1-lids[0])*Math.max(-1,Math.min(1,1.6*(eyes-headTurn)+.25*eyes+
        (1-focus)*(.34*track-.23*turnPage)));
      head.rotation.x=headPitch*(1-weight)+.02*weight-.062*recoil;
      head.rotation.y=headYaw*(1-weight)+.76*headTurn;
      neck.rotation.y+=.24*neckTurn;
      neck.rotation.x-=.026*weight;
      regard(headTurn,weight);
      const pause=.52*ease(.09,.26,breath)*(1-ease(.26,.65,breath));
      right(phase,Math.max(pause,recoil),pressure,support);
      left(phase,Math.max(pause,recoil)*(1-brace),Math.max(brace,pressure),support);
    }
    return {update,shade};
  }
  return {id,acquire};
})();
