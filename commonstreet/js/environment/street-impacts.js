/* One bounded instance stream per material. Metres, seconds and world-space
 * velocities. Collision with the support surface is inelastic. */
globalThis.StreetImpacts=(()=>{
 const T=THREE,transform=new T.Object3D(),groups={},last=new WeakMap();
 let stride=0,foot=1;
 function group(kind){
  if(groups[kind])return groups[kind];
  const shard=kind==='glass',limit=shard?156:240;
  const g=shard?new T.TetrahedronGeometry(1):new T.IcosahedronGeometry(1,0);
  const mat=new T.MeshStandardMaterial({color:shard?0xb5dbdf:0x94bed2,roughness:shard?.09:.28,
   transparent:true,opacity:shard?.64:.54,metalness:.35,depthWrite:false});
  const mesh=new T.InstancedMesh(g,mat,limit);
  mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
  return groups[kind]={mesh,limit,parts:[],cursor:0,shard};
 }
 function spawn(g,x,y,z,vx,vy,vz,floor,r,life){
  const part=g.parts[g.cursor]??={};g.cursor=(g.cursor+1)%g.limit;
  Object.assign(part,{x,y,z,vx,vy,vz,floor,r,life,roll:Math.random()*6,spin:Math.random()*21-10});
 }
 function fracture(p,hit,direction){
  const g=group('glass'),along=p.side==='N'||p.side==='S',floor=groundY(hit.x,hit.z,p.y0);
  const width=along?p.x1-p.x0:p.z1-p.z0;
  for(let i=0;i<48;i++){
   const u=Math.random()*width,y=p.y0+Math.random()*(p.h-p.y0);
   const x=along?p.x0+u:hit.x,z=along?hit.z:p.z0+u;
   const push=(.48+Math.random()*2.9)/(1+Math.hypot(x-hit.x,y-hit.y,z-hit.z));
   spawn(g,x,y,z,direction.x*push+x-hit.x,Math.random()*1.4,direction.z*push+z-hit.z,
    floor,.021+Math.random()*.086,2+Math.random()*2.1);
  }
  globalThis.Soundscape?.event('glass',hit,1);
 }
 function wet(p){
  if(p.y>.46||weatherCover?.heightAt(p.x,p.z)>p.y+.32)return 0;
  const edge=Math.min(Math.abs(p.x-Math.round(p.x/64)*64),Math.abs(p.z-Math.round(p.z/64)*64));
  return Math.min(1,weather.wetness*(Math.abs(edge-7.54)<.48?1.8:1));
 }
 function splash(p,yaw,sign,car,speed,intensity){
  const fx=Math.sin(yaw),fz=Math.cos(yaw),w=car?car.spec.W*.47:.15;
  const back=car?car.spec.wb:.08,k=intensity*Math.min(1,speed/(car?12:5));
  const g=group('water');
  for(let j=0;j<4+Math.round(9*k);j++){
   const out=sign*(.12+Math.random()*k*(car?3.3:1.65)),v=(Math.random()-.8)*k*(car?5:2);
   spawn(g,p.x+sign*w*fz-fx*back,p.y+.035,p.z-sign*w*fx-fz*back,
    fz*out+fx*v,.27+Math.random()*k*(car?2.55:1.84),-fx*out+fz*v,p.y,.009+.021*Math.random(),.46);
  }
 }
 function frame(dt){
  const p=player.pos;
  if(weather.wetness>.19||player.inWater){
   if(!player.car&&!player.jump&&!player.down&&player.spd>.3){
    const amount=player.inWater?1:wet(p);
    stride+=dt*Math.min(3.6,player.spd/(.66+.16*player.spd));
    if(stride>=1){stride%=1;foot=-foot;if(amount>.22)splash(p,player.yaw,foot,null,player.spd,amount);}
   }else stride=.68;
   for(const c of cars){
    const speed=Math.abs(c.speed);
    if(speed<2||dist2(c.pos,p)>32||time-(last.get(c)||-1)<.077)continue;
    last.set(c,time);const amount=wet(c.pos);
    if(amount>.28)for(const s of [-1,1])splash(c.pos,c.h,s,c,speed,amount);
   }
  }
  for(const {mesh,parts,shard} of Object.values(groups)){
   let n=0;
   for(const a of parts){
    if(a.life<=0)continue;
    a.life-=dt;a.x+=a.vx*dt;a.z+=a.vz*dt;a.vy-=9.81*dt;a.y+=a.vy*dt;
    if(a.y<a.floor+.008){
     if(!shard){a.life=0;continue;}
     a.y=a.floor+.008;a.vy*=-.26;a.vx*=.54;a.vz*=.54;a.spin*=.35;
    }
    a.roll+=a.spin*dt;
    transform.position.set(a.x,a.y,a.z);transform.rotation.set(shard?a.roll:0,a.roll,shard?0:a.vx*.15);
    const r=a.r*Math.max(0,Math.min(1,a.life*9));
    transform.scale.set(r,shard?r*.065:r*1.69,shard?r*.67:r);transform.updateMatrix();mesh.setMatrixAt(n++,transform.matrix);
   }
   mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {frame,fracture,wet};
})();
