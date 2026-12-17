/* Products belong to a floor and a till, even when the display is streamed out. */
globalThis.Retail=(()=>{
 const shops=[],grid=new Map(),inventory=new Map(),outfits=new Map([['Street jacket',0]]);
 const stock=[
  ['pistol','Sidearm',95,36],['smg','Compact SMG',185,90],['shotgun','Pump shotgun',210,24],
  ['rifle','Carbine',310,60],['sniper','Precision rifle',480,12],['scope','Optic',60],
  ['armor','Ballistic vest',145],['light','Flashlight',18]
 ].map(([id,name,price,rounds])=>({id,name,price,rounds}));
 const clothes=[{name:'Canvas work coat',price:24,dye:2},{name:'Tailored wool suit',price:195,dye:4}];
 const products=['Coffee','First aid kit','Tacos','Pomade','Wristwatch','Club sandwich','Pizza','Laundry soap','Paperback','Radio','Polish','Donuts','Sushi','Bouquet','Beach towel','Gelato','Lunch box','Sunglasses','Bread','LP','Trainers','Vintage bottle','Art print','Groceries'];
 let held=null,load=null,lamp=null,parcel=null;
 function add(bounds,y,till,items){
  const shop={bounds,y,till,items};shops.push(shop);
  for(let x=Math.floor(bounds.x0/32);x<=Math.floor(bounds.x1/32);x++)
   for(let z=Math.floor(bounds.z0/32);z<=Math.floor(bounds.z1/32);z++){
    const key=x*1000+z;if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(shop);
   }
  return shop;
 }
 function inside(s,p,pad=0){
  const b=s.bounds;return p.x>=b.x0-pad&&p.x<=b.x1+pad&&p.z>=b.z0-pad&&p.z<=b.z1+pad&&Math.abs(p.y-s.y)<1.1;
 }
 function generic(s,i){
  const {M,base,rect,stock:points,till}=s;
  if(!till||!points.length)return;
  const name=products[i]||'Groceries',price=[4,14,6,9,72,7,6,4,8,34,7,4,10,12,16,4,8,30,5,14,32,24,18,7][i]||6;
  add(rect,base,till,points.map((p,k)=>({...p,name:k?'Premium '+name:name,price:k?price+3:price})));
 }
 function row(M,u0,u1,depth,y,pay,list){
  const mid=(u0+u1)/2,at=(x,v)=>lpt(M,mid+x,v);
  return add(lrect(M,u0,u1,0,depth),y,at(...pay),list.map(([x,v,item])=>({...item,...at(x,v)})));
 }
 function outfit(name){
  player.outfit=name;
  const c=player.c,k=outfits.get(name);
  if(c.streetMesh){
   c.originalSuit??=c.streetMesh.userData.outfit;
   StreetWardrobe.fit(c,c.streetMesh.userData.streetBody-1,k||c.originalSuit);
  }else if(c.model){
   // The original mixed skin and clothing texture shares one mesh.
   c.model.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material?.clone)return;
    if(!o.userData.streetBase){
     o.userData.streetBase=o.material;o.material=o.material.clone();
     const box=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
     const height=box.max.y-box.min.y;
     o.material.onBeforeCompile=sh=>{
      sh.uniforms.streetDye={value:o.userData.dye};
      sh.vertexShader='varying float garment;\n'+sh.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n garment=(position.y-('+box.min.y.toFixed(6)+'))/'+height.toFixed(6)+';');
      sh.fragmentShader='varying float garment; uniform vec3 streetDye;\n'+sh.fragmentShader.replace('#include <map_fragment>',
       '#include <map_fragment>\n if(garment>.10&&garment<.824&&streetDye.r>0.0){float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=l*(garment<.48?vec3(.64,.7,.8):streetDye);}');
     };
     o.userData.dye=new THREE.Color();
    }
    o.userData.dye.setRGB(...(k===2?[2.1,1.04,.45]:k===4?[1.12,.25,.37]:[0,0,0]));
   });
  }
 }
 function receive(a){
  if(a.rounds){player.own[a.id]=true;player.ammo[a.id]=(player.ammo[a.id]||0)+a.rounds;player.weapon=a.id;}
  else if(a.id==='armor')player.armor=100;
  else if(a.dye)outfits.set(a.name,a.dye);
  else if(a.id==='light')player.flashlight=true;
  else if(a.id==='scope')player.spareScopes=(player.spareScopes||0)+1;
  else inventory.set(a.name,(inventory.get(a.name)||0)+1);
 }
 function release(){
  if(!held)return;
  if(held.item.model)held.item.model.visible=true;
  if(load)scene.remove(load);
  load=null;held=null;
 }
 function take(s,a){
  if(player.car||player.down||held||!inside(s,player.pos)||dist2(player.pos,a)>1.85)return;
  held={s,item:a};
  if(a.model)a.model.visible=false;
  player.weapon='fist';
  toast(a.name+' · Take to register · $'+a.price,2200);
 }
 function settle(stolen){
  if(!held)return;
  const {s,item:a}=held;
  if(!stolen){
   if(!inside(s,player.pos)||dist2(s.till,player.pos)>1.95)return;
   if(!cityPowerAt(s.till.x,s.till.z))return toast('Register offline',1300);
   if(player.cash<a.price)return toast('Short $'+(a.price-player.cash)+' · Return to shelf',1800);
   player.cash-=a.price;
  }
  release();receive(a);
  if(stolen){
   const kind=a.rounds?'Firearm theft':'Shoplifting';
   registerIncident(kind,player.pos,{alarm:true,handContact:true});
   crime(a.rounds?450:24,player.pos.x,player.pos.z,true,{kind,threat:false});
   toast(kind+' · Alarm triggered',2000);
  }else{
   beep(1040,.095,.12,'sine');
   toast(a.name+' −$'+a.price+(a.dye?' · B to wear':a.id==='scope'?' · B to fit':''),2000);
  }
 }
 function action(p){
  const at=grid.get(Math.floor(p.x/32)*1000+Math.floor(p.z/32));
  if(!at)return;
  for(const s of at){
   if(!inside(s,p)||held&&held.s!==s)continue;
   const close=(a,r)=>dist2(p,a)<r&&rayWorld(p.x,p.z,a.x,a.z,p.y+1.32,s.y+1.32,.01,true,true)>.96;
   if(held&&close(s.till,1.95))return {label:'Pay $'+held.item.price+' · '+held.item.name,fn:()=>settle(false)};
   let best=null,d=1.85;
   for(const a of held?[held.item]:s.items){
    if(close(a,d)){best=a;d=dist2(p,a);}
   }
   if(best)return held?{label:'Return '+best.name,fn:release}:
    {label:'Take '+best.name+' · $'+best.price,fn:()=>take(s,best)};
   if(!held&&close(s.till,1.45))return {label:'Browse shelves',fn:()=>toast('Choose an item on the shelf first',1600)};
  }
 }
 function bag(){
  if(state!=='play'||player.down||player.jump)return;
  resetGameControls();shopOpen=true;$('shop').style.display='flex';
  const list=$('items');list.replaceChildren();
  function line(text,label,use){
   const row=document.createElement('div'),button=document.createElement('button');
   row.className='it';row.textContent=text;button.textContent=label;button.disabled=!use;
   button.onclick=()=>{use();bag()};row.append(button);list.append(row);
  }
  if(held)line(held.item.name,'Unpaid');
  for(const [name] of outfits)line(name,(player.outfit||'Street jacket')===name?'Wearing':'Wear',()=>outfit(name));
  for(const id of Object.keys(WEAP))if(player.own[id]){
   const fit=['sniper','smg','rifle'].includes(id),on=player.optics?.[id];
   line(WEAP[id].n+' · '+player.ammo[id],on?'Remove optic':fit&&player.spareScopes?'Fit optic':'Equip',()=>{
    if(on){delete player.optics[id];player.spareScopes++;}
    else if(fit&&player.spareScopes){(player.optics??={})[id]=true;player.spareScopes--;}
    player.weapon=id;
   });
  }
  if(player.spareScopes)line('Optics × '+player.spareScopes,'In bag');
  if(player.flashlight)line('Flashlight',player.lightOn?'Turn off':'Turn on',()=>player.lightOn=!player.lightOn);
  for(const [name,count] of inventory)line(name+' × '+count,'Discard',()=>count>1?inventory.set(name,count-1):inventory.delete(name));
 }
 function tick(){
  if(held&&!inside(held.s,player.pos,.22))settle(true);
  if(held){
   const a=held.item,t=held.s.till;
   const hand=globalThis.PlayerStudy?.hand||player.c.bones.RightHand;
   if(!load&&hand){
    load=a.model?a.model.clone():(parcel??=new THREE.Mesh(new THREE.BoxGeometry(.28,.29,.065),new THREE.MeshStandardMaterial({color:0xbb8451})));
    load.visible=true;scene.add(load);
   }
   if(load&&hand){hand.getWorldPosition(load.position);load.position.y-=.09;load.rotation.set(.15,player.yaw,0);}
   $('cargo').textContent=a.name+' · $'+a.price+' unpaid · Till '+Math.ceil(dist2(t,player.pos))+' m';
  }
  $('cargo').hidden=!held;
  if(player.lightOn&&!lamp){
   lamp=new THREE.SpotLight(0xfff1d2,0,18,.36,.48,1.5);scene.add(lamp,lamp.target);
  }
  if(lamp){
   lamp.intensity=player.lightOn&&!player.car?7:0;
   lamp.position.copy(player.pos);lamp.position.y+=1.22;
   lamp.target.position.copy(lamp.position).add(new V3(Math.sin(player.yaw),-.12,Math.cos(player.yaw)));
  }
 }
 return {add,row,shops,generic,clothes,stock,action,bag,release,tick,outfit,get held(){return held;}};
})();
