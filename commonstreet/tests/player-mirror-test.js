/* Exercise the shipped studio rig. Pointer picking and framing still need
 * a preview. The drag cases start with a displacement in the camera plane. */
const assert=require('node:assert/strict');
const {ctx,THREE}=require('./player-studio-test.js');
const {Matrix4:M,Vector3:V}=THREE;
const point=j=>new V().setFromMatrixPosition(j.bone.matrixWorld);

function vertices(mesh){
  const positions=new Float64Array(mesh.geometry.attributes.position.count*3), p=new V();
  for(let i=0;i<positions.length;i+=3)
    mesh.boneTransform(i/3,p).applyMatrix4(mesh.matrixWorld).toArray(positions,i);
  return positions;
}
function distance(mesh,initial){
  const a=vertices(mesh);
  let max=0;
  for(let i=0;i<a.length;i+=3)
    max=Math.max(max,Math.hypot(a[i]-initial[i],a[i+1]-initial[i+1],a[i+2]-initial[i+2]));
  return max;
}

async function inspect(){
  const lab=await ctx.PlayerWardrobe.preview(), rig=ctx.PlayerStudio.create(lab);
  const {root,joints,editor,state}=rig;
  const joint=name=>joints.find(j=>j.bone.name==='Bip01_'+name);
  const body=root.getObjectByName('Body'), jacket=root.getObjectByName('Field');
  const left=joint('L_Forearm'), right=left.pair, wrist=joint('L_Hand'), foot=joint('L_Foot');
  function frame(motion,time=0){
    Object.assign(state,{motion,time});
    rig.sample();
  }
  frame('a');
  const rest=joints.map(j=>j.bone.matrixWorld.clone()), reflect=new M().makeScale(-1,1,1);
  const pairs=joints.filter(j=>j.side===1), center=joints.filter(j=>!j.side);
  assert.equal(editor.mirror,true);
  assert.equal(pairs.length,36);
  assert.equal(center.length,13);

  // Compare the *changes* to the two actual world bases. Imported left and
  // right rest frames are slightly asymmetric even before the first edit.
  const change=j=>j.bone.matrixWorld.clone().multiply(rest[j.index].clone().invert()).setPosition(0,0,0);
  const offset=j=>point(j).sub(new V().setFromMatrixPosition(rest[j.index]));
  let channels=0, error=0;
  for(const a of pairs){
    const b=a.pair;
    assert.equal(b.bone.name,a.bone.name.replace('Bip01_L','Bip01_R'));
    assert.equal(b.pair,a);
    assert.deepEqual(a.axes.map(k=>k.key),b.axes.map(k=>k.key));
    channels+=a.axes.length;
    for(const source of [a,b]){
      for(const axis of source.axes){
        rig.turn(source,axis,8);
        const l=change(a), r=change(b), e=l.elements;
        assert(Math.abs(e[0]+e[5]+e[10]-1-2*Math.cos(8*Math.PI/180))<1e-6,source.title);
        const reflected=reflect.clone().multiply(l).multiply(reflect);
        error=Math.max(error,...reflected.elements.map((v,i)=>Math.abs(v-r.elements[i])));
        assert(error<1e-6,source.title+' '+axis.label);
        editor.reset(source);
      }
      for(const mode of ['move','pivot']){
        editor.set(source,mode,'x',6);
        editor.set(source,mode,'y',-3);
        editor.set(source,mode,'z',4);
        rig.sample();
        // Account for floor alignment when both feet move.
        const floor=offset(joint('Pelvis'));
        for(const target of [a,b]){
          const expected=new V(.006*target.side,-.003,.004);
          assert(offset(target).sub(floor).distanceTo(expected)<1e-6,target.title+' '+mode);
        }
        editor.reset(source);
      }
    }
  }
  assert.equal(channels,62);
  // Reflection alone would also pass if both elbows bent backwards.
  for(const side of ['L','R']){
    for(const [part,label,child,key,sign] of [
      ['UpperArm','Lift','Forearm','y',1], ['Forearm','Bend','Hand','z',1],
      ['Thigh','Lift','Calf','z',1], ['Calf','Bend','Foot','z',-1],
      ['Foot','Lift','Toe0','y',1]
    ]){
      const source=joint(side+'_'+part), end=joint(side+'_'+child);
      rig.turn(source,source.axes.find(a=>a.label===label),15);
      assert(sign*(offset(end)[key]-offset(source)[key])>.015,source.title+' '+label);
      editor.reset(source);
    }
  }
  for(const side of ['L','R']){
    for(const [part,end] of [['UpperArm','Forearm'],['Radius','Hand'],['Thigh','Calf'],['Calf','Foot']]){
      rig.reset();
      const start=joint(side+'_'+part), tip=joint(side+'_'+end);
      const axis=start.axes.find(a=>a.label===(part==='Calf'?'Bend':part==='Radius'?'Pronation / supination':'Twist'));
      const original=point(tip);
      rig.turn(start,axis,10);
      const delta=point(tip).sub(original);
      assert(part==='Calf'?Math.abs(delta.x)<1e-7:delta.length()<.00015,start.title+' axis drift');
    }
  }
  rig.reset();
  for(const j of center){
    assert(!j.pair);
    editor.set(j,'move','x',5);
    assert.equal(editor.snapshot().length,1);
    assert.equal(editor.snapshot()[0][0],j.bone.name);
    editor.reset(j);
  }

  for(const j of [joints[0],joint('Pelvis')]){
    const start=point(left);
    editor.set(j,'move','y',25);
    rig.sample();
    assert(Math.abs(point(left).y-start.y-.025)<1e-6,'floor snapped away vertical edit');
    rig.reset();
  }

  // Move carries the subtree. A pivot compensates the children in A-pose.
  rig.sample();
  const hand=point(wrist);
  editor.set(right,'move','z',15);
  rig.sample();
  assert(point(wrist).sub(hand).distanceTo(new V(0,0,.015))<1e-6);
  editor.mirror=false;
  rig.reset(left);
  assert(point(wrist).distanceTo(hand)<1e-6);
  assert.equal(right.move.z,15);
  const single=editor.snapshot();
  editor.mirror=true;
  rig.reset(left);
  assert(!state.edited);
  editor.read(JSON.parse(JSON.stringify(single)));
  rig.sample();
  assert.deepEqual(editor.snapshot(),single);
  assert.throws(()=>editor.read([...single,[left.bone.name,'move','x',1e6]]));
  assert.deepEqual(editor.snapshot(),single);
  rig.reset();

  rig.dress({jacket:true,pants:true,socks:true,shoes:true});
  const aBody=vertices(body), aJacket=vertices(jacket), dressedHand=point(wrist);
  const stride=lab.clips.run.duration;
  frame('run',stride*.2);
  const runBody=vertices(body), runJacket=vertices(jacket);
  frame('a');
  for(const j of [...pairs,...center]){
    editor.set(j,'pivot','x',6);
    editor.set(j,'pivot','y',-3);
    editor.set(j,'pivot','z',4);
  }
  rig.sample();
  const drift=Math.max(distance(body,aBody),distance(jacket,aJacket));
  assert(drift<1e-6);
  editor.reset();
  editor.set(right,'pivot','x',9);
  editor.set(left,'pivot','z',15);
  editor.set(joint('R_Calf'),'pivot','y',11);
  rig.sample();
  assert(point(wrist).distanceTo(dressedHand)<1e-6);
  frame('run',stride*.2);
  const skin=distance(body,runBody), fabric=distance(jacket,runJacket);
  assert(skin>.005 && fabric>.005);
  for(const sign of [1,-1]){
    frame('run',stride*(sign===1 ? .2 : .7));
    assert(sign*(point(foot).z-point(foot.pair).z)>.4);
    assert(sign*(point(wrist.pair).z-point(wrist).z)>.15);
  }

  // A bent parent changes the conversion from world drag to bind offsets.
  // Two events in a drag are both relative to the pointer-down location.
  for(const [source,mode] of [[right,'pivot'],[left,'move']]){
    const start=point(source), drag=editor.drag(source,mode), delta=new V(.012,.008,0);
    drag(delta.clone().multiplyScalar(.5)); rig.sample();
    drag(delta); rig.sample();
    assert(point(source).sub(start).distanceTo(delta)<.0009); // millimetre rounding on three axes
    assert.deepEqual(source[mode],source.pair[mode]);
  }
  const edits=editor.snapshot();
  frame('t'); frame('a'); frame('run',stride*.2);
  assert.deepEqual(editor.snapshot(),edits);
  rig.reset();
  assert(distance(body,runBody)<1e-6 && distance(jacket,runJacket)<1e-6);
  rig.dispose();
  console.log(`Checked ${pairs.length} pairs from both sides, ${channels} rotation channels (max matrix error ${error.toExponential(2)}), `+
    `${center.length} center joints, moves, drags and resets. A-pose pivot drift ${drift.toExponential(2)} m. `+
    `Run peak changes in mm: body ${(skin*1000).toFixed(2)}, jacket ${(fabric*1000).toFixed(2)}.`);
}
inspect().catch(error=>{console.error(error);process.exitCode=1;});
