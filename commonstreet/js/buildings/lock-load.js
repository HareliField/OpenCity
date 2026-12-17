/* Foundry Street, 18 × 14 m. Positive local v points into the shop. */
globalThis.LockLoad={
 build(block,M,R,y){
  const T=THREE,items=[],yaw=Math.atan2(M.elements[8],M.elements[10]);
  const finish=(color,metalness=.1)=>new T.MeshStandardMaterial({color:lin(color),roughness:.51,metalness});
  const steel=finish(0x33363b,.42),honey=finish(0xe39c34),felt=finish(0x29433e),wood=INTERIORS.materials.darkWood;
  const glass=new T.MeshStandardMaterial({color:0xbfdadd,transparent:true,opacity:.19,depthWrite:false,roughness:.18});
  function box(mat,x,v,h,w,d,t,solid=false){
   const r=lrect(M,x-w/2,x+w/2,v-d/2,v+d/2);
   plainBox(mat,r.x0,r.x1,y+h,y+h+t,r.z0,r.z1,{uvm:1.4,shadow:false});
   if(solid)STATIC.push({...r,y0:y,h:y+h+t});
  }
  function label(title,x,v,h,w,d,turn=0){
   const at=lpt(M,x,v),[canvas,g]=cvs(512,96);
   g.fillStyle='#22262a';g.fillRect(0,0,512,96);g.fillStyle='#ffe6bb';g.font='bold 65px Arial';g.textAlign='center';g.fillText(title,256,71,485);
   const geo=new T.PlaneGeometry(w,d);geo.rotateY(yaw+turn);geo.translate(at.x,y+h,at.z);
   addGeo(new T.MeshBasicMaterial({map:ctex(canvas)}),geo,false);
  }
  box(steel,0,13.58,0,17.46,.24,3.81,true);
  for(let i=0;i<23;i++)box(MAT.darkMetal,0,13.45,.88+i*.125,17.32,.04,.018);
  box(honey,0,13.41,3.46,17.3,.05,.085);
  label('LOCK & LOAD',0,13.38,2.99,5.4,.81);
  for(const side of [-1,1]){
   box(steel,side*8.61,7,0,.23,12.82,3.77,true);
   box(honey,side*8.48,7,3.46,.055,12.82,.085);
   label(side===1?'OPTICS':'FIELD GEAR',side*8.46,7,2.91,3.4,.64,-side*Math.PI/2);
   for(let j=0;j<5;j++){
    const x=side*8.16,v=2+j*2.34;
    box(wood,x,v,0,.64,2.3,.79,true);
    for(const h of [.8,1.38,1.96]){
     box(steel,x,v,h,.66,2.3,.06);
     for(let k=0;k<6;k++)box(k%3?felt:steel,x,v-.89+k*.354,h+.06,.34,.31,.21+(k%2)*.09);
    }
   }
  }
  for(const [i,a] of Retail.stock.entries()){
   const x=(i-3.5)*2.05,v=13.08;
   box(wood,x,v,0,2.024,.69,.84,true);
   box(steel,x,v,.84,2.04,.78,.055);
   for(const dx of [-.49,.49])box(MAT.metal,x+dx,12.718,.62,.27,.041,.041);
   label(a.name+'  $'+a.price,x,12.675,.395,1.6,.268);
   let model;
   if(a.rounds){
    for(const h of [1.34,1.96]){
     const gun=makeGun(a.id);gun.position.copy(lpt(M,x-.19,v+.15));gun.position.y=y+h;
     gun.rotation.y=yaw+Math.PI/2;gun.visible=true;
     for(const dx of [-.04,.19])box(MAT.metal,x+dx,13.31,h-.084,.033,.31,.045);
     if(h<1.5)model=gun;
    }
   }else if(a.id==='armor'){
    box(felt,x,v,1.11,.64,.22,.69);
    for(const dx of [-.23,.23])box(felt,x+dx,v,1.78,.14,.18,.22);
    for(let k=0;k<6;k++)box(steel,x,v-.12,1.2+k*.083,.56,.04,.03);
   }else for(let k=-2;k<=2;k++){
    box(steel,x+k*.28,v,.89,.24,.41,.32);box(honey,x+k*.28,v-.21,1.12,.24,.023,.035);
   }
   items.push({...a,...lpt(M,x,12.58),model});
  }
  box(wood,4.54,5.68,0,4.41,1,.56,true);
  box(felt,4.54,5.68,.56,4.41,1,.033);
  box(glass,4.54,5.68,.59,4.38,1,.47,true);
  box(steel,4.54,5.68,1.06,4.45,1.02,.047);
  for(let i=0;i<5;i++)box(steel,2.35+i*1.095,5.175,.56,.035,.045,.51);
  for(let i=0;i<10;i++)box(steel,2.56+i*.42,5.56,.596,.31,.39,.14);
  box(finish(0x9e3022),4.54,5.54,1.106,.46,.29,.36);
  box(MAT.darkMetal,4.54,5.38,1.17,.385,.04,.23);
  label('CHECKOUT',4.54,5.16,.31,2.1,.34);
  for(const x of [-5,0,5])for(const v of [3,8,12]){
   box(steel,x,v,3.66,2.5,.34,.13);
   box(INTERIORS.materials.neutral,x,v,3.63,2.38,.27,.04);
   const p=lpt(M,x,v);INTERIORS.emitters.push({x:p.x,y:y+3.55,z:p.z,floorY:y,colour:0xffe6c6,intensity:1.84,reach:7});
  }
  Retail.add(R,y,lpt(M,4.54,4.98),items);
 }
};
