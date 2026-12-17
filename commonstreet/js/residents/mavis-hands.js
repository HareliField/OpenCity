/* Mavis Yeo • fitted hands on the passage shop trial. The local rig follows
 * the original sleeve and leaf take. Lengths are metres, time in seconds. */
globalThis.MavisHands=(()=>{
  function smooth(a,b,x) {
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  }

  // A visitor may interrupt a trace, but not leave a hand reaching through
  // the air or a turning sheet poised unsupported. Finish that movement,
  // keep its exact resting phase, and release the hold after the gaze.
  function attention() {
    let wait=0,pressure=0,settleClock=0,brace=0;
    const offset=new THREE.Vector3(),arrival=[0,0,0,0];
    return {
      advance(t,step,dt,notice,jolt){
        if(notice>.12||jolt<.73)wait=.26;
        else wait=Math.max(0,wait-dt);
        const held=wait>0;
        const floor=t<.16?0:t<2.14?.69:t<=2.94?2.94:t<4.8?4.39:t<=5.31?5.31:6.94;
        pressure+=(Number(held)-pressure)*(1-Math.exp(-dt*(held?8:6)));
        // Fingers arrive in succession once the index has reached support.
        settleClock=held&&t>=floor?settleClock+dt:0;
        for(let i=1;i<=3;i++){
          const load=smooth(.018+.097*(i-1),.24+.122*(i-1),settleClock);
          arrival[i]=Math.max(load,arrival[i]*Math.exp(-dt*(11-1.5*i)));
        }
        // Give the loaded edge time to curl before the arm carries it up.
        const start=t<4.5?2.94:5.31;
        const fold=smooth(-.056,-.005,t-start)*(1-smooth(.081,.2,t-start));
        const pace=step*(1-.48*fold);
        // Wait for the resting hand to clear the leaf before its next turn.
        if(brace&&!held)return Math.min(pace,Math.max(0,4.78-t));
        return held?Math.min(pace,Math.max(0,floor-t)):pace;
      },
      support(t,dt,charts){
        // Do not pin a moving page. The guest can leave early or open
        // Charts while the left hand is still on its way to the illustration.
        const down=t>=4.39&&t<=4.78&&(charts?.active||wait>0);
        brace=Math.max(0,Math.min(1,brace+(down?dt/.43:-dt/.36)));
        return this.brace;
      },
      offset,arrival,clasp,
      get brace(){return smooth(0,1,brace);},
      curl(points,t){curl(points,t,offset);},
      get pressure(){return pressure;}
    };
  }

  function pose(digits,label,t,grip,lift,release,pressure,recoil,support){
    const s=label==='L'?1:-1;
    const trace=s>0?smooth(.13,.65,t)*(1-smooth(2.15,2.8,t)):0;
    // Follow the paper with the index while the other digits gather, then
    // soften successively. Knuckles straighten before the distal pads do.
    const contact=Math.max(trace,grip);
    const start=s<0?2.94:5.31,age=t-start;
    const loaded=smooth(.015,.11,age)*(1-smooth(.35,.52,age));
    const press=smooth(-.24,-.03,age)*(1-smooth(.08,.21,age));
    const flex=.042*grip+.027*lift+.084*release;
    const index=digits[0],thumb=digits[4];
    index[0].rotation.set(-.52*flex-.103*press+.012*loaded,.115*s*loaded,0);
    index[1].rotation.set(.71*flex+.185*press+.247*loaded,0,0);
    index[2].rotation.set(.69*flex+.128*press+.119*loaded,0,0);
    for(let i=1;i<=3;i++){
      const [base,hinge,end]=digits[i];
      const rise=Math.max(grip,trace*(1-.85*pressure));
      const arc=.135+.028*i+.089*lift+.093*release-.043*pressure;
      const load=(.101+.012*i)*rise;
      const supportAtRest=label==='L'?
        Math.max(support.brace,1-smooth(.08,.16,t)+smooth(2.86,3.05,t)*(1-smooth(4.69,4.8,t))+smooth(6.72,6.93,t)):
        1-smooth(2.32,2.42,t)+smooth(4.26,4.37,t);
      const seat=label==='L'?Math.max(support.arrival[i],support.brace):support.arrival[i];
      const drop=supportAtRest*([0,.047,.018,.062][i]+seat*[0,.060,.035,.092][i])+
        trace*seat*[0,.117,.065,.18][i];
      const gather=(.3+.70*seat)*(1-grip);
      base.rotation.set(-.083-load-.025*recoil+drop,s*(.009-.027*i-.02*i*gather),0);
      // Release the little finger first. Ease each remaining segment
      // independently before the hand returns to the supporting surface.
      const delay=(3-i)*.047;
      const fold=smooth(-.20+delay,.035+delay,age)*(1-smooth(.42+delay,.69+delay,age));
      const uncurl=smooth(.42+delay,.57+delay,age)*(1-smooth(.62+delay,.91+delay,age));
      const activeTrace=trace*(1-seat);
      const give=(.153+.068*i)*fold+.057*i*activeTrace-.085*uncurl;
      base.rotation.x-=.40*give;
      hinge.rotation.set(arc+give,0,0);
      end.rotation.set(.51*arc+.49*give,0,0);
    }
    thumb[0].rotation.set(.041*(1-contact),s*(.057+.086*grip+.02*loaded),0);
    thumb[1].rotation.set(.054*grip,0,0);
    thumb[2].rotation.set(.043*lift,0,0);
  }
  function trace(label,t) {
    // The loaded pad lies behind the furthest tip. Follow the pencilled
    // line with the pad, with the extra reach gone before the sheet lifts.
    return label==='L'?.004*smooth(.31,.67,t)*(1-smooth(2.15,2.62,t)):0;
  }
  function rest(label,t,pressure){
    // The fingers over the margin never follow this rotation into the book.
    const range=(a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
    if(label==='R'){
      const beside=range(.09,.90,2.16,2.76),far=range(4.27,4.79,6.31,7.74);
      const drop=.0048+.0077*beside+.023*far;
      return (1-range(2.34,2.42,4.26,4.36))*drop*(.71+.29*pressure);
    }
    const free=1-Math.max(range(.10,.16,2.87,2.94),range(4.69,4.8,6.63,6.9));
    const lower=range(2.23,3.39,4.38,5.07);
    return free*(.0042+.081*(1-lower))*(.42+.58*pressure);
  }
  // The first six centimetres of the near corner bend under the pad.
  // Rotate successive material segments without stretching the print.
  function curl(p,t,offset){
    const start=t<4.5?2.94:5.31;
    const tau=t-start;
    const amount=smooth(-.022,.096,tau)*(1-smooth(.11,.31,tau));
    offset.set(0,0,0);
    const sign=start===2.94?-1:1;
    // Load the fore-edge, then draw the pad inwards through the first fold.
    offset.x=sign*.0044*smooth(-.096,-.021,tau)*(1-smooth(-.01,.089,tau));
    if(!amount)return;
    const drag=-.0015*amount;
    const probe=31*3;
    offset.x-=p[probe];offset.y=-p[probe+1];offset.z=-p[probe+2];
    for(let face=0;face<2;face++)for(let row=0;row<5;row++){
      const pressure=amount*(1-smooth(0,5,row));
      let i=3*(face*429+row*33+24);
      let x=p[i],y=p[i+1];
      for(let k=1;k<=8;k++){
        const oldX=p[i+3],oldY=p[i+4];
        const angle=sign*.62*pressure*(k/8)**1.9;
        const c=Math.cos(angle),s=Math.sin(angle);
        p[i+3]=p[i]+c*(oldX-x)-s*(oldY-y);
        p[i+4]=p[i+1]+s*(oldX-x)+c*(oldY-y);
        p[i+5]-=drag*smooth(0,8,k)*(1-smooth(0,5,row));
        i+=3;x=oldX;y=oldY;
      }
    }
    offset.x+=p[probe];offset.y+=p[probe+1];offset.z+=p[probe+2];
  }

  // Last eleven rings in the validated coat packet are the placket cord.
  // Fit ten equal segments along a hanging arc between the two sewn points.
  function clasp(p){
    const a=new THREE.Vector3().fromArray(p,3*524);
    const b=new THREE.Vector3().fromArray(p,3*548);
    const along=b.clone().sub(a),span=along.length();
    along.normalize();
    const down=new THREE.Vector3(0,-.76,.65);
    down.addScaledVector(along,-down.dot(along)).normalize();
    const binormal=new THREE.Vector3().crossVectors(down,along).normalize();
    const radius=.0025,link=.0166;
    let lo=0,hi=Math.PI;
    for(let j=0;j<16;j++){
      const m=.5*(lo+hi);
      if(link*Math.sin(m)/Math.sin(m/10)>span)lo=m;
      else hi=m;
    }
    const half=.5*(lo+hi);
    const r=.5*link/Math.sin(half/10);
    const centre=a.clone().lerp(b,.5);
    const ring=new THREE.Vector3(),axis=new THREE.Vector3(),v=new THREE.Vector3();
    for(let i=0;i<=10;i++){
      const angle=half*(i/5-1),co=Math.cos(angle),si=Math.sin(angle);
      ring.copy(centre).addScaledVector(along,r*si).addScaledVector(down,r*(co-Math.cos(half)));
      axis.copy(down).multiplyScalar(co).addScaledVector(along,si);
      for(let j=0;j<6;j++){
        const u=j*Math.PI/3;
        v.copy(ring).addScaledVector(axis,-radius*Math.cos(u)).addScaledVector(binormal,-radius*Math.sin(u));
        v.toArray(p,p.length-198+18*i+3*j);
      }
    }
  }

  // Occlusion is in the book's local coordinates. The pad markers follow
  // the skinned tips and cast only a short contact shadow on the two pages.
  function contact(model,body,book,leaf){
    const {position,skinIndex}=body.geometry.attributes;
    const pads=[],ids=[];
    for(const side of ['L','R'])for(const finger of ['Index','Middle','Ring','Little']){
      const joint=body.skeleton.bones.findIndex(b=>b.name===finger+side+'3');
      let lowest=Infinity,pad=-1;
      for(let i=0;i<position.count;i++){
        if(skinIndex.getX(i)===joint&&position.getY(i)<lowest){
          pad=i;lowest=position.getY(i);
        }
      }
      if(pad<0)return ()=>{};
      pads.push(new THREE.Vector3());ids.push(pad);
    }
    for(const m of new Set([book.material,leaf.material])){
      const before=m.onBeforeCompile;
      m.onBeforeCompile=function(shader,renderer){
        before.call(this,shader,renderer);
        shader.uniforms.readerPads={value:pads};
        shader.vertexShader='varying vec3 bookPoint;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\nbookPoint=position;');
        shader.fragmentShader='varying vec3 bookPoint; uniform vec3 readerPads[8];\n'+shader.fragmentShader.replace(
          '#include <map_fragment>',`#include <map_fragment>
          float contactShade=0.;
          for(int pad=0;pad<8;pad++){
            vec3 d=bookPoint-readerPads[pad];
            contactShade=max(contactShade,1.-smoothstep(0.,0.00018,dot(d,d)));
          }
          diffuseColor.rgb*=1.-.32*contactShade;`);
      };
      m.customProgramCacheKey=()=> 'mavis-book-contact';
    }
    return function(){
      model.updateMatrixWorld(true);
      for(let i=0;i<ids.length;i++)body.boneTransform(ids[i],pads[i]);
    };
  }

  // The reading take bends the torso and neck independently. Resolve the
  // visitor bearing in the parent's frame before turning the head.
  function regard(model,head){
    const forward=new THREE.Vector3(),target=new THREE.Vector3();
    const rotation=new THREE.Quaternion(),delta=new THREE.Quaternion();
    return function(turn,weight){
      if(weight<.002)return;
      const y=Math.sin(turn),z=Math.cos(turn);
      target.set(y,-.06,z).normalize();
      target.applyQuaternion(model.getWorldQuaternion(rotation));
      target.applyQuaternion(head.parent.getWorldQuaternion(rotation).invert());
      forward.set(0,0,1).applyQuaternion(head.quaternion);
      delta.setFromUnitVectors(forward,target);
      head.quaternion.premultiply(rotation.identity().slerp(delta,weight));
    };
  }
  // Match a loaded pad to a material point while moving the complete
  // forearm, including both sides of the garment seam, with the wrist.
  function armFit(model,coat,body,side){
    const find=name=>model.getObjectByName(name+side);
    const arm=find('Arm'),elbow=find('Elbow'),wrist=find('Hand');
    const {skinIndex,position}=body.geometry.attributes;
    const joint=body.skeleton.bones.indexOf(model.getObjectByName('Index'+side+'3'));
    let pad=-1;
    for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===joint&&(pad<0||position.getY(i)<position.getY(pad)))pad=i;
    if(pad<0||coat.geometry.attributes.position.count!==3605)return;
    const [first,cap,seam]=side==='L'?[1629,3004,3031]:[2301,3057,3085];
    const V=THREE.Vector3,Q=THREE.Quaternion;
    return function(mark,progress,clearance){
      model.updateMatrixWorld(true);
      const local=node=>model.worldToLocal(node.getWorldPosition(new V()));
      const S=local(arm),E=local(elbow),W=local(wrist);
      const delta=mark.clone().sub(body.boneTransform(pad,new V())).multiplyScalar(progress);
      delta.y+=clearance*4*progress*(1-progress);
      const next=W.clone().add(delta);
      // Two fixed links. Keep the elbow on its original side of the reach.
      const axis=next.clone().sub(S),d=axis.length();
      axis.normalize();
      const upper=E.clone().sub(S),fore=W.clone().sub(E);
      const along=(upper.lengthSq()-fore.lengthSq()+d*d)/(2*d);
      const height=Math.sqrt(Math.max(0,upper.lengthSq()-along*along));
      const pole=upper.clone().addScaledVector(axis,-upper.dot(axis)).setLength(height);
      const bend=S.clone().addScaledVector(axis,along).add(pole);
      const turn=(from,to)=>new Q().setFromUnitVectors(from.normalize(),to.normalize());
      const qA=turn(upper,bend.clone().sub(S)),qE=turn(fore,next.clone().sub(bend));
      const inv=model.getWorldQuaternion(new Q()).invert();
      const rotation=node=>node.getWorldQuaternion(new Q()).premultiply(inv);
      const before=rotation(arm.parent),A=rotation(arm).premultiply(qA);
      const B=rotation(elbow).premultiply(qE),hand=rotation(wrist);
      arm.quaternion.copy(before.invert().multiply(A));
      elbow.quaternion.copy(A.invert().multiply(B));
      wrist.quaternion.copy(B.invert().multiply(hand));

      // Sleeve rings and UV seam copies in the validated coat packet.
      // Taper to the original shoulder seam and blend at the elbow.
      const p=coat.geometry.attributes.position;
      const a=new V(),b=new V(),v=new V();
      for(let ring=0;ring<=20;ring++){
        const shoulder=smooth(0,5,ring),joint=smooth(6,15,ring);
        for(let i=first+ring*32,end=i+32;i<end;i++){
          v.fromBufferAttribute(p,i);
          a.copy(v).sub(S).applyQuaternion(qA).add(S);
          b.copy(v).sub(E).applyQuaternion(qE).add(bend);
          v.lerp(a.lerp(b,joint),shoulder);
          p.setXYZ(i,v.x,v.y,v.z);
        }
        v.fromBufferAttribute(p,first+5+32*ring);
        p.setXYZ(ring?seam+ring:cap,v.x,v.y,v.z);
      }
    };
  }
  function steady(model,actor,coat,body){
    const reach=armFit(model,coat,body,'L');
    const page=actor.page.geometry.attributes.position;
    const mark=new THREE.Vector3();
    return progress=>{
      if(!reach||!progress)return;
      // Row three of the reverse print. Read the current top face after
      // the cloth and paper driver, including its small settling motion.
      mark.fromBufferAttribute(page,429+3*33+20);
      mark.y+=.00056;
      reach(mark,progress,.030);
    };
  }
  // The skin ends about 8 mm sooner inside the left knit than the right.
  // Extend the ribbing across the back of the wrist. Leave the palm side
  // short so it clears the wrist when the hand rolls under the next leaf.
  function fitCuff(jersey){
    const p=jersey?.geometry.attributes.position;
    if(p?.count!==2326)return;
    const offset=new THREE.Vector3().fromBufferAttribute(p,1622)
      .sub(new THREE.Vector3().fromBufferAttribute(p,1590)).setLength(.009/3);
    const v=new THREE.Vector3();
    for(let column=0;column<32;column++){
      const back=.5+.5*Math.cos((column-27)*Math.PI/16);
      for(let ring=1;ring<=3;ring++){
        const i=1526+32*ring+column;
        v.fromBufferAttribute(p,i).addScaledVector(offset,ring*back);
        p.setXYZ(i,v.x,v.y,v.z);
      }
    }
    p.needsUpdate=true;
  }
  // The printed register runs along the negative X half. Its last line is
  // at y=837 in the 1024 px plate. Keep the finger beyond the B5 ink.
  function charts(model,actor,coat,body,head) {
    const find=name=>model.getObjectByName(name);
    const eyes=[find('EyeL'),find('EyeR')];
    const fingers=['Middle','Ring','Little'].map(name=>[1,2,3].map(n=>find(name+'R'+n)));
    const place=armFit(model,coat,body,'R');
    if(!place)return;
    fitCuff(find('Jersey'));
    const V=THREE.Vector3,Q=THREE.Quaternion;
    const focus=new V(-.176,.941,.405),mark=new V(-.196,.94135,.405);
    const drawer=new V(-.537,1.145,.722);
    let elapsed=0,hold=0,pending=false;
    function step(phase,advance,dt){
      if(AtlasDesk.takeCharts(actor)&&!pending){
        pending=true;elapsed=hold=0;
        globalThis.commonstreetAgentEvent?.('chart-opened',{personId:'AH-R0061',drawer:'Charts',phase});
      }
      if(!pending)return advance;
      elapsed+=dt;
      // Only stop on the supported register, before the other hand
      // prepares the return. A sheet already moving must finish its turn.
      if(phase<4.45)return Math.min(advance,4.45-phase);
      if(phase>4.78)return advance;
      hold+=dt;
      if(hold<2.51)return 0;
      pending=false;
      return advance;
    }
    function look(target,alpha){
      if(alpha<=0)return;
      const a=eyes[0].getWorldPosition(new V()),b=eyes[1].getWorldPosition(new V());
      const dir=model.localToWorld(target.clone()).sub(a.lerp(b,.5)).normalize();
      // Leave a small downward angle for the reading morph.
      dir.y=Math.max(dir.y,-.39*Math.hypot(dir.x,dir.z));
      dir.normalize();
      dir.applyQuaternion(head.parent.getWorldQuaternion(new Q()).invert());
      const axis=new V(0,0,1).applyQuaternion(head.quaternion);
      head.quaternion.premultiply(new Q().slerp(new Q().setFromUnitVectors(axis,dir),alpha*.53));
      const lids=body.morphTargetInfluences;
      lids[2]+=alpha*((1-lids[0])*(target===focus?.89:.55)-lids[2]);
      lids[3]*=1-alpha;
    }

    function point(progress){
      // Curl the remaining pads just outside the folios as the hand rises
      // and unfold on withdrawal. Only the index reaches onto the register.
      for(let i=0;i<3;i++){
        const [base,middle,end]=fingers[i];
        base.rotation.y-=(.30-.04*i)*progress;
        base.rotation.x+=.06*(1-i)*progress;
        middle.rotation.x+=(.74-.01*i)*progress;
        end.rotation.x+=.33*progress;
      }
      place(mark,progress,.045);
    }
    return {
      step,
      get active(){return pending;},
      pose(){
        if(!pending)return;
        const glance=smooth(0,.2,elapsed)*(1-smooth(.31,.61,elapsed));
        const read=smooth(.16,.66,hold)*(1-smooth(1.89,2.5,hold));
        const reach=smooth(.16,.78,hold)*(1-smooth(1.82,2.47,hold));
        look(drawer,glance);look(focus,read);
        if(reach>0)point(reach);
        return reach>.999?'indicate-register':hold>0?'find-register':'check-charts';
      }
    };
  }
  return {pose,rest,trace,attention,contact,regard,charts,steady};
})();
