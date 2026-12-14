/* Silent, isolated inspection of the Coastal player. All changes live for this page only. */
globalThis.PlayerStudio = (() => {
  const { Vector3: V, Matrix4: M, Quaternion: Q, MathUtils: { clamp, degToRad } } = THREE;
  const layers = ['shirt', 'jacket', 'pants', 'socks', 'shoes'];
  const clips = { idle:'Idle', walk:'Walk', run:'Run', agree:'Nod', headshake:'Shake head',
    sad_pose:'Sad', sneak_pose:'Sneak', a:'A-pose', t:'T-pose' };
  const bindPose = name => name === 'a' || name === 't';

  // Local Biped axes, in degrees relative to the displayed frame. These are
  // editing ranges, not a constraint solver for combinations of rotations.
  function describe(bone) {
    const key = bone.name.replace(/^Bip01_?/, '');
    const side = /^L/.test(key) ? 1 : /^R/.test(key) ? -1 : 0;
    const prefix = side === 1 ? 'Left ' : side === -1 ? 'Right ' : '';
    const part = key.replace(/^[LRM]_?/, '');
    const finger = /^Finger([0-4])([12])?$/.exec(part);
    const face = (side !== 0 && !key.includes('_')) || key.startsWith('M');
    const group = finger ? prefix+'fingers' : face ? 'Face' : !side ? 'Body' :
      prefix+(/Thigh|Calf|Foot|Toe/.test(part) ? 'leg' : 'arm');
    const names = { Pelvis:'Pelvis', Spine:'Lower spine', Spine1:'Mid spine', Spine2:'Chest',
      Clavicle:'collarbone', UpperArm:'shoulder', Forearm:'elbow', Hand:'wrist', Calf:'knee',
      Foot:'ankle', Thigh:'hip', Toe0:'toes', EyeBlinkBottom:'lower lid', EyeBlinkTop:'upper lid' };
    const title = finger ? ['thumb','index','middle','ring','little'][finger[1]]+' · '+['base','middle','tip'][finger[2] || 0] :
      names[part] || part.replace(/([a-z])([A-Z])/g, '$1 $2') || 'Root';
    const axes = [];
    function axis(label, key, min, max, sign=1) { axes.push({label,key,min,max,sign}); }
    if (finger) {
      axis('Curl','z',-12, finger[2] === '1' ? 88 : 64);
      if (!finger[2]) axis('Spread','y',-16,16);
      if (finger[1] === '0' && !finger[2]) axis('Oppose','x',-20,35);
    } else if (part === 'Forearm') {
      axis('Bend','z',-8,112,-1);
      // Pronation and supination live on the radius control.
    } else if (part === 'UpperArm' || part === 'Clavicle') {
      const reach = part === 'UpperArm';
      axis('Lift','y',-20,reach ? 100 : 24,-side);
      axis('Reach','z',reach ? -35 : -12,reach ? 90 : 20,-1);
      if (reach) axis('Twist','x',-60,60);
    } else if (part === 'Hand') {
      axis('Flex','z',-48,58);
      axis('Tilt','y',-20,24);
    } else if (part === 'Thigh') {
      axis('Lift','z',-20,90);
      axis('Open','y',-16,40,side);
      axis('Twist','x',-30,30);
    } else if (part === 'Calf') axis('Bend','z',-5,118,-1);
    else if (part === 'Foot' || part === 'Toe0') {
      axis('Lift','z',-28,part === 'Toe0' ? 48 : 25);
      if (part === 'Foot') axis('Roll','y',-15,15);
    } else if (face) {
      if (part === 'Jaw') axis('Open','z',0,24);
      else {
        const eye = part === 'Eye';
        axis('Tilt','z',eye ? -18 : -10,eye ? 18 : 10);
        axis('Turn','y',eye ? -25 : -10,eye ? 25 : 10);
      }
    } else if (!key) {
      axis('Turn','z',-180,180);
    } else {
      const head = part === 'Head' || part === 'Neck';
      axis('Bend','z',head ? -24 : -14,head ? 30 : 20);
      axis('Lean','y',head ? -20 : -14,head ? 20 : 14);
      axis('Turn','x',head ? -45 : -20,head ? 45 : 20);
    }
    return {bone, side, group, title:prefix+(side ? title.toLowerCase() : title), axes,
      detail:!!(face || finger), values:{}, count:0, peak:0};
  }

  function measure(body, joints) {
    const {skinIndex:j, skinWeight:w} = body.geometry.attributes;
    for (const joint of joints) joint.count = joint.peak = 0;
    for (let i=0; i<w.array.length; ++i) {
      const weight = w.array[i];
      if (!weight) continue;
      const joint = joints[j.array[i]];
      joint.count++;
      joint.peak = Math.max(joint.peak, weight);
    }
  }

  // The recorded garments use a single root influence on the GPU. Apply
  // edits with their original four weights, in the new root's coordinates.
  // For the two bind poses, start with the original pattern instead.
  function fitLayers(lab, skeleton, original) {
    const {bones, boneInverses} = skeleton;
    const rootInverse = new M().multiplyMatrices(bones[0].matrixWorld, boneInverses[0]).invert();
    const source = original && original[0];
    const deltas = bones.map((bone,i) => {
      const m = new M().multiplyMatrices(rootInverse, bone.matrixWorld);
      m.multiply(boneInverses[i]);
      return source ? m.multiply(original[i].clone().invert()).multiply(source) : m;
    });
    const point = new V(), moved = new V(), total = new V();
    for (const {mesh, skinIndex, skinWeight, cut, count} of lab.actionLayers) {
      if (!mesh.visible) continue;
      const pos = mesh.geometry.attributes.position;
      for (let i=0; i<count; i++) {
        point.fromBufferAttribute(original ? pos : cut,i);
        total.setScalar(0);
        for (let k=i*4; k<i*4+4; k++) {
          const w = skinWeight.array[k];
          if (w) total.addScaledVector(moved.copy(point).applyMatrix4(deltas[skinIndex.array[k]]), w);
        }
        pos.setXYZ(i, total.x, total.y, total.z);
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  function write(bone, matrix) {
    bone.matrix.copy(matrix);
    bone.matrix.decompose(bone.position,bone.quaternion,bone.scale);
    bone.matrixWorldNeedsUpdate = true;
  }

  // Rotate each segment in its parent's frame. No scaling or vertex edits.
  function extend(root) {
    for (const side of ['L','R']) {
      const axis = new V(side === 'L' ? 1 : -1, 0, 0);
      const chain = ['UpperArm','Forearm','Hand','Finger2'].map(k=>root.getObjectByName('Bip01_'+side+'_'+k));
      for (let i=0; i<3; ++i) {
        const joint = chain[i];
        const local = axis.clone().transformDirection(joint.parent.matrixWorld.clone().invert());
        const from = chain[i+1].position.clone().transformDirection(joint.matrix);
        const rotation = new Q().setFromUnitVectors(from,local).multiply(joint.quaternion);
        write(joint,new M().compose(joint.position,rotation,joint.scale));
        joint.updateMatrixWorld(true);
      }
    }
  }

  function create(lab, {originalShoulder=false}={}) {
    const {root} = lab, body = root.getObjectByName('Body'), skeleton = body.skeleton;
    const joints = skeleton.bones.map(describe);
    const anatomy = globalThis.PlayerAnatomy?.fit(lab);
    const shoulders = originalShoulder ? null : globalThis.PlayerShoulders?.fit(lab);
    const posture = originalShoulder ? null : globalThis.PlayerPosture?.fit(lab);
    const tailor = globalThis.PlayerTailor?.fit(lab);
    const flags = Object.fromEntries(layers.map(k=>[k,false]));
    const state = {motion:'idle', time:0, flags, edited:false};
    const proportions=PlayerProportions.fit(lab);
    const girdle=ShoulderGirdle.create(root,body,joints,describe);
    const editor = JointEditor.create(root,skeleton,joints,girdle.bind);
    let measuredMotion,tissue;
    function sample(dt=0, dress=false, playback=false) {
      const {motion} = state;
      let time=state.time;
      state.playback=null;
      if(playback&&(motion==='walk'||motion==='run')&&['bones','muscles'].includes(state.layer)){
        const duration=lab.clips[motion].duration;
        const count=Math.round(duration*60),key=Math.round(time*count/duration)%count;
        time=key*duration/count;
        state.playback={key,signature:motion+state.layer+JSON.stringify(editor.save())};
      }
      const bind = bindPose(motion);
      tissue?.restore();
      proportions.restore();
      editor.restore();
      girdle.restore();
      posture?.restore();
      shoulders?.restore();
      anatomy?.restore();
      if (dress) {
        Object.assign(flags,lab.dress(flags));
        proportions.cover(flags);
      }
      lab.pose(bind ? 'idle' : motion, bind ? 0 : time);
      state.edited = !!editor.extra.size || joints.some(editor.edited);
      anatomy?.update(dt,{motion:bind ? 'idle' : motion,time},{manual:bind});
      root.updateMatrixWorld(true);
      posture?.update(dt,{motion,time},{manual:bind});
      const original = !bind && state.edited && skeleton.bones.map((b,i)=>b.matrixWorld.clone().multiply(skeleton.boneInverses[i]));
      if (bind) {
        lab.blink(0);
        root.children[0].position.setScalar(0);
        skeleton.pose();
        root.updateMatrixWorld(true);
        if (motion === 't') extend(root);
      }
      // Establish contact on the unedited rest pose. Re-anchoring after
      // each manual move would silently cancel vertical drags.
      if (bind) {
        const contact = flags.shoes ? root.getObjectByName('Sole') : flags.socks ? root.getObjectByName('Socks') : body;
        const {sole,stockings,bare} = contact.userData;
        let low = Infinity;
        const p = new V();
        for (const i of sole || stockings || bare) {
          contact.boneTransform(i,p);
          low = Math.min(low,p.applyMatrix4(contact.matrixWorld).y);
        }
        root.children[0].position.y -= low;
        root.updateMatrixWorld(true);
      }
      girdle.fit(motion==='a');
      if (state.edited) editor.apply();
      if (bind || state.edited) fitLayers(lab,skeleton,original);
      // Keep the source surface in A and T so pivot edits have a stable reference.
      if (!bind) shoulders?.update(dt,{motion,time});
      girdle.skin(editor.shifts);
      proportions.apply();
      tissue??=AnatomyView.create(body);
      tissue.drive(flags);
      tailor?.update();
      if (dress || measuredMotion!==motion) {
        measure(body,joints);
        measuredMotion=motion;
      }
    }
    function dress(changes) {
      Object.assign(flags,changes);
      if (changes.shirt === false) flags.jacket = false;
      if (changes.jacket) flags.shirt = true;
      sample(0,true);
    }
    function turn(joint,axis,value) {
      editor.set(joint,'rotate',axis.key,value);
      sample();
    }
    function reset(joint) {
      editor.reset(joint);
      sample();
    }
    function dispose() { tissue?.dispose();proportions.restore();editor.restore(); girdle.dispose(); tailor?.dispose(); posture?.dispose(); shoulders?.dispose(); anatomy?.dispose(); lab.dispose(); }
    sample(0,true);
    return {root, joints, state, editor, tissue, sample, dress, turn, reset, dispose};
  }

  const $ = id => document.getElementById(id);
  function pixels(motion,portrait) {
    return portrait ? [2048,1840] : [motion==='t' ? 2048 : 1536,2048];
  }
  function positionCamera(camera, aspect, motion, {center, chest, portrait, zoom=1, yaw=0, pitch=.055}) {
    // Match the world-space crop across screens and PNGs. Full T-pose
    // needs a wider frame for both arms. Portrait follows the upper spine.
    const span=(portrait ? Math.max(1.12,.92/aspect) : Math.max(2.08,(motion==='t' ? 2.04 : 1.24)/aspect))/zoom;
    camera.top = span/2; camera.bottom = -span/2;
    camera.right = span*aspect/2; camera.left = -camera.right;
    const target=new V(0,.91,0);
    if (center) target.setFromMatrixPosition(center.bone.matrixWorld);
    else if (portrait) {
      target.setFromMatrixPosition(chest.matrixWorld);
      target.y+=.03;
    }
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    camera.position.multiplyScalar(4).add(target);
    camera.lookAt(target); camera.updateProjectionMatrix();
    return span;
  }
  function viewport(rig, select, editDrag) {
    const canvas = $('model'), overlay = $('overlay'), ctx = overlay.getContext('2d');
    const renderer = new THREE.WebGLRenderer({canvas,stencil:true,antialias:true,powerPreference:'low-power'});
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .83;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,20);
    const key = new THREE.DirectionalLight(0xfff4e6,1.55);
    key.position.set(-2.5,4,3.5);
    key.target.position.y = .9;
    key.castShadow = true;
    Object.assign(key.shadow.camera, {left:-1.65,right:1.65,top:1.65,bottom:-1.65,near:.1,far:12});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1024,1024);
    key.shadow.normalBias = .004;
    const fill = new THREE.HemisphereLight(0xf1f7ff,0xffead7,1.18);
    const rim = new THREE.DirectionalLight(0xfff6df,1.05);
    rim.position.set(2,3,-2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({opacity:.19}));
    floor.rotation.x = -Math.PI/2;
    floor.receiveShadow = true;
    scene.add(key,key.target,fill,rim,floor,rig.root);
    // The neutral backdrop is part of the exported image as well.
    const paper = document.createElement('canvas');
    paper.width = 2; paper.height = 256;
    const brush = paper.getContext('2d'), gradient = brush.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,'#d4d6d3');
    gradient.addColorStop(.67,'#f1f0e9');
    gradient.addColorStop(1,'#dfdfda');
    brush.fillStyle = gradient;
    brush.fillRect(0,0,2,256);
    const background = new THREE.CanvasTexture(paper);
    background.encoding = THREE.sRGBEncoding;
    scene.background = background;

    const skin=rig.root.getObjectByName('Body');
    const radiograph=document.createElement('canvas');
    radiograph.width=radiograph.height=512;
    const paint=radiograph.getContext('2d'),halo=paint.createRadialGradient(256,212,8,256,212,329);
    halo.addColorStop(0,'#2d597e');halo.addColorStop(.6,'#122c4b');halo.addColorStop(1,'#050e21');
    paint.fillStyle=halo;paint.fillRect(0,0,512,512);
    const night=new THREE.CanvasTexture(radiograph);night.encoding=THREE.sRGBEncoding;
    let atlas;
    let width=0, height=0, yaw=0, pitch=.055, zoom=1, center=null, portrait=false, dirty=true;
    const chest=rig.root.getObjectByName('Bip01_Spine2');
    const pointer = new Map();
    let points=[],revision=-1;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    function xray(selected, span, ctx, width, height) {
      if (!$('xray').checked) return;
      if (revision!==rig.editor.extra.revision) {
        revision=rig.editor.extra.revision;
        points=rig.joints.map(j=>({j,p:new V(),parent:rig.joints.findIndex(k=>k.bone===j.bone.parent)}));
      }
      for (const point of points) {
        const {j,p} = point;
        p.setFromMatrixPosition(j.bone.matrixWorld).project(camera);
        p.x = (p.x+1)*width*.5;
        p.y = (1-p.y)*height*.5;
        point.color = j === selected ? '#ffbc3c' : j.side>0 ? '#6de6dc' : j.side<0 ? '#ff988b' : '#f9fbef';
        point.show = j === selected || rig.editor.mirror && j === selected.pair || !j.detail || span < (j.group==='Face' ? .58 : .85);
      }
      // The scapular outline lies on the back of the rib cage. Its
      // corners describe one rigid blade, not three extra joints.
      for(const {j,p} of points)if(j.blade && Math.cos(yaw)<.32){
        ctx.beginPath();ctx.moveTo(p.x,p.y);
        for(const v of j.blade){
          const a=v.clone().applyMatrix4(j.bone.matrixWorld).project(camera);
          ctx.lineTo((1+a.x)*width*.5,(1-a.y)*height*.5);
        }
        ctx.closePath();ctx.fillStyle=j.side>0?'#14928b38':'#ca574738';ctx.fill();
        ctx.strokeStyle=j.side>0?'#15675f':'#9a4439';ctx.lineWidth=1.5;ctx.stroke();
      }
      ctx.lineCap = 'round';
      for (const {p,parent,color,show,j} of points) {
        if (parent<0 || !show) continue;
        const b = points[parent].p;
        ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(p.x,p.y);
        ctx.strokeStyle = '#142531ae'; ctx.lineWidth = j.detail ? 3 : 5; ctx.stroke();
        ctx.strokeStyle = color; ctx.lineWidth = j.detail ? 1.4 : 2.7; ctx.stroke();
      }
      function dot(p,size,color) {
        ctx.beginPath(); ctx.arc(p.x,p.y,size,0,Math.PI*2);
        ctx.fillStyle = color; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#192733'; ctx.stroke();
      }
      for (const {p,color,show,j} of points) if (show) dot(p,j.detail ? 3.3 : 4.7,color);
      if (rig.editor.mirror && selected.pair) {
        const other=points[selected.pair.index];
        dot(other.p,8.5,'#ffbc3c'); dot(other.p,5,other.color);
      }
      const {p,color} = points.find(o=>o.j === selected);
      dot(p,10,color); dot(p,4,'#22292c');
    }
    function renderScene(aspect) {
      const span=positionCamera(camera,aspect,rig.state.motion,{center:heldView||center,chest,portrait,zoom,yaw,pitch});
      const layer=rig.state.layer;
      if(layer==='bones'||layer==='muscles'){
        if(!atlas){atlas=rig.tissue;scene.add(atlas.mask,atlas.mesh);}
        atlas.update(layer==='muscles',Number($('region').value),rig.state.playback);
        const material=skin.material;
        skin.material=atlas.ghost;scene.background=night;floor.visible=false;atlas.mask.visible=atlas.mesh.visible=true;
        renderer.shadowMap.enabled=false;
        try{renderer.render(scene,camera);}
        finally{
          skin.material=material;scene.background=background;floor.visible=true;atlas.mask.visible=atlas.mesh.visible=false;
          renderer.shadowMap.enabled=true;
        }
      }else renderer.render(scene,camera);
      return span;
    }
    function draw(selected) {
      if (!width || !height) return;
      const span=renderScene(width/height);
      ctx.clearRect(0,0,width,height);
      xray(selected,span,ctx,width,height);
      dirty=false;
    }
    const observer = new ResizeObserver(()=>{
      width=canvas.clientWidth; height=canvas.clientHeight;
      renderer.setSize(width,height,false);
      overlay.width=canvas.width; overlay.height=canvas.height;
      ctx.scale(dpr,dpr);
      dirty=true;
    });
    observer.observe(canvas);
    const angles = document.querySelectorAll('[data-angle]');
    function angle(x,y) {
      yaw=x; pitch=clamp(y,-.55,1.35);
      for (const button of angles) button.setAttribute('aria-pressed',yaw===degToRad(+button.dataset.angle));
      dirty=true;
    }
    for (const button of angles) button.onclick=()=>angle(degToRad(+button.dataset.angle),.055);
    function focus(joint,upper=false) {
      center=joint;
      portrait=upper;
      zoom=!joint ? 1 : joint.detail ? 8 : /Head|Hand|Foot|Toe/.test(joint.bone.name) ? 4.3 : 2.7;
      $('focus').setAttribute('aria-pressed',!!center);
      $('fit').setAttribute('aria-pressed',!center && !portrait);
      $('portrait').setAttribute('aria-pressed',portrait);
      dirty=true;
    }
    function magnify(ratio) {zoom=clamp(zoom*ratio,.58,19); dirty=true;}
    $('fit').onclick=()=>focus(null);
    $('portrait').onclick=()=>{
      $('xray').checked=false;
      $('xray').onchange();
      focus(null,true);
    };
    $('out').onclick=()=>magnify(.8);
    $('in').onclick=()=>magnify(1.25);
    canvas.onwheel=e=>{e.preventDefault(); magnify(Math.exp(clamp(-e.deltaY*.0017,-.5,.5)));};
    canvas.onkeydown=e=>{
      const actions={ArrowLeft:()=>angle(yaw-.16,pitch),ArrowRight:()=>angle(yaw+.16,pitch),
        ArrowUp:()=>angle(yaw,pitch+.12),ArrowDown:()=>angle(yaw,pitch-.12),
        '+':$('in').onclick,'=':$('in').onclick,'-':$('out').onclick,Home:$('fit').onclick};
      if (Object.hasOwn(actions,e.key)) { e.preventDefault(); actions[e.key](); }
    };
    let travel=0, move=null, heldView=null;
    function pickAt(e) {
      if (!$('xray').checked) return;
      const rect=canvas.getBoundingClientRect();
      let nearest=16, pick;
      for (const {j,p,show} of points) if (show) {
        const d=Math.hypot(p.x-e.clientX+rect.left,p.y-e.clientY+rect.top);
        if (d<nearest) {nearest=d; pick=j;}
      }
      return pick;
    }
    function span() {
      const [a,b]=pointer.values();
      return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    }
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);
      pointer.set(e.pointerId,e);
      travel=pointer.size>1 ? 99 : 0;
      move=null;heldView=null;
      if (pointer.size===1) {
        const j=pickAt(e);
        if (j) {
          const start=editDrag(j);
          if (start) {
            const units=(camera.top-camera.bottom)/height;
            const across=new V().setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(units);
            const up=new V().setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(units);
            const eye=camera.getWorldDirection(new V()).multiplyScalar(4).add(camera.position);
            const initial={bone:{matrixWorld:new M().setPosition(eye)}};
            move=now=>{
              heldView=initial;
              start(across.clone().multiplyScalar(now.clientX-e.clientX).addScaledVector(up,e.clientY-now.clientY));
            };
          }
        }
      }
    };
    canvas.onpointermove=e=>{
      const last=pointer.get(e.pointerId);
      if (!last) return;
      const pinch=pointer.size===2 ? span() : 0;
      pointer.set(e.pointerId,e);
      if (pinch) return magnify(span()/pinch);
      const x=e.clientX-last.clientX, y=e.clientY-last.clientY;
      travel+=Math.hypot(x,y);
      if (travel>4 && move) move(e);
      else if (travel>4) angle(yaw-x*.009,pitch+y*.009);
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      pointer.delete(e.pointerId);
      if(heldView){heldView=null;dirty=true;}
    };
    canvas.onpointerup=e=>{
      pointer.delete(e.pointerId);
      move=null;
      if(heldView){heldView=null;dirty=true;}
      if (travel<=4) {
        const pick=pickAt(e);
        if (pick) select(pick);
      }
    };
    function save(selected) {
      const motion=rig.state.motion;
      const [w,h]=pixels(motion,portrait);
      const png=document.createElement('canvas');
      png.width=w; png.height=h;
      const c=png.getContext('2d');
      // Re-render the mesh at print size in the existing WebGL context.
      // Restore the interactive buffer and hit targets in this same task.
      try {
        renderer.setDrawingBufferSize(w,h,1);
        const span=renderScene(w/h);
        c.drawImage(canvas,0,0);
        const scale=h/640;
        c.scale(scale,scale);
        xray(selected,span,c,w/scale,h/scale);
      } finally {
        renderer.setDrawingBufferSize(width,height,dpr);
        draw(selected);
      }
      const variant=rig.state.layer==='bones'||rig.state.layer==='muscles'?'-'+rig.state.layer:$('comparison').hidden?'':'-original';
      png.toBlob(blob=>{
        if (!blob) return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download='coastal-player-'+motion+variant+'.png';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      });
    }
    angle(0,pitch);
    return {angle, focus, save, follow(joint){if(center&&!heldView)focus(joint);},
      reframe(){if (!center) focus(null,portrait);},
      redraw(){dirty=true;}, render(selected){if(dirty)draw(selected);},
      dispose(){observer.disconnect();night.dispose();background.dispose(); renderer.dispose();}};
  }

  async function start() {
    const query=new URLSearchParams(location.search);
    const originalShoulder=query.get('shoulder')==='original';
    $('comparison').hidden=!originalShoulder;
    const lab=await PlayerWardrobe.preview(), rig=create(lab,{originalShoulder});
    const {joints,state,editor}=rig;
    editor.mirror=query.get('mirror')!=='0';
    $('mirror').checked=editor.mirror;
    const past=[],future=[];
    let mode='rotate';
    const view=viewport(rig,select,editDrag);
    const options=document.querySelectorAll('[data-view]');
    const clothing=document.querySelectorAll('#layers input');
    let selected, playing=false, previous=0;
    let menuRevision=-1;
    function rebuild(){
     if(menuRevision===editor.extra.revision)return;
     menuRevision=editor.extra.revision;
     $('joint').replaceChildren();
     const group=new Map();
     for (const j of [...joints].sort((a,b)=>(a.blade||a.rollAxis?a.parent+.5:a.index)-(b.blade||b.rollAxis?b.parent+.5:b.index))) {
      if (!group.has(j.group)) {
        const section=document.createElement('optgroup');
        section.label=j.group;
        group.set(j.group,section);
        $('joint').append(section);
      }
      group.get(j.group).append(new Option(j.title,j.bone.name));
    }
    for (const [key,title] of Object.entries(clips)) $('motion').add(new Option(title,key));
     $('count').textContent=joints.length+' joints';
    }
    function refresh() {
      const bind=bindPose(state.motion);
      const duration=lab.clips[state.motion]?.duration || 0;
      $('time').max=duration;
      $('time').value=state.time;
      $('clock').textContent=bind ? 'Still pose' : state.time.toFixed(2)+' / '+duration.toFixed(2)+' s';
      $('motion').value=state.motion;
      for (const id of ['time','speed','replay','prev','next']) $(id).disabled=bind;
      $('play').textContent=bind ? 'Idle ▶' : playing ? 'Pause' : 'Play';
      const pair=editor.mirror && selected.pair;
      $('partner').hidden=!selected.pair;
      $('partner').textContent=selected.pair?'⇄ '+selected.pair.title:'';
      $('partner').title=selected.pair?'Select '+selected.pair.title:'';
      $('resetJoint').textContent=pair?'Reset pair':'Reset joint';
      $('resetJoint').disabled=!editor.targets(selected).some(editor.edited);
      $('reset').disabled=$('saveFit').disabled=!state.edited;
      $('undo').disabled=!past.length;
      $('redo').disabled=!future.length;
      const scope=!selected.pair?'Center joint. ':pair?'Both sides. ':'One side. ';
      $('removeJoint').textContent=pair?'Remove pair':'Remove';
      const advice={arm:'Lift or reach with the collarbone, shoulder, elbow and wrist.',rotate:'Add angles to the current pose.',move:'Shift the joint and its children.',pivot:'Change the bend point. A-pose skin stays in place.'};
      $('modeInfo').textContent=scope+advice[mode];
      $('weights').textContent=selected.custom?'Drives '+joints[selected.end].title.toLowerCase()+' and its descendants.':selected.count ?
        selected.count.toLocaleString('en-US')+' body vertices · '+(selected.peak*100).toFixed(1)+'% peak weight' :
        'No direct body weights. Child joints carry the movement.';
      const text=bind ? 'Original garment patterns follow the skeleton. Raised arms can stretch the jacket.' :
        state.edited ? 'Joint offsets deform recorded cloth. Large bends can overlap.' : 'Recorded cloth · 24 samples per second.';
      if ($('fabric').textContent!==text) $('fabric').textContent=text;
      view.redraw();
    }
    const modeButtons=document.querySelectorAll('[data-edit]');
    function remember(){
      past.push(editor.save());
      if (past.length>80) past.shift();
      future.length=0;
      $('fitNote').hidden=true;
    }
    function history(from,to){
      if (!from.length) return;
      playing=false;
      to.push(editor.save());
      editor.load(from.pop());
      rig.sample();
      select(selected);
    }
    function select(joint) {
      rebuild();
      joint=joints.find(j=>j.bone.name===joint.bone.name)||joints[joint.parent]||joints[36];
      const arm=editor.armFor(joint);
      if(mode==='arm'&&(!arm||arm!==joint))mode='rotate';
      for(const btn of modeButtons){
        if(btn.dataset.edit==='arm')btn.hidden=!arm;
        btn.setAttribute('aria-pressed',btn.dataset.edit===mode);
      }
      if(mode==='arm')joint=arm;
      selected=joint;
      const ends=editor.extra.options(joint);
      $('linkEnd').replaceChildren(...ends.map(j=>new Option((j===joint?'From '+joints[j.parent].title:'To '+j.title),j.index)));
      $('linkEnd').disabled=ends.length<2;
      $('customJoint').hidden=!joint.custom;
      if(joint.custom)$('jointName').value=editor.extra.snapshot().find(r=>r.id===joint.id).label;
      $('joint').value=joint.bone.name;
      $('bone').textContent=joint.bone.name;
      const guide=joint.blade?'The shoulder blade turns at the outer collarbone. Choose Back to see it move over the ribs.':
        joint.rollAxis?'This controls forearm roll. Bend the elbow separately.':
        joint.index===35||joint.index===54?'The collarbone pivots at the breastbone. Its outer end carries the shoulder blade.':
        joint.index===36||joint.index===55?'The upper arm turns in the shoulder socket. Arm coordinates the lift. Rotate isolates the socket.':'';
      $('guide').hidden=!guide;
      $('guide').textContent=guide;
      $('axes').replaceChildren();
      for (const axis of editor.limits(joint,mode)) {
        const label=document.createElement('label'), input=document.createElement('input'), output=document.createElement('output');
        input.type='range'; input.min=axis.min; input.max=axis.max;
        input.value=joint[mode][axis.key] || 0;
        input.id='axis-'+axis.key;
        input.setAttribute('aria-label',axis.label);
        output.setAttribute('for',input.id);
        const unit=mode==='rotate'||mode==='arm'?'°':' mm';
        function show(){
          output.textContent=input.value+unit;
          input.setAttribute('aria-valuetext',output.textContent);
        }
        show();
        label.append(axis.label,output,input);
        $('axes').append(label);
        let started=false;
        input.oninput=()=>{
          if(!started){remember();started=true;}
          if(mode==='move'||mode==='pivot')playing=false;
          editor.set(joint,mode,axis.key,+input.value);
          rig.sample();
          show();
          refresh();
        };
        input.onchange=input.onblur=()=>{started=false;};
        input.ondblclick=()=>{
          remember();
          editor.set(joint,mode,axis.key,0);input.value=0;
          rig.sample();show();refresh();
        };
      }
      view.follow(joint);
      refresh();
    }
    function editDrag(joint){
      if (mode==='rotate'||mode==='arm') return;
      let apply;
      return offset=>{
        if (!apply) {
          playing=false;
          remember();
          apply=editor.drag(joint,mode);
        }
        apply(offset);
        rig.sample();
        select(joint);
      };
    }
    function editMode(next){
      mode=next;
      if(mode==='arm')selected=editor.armFor(selected);
      for(const button of modeButtons)button.setAttribute('aria-pressed',button.dataset.edit===mode);
      if (mode==='move'||mode==='pivot') $('xray').checked=true;
      select(selected);hint();
    }
    for(const button of modeButtons)button.onclick=()=>editMode(button.dataset.edit);
    $('addJoint').onclick=()=>{
      playing=false;
      remember();
      try{
        const j=editor.add(selected,joints[+$('linkEnd').value]);
        rig.sample();selected=j;editMode('pivot');
        notice('Drag the new pivot, then choose Rotate to bend here.');
      }catch(e){past.pop();notice(e.message);}
    };
    $('removeJoint').onclick=()=>{
      remember();
      const parent=joints[selected.parent];
      editor.remove(selected);rig.sample();select(parent);
    };
    $('jointName').onchange=()=>{
      if(!selected.custom)return;
      const label=$('jointName').value.trim();
      if(label){
        remember();
        const data=editor.save();
        for(const r of data.links)if(r.id===selected.id||r.id===selected.pair?.id)r.label=label;
        editor.load(data);rig.sample();
      }
      select(selected);
    };
    $('mirror').onchange=()=>{editor.mirror=$('mirror').checked;refresh();};
    $('partner').onclick=()=>{if(selected.pair)select(selected.pair);};
    $('joint').onchange=()=>select(joints.find(j=>j.bone.name===$('joint').value));
    $('focus').onclick=()=>view.focus($('focus').getAttribute('aria-pressed')==='true' ? null : selected);
    $('resetJoint').onclick=()=>{remember();rig.reset(selected); select(selected);};
    $('reset').onclick=()=>{remember();rig.reset(); select(selected);};
    $('undo').onclick=()=>history(past,future);
    $('redo').onclick=()=>history(future,past);
    window.addEventListener('keydown',e=>{
      if (!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z') return;
      e.preventDefault();$(e.shiftKey?'redo':'undo').click();
    });
    function notice(message){
      $('fitNote').textContent=message;
      $('fitNote').hidden=false;
    }
    $('saveFit').onclick=()=>{
      const settings={format:'commonstreet-fit-2',player:lab.digest,...editor.save()};
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify(settings,null,2)],{type:'application/json'}));
      link.download='coastal-player-fit.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      notice('Use Load fit to reopen these edits in the studio.');
    };
    $('loadFit').onclick=()=>$('fitFile').click();
    $('fitFile').onchange=async()=>{
      const file=$('fitFile').files[0];
      if(!file)return;
      $('fitFile').value='';
      try{
        if(file.size>160000)throw Error();
        const data=JSON.parse(await file.text());
        if(!['commonstreet-fit-1','commonstreet-fit-2'].includes(data.format)||data.player!==lab.digest)throw Error();
        const original=editor.save();
        const edits=data.edits.map(row=>{
          if(!Array.isArray(row)||row.length!==4)return row;
          const [name,kind,key,value]=row;
          // Studio v1 located the roll dial at the elbow.
          if(kind==='rotate'&&key==='x'&&/^Bip01_[LR]_Forearm$/.test(name))
            return [name.replace('Forearm','Radius'),kind,key,value];
          return row;
        });
        editor.load({links:data.links??[],edits});
        past.push(original);future.length=0;
        rig.sample();select(selected);
        notice('Fit loaded. Undo restores the last settings.');
      }catch{
        rig.sample();select(selected);
        notice('Choose a fit file saved for this player.');
      }
    };
    function hint() {
      $('hint').textContent=$('xray').checked ? mode==='rotate'||mode==='arm' ?
        'Select a dot on the model. Focus to inspect smaller joints.' :
        'Drag a dot to move it. Use Side for depth. Drag empty space to orbit.' :
        'Drag to orbit. Scroll or pinch to zoom. X-ray reveals the joints.';
      view.redraw();
    }
    $('xray').onchange=hint;
    function dress(changes) {
      rig.dress(changes);
      for (const input of clothing) input.checked=state.flags[input.name];
      refresh();
    }
    for (const input of clothing) input.onchange=()=>dress({[input.name]:input.checked});
    AnatomyView.groups.forEach((name,i)=>$('region').add(new Option(name,i)));
    const muscleFocus=[
      null,[5,'Nod or turn the head to trace the neck.'],[81,'Choose Back and rotate the shoulder blade upward.'],
      [81,'Choose Back and rotate the shoulder blade.'],[36,'Raise the arm to follow the shoulder cap.'],
      [36,'Reach forward to follow the chest attachments.'],[81,'Choose Side and adjust protraction.'],
      [36,'Choose Back and lift the arm.'],[37,'Bend the elbow to shorten the front of the arm.'],
      [37,'Straighten the elbow to follow the back of the arm.'],[83,'Roll the forearm or rotate the wrist.'],
      [3,'Bend or turn the trunk.'],[73,'Choose Back and lift the thigh.'],
      [74,'Bend the knee to move the thigh attachments.'],[75,'Lift or roll the foot.']
    ];
    function groupHint(){
      const focus=muscleFocus[+$('region').value];
      $('atlasInfo').textContent=state.layer==='bones'?'Illustrative bone shapes. Turn on X-ray to pick a joint.':
        focus?focus[1]:'Illustrative attachments follow the pose. Choose a group to isolate it.';
    }
    $('region').onchange=()=>{
      const focus=muscleFocus[+$('region').value];
      if(focus){
        const target=joints[focus[0]];
        selected=target.side&&selected.side<0?target.pair:target;
        editMode(focus[0]===36?'arm':'rotate');
      }
      groupHint();view.redraw();
    };
    function preset(name) {
      state.layer=name;
      $('atlas').hidden=!['bones','muscles'].includes(name);
      $('atlasTitle').textContent=name==='bones'?'Skeleton':'Muscle groups';
      $('region').hidden=name!=='muscles';
      groupHint();
      for (const button of options) button.setAttribute('aria-pressed',button.dataset.view===name);
      const full=name==='outfit';
      $('wardrobe').hidden=!full;
      $('xray').checked=name==='joints';
      hint();
      dress(Object.fromEntries(layers.map(key=>[key,full])));
    }
    for (const button of options) button.onclick=()=>preset(button.dataset.view);
    function seek(name,time,play=false) {
      if (name!==state.motion) view.reframe();
      state.motion=name;
      playing=play;
      state.time=clamp(time,0,lab.clips[name]?.duration || 0);
      rig.sample();
      refresh();
    }
    $('motion').onchange=()=>{
      const name=$('motion').value;
      seek(name,0,!bindPose(name) && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    $('play').onclick=()=>{
      if (bindPose(state.motion)) return seek('idle',0,true);
      if (state.time>=lab.clips[state.motion].duration) return seek(state.motion,0,true);
      playing=!playing; refresh();
    };
    $('replay').onclick=()=>seek(state.motion,0,true);
    $('time').oninput=()=>seek(state.motion,+$('time').value);
    for (const sign of [-1,1]) $(sign<0?'prev':'next').onclick=()=>{
      const duration=lab.clips[state.motion].duration;
      let next=state.time+sign/24;
      if (next<0) next=duration+next;
      if (next>duration) next-=duration;
      seek(state.motion,next);
    };
    $('save').onclick=()=>view.save(selected);
    $('save').disabled=false;
    const capture=MotionCapture.session($('model'),$('saveFilm'),$('filmState'));
    $('video').hidden=!capture.info().supported;
    $('record').onclick=()=>{
      const unlock=()=>{$('record').disabled=$('save').disabled=false;};
      try {
        $('record').disabled=$('save').disabled=true;
        capture.record(6,'coastal-player-'+state.motion,unlock);
        if (!bindPose(state.motion) && !playing) $('play').onclick();
        view.redraw();
      } catch (error) {
        unlock();
        $('filmState').textContent=error.message;
      }
    };
    select(joints.find(j=>j.bone.name===query.get('joint')) || joints.find(j=>j.bone.name==='Bip01_L_UpperArm'));
    if(query.get('view')==='shirt'){
      preset('outfit');
      dress({jacket:false});
    }else preset(['outfit','joints','bones','muscles'].includes(query.get('view')) ? query.get('view') : 'body');
    if(!query.has('edit')&&editor.armFor(selected)===selected)editMode('arm');
    const pose=query.get('pose');
    seek(Object.hasOwn(clips,pose) ? pose : ['joints','bones','muscles'].includes(query.get('view'))?'a':'idle',Number(query.get('time')) || 0);
    if(state.layer==='muscles'&&AnatomyView.groups.includes(query.get('muscle'))){
      $('region').value=AnatomyView.groups.indexOf(query.get('muscle'));$('region').onchange();
    }
    if (query.get('frame')==='portrait') view.focus(null,true);
    if (['arm','move','pivot'].includes(query.get('edit')) && (query.get('edit')!=='arm'||editor.armFor(selected))) editMode(query.get('edit'));
    if (query.get('focus')==='1') view.focus(selected);
    if (query.get('xray')==='1') {$('xray').checked=true; hint();}
    if (query.has('angle') && Number.isFinite(+query.get('angle'))) view.angle(degToRad(+query.get('angle')),.055);
    $('status').hidden=true;
    let request,started=0,frames=0,worst=0;
    function frame(now) {
      const elapsed=(now-previous)/1000,dt=Math.min(.1,elapsed);
      previous=now;
      if (playing) {
        const duration=lab.clips[state.motion].duration;
        state.time+=dt*Number($('speed').value);
        if (state.time>=duration && state.motion.endsWith('_pose')) {playing=false; state.time=duration;}
        else state.time%=duration;
        rig.sample(dt,false,true);
        if(!started){started=now;frames=0;worst=0;}
        else{
          frames++;worst=Math.max(worst,elapsed);
          if(now-started>=1000){
            $('rate').textContent=(1000*frames/(now-started)).toFixed(1)+' fps · longest frame '+Math.round(worst*1000)+' ms';
            started=now;frames=0;worst=0;
          }
        }
        $('time').value=state.time;
        $('clock').textContent=state.time.toFixed(2)+' / '+duration.toFixed(2)+' s';
        if (!playing) refresh();
        view.redraw();
      }
      if(!playing)started=0;
      view.render(selected);
      request=requestAnimationFrame(frame);
    }
    request=requestAnimationFrame(frame);
    window.addEventListener('pagehide',e=>{
      if (e.persisted) return;
      cancelAnimationFrame(request);
      capture.reset();
      rig.dispose(); view.dispose();
    });
  }
  return {create,start,positionCamera,pixels};
})();
if (typeof document!=='undefined' && document.getElementById?.('model')) {
  PlayerStudio.start().catch(error=>{
    console.error(error);
    document.getElementById('status').textContent='Could not open the Coastal player. '+error.message;
  });
}
