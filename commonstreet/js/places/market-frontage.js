/* Market Flats. The two tenants share a shop floor and the same window fittings.
 * SupplyReview owns the loopback gate. All parts here are fixed to the building. */
globalThis.MarketFrontage=globalThis.SupplyReview?function(ground,front){
 const T=THREE,room=shopAt({x:352,y:ground+1,z:front-2}),white=0xffffff;
 const blank=[476,406,28,28],grain=[4,390,186,116],sides=[-1,1];
 const peel=[202,449,120,56],panes=[333.918,346.082];
 const runs=[
  {bed:[202,390,120,24],seats:[-.202,-.101,0,.101,.202]},
  {bed:[202,419,120,24],seats:[-.168,-.066,.048,.159]}
 ];
 const {batch,cube,random}=ShopGeometry.create({width:512,height:512,blank,stone:blank});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const g=canvas.getContext('2d'),rand=random(159);
 g.fillStyle='#fff';g.fillRect(0,0,512,512);
 // A separate, outward-facing print on each side. No prices or opening claims.
 const names=['TIDELINE MARKET','FRESH FRUIT','HARBOUR BAKERY','BREAD'];
 names.forEach((name,i)=>{
  const y=i*96;
  g.fillStyle=i<2?'#285443':'#763c32';g.fillRect(0,y,512,96);
  g.strokeStyle='#dbb779';g.lineWidth=2;g.strokeRect(11,y+9,490,78);
  g.fillStyle='#fff3ce';g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+(i%2?63:48)+'px Georgia, serif';g.fillText(name,256,y+51,442);
 });
 for(let i=0;i<550;i++){
  const x=rand()*193;
  g.fillStyle='rgba(91,59,23,'+(.04+rand()*.12)+')';g.fillRect(x,387+rand()*122,Math.min(193-x,42*rand()),1);
 }
 // The raised run nests between the samples below. Shade only the
 // horizontal face under each fixed seat, with a separate strip per run.
 for(const {bed,seats} of runs)for(const u of seats){
  const x=262+u*120/.512,y=bed[1]+12,shade=g.createRadialGradient(x,y,0,x,y,13);
  shade.addColorStop(0,'#271404e6');shade.addColorStop(.54,'#45240e89');shade.addColorStop(1,'#45240e00');
  g.fillStyle=shade;g.fillRect(198,y-13,128,26);
 }
 for(let i=0;i<630;i++){
  g.fillStyle=i%13?'#a3551d42':'#68280f81';
  g.beginPath();g.arc(204+rand()*116,452+rand()*49,.18+rand()*.62,0,Math.PI*2);g.fill();
 }
 for(let i=0;i<16;i++)for(let j=0;j<20;j++){
  g.fillStyle=(i+j)%2?'#bb8354':'#e0b27a';g.fillRect(332+i*8,388+j*6,8,5);
  g.fillStyle='#805735';g.fillRect(332+i*8,393+j*6,8,1);
 }
 const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
 function material(name,roughness,metalness){
  const m=new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness});m.name=name;
  // Keep the wax on the peel, away from the dry boards in this same draw.
  if(!metalness)m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\nif(vUv.x>.39 && vUv.x<.64 && vUv.y<.13)roughnessFactor=.41;');
  };
  return roomLightMaterial(m,room);
 }
 const a=batch(new T.Group(),{wood:material('Market window joinery',.71,0),
  metal:material('Market enamel and fittings',.4,.28)},'South windows');
 function solid(x,y,z,w,h,d){
  STATIC.push({x0:x-w/2,x1:x+w/2,y0:y-h/2,h:y+h/2,z0:z-d/2,z1:z+d/2});
 }
 function sign(x,row){
  // worksWall transom y 2.93..2.98, inner edge 180 mm behind the frontage.
  const y=2.435,z=front-.239,bronze=0xb08a56,iron=0x433b31;
  // The lettering is on the solid enamel itself. BoxGeometry gives the
  // opposite face its own reading direction. The return edges sit in the rim.
  const panel=cube.clone(),{normal,uv}=panel.attributes;
  for(let i=0;i<uv.count;i++){
   const face=normal.getZ(i);
   if(!face)uv.setXY(i,.95,.19);
   else uv.setXY(i,(3+506*uv.getX(i))/512,1-(96*(row+(face<0?1:0))+94-92*uv.getY(i))/512);
  }
  a.add(panel,'metal',white,x,y,z,1.06,.248,.042,[0,0,512,512]);
  for(const s of sides){
   const u=x+s*.411;
   a.metal(iron,u,2.955,front-.215,.095,.048,.070);
   a.line(iron,[u,2.615,z],[u,2.931,z],.009);
   a.metal(bronze,u,2.603,z,.054,.024,.034);
   a.metal(bronze,x+s*.545,y,z,.03,.248,.052);
   a.metal(bronze,x,y+s*.14,z,1.12,.032,.052);
  }
  // The complete assembly fits inside worksWall's existing 270 mm return.
 }
 // A shallow crown hollow, full shoulders and a narrower foot. The
 // oranges have a rounder profile and a small dark calyx instead of a stem.
 const apple=[[0,.68],[.38,.95],[.84,.69],[1,.21],[.92,-.36],[.64,-.82],[.32,-1],[0,-1]];
 const orange=[[0,.97],[.43,.90],[.79,.62],[.98,.22],[.97,-.22],[.77,-.62],[.33,-1],[0,-1]];
 const varieties=[[0xc92f23,0xf7ac47],[0x99b632,0xf1d954],[0xf17c12,0xffc437]];
 const stem=new T.CylinderGeometry(.0012,.0021,1,5);
 const nail=new T.CylinderGeometry(.005,.006,.002,7);
 // Paired folded faces. Keep the underside visible from the street.
 const blade=new T.BufferGeometry();
 blade.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, .021,.017,.012, .026,.014,0, .048,.02,0, .021,.017,-.012
 ],3));
 blade.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(10),2));
 blade.setIndex([0,1,2,2,1,3,0,2,4,4,2,3]);blade.computeVertexNormals();
 const underside=blade.clone();
 underside.setIndex(Array.from(blade.index.array).reverse());underside.computeVertexNormals();
 function fruit(x,y,z,kind,leaf){
  const citrus=kind===2,shape=citrus?orange:apple,n=12,last=shape.length-1;
  const geo=new T.SphereGeometry(1,n,last),{position,normal,uv}=geo.attributes;
  const r=.043+rand()*.004,h=r*(.9+rand()*.13),lean=rand()*.012-.006,phase=rand()*6.283;
  const [base,blush]=varieties[kind].map(v=>new T.Color(v).convertSRGBToLinear());
  const tint=new T.Color(),colors=[],ripe=rand()*.15;
  for(let i=0;i<position.count;i++){
   const row=Math.floor(i/(n+1)),u=i%(n+1)/n,angle=u*2*Math.PI;
   const [w,v]=shape[row],dx=-Math.cos(angle),dz=Math.sin(angle);
   const ripple=(citrus?.005:.024)*Math.sin(5*angle+phase),radius=r*w*(1+ripple);
   // Lean only the upper shoulder. Keep the base flat against the board.
   position.setXYZ(i,dx*radius+lean*Math.max(0,v),h*(v+(row===1?ripple:0)),dz*radius);
   if(!row||row===last)normal.setXYZ(i,0,row?-1:1,0);
   else{
    const dr=shape[row+1][0]-shape[row-1][0],dv=shape[row-1][1]-shape[row+1][1];
    normal.setXYZ(i,dx*dv,dr,dz*dv);
   }
   uv.setXY(i,u,1-row/last);
   const flush=ripe+.34*w*Math.cos(angle+phase)+.21*Math.max(0,v);
   tint.copy(base).lerp(blush,Math.max(0,flush)).multiplyScalar(row?1+.44*Math.min(0,v):citrus?.55:.14);
   colors.push(tint.r,tint.g,tint.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const turn=rand()*Math.PI*2;
  a.add(geo,'wood',white,x,y+h,z,1,1,1,peel,[0,turn,0]);
  if(!citrus){
   const tilt=rand()*.84-.42,length=leaf?.031:.019+rand()*.008;
   const u=.68*lean-Math.sin(tilt)*length/2;
   a.add(stem,'wood',0x694021,x+u*Math.cos(turn),y+1.68*h+Math.cos(tilt)*length/2-.001,
    z-u*Math.sin(turn),1,length,1,blank,[0,turn,tilt]);
   if(leaf){
    const offset=.68*lean-Math.sin(tilt)*length*.78;
    for(const face of [blade,underside])
     a.add(face,'wood',face===blade?0x55782a:0x819447,x+offset*Math.cos(turn),
      y+1.68*h+Math.cos(tilt)*length*.78-.001,z-offset*Math.sin(turn),1,1,1,blank,[0,turn,0]);
   }
  }
  return h*(1+shape[citrus?0:1][1]);
 }
 function tray(x,z,kind){
  const y=ground+.79;
  a.box(0x835436,x,y+.007,z,.546,.014,.358,grain);
  for(const s of sides){
   a.box(0xae7645,x+s*.2645,y+.067,z,.017,.106,.315,grain);
   a.box(0xbd8759,x,y+.05,z+s*.16825,.546,.072,.0215,grain);
   for(const t of sides)for(const h of [.032,.068])
    a.add(nail,'metal',0x563b2b,x+t*.2645,y+h,z+s*.18,1,1,1,blank,[s*Math.PI/2,0,0]);
  }
  // A real stepped insert lifts the inner row above both outside runs.
  // Reserve each row up to its highest shoulder for cabinet contact.
  for(let j=-1;j<=1;j++){
   const top=y+(j?.054:.11),v=z+j*.105,thickness=top-y-.014;
   const {bed,seats}=runs[j?0:1];
   const board=cube.clone(),{normal,uv}=board.attributes;
   for(let k=0;k<uv.count;k++)if(normal.getY(k)!==1)uv.setXY(k,.01,.01);
   a.add(board,'wood',0xb48654,x,top-thickness/2,v,.512,thickness,.105,bed);
   let height=0;
   for(const [i,offset] of seats.entries()){
    const u=x+offset+(rand()-.5)*.005,w=v+(rand()-.5)*.009;
    height=Math.max(height,fruit(u,top,w,kind,!j&&i===(kind?2:1)));
   }
   solid(x,(y+top+height)/2,v+j*.01075,.546,top+height-y,j?.1265:.105);
  }
 }
 function counter(x,z){
  const paint=x<340?0x4a6e5c:0x557565,oak=0xe3b881;
  function board(color,u,h,v,w,t,d){
   a.box(color,x+u,ground+h,z+v,w,t,d,grain);solid(x+u,ground+h,z+v,w,t,d);
  }
  a.box(oak,x,ground+.76,z,2.96,.06,1.104,grain);
  solid(x,ground+.76,z,2.96,.06,1.12);
  for(const s of sides){
   board(paint,s*1.37,.365,0,.12,.73,1.06);
   board(paint,0,.673,s*.475,2.62,.114,.09);
   board(paint,0,.061,s*.475,2.62,.122,.09);
   a.metal(0xc29b60,x,ground+.76,z+s*.556,2.96,.06,.008);
  }
  // A closed, boarded street face and a shallow packing shelf on the aisle.
  for(let i=0;i<16;i++)a.box(paint,x+(i-7.5)*.16375,ground+.392,z+.475,.16175,.448,.056,grain);
  solid(x,ground+.392,z+.475,2.62,.448,.056);
  board(oak,0,.145,0,2.62,.046,1.04);
  board(paint,0,.392,.013,2.62,.448,.046);
  const handed=x<340?1:-1;
  const wicker=new T.LatheGeometry([[0,0],[.84,0],[1,.18],[1,.195],[.935,.195],[.78,.015],[0,.015]]
   .map(([r,h])=>new T.Vector2(r,h)),16);
  const bx=x+handed*.69;
  a.add(wicker,'wood',white,bx,ground+.168,z-.255,.308,1,.19,[334,390,124,116]);
  solid(bx,ground+.2655,z-.255,.616,.195,.38);
  for(const u of [.32,.75]){
   const height=u===.32?6:9;
   for(let i=0;i<height;i++)a.box(i%2?0xc09361:0xdbb47f,x-u*handed+Math.sin(i)*.006,
    ground+.178+i*.02,z-.27,.324,.02,.361,grain,[0,Math.sin(i*3)*.045,0]);
   solid(x-u*handed,ground+.168+height*.01,z-.27,.35,height*.02,.38);
  }
  const pane=panes[x<340?0:1];
  tray(pane-.285,z+.028,x<340?1:0);
  tray(pane+.285,z-.028,x<340?0:2);
 }
 return {counter,finish(){
  // Stay in one clear half bay per counter, beside the central mullion.
  for(const x of panes)sign(x,0);
  for(const x of [352.175,368.361])sign(x,2);
  for(const mesh of a.finish().children){
   mesh.geometry.userData.nearDetail=true;addGeo(mesh.material,mesh.geometry,true);
  }
 }};
}:null;
