/* Address-stable additions to street-facing elevations. Shared opaque materials
 * join the city's existing static batches. All projections clear the footway. */
globalThis.Frontage=(()=>{
 function face(R,side){
  const {matrix:M,width}=lotFace(R,side);
  function slab(m,x,y,z,w,h,d){
   const r=lrect(M,x-w/2,x+w/2,-z-d/2,-z+d/2);
   plainBox(m,r.x0,r.x1,y,y+h,r.z0,r.z1,{uvm:2.4,shadow:false});
  }
  return {slab,width,M};
 }
 function street(B,R,sides,o,h){
  if(!globalThis.Peninsula||!sides.length||h<7)return;
  const seed=Math.floor(R.x0*31+R.z0*83),style=seed%5;
  for(const side of sides){
   const {slab:b,width:w}=face(R,side);
   if(w<6)continue;
   const light=style===1||o.kind==='deco',cap=light?MAT.stone:MAT.darkMetal;
   const edge=w*.5-.23;
   if(o.kind==='tower'||style===3){
    for(const s of [-1,1]){
     b(MAT.column,edge*s,4.43,.065,.39,h-4.43,.21);
     b(MAT.whiteMetal,edge*s,4.43,.18,.082,h-4.43,.09);
    }
    b(cap,0,h-.43,.24,w,.32,.62);
   }else if(o.kind==='old'||style===2){
    b(cap,0,h-.35,.15,w+.14,.16,.49);
    b(MAT.trim,0,h-.21,.22,w+.22,.1,.62);
    for(let x=-edge;x<edge;x+=.84)b(cap,x,h-.67,.14,.155,.32,.30);
    const pipe=(seed%2?1:-1)*edge;
    b(MAT.metal,pipe,3.84,.118,.103,h-3.64,.114);
    for(let y=4.79;y<h;y+=3.35)b(MAT.darkMetal,pipe,y,.124,.146,.056,.14);
   }else{
    b(MAT.planks,0,4.31,.144,w,.23,.40);
    for(let x=-edge+.32;x<edge;x+=1.52)b(cap,x,4.1,.33,.08,.22,.64);
   }
   if(style!==0&&w>9){
    const x=(seed%2?1:-1)*(edge-.81);
    b(cap,x,3.27,.68,.065,.077,1.43);
    b(cap,x,2.52,1,.138,.72,.81);
    for(const s of [-1,1])b(light?MAT.wood:MAT.trim,x+s*.074,2.58,1,.017,.6,.68);
   }
  }
 }
 function warehouse(B,R,sides,h){
  if(!globalThis.Peninsula)return;
  for(const side of sides.slice(0,1)){
   const {slab:b,width:w,M}=face(R,side);
   const n=1+(B.i*37+B.j*11+Math.round(R.x0))%84,steel=MAT.darkMetal;
   const finish=n%3===0?MAT.wood:n%3===1?MAT.metal:MAT.column;
   b(finish,0,3.51,.12,w,.48,.34);
   for(const s of [-1,1]){
    b(steel,s*(w/2-.28),.16,.12,.21,h-.15,.3);
    b(MAT.trim,s*(w/2-.28),.16,.16,.38,1.14,.38);
    for(let y=.32;y<1.21;y+=.30)b(steel,s*(w/2-.28),y,.36,.37,.112,.026);
   }
   const span=Math.min(w-.97,7.2);
   b(steel,0,3.46,.98,span,.109,2.07);
   for(let x=-span*.45;x<span*.48;x+=1.28)b(MAT.metal,x,3.57,1,.054,.135,2.01);
   for(const x of [-span*.33,span*.33])b(INTERIORS.materials.neutral,x,3.413,1.38,.86,.042,.17);
   const at=lpt(M,0,-.35);
   const slot=labels[n%6]??=worksSign(['Pier Works','Dispatch','Cold Storage','Marine Supply','Foundry','Freight'][n%6],'#253639','#ffdda2');
   signQuad(slot,at.x,4.75,at.z,Math.min(5,w-.8),.98,SIDEANG[side],false);
   if(w>12){
    const x=w/2-1.22;
    b(MAT.metal,x,.74,.17,1.09,1.6,.38);
    for(let i=0;i<7;i++)b(steel,x,1.91+i*.045,.37,.83,.026,.03);
    for(const u of [-.36,.33])b(steel,x+u,.16,.13,.074,.65,.072);
    const r=lrect(M,x-.55,x+.55,-.38,.03);STATIC.push({...r,y0:.15,h:2.36});
   }
  }
 }
 const labels=[];
 function home(L){
  if(!globalThis.Peninsula)return;
  const {slab:b,width:w}=face(L,L.side),m=INTERIORS.materials;
  // Pull drapes to the reveal so the two moving panels still slide.
  const fabric=[m.cream,m.book[3],m.wood,m.book[2],m.cream,m.darkWood,m.book[0]][L.style];
  for(const s of [-1,1]){
   const edge=s*(w/2-.39);
   b(MAT.trim,edge,.18,.041,.16,2.78,.13);
   if((L.address+s)%3!==0){
    for(let j=0;j<5;j++)b(fabric,edge-s*(j*.073+.29),.46,-.25-.04*Math.sin(j*1.8),.076,2.08,.09);
   }
   if((L.address+s)%4===0){
    b(MAT.wood,s*3.08,.39,.145,1.83,.24,.32);
    for(let k=0;k<10;k++)b(k%3?m.book[2]:m.book[3],s*3.08+(k-4.5)*.16,.635,.134,.145,.048+(.08*Math.cos(k))**2,.16);
   }
  }
 }
 return {street,warehouse,home};
})();
