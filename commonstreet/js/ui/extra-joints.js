/* Insert editable links after the recorded pose is sampled. The original
 * skin indices stay stable. Each new bone drives its downstream subtree. */
globalThis.ExtraJoints=(()=>{
 const {Matrix4:M,Vector3:V,MathUtils:{degToRad}}=THREE;
 function create(joints,bind){
  const source=joints.slice(),count=source.length;
  let records=[],installed=[],revision=0;
  const targets=j=>j.custom?[source[j.end]]:source.filter(t=>t.parent===j.index);
  function options(j){
   const out=targets(j);
   return out.length?out:j.parent>=0?[j]:[];
  }
  function clear(){
   for(const {child,parent,matrix,first} of installed){
    parent.remove(first);
    parent.add(child);
    write(child,matrix);
   }
   installed=[];
  }
  function write(b,m){
   b.matrix.copy(m);b.matrix.decompose(b.position,b.quaternion,b.scale);
   b.matrixWorldNeedsUpdate=true;
  }
  function link(row){
   const {id,end,t,label}=row,child=source[end],parent=child.parent;
   const bone=new THREE.Bone();
   bone.name='Extra_'+id;bone.matrixAutoUpdate=false;
   const side=child.side;
   const axes=['x','y','z'].map((key,i)=>{
    const direction=new V().setComponent(i,side<0&&i!==0?-1:1);
    direction.transformDirection(bind[parent].clone().invert());
    return {key,direction,label:['Bend','Turn','Lean'][i],min:-90,max:90};
   });
   const values={};
   return {index:0,bone,custom:true,id,end,parent,t,side,group:'Added joints',count:0,peak:0,
    title:(side>0?'Left ':side<0?'Right ':'')+label,axes,rotate:values,values,move:{},pivot:{},arm:{},
    positionAxes:['x','y','z'].map((key,i)=>({key,label:[side?'Outward':'Across','Up','Forward'][i],min:-100,max:100}))};
  }
  function load(rows){
   if(!Array.isArray(rows)||rows.length>128)throw Error('Invalid link count');
   const ids=new Set();
   for(const r of rows){
    if(!r||!Number.isSafeInteger(r.id)||r.id<1||r.id>100000||ids.has(r.id)||
      !Number.isInteger(r.end)||!source[r.end]||source[r.end].parent<0||
      !(Number.isFinite(r.t)&&r.t>0&&r.t<1)||typeof r.label!=='string'||!r.label.trim()||r.label.length>36)
     throw Error('Invalid joint');
    ids.add(r.id);
   }
   const fresh=rows.map(link);
   for(const [i,r] of rows.entries())if(r.partner!=null){
    const n=rows.findIndex(x=>x.id===r.partner);
    if(n<0||n===i||rows[n].partner!==r.id||source[r.end].pair!==source[rows[n].end])
     throw Error('Invalid mirror pair');
    fresh[i].pair=fresh[n];
   }
   clear();records=rows.map(({id,end,t,label,partner})=>({id,end,t,label,partner:partner??null}));
   joints.splice(count,Infinity,...fresh);
   fresh.forEach((j,i)=>j.index=count+i);
   revision++;
  }
  function add(selected,end,mirror,label){
   if(!options(selected).includes(end))throw Error('Choose a connected bone');
   const pair=mirror&&end.pair;
   const list=records.filter(r=>r.end===end.index||r.end===pair?.index);
   const start=selected.custom?selected.t:0;
   const stop=Math.min(1,...list.filter(r=>r.t>start).map(r=>r.t));
   const t=(start+stop)/2;
   if(stop-start<.001)throw Error('Choose a longer segment');
   const id=1+Math.max(0,...records.map(r=>r.id));
   const row={id,end:end.index,label:label.trim()||'Joint '+id,t,partner:pair?id+1:null};
   const rows=[...records,row];
   if(pair)rows.push({...row,id:id+1,end:pair.index,partner:id});
   return rows;
  }
  // Reparent only between animation samples. The split translations sum
  // to the exact sampled local child position, including motion offsets.
  function apply(displacement){
   const groups=new Map(),turn=new M(),basis=new THREE.Matrix3();
   for(const j of joints.slice(count)){
    if(!groups.has(j.end))groups.set(j.end,[]);
    groups.get(j.end).push(j);
   }
   for(const [end,chain] of groups){
    chain.sort((a,b)=>a.t-b.t);
    const child=source[end].bone,parent=child.parent,matrix=child.matrix.clone();
    const full=new V().setFromMatrixPosition(matrix),last=new V();
    basis.setFromMatrix4(bind[chain[0].parent]).invert();
    installed.push({child,parent,matrix,first:chain[0].bone});
    let previous=parent;
    for(const j of chain){
     const at=displacement(j,j.pivot,new V()).applyMatrix3(basis).addScaledVector(full,j.t);
     const shift=displacement(j,j.move,new V()).applyMatrix3(basis).add(at).sub(last);
     const m=new M().setPosition(shift);
     for(const axis of j.axes)if(j.rotate[axis.key])
      m.multiply(turn.makeRotationAxis(axis.direction,degToRad(j.rotate[axis.key])));
     write(j.bone,m);
     previous.add(j.bone);previous=j.bone;last.copy(at);
    }
    previous.add(child);
    write(child,matrix.clone().setPosition(full.sub(last)));
   }
  }
  return {options,add,load,clear,apply,get revision(){return revision;},
   snapshot:()=>records.map(r=>({...r})),get size(){return records.length;}};
 }
 return Object.freeze({create});
})();
