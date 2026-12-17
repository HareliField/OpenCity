/* One shared bind pose for the twenty scans. Resident IDs select a body and
 * fabric treatment independently of which simulation slot owns them. */
globalThis.StreetWardrobe=(()=>{
 const bodies=[],vests=new Map(),materials=new Map(),aliases=new WeakMap();
 const fabrics=['denim','canvas','knit','fleece','wax','wool','linen','cotton','quilt','twill',
  'wool','knit','fleece','nylon','cotton','denim','canvas','nylon','wool','wool','twill','twill','quilt','twill','wax','cotton','canvas','twill'];
 const rough={denim:.84,canvas:.86,knit:.93,fleece:.96,wax:.49,wool:.91,linen:.79,cotton:.84,quilt:.65,twill:.77,nylon:.48};
 const colors=[[0,0],[0x235154,0x403b36],[0xb76036,0x1f3049],[0xd6be97,0x384738],
  [0x622d41,0x322e30],[0x395782,0x927653],[0x464341,0x242837],[0x234363,0x172237],
  [0x30412d,0x2d3328],[0x83acb8,0x27434b],[0xd7a03b,0x2c3540],[0x687342,0xb9a783],[0xa5a5af,0x342c42],[0x993239,0x252b3b],[0x132942,0x101820]];
 const roles={cop:7,swat:6,army:8,guard:7,medic:9};
 function hash(id){
  let n=2166136261;
  for(const ch of id)n=Math.imul(n^ch.charCodeAt(0),16777619);
  return n>>>0;
 }
 function finish(i,k){
  const key=i*100+k;
  if(materials.has(key))return materials.get(key);
  const m=bodies[i].material.clone(),fabric=fabrics[i];
  m.customProgramCacheKey=()=> 'street-cloth-v1';
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{
    coatDye:{value:new THREE.Color(colors[k][0]).convertSRGBToLinear()},
    legDye:{value:new THREE.Color(colors[k][1]).convertSRGBToLinear()},
    crop:{value:i===12?1:0},cut:{value:k},nap:{value:rough[fabric]}
   });
   const vary='varying vec3 tailoring; varying vec3 restPoint;\n';
   s.vertexShader=vary+'attribute vec3 _cloth;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntailoring=_cloth;restPoint=position;');
   s.fragmentShader=vary+'uniform vec3 coatDye,legDye; uniform float cut,nap,crop;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float blouse=smoothstep(.38,.62,tailoring.x);
    float pants=smoothstep(.38,.62,tailoring.y);
    // Preserve bare necks along a rounded collar instead of a rectangular mask.
    if(restPoint.y>1.39 && abs(restPoint.x)<.16){
      float radial=length(vec2(restPoint.x,(restPoint.z+.02)*.83));
      blouse=mix(blouse,smoothstep(.072,.091,radial)*(1.-smoothstep(1.53,1.558,restPoint.y)),smoothstep(1.39,1.5,restPoint.y));
    }
    float h=restPoint.y;
    float u=abs(restPoint.x);
    if(crop>.5 && h<1.2){
      blouse=smoothstep(1.124,1.134,h);
      pants=1.-smoothstep(1.038,1.052,h);
    }
    float shade=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    if(cut>0.5 && cut<14.){
      vec3 dye=coatDye;
      float stripe=1.-smoothstep(.021,.026,abs(h-1.27));
      if(cut==2. || cut==5.)dye=mix(dye,vec3(.81,.76,.61),stripe);
      if(cut==3. || cut==4. || cut==10.) {
       float check=step(.84,fract(h*12.))+step(.87,fract((restPoint.x+restPoint.z)*12.));
       dye*=1.-.23*check*(1.-smoothstep(.012,.04,fwidth(h)));
      }
      if(cut==1. || cut==6.)dye=mix(dye,legDye,smoothstep(.171,.206,u));
      if(cut==7. || cut==9.)dye=mix(dye,vec3(.65),.58*stripe*step(.22,u));
      float lightness=clamp(.32+shade*2.7,.33,1.95);
      diffuseColor.rgb=mix(diffuseColor.rgb,dye*lightness,blouse*.93);
      diffuseColor.rgb=mix(diffuseColor.rgb,legDye*lightness,pants*.92);
    }
    if(cut==14.){
      // All details follow the garment's undeformed coordinates.
      vec3 navy=vec3(.015,.031,.062);
      vec3 brass=vec3(.78,.49,.145);
      vec3 twill=navy*clamp(.6+shade*4.,.5,2.5);
      float band=abs(h-1.012);
      bool front=restPoint.z>.015;
      if(front&&u<.184){
        vec2 flap=abs(vec2(u-.096,h-1.256));
        if(flap.x<.052&&flap.y<.058)twill*=.74;
        if(flap.x<.054&&abs(h-1.30)<.017)twill*=1.55;
        if(u<.009)twill*=.55;
        if(u<.004&&abs(fract(h*12.)-.5)<.048)twill=vec3(.21);
        vec2 shield=vec2(restPoint.x-.094,h-1.367);
        float outline=max(abs(shield.x)*1.13,abs(shield.y)+max(0.,-shield.y)*abs(shield.x)*26.);
        if(outline<.037)twill=brass;
        if(outline<.031)twill=navy;
        if(length(shield)<.014+.006*cos(5.*atan(shield.x,shield.y)))twill=brass;
        if(abs(restPoint.x+.096)<.044&&abs(h-1.345)<.011)twill=brass;
        if(abs(restPoint.x+.096)<.036&&abs(h-1.345)<.006)twill=navy;
      }
      if(u>.267&&u<.318)twill*=.55;
      if(abs(u-.274)<.004||abs(u-.310)<.003)twill=brass*.74;
      diffuseColor.rgb=mix(diffuseColor.rgb,twill,blouse);
      diffuseColor.rgb=mix(diffuseColor.rgb,navy*clamp(.45+shade*4.,.48,1.7),pants);
      if(band<.034)diffuseColor.rgb=front&&u<.042&&band<.022?vec3(.26,.27,.29):vec3(.009,.011,.015);
    }
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,nap,tailoring.x*.83);
    roughnessFactor=mix(roughnessFactor,.83,tailoring.y*.78);
   `);
  };
  materials.set(key,m);return m;
 }
 function folds(mesh){
  const g=mesh.geometry,p=g.attributes.position,mask=g.attributes._cloth;
  const delta=Array.from({length:4},()=>new Float32Array(p.count*3));
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),j=i*3;
   delta[0][j]=mask.getZ(i)*.009;
   delta[1][j+2]=-mask.getZ(i)*.012;
   const d=Math.abs(x)-.49;
   const fold=mask.getX(i)*Math.exp(-d*d/.005)*Math.sin(d*145)*.005;
   const a=delta[x>0?2:3];
   a[j+1]=fold*Math.tanh((y-1.39)*32);
   a[j+2]=fold*Math.tanh((z+.05)*32);
  }
  g.morphAttributes.position=delta.map((v,k)=>{
   const a=new THREE.BufferAttribute(v,3);
   a.name=['Hem side','Hem drag','Sleeve fold l','Sleeve fold r'][k];return a;
  });
  const grip=g.attributes._grip;
  grip.name='Grip';
  g.morphAttributes.position.push(grip);
  g.deleteAttribute('_grip');
  g.morphTargetsRelative=true;
  mesh.updateMorphTargets();
  mesh.material.morphTargets=true;
 }
 let loadBody,inFlight=0;
 const waiting=new WeakMap(),requested=new Set();
 async function load(ld,stream=false){
  loadBody=async i=>{
   const {scene}=await ld('assets/residents/coastal-cast/street/'+String(i+1).padStart(2,'0')+'.glb');
   const mesh=scene.getObjectByName('StreetBody');
   const neck=scene.getObjectByName('RibbedNeck');
   if(neck)mesh.neck=neck;
   folds(mesh);bodies[i]=mesh;
  };
  for(let i=0;i<(stream?2:28);i+=2)await Promise.all([loadBody(i),loadBody(i+1)]);
  return bodies[0].parent;
 }
 // Only visible, animated residents request additional scans. Never retain
 // an actor in an async callback: a seat or a pedestrian slot can change hands.
 function refine(c){
  const target=waiting.get(c);
  if(!target)return;
  const {i,k}=target;
  if(bodies[i])return fit(c,i,k);
  const mobile=typeof QUALITY!=='undefined'&&QUALITY.mobileAuto;
  if(inFlight>=(mobile?1:2)||requested.has(i))return;
  // The simulation also animates walkers a block away. Only start new
  // transfers near the viewer, including when riding in a vehicle.
  if(typeof camera!=='undefined'&&c.root.parent===scene&&
     c.root.position.distanceToSquared(camera.position)>(mobile?22:48)**2)return;
  requested.add(i);inFlight++;
  loadBody(i).catch(error=>console.warn('Using shared street body',i+1,error))
   .finally(()=>{inFlight--;});
 }
 function nodes(model){
  if(aliases.has(model))return aliases.get(model);
  const map=nodeMap(model),out={};
  for(const [n,k] of ResidentRig.pairs)if(map[BMAP[k]||k])out[n]=map[BMAP[k]||k];
  aliases.set(model,out);return out;
 }
 // Keep a resident's chosen appearance through seat transfers and directory visits.
 const placements=new Map();
 function distribute(people,lots,spawn){
  placements.clear();
  const groups=Array.from({length:25},()=>[]);
  const used=new Map();
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  function nearest(group,p){
   return group.reduce((d,other)=>Math.min(d,distance(p,other.pos)),Infinity);
  }
  function register(p,i){
   const group=groups[i],body=i<20?i:i+2,k=[0,3,1,4,5,11,2,12,6,13][(group.length+i)%10];
   group.push(p);
   placements.set(p.c.resident.personId,[body,k]);
   fit(p.c,body,k);p.fem=body<20?body%2===0:true;
   p.streetHome={x:p.pos.x,z:p.pos.z};
  }
  // Existing named encounters and shop trips have priority at their current sites.
  for(const p of people.slice()){
   if(!p.c?.resident||!p.c.streetMesh||p.c.streetMesh.userData.streetBody>20)continue;
   const base=p.c.streetMesh.userData.streetBody-1;
   let best=-Infinity,id;
   for(let i=0;i<20;i++){
    if(groups[i].length>=10)continue;
    const score=Math.min(200,nearest(groups[i],p.pos))+(i===base?8:0)
      +(i%2===base%2?24:0)-groups[i].length*5;
    if(score>best){best=score;id=i;}
   }
   if(id!==undefined)register(p,id);
  }
  const options=lots.filter(b=>!b.omitted).map(b=>({b,x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2}));
  // A successful spawn changes the nearest distance by at most one
  // new candidate. Keep the existing placement score and tie order.
  for(const o of options)o.spread=Math.min(80,nearest(people,o));
  for(let copy=0;copy<10;copy++)for(let i=0;i<25;i++){
   if(i>=20&&copy===9)continue;
   const group=groups[i];if(group.length>copy)continue;
   const candidates=options.map(o=>{
    const crowd=used.get(o.b)||0;
    const gap=nearest(group,o);
    const spread=o.spread;
    return {...o,score:Math.min(gap,320)+spread-crowd*55+((o.b.i*17+o.b.j*43+i*31)%29)};
   }).sort((a,b)=>b.score-a.score);
   for(const o of candidates){
    const p=spawn(o.b,i,copy,group);
    if(!p)continue;
    used.set(o.b,(used.get(o.b)||0)+1);
    for(const site of options)site.spread=Math.min(site.spread,distance(site,p.pos));
    register(p,i);break;
   }
  }
  return groups;
 }
 function populate(){
  if(!bodies.length||!peds.length||!ResidentCast.get("AH-R0001"))return;
  const groups=distribute(peds,blocks,(b,i,k,group)=>{
   const r=perim(b);
   for(let n=0;n<16;n++){
    const t=(i*31+k*41+n*13)%(2*(r.x1-r.x0+r.z1-r.z0));
    const [x,z]=perimPos(r,t);
    if(Math.hypot(x-player.pos.x,z-player.pos.z)<8||
       peds.some(p=>Math.hypot(x-p.pos.x,z-p.pos.z)<5)||
       group.some(p=>Math.hypot(x-p.pos.x,z-p.pos.z)<105))continue;
    const pos=new V3(x,groundY(x,z),z);
    if(collideWorld(pos,.42))continue;
    const p={c:null,pos,routeBody:i,mode:'walk',fv:new V3(),fleeT:0,downT:0};
    peds.push(p);placePed(p,b,(i+k)%5===0,{t,visible:Math.hypot(x-player.pos.x,z-player.pos.z)<110});
    if(p.c.resident)return p;
    peds.pop();removeChar(p.c);return null;
   }
  });
  const count=groups.reduce((s,g)=>s+g.length,0);
  const minGap=Math.min(...groups.flatMap(g=>g.flatMap((p,i)=>g.slice(i+1).map(q=>Math.hypot(p.pos.x-q.pos.x,p.pos.z-q.pos.z)))));
  const unique=new Set([...placements.values()].map(([i,k])=>i+'-'+k)).size;
  console.info('Street routes',JSON.stringify({count,unique,minGap,counts:groups.map(g=>g.length)}));
  if(count!==245)console.warn('Street routes placed',count);
  globalThis.commonstreetAgentEvent?.('streetCast',{count,counts:groups.map(g=>g.length)});
 }
 // Asset IDs 23–27 belong to the returning shop residents.
 const officers=Object.freeze([20,27,21]);
 function dress(c,row,uniform=false){
  if(!bodies.length)return;
  const mesh=c.model.getObjectByName('StreetBody');
  if(!mesh)return;
  const id=row?.personId||c.name,seed=hash(id);
  const badge=/^ah-pd-(\d+)$/.exec(id);
  if(badge||uniform||['cop','swat'].includes(TPL[c.name]?.role)||/^Police_/.test(c.name)){
   const number=Number(id.match(/\d+$/)?.[0]||seed);
   const slot=badge?Math.abs(number-101):number;
   return fit(c,officers[slot%officers.length],14);
  }
  if(placements.has(id))return fit(c,...placements.get(id));
  const pronouns=row?.life||'';
  const female=/\b(she|herself)\b/i.test(pronouns)?1:/\b(he|himself)\b/i.test(pronouns)?0:
    row?seed%2:Number(/Female/.test(c.name));
  const i=(seed>>>5)%10*2+(female?0:1);
  const k=roles[TPL[c.name]?.role]??(/Construction/.test(c.name)?10:(seed>>>12)%7);
  fit(c,i,k);
 }
 // A removable, quilted sleeveless shell. Share the skin, folds and UVs
 // with the garment beneath it. Trim at the armholes, neck and waistband.
 function vest(i,k){
  const key=i*100+k;
  if(vests.has(key))return vests.get(key);
  const src=bodies[i].geometry,p=src.attributes.position;
  const g=new THREE.BufferGeometry(),v=p.clone(),faces=[];
  const hem=i===12?1.126:k===6?.963:.907;
  const keep=new Uint8Array(p.count);
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   const radius=Math.hypot(x,z+.016);
   const edge=.239-.055*THREE.MathUtils.smoothstep(y,1.21,1.47);
   keep[j]=y>hem-.044&&y<1.555&&Math.abs(x)<edge;
   const border=Math.min(y-hem,1.505-y,edge-.024-Math.abs(x),1.396+Math.abs(x)*.82-y);
   const taper=THREE.MathUtils.smoothstep(border,-.022,.025);
   const puff=.006+.002*Math.cos((y-hem)*72);
   const lift=taper*puff/Math.max(.05,radius);
   v.setXYZ(j,x*(1+lift),y+taper*Math.max(0,y-1.39)*.059,z+(z+.016)*lift);
  }
  for(let j=0;j<src.index.count;j+=3){
   const a=src.index.getX(j),b=src.index.getX(j+1),d=src.index.getX(j+2);
   if(keep[a]+keep[b]+keep[d]>=2)faces.push(a,b,d);
  }
  for(const attr of ['normal','uv','skinIndex','skinWeight'])g.setAttribute(attr,src.attributes[attr]);
  g.setAttribute('patternPoint',p);g.setAttribute('position',v);g.setIndex(faces);
  g.morphAttributes.position=src.morphAttributes.position;
  g.morphTargetsRelative=true;
  const m=new THREE.MeshStandardMaterial({color:k===1?0x295956:0x353941,
   side:THREE.DoubleSide,roughness:.57,skinning:true,morphTargets:true});
  m.onBeforeCompile=s=>{
   const field='varying vec3 panel;\n';
   s.vertexShader='attribute vec3 patternPoint;\n'+field+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=patternPoint;');
   s.fragmentShader=field+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float edge=.215-.055*smoothstep(1.21,1.47,panel.y);
    float seam=min(min(panel.y-${hem.toFixed(3)},1.505-panel.y),
      min(edge-abs(panel.x),1.396+abs(panel.x)*.82-panel.y));
    if(seam<0.)discard;
    if(seam<.011)diffuseColor.rgb*=.36;
    float rib=cos((panel.y-${hem.toFixed(3)})*72.);
    diffuseColor.rgb*=.92+.06*rib-.09*smoothstep(.88,.98,-rib);
    float center=abs(panel.x);
    if(panel.z>0. && center<.009)diffuseColor.rgb=vec3(center<.002?.31:.018);
   `);
  };
  m.customProgramCacheKey=()=> 'quilt'+hem;
  const result={geometry:g,material:m};
  vests.set(key,result);return result;
 }
 function fit(c,i,k){
  const mesh=c.model.getObjectByName('StreetBody');
  c.streetMesh=mesh;
  const assigned=i;
  if(!bodies[i]){
   waiting.set(c,{i,k});
   i=i>=22&&i<=26?0:officers.includes(i)?1:i%2;
  }else waiting.delete(c);
  mesh.geometry=bodies[i].geometry;
  mesh.material=finish(i,k);
  mesh.userData={streetBody:assigned+1,outfit:k,fabric:fabrics[i]};
  const oldNeck=mesh.getObjectByName('RibbedNeck');
  if(oldNeck)mesh.remove(oldNeck);
  if(bodies[i].neck){
   const {geometry,material}=bodies[i].neck;
   const neck=new THREE.SkinnedMesh(geometry,material);
   neck.name='RibbedNeck';neck.bind(mesh.skeleton,mesh.bindMatrix);
   neck.layers.mask=mesh.layers.mask;neck.frustumCulled=false;mesh.add(neck);
  }
  const previous=mesh.getObjectByName('PaddedVest');
  if(previous)mesh.remove(previous);
  if(k===1||k===6){
   const layer=vest(i,k);
   const shell=new THREE.SkinnedMesh(layer.geometry,layer.material);
   shell.name='PaddedVest';shell.bind(mesh.skeleton,mesh.bindMatrix);
   shell.frustumCulled=false;shell.castShadow=mesh.castShadow;shell.layers.mask=mesh.layers.mask;
   shell.morphTargetInfluences=mesh.morphTargetInfluences;
   // Only the base registers with the spring solver.
   shell.morphTargetDictionary={};
   mesh.add(shell);
  }
 }
 // Narrow the planted stance at the hip. Counter-rotate at the ankle
 // to keep the sole level. Edit the baked tracks once, never accumulate
 // a correction on an actor each time the simulation ticks.
 function stance(t){
  const map=nodeMap(t.scene),q=new THREE.Quaternion(),axis=new THREE.Vector3();
  // The hip sockets are children of Spine in this rig. Reduce rotation
  // on both lower joints, carrying the original chest and leg directions
  // through their local tracks so stride and upper body remain independent.
  const pelvis=map.Bip01_Pelvis;
  const parent=pelvis.parent.getWorldQuaternion(new THREE.Quaternion());
  const rest=t.scene.getObjectByName('StreetBody').skeleton;
  const rotation=new THREE.Euler(0,0,0,'YXZ');
  for(const clip of [t.clips.walk,t.clips.run]){
   if(!clip)continue;
   const tracks=Object.fromEntries(clip.tracks.map(a=>[a.name.split('.')[0],a.values]));
   const hip=tracks.Bip01_Pelvis,base=tracks.Bip01_Spine;
   for(let k=0;k<hip.length;k+=4){
    const damp=(world,i)=>{
     const inverse=new THREE.Quaternion().setFromRotationMatrix(rest.boneInverses[i]);
     rotation.setFromQuaternion(world.clone().multiply(inverse),'YXZ');
     rotation.y*=.36;rotation.z*=.28;
     return new THREE.Quaternion().setFromEuler(rotation).multiply(inverse.invert());
    };
    const original=parent.clone().multiply(q.fromArray(hip,k));
    const spine=original.clone().multiply(q.fromArray(base,k));
    const next=damp(original,1),low=damp(spine,2);
    parent.clone().invert().multiply(next).toArray(hip,k);
    next.invert().multiply(low).toArray(base,k);
    const counter=low.invert().multiply(spine);
    for(const child of ['Bip01_Spine1','Bip01_L_Thigh','Bip01_R_Thigh']){
     const values=tracks[child];
     q.fromArray(values,k).premultiply(counter).normalize().toArray(values,k);
    }
   }
  }
  for(const clip of [t.clips.idle,t.clips.talk]){
   if(!clip)continue;
   for(const [side,sign] of [['Left',1],['Right',-1]]){
    for(const [part,angle] of [['UpLeg',-.074],['Foot',.074]]){
     const name=BMAP[side+part],bone=map[name];
     const track=clip.tracks.find(a=>a.name===name+'.quaternion');
     if(!track)continue;
     axis.set(0,0,1).applyQuaternion(bone.parent.getWorldQuaternion(q).invert());
     const shift=new THREE.Quaternion().setFromAxisAngle(axis,angle*sign);
     for(let j=0;j<track.values.length;j+=4){
      q.fromArray(track.values,j).premultiply(shift).normalize().toArray(track.values,j);
     }
    }
   }
  }
 }
 const direction=new THREE.Vector3(),turn=new THREE.Quaternion();
 function pose(c,spd,dt){
  refine(c);
  const mesh=c.streetMesh;
  if(!mesh)return;
  const attack=c.punch>=0,guard=!!c.guard||attack;
  const grip=guard?1:c.hands||c.residentTake?0:.11*Math.min(1,spd/4);
  const weights=mesh.morphTargetInfluences;
  weights[4]+=(grip-weights[4])*(1-Math.exp(-dt*32));
  if(!guard||c.hands||c.aim>0)return;
  const b=c.bones;
  const reach=attack?Math.pow(Math.sin(Math.PI*c.punch),1.55):0;
  const shift=attack?Math.sin(c.punch*Math.PI*2):0;
  const sway=Math.sin(c.acts.idle.time*4)*.045;
  const chest=b.Spine2;
  chest.updateWorldMatrix(true,false);
  direction.set(0,1,0).applyQuaternion(chest.parent.getWorldQuaternion(turn).invert());
  chest.quaternion.premultiply(turn.setFromAxisAngle(direction,.135+(c.leftLead?-.45:.31)*reach-.09*shift));
  chest.updateWorldMatrix(false,true);
  for(const [side,s] of [['Right',-1],['Left',1]]){
   const amount=(c.leftLead?s>0:s<0)?reach:0;
   const aim=(from,to,x,y,z)=>{
    const joint=b[side+from],next=b[side+to];
    joint.updateWorldMatrix(true,true);
    pointBone(joint,next,direction.set(x,y,z).applyQuaternion(c.root.quaternion));
   };
   aim('Arm','ForeArm',s*(.21-.25*amount),-.69+.81*amount+sway,.68+.3*amount);
   aim('ForeArm','Hand',-s*(.4-.32*amount),.87-.77*amount,.24+.76*amount);
   aim('Hand','Knuckle',-s*.12,.74-.68*amount,.59+.41*amount);
  }
 }
 // Sample the actual sole at the heel, outer edges and toe. Positions are
 // expressed in the same bind frame for all twenty pairs of shoes.
 const soles=new WeakMap();
 function solePoints(g){
  if(soles.has(g))return soles.get(g);
  const p=g.attributes.position,skin=g.attributes.skinIndex;
  const buckets=[new Map(),new Map()];
  for(let i=0;i<p.count;i++){
   if(p.getY(i)>.072)continue;
   const foot=skin.getX(i)===74?0:1;
   const a=new THREE.Vector3().fromBufferAttribute(p,i);
   const key=Math.round(a.x*55)*100+Math.round(a.z*55);
   const map=buckets[foot];
   if(!map.has(key)||map.get(key).y>a.y)map.set(key,a);
  }
  const result=buckets.map(m=>Array.from(m.values()));
  soles.set(g,result);return result;
 }
 function footing(c){
  const mesh=c.streetMesh,initial=mesh.geometry,points=solePoints(initial);
  const inverse=new THREE.Matrix4(),matrix=new THREE.Matrix4(),local=new THREE.Quaternion();
  const up=new THREE.Vector3(),align=new THREE.Quaternion(),world=new THREE.Quaternion();
  return ()=>{
   const take=c.residentTake;
   if(c.body||c.seated||c.hands||take&&['get_up','climb_ladder','sit_rise','step_over'].includes(take.key))return;
   const solesNow=mesh.geometry===initial?points:solePoints(mesh.geometry);
   c.model.updateWorldMatrix(true,false);
   inverse.copy(c.model.matrixWorld).invert();
   let floor=Infinity;
   for(let index=0;index<2;index++){
    const foot=index?c.bones.RightFoot:c.bones.LeftFoot;
    const bind=mesh.skeleton.boneInverses[index?79:75];
    foot.updateWorldMatrix(true,false);
    matrix.multiplyMatrices(inverse,foot.matrixWorld).multiply(bind);
    up.set(0,1,0).transformDirection(matrix);
    // Remove the sideways roll of the boot, keeping the toe-off pitch.
    const jumping=take?.key==='jump';
    const phase=jumping?take.elapsed/ResidentMotion.duration('jump'):0;
    const lift=phase>.365&&phase<.585?Math.sin((phase-.365)*Math.PI/.22)**2:0;
    const slope=jumping?.27*lift:THREE.MathUtils.clamp(up.z,-.48,.92);
    direction.set(0,Math.sqrt(1-slope*slope),slope);
    align.setFromUnitVectors(up,direction);
    c.model.getWorldQuaternion(world);
    foot.parent.getWorldQuaternion(local).invert().multiply(world);
    align.premultiply(local).multiply(local.invert());
    foot.quaternion.premultiply(align);
    foot.updateWorldMatrix(false,true);
    matrix.multiplyMatrices(inverse,foot.matrixWorld).multiply(bind);
    const m=matrix.elements;
    for(const v of solesNow[index])floor=Math.min(floor,m[1]*v.x+m[5]*v.y+m[9]*v.z+m[13]);
   }
   if(!Number.isFinite(floor))return;
   const phase=take?.key==='jump'?take.elapsed/ResidentMotion.duration('jump'):0;
   const arc=phase>.36&&phase<.58?Math.sin((phase-.36)*Math.PI/.22):0;
   const air=take?.key==='jump'?arc*.31:Math.min(Math.max(floor,0),.085)*c.acts.run.getEffectiveWeight();
   c.model.position.y=air-floor;
   c.model.updateWorldMatrix(false,false);
  };
 }
 function motion(c){
  const joints=nodes(c.model);
  const cloth=ResidentSecondary.bind(c.model,joints);
  const capture=ResidentMotion.bind(c.model,joints,c,nodes(TPL[c.name].scene));
  const plant=footing(c);
  return dt=>{
   c.model.position.y=0;
   if(c.residentTake)capture();
   plant();
   cloth.update(dt);
  };
 }
 return {load,dress,fit,officers,listed:id=>placements.has(id),get population(){return placements.size;},populate,distribute,stance,pose,motion,nodes,get ready(){return !!(bodies[0]&&bodies[1]);}};
})();
