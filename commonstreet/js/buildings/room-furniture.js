/* Coastal Renewal / References / sofa, coffee-table and workstation.
 * Metres, +Z towards the sitter. Masses and joint loads are gameplay estimates.
 * Each named group keeps the same root-space colliders at every drawing distance.
 * The desktop, shelf and keys are fixed. The lamp is posed at its brass pivots.
 */
globalThis.RoomFurniture=(()=>{
 const T=THREE,PI=Math.PI,H=PI/2,sides=[-1,1],cache=new Map();
 const items={
  sofa:{title:'Ferry Street two-seater',size:[1.94,.88,.88],mass:56},
  'coffee-table':{title:'Tidelands oak table',size:[1.10,.54,.56],mass:19},
  workstation:{title:'Avenue consultation desk',size:[1.34,1.28,.71],mass:58}
 };
 const linen=[6,6,500,500],oak=[518,6,500,500],screen=[5,518,502,278],
  cover=[521,521,230,230],keys=[6,809,500,202],paint=[775,520,240,230],
  steel=[520,775,230,240],glaze=[778,778,227,227];
 let surface,on,off;
 // One shared sheet. White-based materials are tinted in linear vertex colours.
 // Green and blue channels in the second sheet control roughness and metalness.
 function textiles(g){
  let s=3457;
  const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function stroke(c,w,pts){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();
   for(const [x,y] of pts)g.lineTo(x,y);
   g.stroke();
  }
  fill('#fafafa',0,0,1024,1024);
  // Broken slubs in the yarn. Continuous high-contrast rows made distant
  // upholstery look like a large check even when the texture was mipmapped.
  fill('#d8d5cc',0,0,512,512);
  for(let i=0;i<24000;i++){
   const warp=rnd()>.5,h=.47+rnd()*.85,w=rnd()**3*13+1.5;
   fill(i%3?'#fffdf740':'#23180e2f',rnd()*512,rnd()*512,warp?h:w,warp?w:h);
  }
  fill('#e6c9aa',512,0,512,512);
  for(let i=0;i<1900;i++){
   const y=rnd()*515,x=512+rnd()*650-170,width=rnd()**2*490+24,path=[];
   for(let k=0;k<=30;k++){
    const a=x+width*k/30,b=(a-692)/64,d=(a-920)/48;
    const p=y+Math.sin(a*.021+y*.06)*2+Math.sin(a*.009-y*.035)*4;
    const knot=(t,r)=>r*.93*Math.exp(-t*t-r*r/1900);
    path.push([Math.max(512,a),Math.min(511,p+knot(b,y-162)+knot(d,y-379)+rnd()*.79)]);
   }
   stroke(i%2?'#5d321561':'#fff0d35b',rnd()*1.32+.38,path);
  }
  for(const [x,y] of [[692,162],[920,379]])for(let r=1;r<20;r+=2){
   g.beginPath();g.ellipse(x,y,r*1.7,r*.43,-.051,0,PI*2);
   g.strokeStyle='#59270e34';g.lineWidth=1;g.stroke();
  }
  for(let i=0;i<3700;i++){
   fill(i%2?'#5928074a':'#fffafa7a',512+rnd()*512,rnd()*504,rnd()*9,.6);
  }
  // A blue lock screen with two translucent waves. No user or account data.
  for(let i=0;i<512;i+=2)for(let j=0;j<288;j+=3){
   const a=(i-319)/301,b=(j-124)/197,l=Math.round(74*Math.exp(-a*a-b*b));
   fill('rgb('+(12+l)+','+(32+l)+','+(54+l)+')',i,j+512,2,3);
  }
  for(let j=0;j<3;j++){
   const path=[];
   for(let x=0;x<=512;x+=8)path.push([x,664+Math.sin(x*.007+j*1.2)*59]);
   stroke('#ace4ff14',24+j*10,path);
  }
  // Small coastal landscape printed on the linen binding.
  fill('#a6b7bc',512,512,256,256);fill('#547a88',512,620,256,148);
  for(let i=0;i<570;i++){
   const x=512+rnd()*250,y=514+rnd()*243;
   fill(y<620?'#fedbc07a':'#d4f1ee66',x,y,rnd()*28,rnd()*3);
  }
  for(let k=0;k<256;k++){
   const hill=k<85?625:624-(k-85)*.42+Math.sin(k*.09)*5+rnd()*3;
   fill('#4c5051',512+k,hill,1,638-hill);
   const edge=685+Math.sin(k*.024-1)*27+k*.16+rnd()*7;
   fill(k%2?'#987759':'#76604c',512+k,edge,1,768-edge);
  }
  fill('#222326',0,800,512,224);
  for(let row=0;row<5;row++)for(let col=0;col<14;col++){
   if(row===4&&col>3&&col<10)continue;
   const x=10+col*35.3,y=817+row*38;
   fill('#434449',x,y,row===4&&col===3?243:31,32);
   fill('#c3bfbb',x+5,y+6,6,3);fill('#b0aeb0',x+5,y+9,2,4);
  }
  for(let i=0;i<3900;i++){
   fill('#2c2b3020',768+rnd()*256,512+rnd()*512,rnd()*2,rnd()*3);
   fill('#21222815',512+rnd()*248,768+rnd()*256,rnd()*16,.58);
  }
 }
 function materials(){
  if(surface)return;
  const opts={vertexColors:true,roughness:.66},glow={vertexColors:true,roughness:.28};
  if(typeof document!=='undefined'&&document.createElement){
   const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
   const g=sheet.getContext?.('2d');
   if(g){
    textiles(g);
    const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(sheet)??sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
    const mask=document.createElement('canvas');mask.width=mask.height=128;
    const c=mask.getContext('2d');
    for(const [hex,x,y,w,h] of [['#00dd00',0,0,128,128],['#007300',64,0,64,64],['#009700',64,0,64,6],['#005b00',64,57,64,7],['#009d00',96,64,32,32],
      ['#0072cc',64,96,32,32],['#004004',96,96,32,32]]){
     c.fillStyle=hex;c.fillRect(x,y,w,h);
    }
    const data=new T.CanvasTexture(globalThis.CityTextures?.fit?.(mask)??mask);
    Object.assign(opts,{map,bumpMap:map,bumpScale:.00024,roughnessMap:data,metalnessMap:data,roughness:1,metalness:1});
    Object.assign(glow,{emissiveMap:map,map});
   }
  }
  surface=new T.MeshStandardMaterial(opts);surface.name='Linen, oiled wood and hardware';
  on=new T.MeshStandardMaterial({...glow,emissive:0xddeaff,emissiveIntensity:.59});
  off=new T.MeshStandardMaterial({color:0x08090a,roughness:.22});
  for(const m of [on,off]){m.userData.roomPower=true;m.name=m===on?'Mains supplied':'Disconnected';}
 }
 function powerMaterial(mat,powered){return mat.userData.roomPower?(powered?on:off):mat;}
 const box=(center,size,rotation)=>rotation?{center,size,rotation}:{center,size};
 const pose=(p,r=[])=>new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)).setPosition(...p);
 const V=p=>new T.Vector3(...p);
 const black=0x29282a,coal=0x414042,brass=0xd6a253;
 // Bake each detachable group once, preserving the face UVs and hard edges.
 class Part{
  constructor(root,name,mass,strength,...boxes){
   this.node=new T.Group();root.add(this.node);this.node.name=name;
   this.node.userData.physics={mass,strength,boxes};
   this.lod=root.userData.lod;this.frame=new T.Matrix4();this.reset();
  }
  reset(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  add(g,p,tint,rect=paint,r,vertical=false){
   const base=this.p.length/3,col=new T.Color(tint).convertSRGBToLinear();
   g.applyMatrix4(pose(p,r).premultiply(this.frame));
   const {position,normal,uv,color}=g.attributes;
   for(let i=0;i<position.count;i++){
    this.p.push(position.getX(i),position.getY(i),position.getZ(i));
    this.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    const x=vertical?uv.getY(i):uv.getX(i),y=vertical?uv.getX(i):uv.getY(i);
    // Three offsets pole UVs by half a segment. Keep them in the assigned swatch.
    this.u.push((rect[0]+T.MathUtils.clamp(x,0,1)*rect[2])/1024,1-(rect[1]+T.MathUtils.clamp(1-y,0,1)*rect[3])/1024);
    const a=color?color.getX(i):1;
    this.c.push(col.r*a,col.g*a,col.b*a);
   }
   for(const i of g.index.array)this.i.push(i+base);
  }
  slab(p,size,tint,rect,radius=0,r,vertical=false,keepBevel=false){
   const n=radius&&(!this.lod||keepBevel&&this.lod===1)?3:1,g=new T.BoxBufferGeometry(...size,n,n,n);
   if(n>1){
    const {position:P,normal:N,uv}=g.attributes,q=V([]),d=V([]);
    const bevel=Math.min(radius,...size.map(x=>x*.46));
    const light=new Float32Array(P.count);
    for(let i=0;i<P.count;i++){
     q.fromBufferAttribute(P,i);d.set(0,0,0);
     const a=Math.abs(N.getX(i))>.5?2:0,b=Math.abs(N.getY(i))>.5?2:1;
     const cut=(t,k)=>t<.01||t>.99?t:t<.5?bevel/size[k]:1-bevel/size[k];
     uv.setXY(i,cut(uv.getX(i),a),cut(uv.getY(i),b));
     for(let k=0;k<3;k++){
      const sign=Math.sign(q.getComponent(k));
      if(Math.abs(q.getComponent(k))>.45*size[k])d.setComponent(k,sign);
      q.setComponent(k,sign*(size[k]*.5-bevel));
     }
     light[i]=d.lengthSq()>1&&rect!==linen?1.13:1;
     d.normalize();q.addScaledVector(d,bevel);
     P.setXYZ(i,q.x,q.y,q.z);N.setXYZ(i,d.x,d.y,d.z);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(light,1));
   }
   this.add(g,p,tint,rect,r,vertical);
  }
  drum(p,a,b,h,tint,rect,r,n=16,open=false){
   this.add(new T.CylinderBufferGeometry(a,b,h,n,1,open),p,tint,rect,r,true);
  }
  wire(points,r,tint,rect=paint,n=14){
   this.add(new T.TubeBufferGeometry(new T.CatmullRomCurve3(points.map(V)),n,r,5),[0,0,0],tint,rect);
  }
  finish(mat=surface){
   const g=new T.BufferGeometry();
   for(const [k,v,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(v,n));
   g.setIndex(this.i);
   const m=new T.Mesh(g,mat);m.name=this.node.name+' • '+mat.name;m.castShadow=m.receiveShadow=true;
   this.node.add(m);this.reset();
  }
 }
 // Rounded horizontal sections. Add straight-edge samples between the four
 // quadrants to keep the seam puckers independent of the corner radius.
 function loft(w,d,r,arcs,steps,profile,shape){
  const ring=[],p=[],u=[],c=[],idx=[];
  for(let i=0;i<4;i++){
   const a=i*H,x=(i===0||i===3?1:-1)*(w/2-r),z=(i<2?1:-1)*(d/2-r);
   for(let k=0;k<arcs;k++){
    const t=a+H*k/arcs;
    ring.push([x+Math.cos(t)*r,z+Math.sin(t)*r]);
   }
   for(let k=0;k<steps;k++){
    const t=1-2*k/steps;
    ring.push([x*(i%2?1:t)+Math.cos(a+H)*r,z*(i%2?t:1)+Math.sin(a+H)*r]);
   }
  }
  // Unwrap by travelled distance along the profile. A planar projection
  // collapses vertical sides and sends the raised piping back over itself.
  const n=ring.length,dist=[profile[0][1]],seam=Math.floor(profile.length/2);
  for(let j=1;j<profile.length;j++){
   const [y,s]=profile[j],[prevY,prevS]=profile[j-1];
   dist.push(dist[j-1]+Math.hypot(s-prevS,2*(y-prevY)/Math.min(w,d)));
  }
  const length=dist.at(-1)+profile.at(-1)[1];
  for(let j=0;j<profile.length;j++){
   const [y,s,shade=1]=profile[j];
   const uvScale=j<=seam?dist[j]/dist[seam]:(length-dist[j])/(length-dist[seam]);
   for(let i=0;i<n;i++){
    const [x,z]=ring[i],point=[x*s,y,z*s];
    const tint=shape?shape(point,x/(w/2),z/(d/2),s):1;
    p.push(...point);c.push(tint*shade);
    u.push(.5+x*uvScale/w,.5-z*uvScale/d);
    if(j){
     const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
     idx.push(a,a+n,b,b,a+n,b+n);
    }
   }
  }
  for(const j of [0,profile.length-1]){
   const center=p.length/3;
   p.push(0,profile[j][0],0);c.push(1);u.push(.5,.5);
   for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;
    if(j)idx.push(center,b,a);else idx.push(center,a,b);
   }
  }
  const g=new T.BufferGeometry();
  for(const [key,v,n] of [['position',p,3],['uv',u,2],['color',c,1]])g.setAttribute(key,new T.Float32BufferAttribute(v,n));
  g.setIndex(idx);g.computeVertexNormals();return g;
 }
 function cushion(part,p,size,colour,rot,seed,back=false){
  const [w,h,d]=size,l=part.lod;
  // The pair of narrow raised welts runs continuously around the boxed edge.
  const edge=l===2?[[.27,1],[.49,.91]]:l===1?
   [[.16,1,.84],[.34,.957],[.459,.79],[.50,.40]]:
   [[.105,.993,.91],[.158,.989,.48],[.18,1,1.17],[.20,1,1.08],[.223,.986,.57],
    [.32,.955],[.413,.85],[.47,.63],[.50,.32]];
  const profile=edge.slice().reverse().map(([y,s,t])=>[-y*h,s,t]).concat(edge.map(([y,s,t])=>[y*h,s,t]));
  const fabric=loft(w,d,Math.min(w,d)*.105,[4,2,1][l],[11,4,2][l],profile,(q,x,z,s)=>{
   const a=x*s,b=z*s;
   const wave=Math.cos(33*a+seed+b*2)+.52*Math.sin(56*a-b+seed);
   const crease=Math.max(0,wave)**3*.24*Math.pow(s,3);
   const bulge=(1-a*a)*(1-b*b);
   const face=q[1]>0;
   q[1]+=(face?1:-1)*(.006*bulge-.007*crease);
   const ripple=.005*Math.sin(11*a+seed)*Math.sin(5*b-seed);
   if(back){
    q[2]+=(b<0?.027+.004*Math.sin(seed):-.006)*b*b*(1-a*a)+.006*Math.sin(a*6+seed)*s;
    q[0]-=.009*a*(1-b*b);
    if(face)q[1]+=ripple+.013*bulge;
    q[2]+=.008*Math.sin(a*7+seed)*Math.min(0,b);
   }else{
    if(face)q[1]+=ripple+.002*bulge;
    q[1]-=.023*Math.min(0,b)**2;
    q[1]+=(.006*Math.sin(a*4+seed)-.003*Math.sin(9*a+seed))*s;
    q[2]+=.003*wave*s;
   }
   const edgeShadow=Math.max(0,Math.abs(a)-.84)*1.4;
   const contact=back?Math.max(0,b-.47)*.81:Math.max(0,-b-.29)*.51;
   return Math.max(.26,.98-.23*crease-edgeShadow-contact+.024*Math.sin(a*18+seed));
  });
  part.add(fabric,p,colour,linen,rot);
 }
 function sofa(root,l,v){
  const fabric=[0x5c695f,0x476174,0x867661][v],wood=[0x825f44,0x634533,0xb78c59][v];
  const feet=[];
  for(const x of sides)for(const z of sides)feet.push(box([x*.89,.066,z*.35],[.054,.132,.054]));
  const base=new Part(root,'Oak frame and sprung deck',26,1e8,
   box([0,.211,.052],[1.91,.158,.706]),box([0,.418,-.371],[1.69,.53,.138]),...feet);
  base.slab([0,.145,0],[1.885,.026,.793],wood,oak,.005);
  // The single continuous rear panel reaches the apron. Keep the exposed
  // top roll at street distance instead of letting a square rail protrude.
  base.slab([0,.225,.05],[1.71,.144,.708],fabric,[6,124,500,72],.028,[],false,true);
  base.slab([0,.42,-.371],[1.696,.53,.138],fabric,[6,144,500,164],.045,[],false,true);
  for(const foot of feet)base.drum(foot.center,.039,.021,.132,wood,oak,undefined,[12,8,5][l]);
  base.finish();
  for(const side of sides){
   const id=side<0?'Left ':'Right ',x=side*.422;
   const arm=new Part(root,id+'arm',6,580,box([side*.906,.396,-.014],[.128,.528,.852]));
   const a=loft(.852,.532,.068,[7,3,1][l],1,[[-.064,.94],[-.048,1],[.048,1],[.064,.94]]);
   arm.add(a,[side*.906,.396,-.014],fabric,linen,[H,0,-H]);
   arm.finish();
   const seat=new Part(root,id+'seat pad',4,64,box([x,.38,.067],[.831,.174,.73]));
   cushion(seat,[x,.38+side*.003,.065],[.844,.198,.74],fabric,[],side+v);
   seat.finish();
   const r=[H-.182,side*.014,0],p=[x,.661+side*.002,-.221];
   const back=new Part(root,id+'back cushion',4.5,45,box(p,[.824,.189,.386],r));
   cushion(back,p,[.846,.208,.422],fabric,r,side*3+v,true);
   back.finish();
  }
  const p=[[-.489,.494,-.32][v],.612,-.008],r=[H-.36,v===1?-.105:.105,v===1?.09:-.09];
  const throwPad=new Part(root,'Lumbar pillow',1,21,box(p,[.478,.126,.275],r));
  cushion(throwPad,p,[.49,.138,.293],[0x924833,0xbb803e,0x355950][v],r,10+v,true);
  throwPad.finish();
 }
 // Unwrap the rounded rim as a continuous strip. Both sawn faces use
 // parallel grain. Duplicate the UV boundary without adding a normal seam.
 function oakTop(l,profile,contacts){
  const arc=[18,8,4][l],g=loft(1.10,.56,.23,arc,1,profile);
  const {position,normal}=g.attributes;
  const n=4*(arc+1),rows=profile.length;
  const p=[],uv=[],c=[],idx=[],norm=[],distance=[0];
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  for(let i=1;i<=n;i++)distance.push(distance[i-1]+point(i%n).distanceTo(point(i-1)));
  function vertex(v,N,tone,u=.5+v.x/1.1,t=.5-v.z/.56){
   p.push(v.x,v.y,v.z);norm.push(N.x,N.y,N.z);
   uv.push(u,t);c.push(tone);return c.length-1;
  }
  for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
   const k=n*j+i%n,v=point(k);
   const tone=.94+.10*Math.sin(i*1.37+j*5.2)+.05*Math.sin(i*12.23);
   const cur=vertex(v,new T.Vector3().fromBufferAttribute(normal,k),tone,distance[i]/distance[n],.043+v.y*1.98);
   if(i&&j){
    const a=cur-n-2;
    idx.push(a,cur-1,a+1,a+1,cur-1,cur);
   }
  }
  const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
  const underside=vertex(new T.Vector3(0,-.02,0),down,.68),outline=[];
  for(let i=0;i<n;i++){
   vertex(point(i),down,.81);
   idx.push(underside,underside+1+i,underside+1+(i+1)%n);
  }
  // Slight finish darkening along the edges of established wear spots.
  // Integrate the transitions into the top rather than coplanar decals.
  const base=c.length,holes=[];
  for(let i=0;i<n;i++){
   const v=point((rows-1)*n+i);
   outline.push(new T.Vector2(v.x,v.z));vertex(v,up,1);
  }
  for(const [x,z,w,d,angle,round] of contacts){
   const ring=[],count=round?(l?12:24):4;
   for(let k=0;k<count;k++){
    const a=(k+.5)*2*PI/count;
    const u=w*(round?Math.cos(a):Math.sign(Math.cos(a)));
    const v=d*(round?Math.sin(a):Math.sign(Math.sin(a)));
    ring.push(new T.Vector2(u*Math.cos(angle)+v*Math.sin(angle),v*Math.cos(angle)-u*Math.sin(angle)));
   }
   const hole=ring.map(v=>new T.Vector2(x+v.x*1.20,z+v.y*1.20));
   for(const v of hole)vertex(new T.Vector3(v.x,.02,v.y),up,1);
   holes.push(hole);
  }
  for(const [a,b,d] of T.ShapeUtils.triangulateShape(outline,holes))idx.push(base+a,base+d,base+b);
  let outer=base+n;
  for(let j=0;j<holes.length;j++){
   const [x,z]=contacts[j],ring=holes[j],count=ring.length;
   const center=vertex(new T.Vector3(x,.02,z),up,.82);
   for(const a of ring)vertex(new T.Vector3(x+(a.x-x)/1.21,.02,z+(a.y-z)/1.21),up,.39);
   for(let k=0;k<count;k++){
    const a=outer+k,b=outer+(k+1)%count,m=center+1+k,t=center+1+(k+1)%count;
    idx.push(a,m,b,b,m,t,center,t,m);
   }
   outer+=count;
  }
  const out=new T.BufferGeometry();
  for(const [key,list,size] of [['position',p,3],['normal',norm,3],['color',c,1],['uv',uv,2]])
   out.setAttribute(key,new T.Float32BufferAttribute(list,size));
  out.setIndex(idx);return out;
 }
 function table(root,l,v){
  const wood=[0x9d704c,0xc69562,0x795745][v];
  const frame=new Part(root,'Splayed trestle',5,1e8);
  for(const x of sides)for(const z of sides){
   // Shear rather than rotate the tapered legs to keep both end cuts level.
   const g=new T.CylinderBufferGeometry(.028,.014,.39,[22,12,6][l]);
   const shear=new T.Matrix4();
   shear.elements[4]=-x*.076/.39;shear.elements[6]=-z*.026/.39;
   g.applyMatrix4(shear);
   const p=[x*.404,.195,z*.17];
   frame.add(g,p,wood,oak,[],true);
   frame.node.userData.physics.boxes.push(box(p,[.039,.387,.039],[-z*.067,0,x*.193]));
  }
  frame.slab([0,.375,0],[.758,.03,.304],wood,oak,.008);frame.finish();
  const shelf=new Part(root,'Lower folio shelf',3,347,box([0,.187,0],[.802,.023,.32]));
  shelf.slab([0,.187,0],[.802,.023,.32],wood,oak,.005);
  if(!l)for(const x of sides)for(const z of sides){
   shelf.drum([x*.376,.187,z*.16],.005,.005,.0025,brass,steel,[H,0,0],12);
   shelf.slab([x*.376,.187,z*.1615],[.006,.001,.001],coal,steel);
  }
  shelf.finish();
  const top=new Part(root,'Bullnose oak top',9,600,box([0,.41,0],[.844,.04,.56]));
  for(const x of sides)top.node.userData.physics.boxes.push(box([x*.483,.41,0],[.122,.04,.366]));
  const profile=l===2?[[-.02,1],[.02,1]]:l===1?[[-.02,.969],[-.009,1],[.009,1],[.02,.969]]:
   [[-.02,.948],[-.017,.975],[-.011,.993],[0,1],[.011,.993],[.017,.975],[.02,.948]];
  const side=v===1?-1:1,ang=[-.072,.115,-.139][v],bx=-.196*side,bz=v===2?.053:-.012;
  const mx=side*(v===2?.055:.088),mz=v===1?.067:-.023;
  const x=.269*side,z=v===2?-.067:.048;
  const wear=[[bx,bz,.1175,.1425,ang,false],[mx,mz,.062,.062,0,true],[x,z,.027,.0895,ang,false]];
  top.add(oakTop(l,profile,wear),[0,.41,0],wood,oak);
  if(!l)for(const radius of [.042,.045]){
   top.add(new T.RingBufferGeometry(radius,radius+.0014,36),[.124,.4302,.087],0x89664c,[527,105,120,110],[-H,0,0]);
  }
  top.finish();
  const books=new Part(root,'Coastal photography volumes',1.25,18,box([bx,.456,bz],[.234,.052,.283],[0,ang,0]));
  for(const k of [0,1]){
   const w=k?.21:.235,d=k?.258:.285,h=k?.023:.029;
   books.frame=pose([bx+.007*k,.43+k*.029,bz+.009*k],[0,ang+k*.058,0]);
   const tint=k?[0xb45d44,0x466776,0x827445][v]:0xeed9b5;
   if(l===2)books.slab([0,h/2,0],[w,h,d],tint,linen);
   else{
    books.slab([0,h/2,0],[w-.006,h-.006,d-.007],0xe5d6bb);
    for(const y of [.0015,h-.0015])books.slab([0,y,0],[w,.003,d],tint,linen,.001);
    books.slab([-.5*w+.002,h/2,0],[.005,h,d],tint,linen,.002);
   }
   if(k)books.add(new T.PlaneBufferGeometry(.158,.17),[0,h+.0003,-.01],0xffffff,cover,[-H,0,0]);
  }
  books.finish();
  const mug=new Part(root,'Stoneware and cork coaster',.5,10,box([mx,.485,mz],[.089,.11,.089]));
  mug.frame=pose([mx,.43,mz],[0,v*.72,0]);
  const blue=[0x668d93,0x7e9475,0xb17256][v],n=[28,16,8][l];
  mug.drum([0,.005,0],.062,.061,.01,0x955e34,linen,[],n);
  if(l===2)mug.drum([0,.06,0],.047,.039,.1,blue,glaze,[],n);
  else{
   const profile=[[.033,.01],[.039,.013],[.043,.021],[.044,.036],[.044,.087],
    [.046,.107],[.045,.11],[.042,.109],[.041,.09],[.04,.034],[.036,.022],[.033,.019]];
   mug.add(new T.LatheBufferGeometry(profile.map(p=>new T.Vector2(...p)),n),[0,0,0],blue,glaze);
   mug.drum([0,.015,0],.034,.034,.01,blue,glaze,[],n);
   mug.drum([0,.079,0],.041,.041,.003,0x492919,glaze,[],n);
   mug.wire([[.042,.088,0],[.064,.094,0],[.073,.075,0],[.062,.05,0],[.041,.036,0]],.0047,blue,glaze,l?6:18);
   if(!l)mug.add(new T.TorusBufferGeometry(.044,.0016,6,n),[0,.109,0],brass,steel,[H,0,0]);
  }
  mug.finish();
  const remote=new Part(root,'Remote control',.25,8,box([x,.441,z],[.054,.022,.179],[0,ang,0]));
  remote.frame=pose([x,.43,z],[0,ang,0]);
  remote.slab([0,.009,0],[.054,.018,.179],coal,paint,.008,[],false,true);
  if(l<2){
   remote.drum([0,.019,-.025],.018,.018,.003,black,paint,[],l?8:24);
   remote.drum([0,.021,-.025],.009,.009,.002,0x646160,paint,[],l?8:16);
   if(!l)for(let i=0;i<5;i++)for(const k of [-1,0,1])
    remote.drum([k*.014,.019,i===4?-.06:.007+i*.013],.004,.004,.003,i===4&&k<0?0x9b3729:black,paint,[],8);
  }
  remote.finish();
 }
 function workstation(root,l,v){
  const walnut=[0x694f3e,0x9e7652,0x554037][v],n=[18,10,6][l];
  const chassis=new Part(root,'Drawer pedestal and steel return',29,1e8,
   box([-.477,.382,0],[.34,.694,.652]),
   box([.632,.016,0],[.036,.032,.652]),
   box([.632,.38,-.307],[.036,.696,.036]),box([.632,.38,.307],[.036,.696,.036]),
   box([.154,.563,-.289],[.922,.332,.026]));
  for(const dx of sides)for(const dz of sides){
   const p=[-.477+dx*.132,.0175,dz*.272];
   chassis.node.userData.physics.boxes.push(box(p,[.026,.035,.026]));
   chassis.drum(p,.014,.019,.035,black,steel,[],n);
  }
  chassis.slab([-.477,.382,-.012],[.34,.694,.628],walnut,[546,51,435,362],.006,[],true,true);
  // Cut each drawer from another section of the same veneer.
  for(const [y,h,swatch] of [[.19,.303,[576,306,284,183]],[.443,.195,[679,173,285,122]],[.636,.182,[554,30,274,110]]]){
   chassis.slab([-.477,y,.314],[.333,h,.024],walnut,swatch,.0045,[],false,true);
   chassis.slab([-.477,y+.025,.348],[.132,.012,.012],coal,steel,.004);
   if(l<2)for(const x of [-.532,-.422])chassis.drum([x,y+.025,.335],.004,.004,.022,coal,steel,[H,0,0],8);
  }
  for(const z of sides)chassis.slab([.632,.38,z*.307],[.036,.696,.036],black,steel,.003);
  chassis.slab([.632,.016,0],[.036,.032,.652],black,steel,.003);
  chassis.slab([.154,.563,-.289],[.922,.332,.026],walnut,[526,185,453,175],.005);
  if(!l)for(const x of [-.278,.586])for(const y of [.43,.693])
   chassis.drum([x,y,-.303],.006,.006,.005,black,steel,[H,0,0],12);
  chassis.finish();
  const top=new Part(root,'Veneered worktop',16,660,box([0,.744,0],[1.34,.032,.71]));
  top.slab([0,.744,0],[1.34,.032,.71],walnut,oak,.006,[],false,true);
  if(l<2){
   top.drum([.236,.761,-.24],.032,.032,.003,coal,steel,[],n);
   top.drum([.236,.763,-.24],.021,.021,.002,0x111111,paint,[],n);
  }
  if(l<2){
   // The underside rail feeds the monitor and lamp through the grommet.
   // The supply lead returns to the socket at the rear service edge.
   top.slab([.161,.71,-.208],[.267,.036,.064],coal,paint,.005);
   top.slab([.161,.709,-.174],[.245,.022,.005],0x666460,steel,.002);
   top.slab([.065,.709,-.17],[.031,.015,.006],0x87352c,paint,.002);
   for(const [a,b] of [[.133,.228],[.203,.244]]){
    top.slab([a,.684,-.21],[.033,.018,.037],black,paint,.004);
    top.wire([[a,.677,-.21],[a+.004,.645,-.21],[b+.014,.65,-.23],[b,.729,-.24]],.003,black,paint,l?4:14);
   }
   top.wire([[.295,.708,-.21],[.333,.683,-.215],[.352,.642,-.262],[.356,.629,-.347]],.004,black,paint,l?4:14);
   top.slab([.356,.629,-.328],[.026,.031,.052],black,paint,.003);
  }
  top.finish();
  const display=new Part(root,'LCD and swivel stand',7,93,box([0,.769,-.146],[.232,.018,.159]),
   box([0,.888,-.183],[.054,.22,.055]),box([0,1.03,-.132],[.554,.338,.03]));
  display.slab([0,.769,-.146],[.232,.018,.159],black,paint,.007);
  display.slab([0,.888,-.183],[.054,.22,.055],black,paint,.008);
  display.slab([0,1.03,-.132],[.554,.338,.03],black,paint,.007,[],false,true);
  if(l<2){
   display.slab([0,1.011,-.158],[.102,.104,.026],black,paint,.005);
   for(const s of sides)display.wire([[s*.102,.897,-.147],[s*.107,.865,-.197],[.224,.819,-.239],[.236+s*.008,.763,-.24]],.003,black,paint,l?5:18);
   if(!l)for(let i=-30;i<=30;i++)display.slab([i*.007,1.168,-.1474],[.003,.016,.0012],0x101112);
  }
  display.finish();
  display.add(new T.PlaneBufferGeometry(.526,.303),[0,1.034,-.1166],0xffffff,screen);
  display.slab([.25,.872,-.116],[.007,.002,.002],0x82cb99);
  display.finish(on);
  const x=v===1?.287:.305,z=v===2?.098:.138;
  const controls=new Part(root,'Keyboard and wired mouse',1,22,
   box([0,.772,.187],[.398,.024,.148]),box([x,.776,z],[.1,.032,.114]));
  controls.slab([0,.769,.187],[.398,.018,.148],black,paint,.007);
  controls.add(new T.PlaneBufferGeometry(.39,.143),[0,.7785,.187],0xffffff,keys,[-H,0,0]);
  if(!l)for(let i=0;i<5;i++)for(let j=0;j<14;j++){
   if(i===4&&j>3&&j<10)continue;
   const wide=i===4&&j===3;
   controls.slab([-.183+j*.028+(wide?.084:0),.781,.132+i*.027],[wide?.194:.025,.006,.024],coal);
   controls.slab([-.188+j*.028,.7845,.128+i*.027],[.004,.001,.004],0xc2bdb8);
  }
  controls.slab([x,.762,z],[.164,.004,.206],coal,linen,.002);
  const mouse=new T.SphereBufferGeometry(1,[20,12,6][l],[10,6,4][l],0,PI*2,0,H);
  mouse.scale(.037,.036,.056);controls.add(mouse,[x,.764,z],coal);
  if(l<2){
   controls.drum([x,.798,z-.019],.008,.008,.006,black,paint,[0,0,H],n);
   controls.wire([[x,.774,z-.054],[x-.014,.768,z-.085],[.273,.765,-.063],[.231,.782,-.163],[.228,.764,-.238]],.0024,black,paint,l?6:20);
  }
  controls.finish();
  const dx=v===2?-.483:-.467,dz=v===1?-.096:.042;
  const papers=new Part(root,'Tabbed client folders',2,21,box([dx,.781,dz],[.247,.042,.326]));
  for(let i=0;i<4;i++){
   papers.frame=pose([dx+.004*Math.sin(i+v),.76+i*.01,dz],[0,.034*Math.sin(i*3.76+v),0]);
   papers.slab([0,.004,0],[.238,.008,.316],0xf0dec0);
   papers.slab([0,.009,0],[.247,.002,.326],0xe7c999);
   if(l<2)papers.slab([.084-i*.053,.009,.159],[.041,.0025,.021],[0xb26346,0x789fa2,0xd9a535,0x888b6a][i]);
  }
  papers.finish();
  const px=v===1?-.28:.373,pz=v===1?-.254:-.144;
  const cup=new Part(root,'Pen pot and stationery',1,16,box([px,.839,pz],[.082,.158,.082]));
  cup.drum([px,.817,pz],.041,.039,.114,coal,steel,[],n,true);
  cup.drum([px,.765,pz],.04,.04,.01,black,steel,[],n);
  if(!l){
   for(const y of [.771,.874])cup.add(new T.TorusBufferGeometry(.04,.002,5,20),[px,y,pz],black,steel,[H,0,0]);
   for(let i=0;i<20;i++){
    const a=i*PI/10;
    cup.drum([px+.04*Math.cos(a),.822,pz+.04*Math.sin(a)],.001,.001,.102,black,steel,[],5);
   }
  }
  for(let i=-1;i<=1;i++){
   const a=[i*.097,0,-i*.225];
   cup.drum([px+.015*i,.844,pz+i*.012],.004,.004,.152,i===1?0x887557:0x243145,paint,a,n);
   if(!l)cup.drum([px+.029*i,.905,pz+i*.018],.0046,.0046,.005,brass,steel,a,n);
  }
  cup.finish();
  const green=[0x57745d,0x365568,0x863f2d][v],shade=[.435,1.14,-.096],elbow=[.604,1.105,-.096];
  const lamp=new Part(root,'Pivoting task lamp',2,39,box([.552,.775,-.096],[.142,.03,.142]),
   box([.575,.95,-.096],[.023,.319,.023],[0,0,-.156]),box([.533,1.177,-.096],[.207,.02,.02],[0,0,-.79]),
   box([.435,1.187,-.096],[.17,.093,.17]));
  lamp.drum([.552,.775,-.096],.07,.074,.03,green,steel,[],n);
  const pivots=[[.552,.815,-.096],elbow,[.472,1.239,-.096]];
  for(const p of pivots)lamp.drum(p,.016,.016,.037,brass,steel,[H,0,0],n);
  if(l<2)for(const p of pivots)lamp.drum(p,.009,.009,.043,0xf5cc7b,steel,[H,0,0],n);
  lamp.drum([.552,.802,-.096],.008,.008,.031,brass,steel,[],n);
  lamp.drum([.578,.96,-.096],.011,.011,.294,green,steel,[0,0,-.177],n);
  lamp.drum([.538,1.172,-.096],.011,.011,.189,green,steel,[0,0,.778],n);
  lamp.drum([.454,1.239,-.096],.006,.006,.038,brass,steel,[0,0,H],n);
  lamp.drum([.435,1.236,-.096],.019,.022,.045,green,steel,[],n);
  const hood=new T.SphereBufferGeometry(.089,n,[10,5,3][l],0,2*PI,0,H);
  hood.scale(1,.91,1);lamp.add(hood,shade,green,steel);
  lamp.wire([[.435,1.257,-.096],[.444,1.276,-.096],[.46,1.273,-.096],[.472,1.242,-.096]],.003,black,paint,l?4:14);
  if(!l){
   lamp.wire([[.55,.768,-.162],[.541,.764,-.22],[.395,.767,-.276],[.251,.764,-.241]],.003,black);
   lamp.add(new T.TorusBufferGeometry(.088,.002,6,26),shade,green,steel,[H,0,0]);
  }
  lamp.finish();
  lamp.add(new T.CircleBufferGeometry(.088,n),shade,0xffefbc,glaze,[H,0,0]);lamp.finish(on);
 }
 const models={sofa,'coffee-table':table,workstation};
 function build(id,{lod=0,variant=0,powered=true}={}){
  if(!Object.prototype.hasOwnProperty.call(models,id))throw new RangeError('Unknown room furniture '+id);
  if(![0,1,2].includes(lod)||!Number.isInteger(variant))throw new RangeError('Invalid detail level or variant');
  const v=(variant%3+3)%3,key=id+'/'+lod+'/'+v;
  if(!cache.has(key)){
   materials();
   const root=new T.Group();
   root.name=items[id].title;root.userData={id,lod,variant:v};
   models[id](root,lod,v);
   cache.set(key,root);
  }
  const model=cache.get(key).clone();
  if(id==='workstation'){
   model.userData.powered=!!powered;
   if(!powered)model.traverse(m=>{if(m.isMesh)m.material=powerMaterial(m.material,false);});
  }
  return model;
 }
 return {items,build,powerMaterial};
})();
