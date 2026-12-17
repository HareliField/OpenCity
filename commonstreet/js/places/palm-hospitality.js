/* Palm / Marina, lots 10,9 and 9,9. North-west slab corner, metres, +Z
 * south. The ground-floor plan owns the fitted joinery. Loose tables and
 * glass cases remain RetailFixtures assemblies with their own contact parts.
 * A paid serving belongs to the station, independent of its streamed mesh. */
globalThis.PalmHospitality=(()=>{
 const review=globalThis.HospitalityReview;
 const T=THREE,pi=Math.PI,H=pi/2,sides=[-1,1],soffit=3.917,sites=[];
 const ivory=0xf0e5c9,white=0xffffff,brass=0xc5a368,steel=0xc8c6bc,black=0x272c29,
  sage=0x397065,red=0x963e37,oak=0xb67b48,walnut=0x744327,blue=0x355466,copper=0xc57745;
 const products={
  diner:{sku:'BREAKFAST',name:'Eggs, toast and coffee',price:8,heal:15,seconds:5},
  arcade:{sku:'COFFEE',name:'House coffee',price:4,heal:5,seconds:3.6}
 };
 function layout(kind){
  const diner=kind==='diner',W=diner?38.25:32.05,D=diner?36:34.1;
  const fixed=[],loose=[],lamps=[],doors=[],walls=[],back=D-(diner?15.89:16.8);
  const bar={x:W-(diner?6.95:5.82),z:D-(diner?10.35:9.69),w:diner?8.25:6.65};
  const point={x:W-(diner?4.24:3.69),z:bar.z+1.11};
  const station={x:point.x-.49,z:bar.z},sink={x:bar.x-1.68,z:back+.61};
  function put(kind,x,z,w,h,d,yaw=0,n=0,list=fixed){
   const rotated=Math.abs(Math.sin(yaw))>.5,u=(rotated?d:w)/2,v=(rotated?w:d)/2;
   list.push({kind,x,z,w,h,d,yaw,n,x0:x-u,x1:x+u,z0:z-v,z1:z+v});
  }
  function kit(id,x,z,n,yaw=0){put(id,x,z,...RetailFixtures.items[id].size,yaw,n,loose);}
  function crossWall(z,cuts){
   let left=.29;
   for(const x of cuts){
    walls.push({x0:left,x1:x-.74,z});
    doors.push({x,z});left=x+.74;
   }
   walls.push({x0:left,x1:W-.29,z});
  }
  // Lift faces south at z 8.30. Stairs start from the NORTH at z 4.35.
  // Leave x 8..9.80 and z 2..4 free all the way past both stair flights.
  crossWall(back,[diner?5.16:9.615,diner?24.1:18.84]);
  put('mail',16.75,5.21,3.7,2.17,.52);
  put('bench',16.75,8.4,3.35,.95,.68,pi);
  put('fern',14.32,8.4,.68,1.57,.68);
  put('bench',11.4,.81,3.68,.95,.68);
  put('fern',13.92,.81,.7,1.56,.7);
  put('screen',19.43,6.71,10.8,soffit,.19,H);
  put('shelf',14.51,12.96,5.56,1.72,.48,pi,2);
  put('fern',11.12,12.96,.74,1.55,.74);
  put('bench',4,14.45,4.3,.95,.68);
  put('fern',1.34,14.45,.7,1.55,.7);
  for(const x of [7,14,22,W-3])lamps.push([x,3.27,14.09]);
  lamps.push([8.45,3.29,2.67],[15.25,3.34,6.55],[24,3.24,6.9],[W-3,3.24,5.6]);
  // Rear preparation and dry stores. A clear aisle links the kitchen,
  // service door and utility racks without using the customers' queue.
  for(const x of [22.83,W-3.73]){
   put('stock',x,1.02,5.37,2.36,.69);
   put('prep',x,5.63,4.63,.94,1.27);
   put('stock',x,10.36,diner?5.32:3.73,2.03,.69);
  }
  put('stock',W-.84,6,5.16,1.99,.69,-H);
  put('prep',W-5.1,14.08,5.4,.94,1.14);
  if(diner){
   put('stock',28.71,1.02,5.52,2.36,.69);
   put('stock',28.71,10.36,3.16,2.03,.69);
   put('prep',28.71,5.63,3.5,.94,1.27);
   put('shelf',14.57,back-.44,8,2.33,.58,pi,2);
   put('prep',32.21,back-.85,7.6,.94,1.14);
  }
  put('bar',bar.x,bar.z,bar.w,1.04,.98);
  put('kitchen',bar.x,sink.z,bar.w,.953,.89);
  kit('patisserie-case',bar.x-bar.w/2-1.071,bar.z,diner?1:2);
  for(const dx of [-2.46,0,2.46])lamps.push([bar.x+dx,2.31,bar.z+.27]);
  if(diner){
   for(const x of [28.16,29.28,30.4,31.52,32.64])put('stool',x,bar.z+1.02,.45,.75,.45);
   function pair(x,z,n){
    kit('diner-table',x,z,n%3);
    for(const s of sides)put('booth',x,z+s*.765,1.73,1.125,.705,s>0?pi:0,n);
    lamps.push([x,2.18,z]);
   }
   // The booth seat fronts stop 28.5 mm short of the table edge.
   for(const [i,x] of [2.12,5.38,11.24,14.61,17.98,21.35,24.72,27.16,33.37,36.38].entries()){
    pair(x,32.92,i);
    if(i>1&&i<7){
     kit('diner-table',x,28.91,(i+1)%3);
     for(const s of sides)for(const u of sides)put('chair',x+u*.306,28.91+s*.712,.52,.888,.54,s>0?pi:0,i);
     lamps.push([x,2.18,28.91]);
    }
   }
   for(const [i,x] of [2.12,10.64,14.61,18.58].entries())pair(x,23.69,i);
   put('shelf',14.61,back+.39,9.75,1.31,.55,0,3);
   put('fern',6.87,back+.64,.72,1.55,.72);
   put('fern',21.14,back+.64,.72,1.55,.72);
   put('bench',36.94,25.51,4.88,.95,.68,-H);
   for(const x of [6.74,20.8,31])put('fern',x,34.92,.63,1.55,.63);
   for(const x of [6.58,19.66,36.45])put('post',x,28.72,.38,soffit,.38);
  }else{
   function chairs(x,z,dx,n){
    for(const s of sides)put('chair',x,z+dx*s,.52,.888,.54,s>0?pi:0,n);
   }
   for(const [i,x] of [2.09,5.63,12.41,16.08,19.75,25.6,29.78].entries()){
    for(const z of i<2?[20.16,25.39,30.71]:i<5?[23.36]:[30.71]){
     kit('cafe-table',x,z,i%3);chairs(x,z,.69,i);
     lamps.push([x,2.23,z]);
    }
   }
   put('reading',16.11,30.21,7.91,.785,1.19);
   for(let i=0;i<8;i++)chairs(12.82+i*.94,30.21,.913,i);
   for(const x of [13.47,16.11,18.75])lamps.push([x,2.39,30.21]);
   put('shelf',4.42,back+.4,7.57,2.35,.59);
   put('shelf',14.29,back+.4,5.48,2.31,.59,0,1);
   put('shelf',15.84,26.46,7.72,1.31,.54,0,1);
   put('shelf',3.84,22.84,6.36,1.32,.59,pi);
   put('shelf',15.53,back-.4,4.51,1.31,.52,pi,2);
   for(const x of [7.73,21.05,30.55]){
    put('post',x,26.55,.39,soffit,.39);
    put('fern',x,27.41,.72,1.55,.72);
   }
   for(const x of [1.11,7.36,12.05,20.07,30.76])put('fern',x,D-.94,.66,1.55,.66);
   put('bench',30.98,23.57,3.68,.95,.68,-H);
  }
  return {kind,diner,W,D,point,bar,back,station,sink,fixed,loose,lamps,doors,walls};
 }
 // One small print sheet per active address. Wood grain, cloth weave,
 // glazed tiles, terrazzo, price cards and the local paper share the sheet.
 const barcode=[840,2,164,108],plain=[12,263,10,10],grain=[3,3,378,122],cloth=[387,3,248,122],tile=[3,131,376,122],
  stone=[387,131,248,122],paper=[647,3,182,243],print=i=>[i*256+4,294,248,212];
 function atlas(diner){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');
  let seed=49263;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function fill(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
  function word(col,s,x,y,font,w){g.font=font;g.textAlign='center';g.fillStyle=col;g.fillText(s,x,y,w);}
  fill('#fff',0,0,1024,512);
  for(let j=0;j<480;j++){
   const x=rand()*340-75,y=rand()*126;
   g.strokeStyle=j%2?'#492a1329':'#a75f2233';g.lineWidth=rand()*1.3;g.beginPath();
   for(let i=0;i<16;i++)g.lineTo(x+i*6,y+Math.sin(.38*i+y)*1.94+Math.sin(.74*i+x)*.5);
   g.stroke();
  }
  for(let i=0;i<128;i+=3){
   fill('#3b281923',384,i,256,1);fill('#463d3126',384+i,0,1,128);fill('#463d3126',512+i,0,1,128);
  }
  fill('#998f7b',0,128,384,128);
  for(let j=0;j<4;j++)for(let i=-1;i<7;i++){
   const x=i*64+j%2*32;
   fill(rand()>.5?'#fcfbf8':'#edece3',x+1,129+j*32,62,30);
   fill('#b7ad9846',x+2,156+j*32,60,3);
  }
  fill('#f4efe7',384,128,256,128);
  for(let i=0;i<2100;i++)fill(i%2?'#56382741':'#64594330',384+rand()*252,129+rand()*124,rand()*3,rand()*1.9);
  fill('#f6edd6',642,0,190,250);
  word('#243427','The Coast Chronicle',737,26,'bold 21px Georgia',174);
  word('#193937','First ferry at dawn',737,51,'bold 17px Georgia',170);
  fill('#787e71',653,60,168,70);fill('#d1caba',653,91,168,2);
  for(let i=0;i<5;i++)fill('#d1caba',673+i*13,72+i*3,6,32-i*3);
  for(let i=0;i<3;i++)for(let j=0;j<25;j++)fill('#5d6054',653+i*56,139+j*4,37+rand()*14,1.7);
  fill('#f4ecda',836,0,174,115);
  word('#32352c',diner?'PALM / DRY':'ARCADE / ROAST',922,31,'bold 18px Georgia',148);
  for(let i=0;i<26;i++)fill('#292c29',856+i*5,41,1+rand()*3,51);
  const lines=diner?[['PALM STREET','24-Hour Diner','ALL NIGHT'],['BREAKFAST','$8','Eggs · toast · coffee'],['PICK UP','Hot plates','Order at the till']]:
   [['MARINA','Coffee','THE ARCADE'],['HOUSE CUP','$4','Freshly ground'],['SLOW MORNINGS','Reading room','Return books here']];
  lines.push(['RESIDENTS','Mail & lift','Keep passage clear']);
  for(const [i,row] of lines.entries()){
   const x=256*i;
   fill(diner?(i===0?'#8f3934':'#27473c'):'#243e4e',x,288,256,224);
   g.strokeStyle='#d5b87a';g.lineWidth=2;g.strokeRect(x+11,300,233,198);
   word('#e7c47f',row[0],x+128,343,'bold 24px Georgia',210);
   word('#fff5e3',row[1],x+128,418,'bold 57px Georgia',215);
   word('#f7e3c2',row[2],x+128,468,'20px Georgia',210);
  }
  if(!diner)review?.returnSign(g);
  const tex=new T.CanvasTexture(globalThis.CityTextures?.fit?.(c)??c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;return tex;
 }
 // A single instanced batch per shape and material. Detail is a count change,
 // without rebuilding geometry or changing any contact records.
 function workshop(root,diner,lit){
  const map=atlas(diner),groups=new Map(),mats={},owned=[];
  for(const [key,roughness,metalness] of [['wood',.61,.02],['trim',.31,.61],['glaze',.34,.04],['lamp',.2,0],['window',.16,.14]]){
   const m=new T.MeshStandardMaterial({map,roughness,metalness});
   m.name=key;
   if(key==='lamp')m.emissive.setHex(0xffd696);
   if(key==='window')Object.assign(m,{transparent:true,opacity:.22,depthWrite:false});
   m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 palmPrint;')
     .replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\n vUv=palmPrint.xy+vUv*palmPrint.zw;\n#endif');
   };
   owned.push(m);mats[key]=lit?roomLightMaterial(m,lit):m;
  }
  root.userData.owned=owned;root.userData.lamp=mats.lamp;
  function shape(key){
   switch(key){
    case 'box':return new T.BoxBufferGeometry();
    case 'face':return new T.PlaneBufferGeometry();
    case 'cup':return new T.LatheBufferGeometry([[.5,0],[.5,.985],[.487,1],[.447,1],[.439,.98],[.439,0]].map(([x,y])=>new T.Vector2(x,y-.5)),18);
    case 'rim':return new T.CylinderBufferGeometry(.5,.5,1,24,1,true);
    case 'returnCup':
     // 73 x 76 mm, matching the brewed cup inside an 87 x 82 mm stock cell.
     return new T.LatheBufferGeometry([[0,1],[26,1],[26,0],[31,0],[31,2],[35,6],[36.5,11],[36.5,74],
      [35.5,76],[33,76],[32,74],[32,13],[30,10],[0,10]].map(([x,y])=>new T.Vector2(x/87,(y-38)/82)),24);
    case 'nosing':{
     // A single folded skin. Tangent radii of 10 and 7 mm meet the
     // fluted face and turn back over the steel support beneath it.
     const g=new T.BufferGeometry(),p=[],n=[],uv=[],idx=[];
     function section(y,z,angle){
      const i=p.length/3;
      for(const s of sides){
       p.push(s*.5,y,z);n.push(0,Math.cos(angle),Math.sin(angle));
       uv.push((s+1)/2,(z+.084-y)/.124);
      }
      if(i)idx.push(i-2,i,i-1,i-1,i,i+1);
     }
     section(0,-.084,0);
     for(const [r,y,start] of [[.010,-.010,0],[.007,-.033,H]])for(let k=0;k<=6;k++){
      const a=start+k*H/6;
      section(y+r*Math.cos(a),r*(Math.sin(a)-1),a);
     }
     section(-.04,-.084,pi);
     // Close the two cut ends without blending the cap and face normals.
     const count=p.length/6;
     for(const s of sides){
      const base=p.length/3;
      p.push(s*.5,-.02,-.04);n.push(s,0,0);uv.push(.5,.5);
      for(let i=0;i<count;i++){
       p.push(s*.5,p[i*6+1],p[i*6+2]);n.push(s,0,0);uv.push(0,0);
       const a=base+1+i,b=base+1+(i+1)%count;
       if(s>0)idx.push(base,a,b);else idx.push(base,b,a);
      }
     }
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
    }
    case 'rod':return new T.CylinderBufferGeometry(.5,.5,1,8);
    case 'disc':return new T.CylinderBufferGeometry(.5,.5,1,10);
    case 'dome':return new T.SphereBufferGeometry(.5,8,4);
    case 'bell':return new T.CylinderBufferGeometry(.16,.5,1,16);
    case 'loop':return new T.TorusBufferGeometry(.464,.036,4,12);
    case 'curve':{
     const profile=[[.46,-.5],[.5,-.5],[.5,.5],[.46,.5],[.46,-.5]];
     return new T.LatheBufferGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),10,-1.26,2.52);
    }
    case 'flute':return new T.SphereBufferGeometry(.5,5,3,0,pi);
    case 'pipe':return new T.CylinderBufferGeometry(.5,.5,1,6,1,true);
    case 'seat':{
     const g=new T.BoxBufferGeometry(1,1,1,3,3,3),p=g.attributes.position;
     const v=new T.Vector3(),b=new T.Vector3(),min=new T.Vector3(-.46,-.31,-.43),max=min.clone().negate();
     for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);b.copy(v).clamp(min,max);
      v.sub(b).divide(new T.Vector3(.04,.19,.07)).normalize().multiply(new T.Vector3(.04,.19,.07)).add(b);
      p.setXYZ(i,v.x,v.y,v.z);
     }
     g.computeVertexNormals();return g;
    }
   }
  }
  const local=new T.Matrix4(),out=new T.Matrix4(),scale=new T.Vector3(),rotation=new T.Euler();
  function frame(x,z,yaw=0,parent=root){
   const base=new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z);
   function add(shape,finish,color,u,y,v,w,h,d,tier=0,uv=plain,rx=0,ry=0,rz=0){
    const key=parent.id+'/'+shape+'/'+finish;
    if(!groups.has(key))groups.set(key,{parent,shape,finish,levels:[[],[],[]]});
    local.makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ')).scale(scale.set(w,h,d)).setPosition(u,y,v);
    groups.get(key).levels[tier].push([out.multiplyMatrices(base,local).toArray(),uv,color]);
   }
   const box=(c,x,y,z,w,h,d,t=0,uv=plain,rx=0,ry=0,rz=0)=>add('box','wood',c,x,y,z,w,h,d,t,uv,rx,ry,rz);
   const metal=(c,x,y,z,w,h,d,t=1,rx=0,ry=0,rz=0)=>add('box','trim',c,x,y,z,w,h,d,t,plain,rx,ry,rz);
   const rod=(c,x,y,z,w,h,t=1,rx=0,rz=0)=>add('rod','trim',c,x,y,z,w,h,w,t,plain,rx,0,rz);
   const pipe=(c,x,y,z,w,h,t=1,rx=0,rz=0)=>add('pipe','trim',c,x,y,z,w,h,w,t,plain,rx,0,rz);
   const disc=(c,x,y,z,w,h,t=1)=>add('disc','glaze',c,x,y,z,w,h,w,t);
   const face=(uv,x,y,z,w,h,t=1,rx=0,ry=0)=>add('face','wood',white,x,y,z,w,h,1,t,uv,rx,ry);
   return {add,box,metal,rod,pipe,disc,face};
  }
  function finish(){
   for(const b of groups.values()){
    const stock=b.parent===root.userData.magazine&&b.shape==='cup';
    const parts=b.levels.flat(),g=shape(stock?'returnCup':b.shape),mesh=new T.InstancedMesh(g,mats[b.finish],parts.length);
    const uv=new T.InstancedBufferAttribute(new Float32Array(parts.length*4),4),color=new T.Color();
    for(const [i,[matrix,[x,y,w,h],tint]] of parts.entries()){
     if(stock){matrix[12]=0;matrix[13]=.038;}
     mesh.instanceMatrix.array.set(matrix,16*i);mesh.setColorAt(i,color.setHex(tint).convertSRGBToLinear());
     uv.setXYZW(i,x/1024,1-(y+h)/512,w/1024,h/512);
    }
    g.setAttribute('palmPrint',uv);mesh.name=b.shape+' / '+b.finish;
    mesh.userData.limits=b.levels.map((_,i)=>b.levels.slice(0,i+1).reduce((n,l)=>n+l.length,0));
    mesh.receiveShadow=true;mesh.castShadow=['seat','box','disc'].includes(b.shape)&&b.finish!=='lamp';
    root.userData.batches.push(mesh);b.parent.add(mesh);
   }
  }
  return {frame,finish};
 }
 function mug(a,x,y,z,t=2){
  a.disc(ivory,x,y+.048,z,.098,.096,t);
  a.disc(0x593413,x,y+.096,z,.086,.002,t);
  a.add('loop','glaze',ivory,x+.054,y+.051,z,.054,.063,.086,t);
 }
 function seat(a,p,diner){
  const {w,h,d,n,kind}=p;
  if(kind==='stool'){
   a.rod(steel,0,.018,0,.411,.036,0);a.rod(steel,0,.338,0,.091,.604,0);
   a.rod(steel,0,.645,0,.45,.062,0);
   for(const y of [.63,.654])a.rod(black,0,y,0,.452,.005,2);
   a.add('loop','trim',steel,0,.24,0,.382,.382,.382,1,plain,H);
   for(const x of sides)a.rod(steel,x*.104,.24,0,.022,.166,1,0,H);
   a.disc(red,0,.713,0,.445,.074,0);return;
  }
  if(kind==='chair'){
   const fabric=diner?sage:n%2?0xc4a575:0x315747,frame=diner?steel:oak;
   for(const x of sides)for(const z of sides){
    a.pipe(frame,x*.158,.213,z*.167,.033,.397,0);
    a.pipe(black,x*.158,.008,z*.167,.034,.016,1);
   }
   a.add('disc','wood',frame,0,.419,0,.478,.044,.478);
   a.add('disc','wood',fabric,0,.46,0,.45,.038,.45,0,cloth);
   for(const s of sides){
    a.rod(frame,s*.216,.641,-.112,.033,.45,0);
    a.pipe(frame,s*.158,.211,0,.025,.334,1,H);
   }
   // Bentwood back with two exposed faces and a heavier rolled top edge.
   for(const [w,c,h,y] of [[.492,fabric,.233,.749],[.506,frame,.035,.87],[.501,frame,.023,.636]]){
    a.add('curve','wood',c,0,y,-.011,w,h,w,0,cloth,0,pi);

   }
   return;
  }
  const booth=kind==='booth',fabric=booth?red:diner?sage:blue;
  a.box(black,0,.064,0,w-.11,.128,d-.093);
  a.box(walnut,0,.236,0,w-.044,.216,d-.054,0,grain);
  a.box(walnut,0,(h+.12)/2,-d/2+.044,w,h-.12,.088,0,grain);
  a.add('seat','glaze',fabric,0,.402,.058,w-.01,.116,d-.122);
  a.add('seat','glaze',fabric,0,(h+.428)/2,-d/2+.125,w,h-.428,.135,0,plain,-.074);
  if(booth)for(let i=-6;i<=6;i++){
   a.add('flute','glaze',n%3===1?0x883430:red,i*.125,.783,-d/2+.187,.125,.634,.083,1,plain,-.075);
  }
  for(const y of [.165,.34])a.metal(brass,0,y,d/2-.023,w-.04,.013,.018);
 }
 function shelving(a,p,returns=false){
  const {w,h,d,kind,n}=p,rack=kind==='stock',mail=kind==='mail',rows=h>1.8?5:3;
  const div=Math.round(w/(mail?.42:1.16)),bay=(w-.08)/div,step=(h-.16)/rows;
  const shades=[sage,oak,red,blue,0xcd9858,ivory,0x7a6453,0x546177,0x917542];
  a.box(rack?steel:walnut,0,h/2,-d/2+.027,w,h,.054,0,grain);
  a.box(black,0,.064,0,w-.08,.128,d-.04);
  for(let i=0;i<=div;i++)a.box(rack?steel:oak,(i-div/2)*bay,h/2,0,.06,h,d,0,grain);
  for(let j=0;j<=rows;j++){
   const y=.139+j*step;
   if(returns&&j===4){
    const span=(w-bay)/2;
    for(const s of sides)a.box(oak,s*(span+bay)/2,y,0,span,.04,d,0,grain);
   }else a.box(rack?steel:oak,0,y,0,w,.04,d,0,grain);
   if(j===rows)break;
   for(let i=0;i<div;i++){
    const u=(i+.5-div/2)*bay,top=y+.02;
    if(returns&&i===Math.floor(div/2)&&j>=2){
     // Middle shelf stays dry and accessible. Keep the sign and book
     // stack entirely behind the leading edge of the existing case.
     if(j===2){
      a.box(oak,u,top+.014,.02,bay-.066,.028,d-.06,0,grain);
      for(let k=0;k<3;k++){
       const x=u-.222+k*.009,y=top+.028+k*.036;
       a.box([sage,red,blue][k],x,y+.018,.095,.304,.036,.213,1,cloth);
       a.box(ivory,x,y+.018,.204,.291,.026,.006,1);
      }
     }else if(j===3){
      a.box(walnut,u,top+.41,.213,.97,.82,.058,0,grain);
      a.face(print(2),u,top+.41,.244,.926,.78,0);
     }
    }else if(mail){
     a.metal(brass,u,y+step/2,d/2-.026,bay-.073,step-.056,.04,0);
     a.metal(black,u,y+step*.67,d/2-.002,bay*.58,.031,.012);
     a.box(ivory,u,y+.09,d/2+.006,.127,.049,.004,2);
    }else if(rack){
     const c=(j+i)%2?0xab7d51:0xc19766;
     a.box(c,u,top+step*.406,0,bay-.11,step*.812,d-.143,0,grain);
     a.box(0x9b714a,u,top+step*.405,d/2-.07,.071,step*.81,.005,1);
     a.face(barcode,u+.21,top+.14,d/2-.068,.206,.132,1);
    }else if(n===1||n===3){
     const count=n===3?5:4;
     for(let k=0;k<count;k++){
      const x=u+(k-(count-1)/2)*bay/(count+1),t=n===3?.13:.235;
      a.disc(n===3?ivory:shades[(i+j+k)%5],x,top+t/2,.024,.123,t,1);
      a.pipe(n===3?steel:brass,x,top+t+.01,.024,.126,.02,2);
     }
    }else{
     const count=9,dx=(bay-.12)/count;
     for(let k=0;k<count;k++){
      const t=step*(.57+((k*7+i*3+j)%6)*.045),c=shades[(k+i*3+j*4)%shades.length];
      a.box(c,u+(k-4)*dx,top+t/2,.044,dx-.004,t,.259,1,cloth);
      a.add('face','wood',brass,u+(k-4)*dx,top+t*.72,.175,dx*.72,.018,1,2);
     }
    }
   }
  }
  if(mail||p.n===2)a.face(print(3),0,h-.32,d/2+.027,.688,.586);
 }
 function fern(a,n){
  a.add('bell','glaze',n%2?0xab694a:0x857962,0,.228,0,.387,.456,.387,0,plain,pi);
  a.disc(0x473326,0,.454,0,.368,.01);
  for(let i=0;i<11;i++){
   const ang=i*2.4,s=Math.sin(ang),c=Math.cos(ang),h=.59+.077*(i%6),r=.17+.025*(i%3);
   a.pipe(0x455135,s*r*.5,.447+h*.39,c*r*.5,.013,h*.8,1,Math.atan2(c*r,h*.78),-Math.atan2(s*r,h*.78));
   a.add('dome','wood',[0x48603d,0x617644,0x384d30][i%3],s*r,.447+h*.78,c*r,.144,.45,.028,i<4?0:1,plain,.62,ang,.28);
  }
 }
 function island(a,p){
  const {w,d,h,kind}=p,reading=kind==='reading';
  a.box(reading?oak:steel,0,h-.041,0,w,.082,d,0,reading?grain:stone);
  for(const s of sides)for(const u of [-1,0,1]){
   a.box(reading?walnut:steel,u*(w/2-.15),(h-.082)/2,s*(d/2-.127),.089,h-.082,.089,0,grain);
  }
  if(reading){
   for(const x of [-2.64,0,2.64]){
    a.rod(brass,x,h+.017,0,.203,.034);a.rod(brass,x,h+.242,0,.026,.438);
    a.add('bell','trim',brass,x,h+.451,0,.31,.139,.31,1);
    a.add('disc','lamp',ivory,x,h+.38,0,.29,.013,.29,1);
   }
   for(let i=0;i<7;i++){
    const side=i%2?1:-1,x=(i-3)*1.07;
    a.box(ivory,x,h+.012,.31*side,.368,.024,.437,1);
    a.face(paper,x,h+.0245,.31*side,.362,.431,1,-H,side<0?pi:0);
    if(i%3)mug(a,x+.318,h,side*.31);
   }
  }else{
   a.metal(steel,0,.183,0,w-.14,.049,d-.14,0);
   for(let i=0;i<5;i++){
    const x=(i-2)*w*.167;
    a.box(i%2?0x7b8772:0x9e8264,x,.355,0,w*.145,.295,d*.75,0);
    a.box(black,x,.407,d*.376,.145,.036,.007,1);
    a.box(walnut,x,h+.022,0,.51,.044,.374,1,grain);
    for(let k=0;k<3;k++)a.disc(ivory,x,h+.057+k*.023,0,.28,.023,1);
   }
  }
 }
 function worktop(a,w,d,h,front,steelTop=false,rolled=false){
  a.box(black,0,.061,0,w-.126,.122,d-.136);
  a.box(front,0,h/2+.03,0,w-.045,h-.18,d-.073,0,grain);
  if(rolled){
   a.metal(steel,0,h-.05,-.007,w,.02,d-.014,0);
   a.add('box','glaze',ivory,0,h-.02,-.042,w,.04,d-.084,0,stone);
   a.add('nosing','trim',0xe4d6bc,0,h,d/2,w,1,1,0);
  }else{
   a.metal(steel,0,h-.05,0,w,.02,d,0);
   a.add('box',steelTop?'trim':'glaze',steelTop?steel:ivory,0,h-.02,0,w,.04,d,0,steelTop?plain:stone);
  }
  a.metal(brass,0,.135,d/2-.032,w-.045,.022,.019);
 }
 // Diner scullery. The four counter sections and collision share this
 // cutout. Leave a real void all the way down to the enamel floor.
 const bowl={x:-1.68,w:.56,d:.34,floor:.811,drain:.817,outlet:1.142};
 function sections(w,d,put){
  const {x,w:u,d:v}=bowl;
  put(-w/2,x-u/2,-d/2,d/2);put(x+u/2,w/2,-d/2,d/2);
  for(const s of sides)put(x-u/2,x+u/2,s<0?-d/2:v/2,s<0?-v/2:d/2);
 }
 function scullery(a,p){
  const {w,h,d}=p,{x,w:u,d:v,floor}=bowl;
  a.box(black,0,.061,0,w-.126,.122,d-.136);
  const base=floor-.01;
  a.box(steel,0,(base+.122)/2,0,w-.045,base-.122,d-.073,0,grain);
  sections(w,d,(l,r,f,b)=>a.metal(steel,(l+r)/2,(h+base)/2,(f+b)/2,r-l,h-base,b-f,0));
  for(const s of sides){
   a.metal(0x868985,x+s*(u/2+.009),h+.005,0,.018,.01,v,0);
   a.metal(0x868985,x,h+.005,s*(v/2+.009),u+.036,.01,.018,0);
   a.add('box','glaze',ivory,x+s*(u/2-.004),(h+floor)/2,0,.008,h-floor,v,0);
   a.add('box','glaze',ivory,x,(h+floor)/2,s*(v/2-.004),u-.016,h-floor,.008,0);
  }
  a.add('box','glaze',0xe8e3d5,x,floor-.005,0,u,.01,v,0);
  a.rod(steel,x,floor+.003,0,.074,.006,0);
  for(let i=0;i<8;i++)a.disc(black,x+.022*Math.cos(i*pi/4),bowl.drain,.022*Math.sin(i*pi/4),.009,.001,2);
  // Back-mounted mixer. Swivel, crossbar, aerator and a downward nozzle.
  a.rod(brass,x,.967,-.25,.074,.028,0);
  a.rod(steel,x,1.09,-.25,.041,.23,0);
  a.rod(steel,x,1.19,-.125,.033,.25,0,H);
  a.rod(steel,x,1.174,0,.04,.064,0);
  a.rod(black,x,1.144,0,.042,.004,1);
  a.rod(steel,x+.055,1.046,-.25,.018,.11,1,0,H);
  a.rod(brass,x+.11,1.075,-.25,.019,.074,1);
 }
 function connectBasin(site){
  const {X,Z,y,plan:{sink}}=site,x=X+sink.x,z=Z+sink.z;
  const stream=new T.Mesh(new T.CylinderBufferGeometry(1,.61,1,10),CITY_WORKS.m.channel);
  stream.name='Basin jet';stream.visible=false;stream.position.set(sink.x,bowl.outlet,sink.z);
  const tap=site.tap={x,y,z,time:0,stream,head:0,tail:0,wet:0};
  CITY_WORKS.fixtures.push(tap);
  worksPanel(x,y,z+.68,()=>'RUN BASIN TAP',()=>{
   if(pressureAtFixture(tap)<.12)return toast('No water pressure',1200);
   tap.time=3.5;toast('Basin tap open',1100);
  });
 }
 function wash(tap,dt){
  const pressure=pressureAtFixture(tap),running=tap.time>0&&pressure>.1;
  if(!Number.isFinite(dt)||dt<0)dt=0;
  if(!running&&!tap.head){
   tap.wet=Math.max(0,tap.wet-dt/12);tap.stream.visible=false;return;
  }
  // The network still meters .16 L/s at full head. The leading edge
  // accelerates under gravity and the last water falls after shutoff.
  if(running){
   if(tap.tail)tap.head=0;
   tap.tail=0;tap.pressure=pressure;
  }else tap.tail+=dt;
  const height=bowl.outlet-bowl.drain,v=.96*Math.sqrt(tap.pressure);
  const fall=t=>Math.min(height,t*(v+4.905*t));
  tap.head+=dt;
  const end=fall(tap.head),start=fall(tap.tail),jet=tap.stream;
  jet.visible=end>start;
  const r=Math.sqrt(.00016*tap.pressure/(pi*v));
  jet.scale.set(r,Math.max(.00001,end-start),r);
  jet.position.y=bowl.outlet-(end+start)/2;
  if(end===height&&jet.visible)tap.wet=Math.min(1,tap.wet+dt*3*tap.pressure);
  else tap.wet=Math.max(0,tap.wet-dt/12);
  if(start===height)tap.tail=tap.head=0;
 }
 function kitchen(a,p,diner,exhibit){
  const {w,h,d}=p;
  const recessed=review&&!exhibit&&diner;
  if(recessed)scullery(a,p);else worktop(a,w,d,h,steel,true);
  const n=10;
  for(let i=0;i<n;i++){
   const x=(i-4.5)*(w-.12)/n;
   a.metal(0xb1aea8,x,.506,d/2-.025,(w-.12)/n-.016,.658,.022,1);
   a.metal(black,x,.738,d/2+.004,.187,.026,.044,2);
  }
  if(exhibit){
   a.metal(steel,-1.68,h+.008,0,.60,.016,.33,0);
   a.box(black,-1.68,h+.017,0,.52,.002,.25);
   a.rod(steel,-1.68,1.08,-.23,.046,.24,0);
   a.rod(steel,-1.68,1.2,-.115,.046,.23,0,H);
  }
  for(const i of [0,1]){
   const x=-.86+i*.36;
   for(let k=0;k<7;k++){
    if(recessed){
     a.disc(0xcbbda3,x,h+.004+k*.024,.11,.201,.008,1);
     a.disc(ivory,x,h+.016+k*.024,.11,.3,.016,1);
    }else a.disc(ivory,x,h+.012+k*.024,.11,.3,.024,1);
   }
  }
  if(diner){
   if(review&&!exhibit){
    // The right-hand hob is the pass. Retain the left hob and hood.
    a.metal(steel,.945,1.054,0,1.01,.202,.81,0);
    a.box(black,.945,1.168,0,.967,.026,.775);
    for(let j=0;j<2;j++)a.rod(black,.71+j*.437,1.056,.423,.075,.036,1,H);
    a.rod(steel,.941,1.342,0,.455,.322,1);
    a.rod(steel,.941,1.517,0,.477,.028,1);
    a.rod(black,.941,1.555,0,.08,.048,2);
   }else{
    a.metal(steel,1.99,1.054,0,3.1,.202,.81,0);
    a.box(black,1.99,1.168,0,3.05,.026,.775);
    for(let j=0;j<7;j++)a.rod(black,.79+j*.403,1.056,.423,.075,.036,1,H);
    for(let i=0;i<3;i++){
     a.disc(ivory,1.03+i*.323,1.19,.123,.208,.018,1);
     a.disc(0xf2a72e,1.03+i*.323,1.207,.123,.072,.016,1);
    }
    a.rod(steel,2.93,1.342,0,.455,.322,1);
    a.rod(steel,2.93,1.517,0,.477,.028,1);
    a.rod(black,2.93,1.555,0,.08,.048,2);
   }
   a.metal(steel,1.99,3.252,-.21,2.8,1.33,.54,0);
   a.metal(steel,1.99,2.465,.04,3.57,.359,1.139,0);
   a.box(black,1.99,2.234,-.077,3.51,.112,.833);
   for(let i=0;i<30;i++)a.metal(steel,.299+i*.116,2.203,-.054,.051,.14,.775,1,.13);
   for(const x of [1.12,2.86]){
    a.add('bell','trim',brass,x,2.106,.452,.31,.227,.31,1);
    a.add('disc','lamp',ivory,x,1.988,.452,.286,.009,.286,1);
   }
  }else{
   for(let row=0;row<3;row++){
    const y=1.55+row*.527;
    a.box(walnut,1.357,y,-.308,3.67,.049,.465,0,grain);
    for(const x of [-.274,2.989])a.metal(brass,x,y-.098,-.357,.038,.175,.31);
    for(let i=0;i<12;i++){
     const x=-.216+i*.283;
     a.rod(i%2?brass:steel,x,y+.177,-.281,.208,.305,1);
     a.rod(walnut,x,y+.343,-.281,.218,.027,1);
     a.box(ivory,x,y+.172,-.174,.119,.107,.003,2);
    }
   }
  }
 }
 function bar(a,p,plan,exhibit){
  const {w,d,h}=p,{diner,point,bar}=plan,x=point.x-bar.x+.207;
  worktop(a,w,d,h,diner?sage:blue,false,review&&diner&&!exhibit);
  const count=Math.floor(w/.116);
  for(let i=0;i<count;i++){
   const tint=(diner?[sage,0x336150,0x356455]:[blue,0x314c60,0x3c596b])[i%3];
   a.add('box','glaze',tint,(i+.5-count/2)*.116,.557,.465,diner?.082:.111,.819,.022,1);
  }
  for(const s of sides)a.metal(brass,s*(w/2-.043),.55,.466,.047,.887,.033);
  a.rod(brass,0,.186,.583,.041,w-.36,1,0,H);
  for(let i=0;i<6;i++){
   const u=(i-2.5)*(w-.46)/5;
   a.rod(brass,u,.096,.583,.029,.192,1);a.rod(brass,u,.011,.583,.089,.022,1);
  }
  a.metal(black,x,h+.029,.13,.397,.058,.286,0);a.rod(steel,x,h+.149,.13,.059,.183);
  a.box(black,x,h+.309,.135,.427,.279,.076,0,plain,-.17);
  a.add('box','lamp',ivory,x,h+.309,.174,.375,.227,.006,1,plain,-.17);
  a.face(print(1),x,h+.309,.179,.357,.218,1,-.17);
  for(const side of sides){
   for(let k=0;k<5;k++)a.disc(ivory,-1.68+side*.177,h+.012+.024*k,.035,.268,.024,1);
   mug(a,-1.68+side*.177,h+.12,.035);
  }
  for(let i=0;i<4;i++){
   const u=-.93+i*.197;
   a.disc(i%2?ivory:red,u,h+.091,.21,.105,.182);
   a.rod(steel,u,h+.202,.21,.077,.04,2);
  }
  a.box(steel,-2.701,h+.118,.115,.198,.236,.268,1);
  a.box(ivory,-2.701,h+.126,.253,.157,.132,.014,2);
 }
 // A stain and a docket caught beneath the rim belong to the fitted
 // tabletop surface. Add them to this address's used variant only.
 // Both the instancer and the impact solver request this same model.
 function breakfastDocket(row){
  const source=row.source,top=source.items[row.t].worktop;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
  const g=canvas.getContext('2d');
  g.fillStyle='#f0e7d5';g.fillRect(0,0,232,384);
  g.fillStyle='#493d2a';g.textAlign='center';g.font='bold 22px monospace';
  g.fillText('24-Hour Diner',116,65);
  g.font='16px monospace';g.fillText('PALM STREET',116,91);
  g.fillRect(20,107,192,2);g.fillText('1  BREAKFAST',116,144);
  g.fillRect(20,191,192,2);g.font='bold 24px monospace';
  g.fillText('TOTAL  $'+products.diner.price,116,231);
  for(let i=0;i<37;i++)g.fillRect(42+i*4,260,1+(i*i%5)*.5,29);
  // Broken tea-coloured tide line at the radius of the mug's foot.
  for(let i=0;i<140;i++){
   const a=2*pi*i/140,r=92+1.8*Math.sin(a*5)+.8*Math.sin(a*9);
   if(i>72&&i<87||i%29===0)continue;
   g.fillStyle=i%4?'#b18358':'#99623f';
   g.beginPath();g.ellipse(375+r*Math.cos(a),173+r*Math.sin(a),4,2.4+1.7*Math.sin(a*3),a+H,0,2*pi);g.fill();
  }
  for(let i=0;i<12;i++){
   g.beginPath();g.arc(330+i*9,279+Math.sin(7*i)*6,1+i%4,0,2*pi);g.fill();
  }
  const map=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,color:0xd6cdbd,roughness:.86,alphaTest:.4,side:T.DoubleSide,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const p=[],uv=[],idx=[];
  // The flat tail reaches z=-.014, under the raised part of the rim
  // but short of its foot. Roll the free edge around a 12 mm radius.
  for(let j=0;j<=10;j++){
   const a=Math.max(0,j-1)*.22,z=j?-.147-.012*Math.sin(a):-.014;
   for(const s of sides){
    p.push(-.292+.041*s+.16*(z+.014),top+.00028+.012*(1-Math.cos(a)),z);
    uv.push((116-s*110)/512,j?.15-.14*(j-1)/9:.99);
   }
   if(j){const i=j*2;idx.push(i-2,i-1,i,i,i-1,i+1);}
  }
  const k=p.length/3;
  for(const v of [1,-1])for(const u of sides){
   p.push(-.429+u*.049,top+.00018,-.128+v*.049);
   uv.push((375+u*120)/512,1-(173+v*120)/384);
  }
  idx.push(k,k+1,k+2,k+2,k+1,k+3);
  const geom=new T.BufferGeometry();geom.setIndex(idx);
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
  const slip=new T.Mesh(geom,material);slip.name='Breakfast docket and coffee ring';
  // This table's own batch keeps the original mapped laminate and ceramic
  // UVs. Only the used, intact setting receives the plate contact. Once a
  // joint moves, the individual rig parts no longer share that impression.
  let finish;
  function usedFinish(base){
   if(finish)return finish;
   finish=base.clone();finish.name='Palm used booth';
   finish.customProgramCacheKey=()=>'palm-used-booth-1';
   finish.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 settingPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nsettingPoint=position;');
    shader.fragmentShader='varying vec3 settingPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float radius=length(settingPoint.xz-vec2(-.29,.091));
     if(settingPoint.y>.746&&settingPoint.y<.7551){
      vec3 fleck=clamp((diffuseColor.rgb-.66)*1.4+.65,.12,1.);
      diffuseColor.rgb=fleck*vec3(.39,.445,.41);
      #ifdef USE_INSTANCING
       float contact=.67*(1.-smoothstep(.096,.154,radius));
       vec2 lip=abs(settingPoint.xz)-vec2(.119,.069);
       contact=max(contact,.64*(1.-smoothstep(.0,.033,length(max(lip,0.)))));
       diffuseColor.rgb*=1.-contact;
      #endif
     }else if(settingPoint.y>=.7551&&radius<.146){
      diffuseColor.rgb*=vec3(.58,.529,.45)*(.83+.17*smoothstep(.092,.122,radius));
     }
    `);
   };
   return finish;
  }
  row.source={...source,build(id,options){
   const model=source.build(id,options);
   if(model.userData.service==='used'){
    model.traverse(o=>{if(o.isMesh)o.material=usedFinish(o.material);});
    model.getObjectByName('Fluted chrome edge').add(slip.clone());
   }
   return model;
  }};
 }
 // Diner only. In the SW vertical plane the supporting toe is on a
 // vertex ray of the dished floor. At full lean the shaft just kisses
 // the 43 mm inside bevel, 98 mm above the foot. All lengths in metres.
 const toe=.027,floor=.016+.005*toe/.038,shaft=.00125;
 const lean=Math.atan2(.043+toe,.098-floor)-Math.asin(shaft/Math.hypot(.043+toe,.098-floor));
 function filledMug(){
  return {speed:0,rise:0,flow:0,ripple:0,wave:0,gap:0,rate:0};
 }
 // Two damped liquid modes and a rocking spoon, retained on the paid
 // order even when the counter streams out. Use actual slide velocity
 // changes, including a halt against an obstacle and a powered restart.
 function jostle(plan,m,from,to,dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  if(to===from&&!m.speed&&!m.rise&&!m.flow&&!m.gap&&!m.rate&&!m.wave&&!m.ripple)return;
  const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x));
  // Split at arrival. Carry the rest of a long frame into the decay,
  // with at most three seconds of unforced settling.
  const moving=to-from,steps=Math.ceil(moving*240-1e-9),rest=Math.min(3,Math.max(0,dt-moving));
  const end=steps+Math.ceil(rest*240-1e-9);
  let z=review.travel(plan,from);
  for(let i=0;i<end;i++){
   const driving=i<steps,h=driving?moving/steps:rest/(end-steps);
   const next=driving?review.travel(plan,from+h*(i+1)):z;
   const speed=(next-z)/h,dv=speed-m.speed;
   z=next;m.speed=speed;
   if(!dv&&!m.rise&&!m.flow&&!m.ripple&&!m.wave&&!m.gap&&!m.rate)continue;
   // First transverse gravity mode for a 42 mm radius cup. Limit the
   // stop impulse, then dissipate the excess at the porcelain wall.
   // Stiffen near the usable edge of the straight bore so the meniscus
   // cannot pass through the inner fillet at a stop.
   const old=m.flow,stiffness=430*(1+1.6*(m.rise/.0055)**4);
   m.flow=clamp(old-1.84*dv-h*(stiffness*m.rise+8*m.flow),.22);
   m.rise+=h*m.flow;
   if(Math.abs(m.rise)>.0055){m.rise=clamp(m.rise,.0055);m.flow*=-.14;}
   // A submerged bowl follows the flow. Effective drag, restoring
   // torque and restitution are estimates for this captive setting.
   m.rate=clamp(m.rate+4*dv-26*(m.flow-old)-h*(135*m.gap+14*m.rate+.85),4);
   m.gap+=h*m.rate;
   if(m.gap<=0){
    m.gap=0;
    if(m.rate<-.1){
     m.wave+=m.rate*.018;
     m.rate*=-.34;
    }else m.rate=0;
   }
   if(m.gap>.24){m.gap=.24;m.rate=0;}
   m.wave=clamp(m.wave-h*(1260*m.ripple+12*m.wave),.04);
   m.ripple+=h*m.wave;
   if(Math.abs(m.ripple)>.001){m.ripple=clamp(m.ripple,.001);m.wave=0;}
   if(!speed&&Math.abs(m.flow)+Math.abs(m.wave)+Math.abs(m.rate)<1e-5&&
      Math.abs(m.rise)+Math.abs(m.ripple)+Math.abs(m.gap)<1e-6){
    m.rise=m.ripple=m.flow=m.wave=m.gap=m.rate=0;
   }
  }
 }
 // Shield and suspend a quartz element from the existing kitchen hood.
 // It shares the hot plate's switched material, including power outages.
 function warmer(root,draw,plan){
  const d=root.userData,x=plan.station.x,z=review.travel(plan,0),frame=draw.frame(x,z);
  for(const s of sides){
   frame.rod(steel,s*.29,2.048,0,.022,.264);
   frame.metal(black,s*.335,1.87,0,.034,.066,.068);
  }
  frame.metal(steel,0,1.91,0,.724,.014,.168);
  frame.metal(steel,0,1.88,-.077,.724,.048,.014);
  const tube=d.element=new T.Mesh(new T.CylinderBufferGeometry(.017,.017,.636,12),d.plateHeat.material);
  tube.name='Pass heating element';tube.position.set(x,1.867,z);tube.rotation.z=H;root.add(tube);
 }
 // Fixed pass-through warmer, or a two-group brewer with a captive cup.
 // Both operate above the counter and stay entirely within its footprint.
 // The guided slide keeps its existing footprint and origin. Build one
 // fitted breakfast in tray metres. Stock, heat, travel and collection all
 // belong to the host counter. The room can discard this geometry at will.
 function breakfast(data,lit){
  const meal=data.breakfast=new T.Group(),plate=-.081,mug=.215,deck=.028,well=.041;
  meal.name='Palm breakfast';data.tray.add(meal);
  const owned=data.breakfastMaterials=[],tau=pi*2,{sin,cos}=Math;
  let seed=71421;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Small local grain fields only. Crumb pores have a toasted interior
  // and a pale broken edge. The second field travels with the brushed pan
  // so the contact under the foot rings never swims during service.
  function finishMap(bread){
   const n=256,p=new Uint8Array(4*n*n);
   function paint(x,y,v){
    const i=(x+n*y)*4,t=Math.max(0,Math.min(255,v));
    p[i]=t;p[i+1]=bread?t*(.53+.47*t/255):t;p[i+2]=bread?t*(.28+.72*t/255):t;p[i+3]=255;
   }
   for(let y=0;y<n;y++){
    const brush=rand()*15;
    for(let x=0;x<n;x++){
     if(bread){
      const m=sin(.16*x+.34*sin(.15*y))*sin(.26*y)+.65*sin(.033*x-.084*y)+.41*cos(.47*x+.25*y);
      paint(x,y,201+23*m+85*(rand()-.5));
     }else{
      const u=.682*((x+.5)/n-.5),v=.506*((y+.5)/n-.5);
      const lip=Math.max(0,Math.hypot(u-plate+.004,v-.005)-.162)/.015;
      const foot=Math.max(0,Math.hypot(u-plate,v)-.129)/.024;
      const cup=Math.max(0,Math.hypot(u-mug,v)-.037)/.014;
      const shadow=Math.max(.53/(1+lip*lip)+.39/(1+foot*foot),.88/(1+cup*cup));
      paint(x,y,(222+brush+17*rand())*(1-shadow));
     }
    }
   }
   if(bread)for(let k=0;k<1500;k++){
    const x=rand()*n,y=rand()*n,r=.54+3.2*rand()**4,h=r*(.55+.62*rand());
    for(let j=Math.floor(y-h-1);j<=y+h+1;j++)for(let i=Math.floor(x-r-1);i<=x+r+1;i++){
     const d=Math.hypot((i-x)/r,(j-y)/h);
     if(d<1.14)paint((i+n)%n,(j+n)%n,d>.96?230:51+103*d+33*rand());
    }
   }
   const map=new T.DataTexture(p,n,n,T.RGBAFormat);
   if(bread)map.wrapT=map.wrapS=T.RepeatWrapping;
   map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
   map.anisotropy=4;map.needsUpdate=true;return map;
  }
  // Project the actual footprints onto the glaze while building the meal.
  // Two blur widths separate contact from the softer shadow of overhangs.
  const size=256,mask=new Uint8Array(size*size),pixels=new Uint8Array(4*mask.length);
  const shadeMap=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  function footprint(points,weight){
   const points2=points.map(([x,z])=>[size*(.5+(x-plate)/.36),size*(.5+z/.36)]);
   for(let j=0;j<size;j++){
    const y=j+.5,edges=[];
    let [a,b]=points2[points2.length-1];
    for(const [u,v] of points2){
     if((b>y)!==(v>y))edges.push(a+(u-a)*(y-b)/(v-b));
     a=u;b=v;
    }
    edges.sort((a,b)=>a-b);
    for(let k=0;k<edges.length;k+=2)for(let x=Math.ceil(edges[k]-.5);x<edges[k+1]-.5;x++){
     const i=j*size+x;mask[i]=Math.max(mask[i],weight*255);
    }
   }
  }
  function glazeShadows(){
   const scratch=new Float32Array(mask.length);
   function blur(a,b,r){
    for(let y=0;y<size;y++){
     let sum=0;
     for(let x=-r;x<size;x++){
      if(x+r<size)sum+=a[y*size+x+r];
      if(x>r)sum-=a[y*size+x-r-1];
      if(x>=0)b[x*size+y]=sum/(2*r+1);
     }
    }
   }
   const soft=new Uint8Array(mask.length);
   blur(mask,scratch,6);blur(scratch,soft,6);
   blur(mask,scratch,2);blur(scratch,mask,2);
   for(let i=0;i<mask.length;i++){
    const k=.48*mask[i]+.44*soft[i];
    pixels[4*i]=255-.88*k;pixels[4*i+1]=255-.95*k;pixels[4*i+2]=255-k;pixels[4*i+3]=255;
   }
   shadeMap.generateMipmaps=true;shadeMap.minFilter=T.LinearMipmapLinearFilter;
   shadeMap.magFilter=T.LinearFilter;shadeMap.needsUpdate=true;
  }
  // One indexed mesh per moving part and finish. Profiles run from underside to upper
  // face. Outer rings share normals at their seam, centres use fans.
  function batch(name,roughness,metalness=0,map=null){
   const g=new T.BufferGeometry(),pos=[],col=[],uv=[],index=[],c=new T.Color();
   const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,map});
   if(map&&map!==shadeMap&&metalness===0){mat.bumpMap=map;mat.bumpScale=.0011;}
   owned.push(mat);
   const material=lit?roomLightMaterial(mat,lit):mat;
   if(lit?.uniforms){
    // The actual under-hood strip is too small for the diffuse room
    // field to resolve in a specular surface. Reflect its local extent
    // on the glaze and yolks, gated by the same room circuit.
    const before=material.onBeforeCompile,{station,bar,D,W}=data.plan;
    const spot=new T.Vector3(station.x-W/2,1.447,bar.z+.16-D);
    material.onBeforeCompile=shader=>{
     before.call(material,shader);
     shader.uniforms.passStrip={value:spot};
     shader.uniforms.passHeat={get value(){return data.plateHeat.material.emissiveIntensity;}};
     shader.uniforms.passRear={value:review.travel(data.plan,0)-D};
     shader.fragmentShader='uniform vec3 passStrip; uniform float passHeat,passRear;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec2 toHeater=shopOrigin.xz+vec2(passStrip.x,passRear)-vShopWorld.xz;
      float radiant=passHeat*(1.-smoothstep(.22,.5,length(toHeater)))*max(0.,n.y);
      reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(.4,.16,.045)*radiant;
      vec3 passRay=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
      vec3 passOffset=shopOrigin.xyz+passStrip-vShopWorld;
      vec2 miss=abs(passOffset.xz-passRay.xz*passOffset.y/max(.05,passRay.y));
      float band=(1.-smoothstep(.31,.39,miss.x))*(1.-smoothstep(.01,.065,miss.y));
      reflectedLight.indirectSpecular+=vec3(1.,.83,.57)*band*shopPower*smoothstep(.08,.3,passRay.y)
       *(1.-smoothstep(.35,.43,roughnessFactor))*(.9-.78*roughnessFactor)/(1.+dot(passOffset,passOffset)*3.);
     `);
    };
    material.customProgramCacheKey=()=>'palm-pass-glaze-2';
   }
   const mesh=new T.Mesh(g,material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;meal.add(mesh);
   function turn(segments,profile,place){
    let prev,oldCount;
    for(const row of profile){
     const start=pos.length/3,count=row[0]===0?1:segments;
     for(let j=0;j<count;j++){
      const a=j*tau/count,[x,y,z,color,value=1,u=x/.117,v=z/.117]=place(row,a,j);
      pos.push(x,y,z);
      if(map===shadeMap){
       if(x<.1)uv.push(.5+(x-plate)/.36,.5+z/.36);
       else uv.push(0,0);
      }else uv.push(u,v);
      c.setHex(color).convertSRGBToLinear().multiplyScalar(value);col.push(c.r,c.g,c.b);
     }
     if(prev!==undefined)for(let j=0;j<segments;j++){
      const next=(j+1)%segments,b=prev+j%oldCount,t=start+j%count;
      if(oldCount>1)index.push(b,t,prev+next);
      if(count>1)index.push(t,start+next,prev+next%oldCount);
     }
     prev=start;oldCount=count;
    }
   }
   function finish(){
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
   }
   return {turn,finish,mesh};
  }
  const pan=batch('Rolled steel slide',.34,.47,finishMap(false)),china=batch('Ivory plate and mug',.23,0,shadeMap);
  const gloss=batch('Yolks',.155),eggs=batch('Crisped whites',.43),toast=batch('Toast and crumbs',.87,0,finishMap(true));
  // Bent return, bead and a recessed well. Ends are tangent to the
  // original rectangle. The outer lip clears the side guides by 10 mm.
  pan.turn(36,[[0,0,black],[.006,0,black],[.002,.003,black],[.002,.011,0x525953],[.001,.013,0x90918a],
   [0.0001,.031,0xb7b6aa],[.002,.035,steel],[.005,.036,steel],[.008,.034,steel],
   [.011,.029,steel],[.015,deck,steel],[0,deck,steel]],
   ([inset,y,tint],a,j)=>{
    const corner=Math.floor(j/9),angle=(corner+(j%9)/8)*H,r=.032-Math.max(0,inset-.0001);
    const x=inset?(corner===0||corner===3?1:-1)*.309+r*cos(angle):0;
    const z=inset?(corner<2?1:-1)*.221+r*sin(angle):0;
    return [x,y,z,tint,1,.5+x/.682,.5+z/.506];
   });
  const glaze=0xe9dfc6,edge=0x48604b,foot=0x927f66,litEdge=0xf6edd7;
  function wheel(bin,x,z,base,profile,n=64){
   bin.turn(n,profile,([r,y,t=glaze],a)=>[x+r*cos(a),base+y,z+r*sin(a),t]);
  }
  wheel(china,plate,0,deck,[[0,.004,foot],[.108,.004,foot],[.111,0,foot],[.119,0,foot],
   [.122,.005,glaze],[.144,.008],[.161,.017],[.166,.021],[.167,.023,litEdge],[.166,.025,litEdge],
   [.164,.0254],[.163,.0253,edge],[.1605,.0245,edge],[.16,.024],[.158,.0227],
   [.1577,.0225,edge],[.157,.022,edge],[.1565,.0216],[.149,.0146],[.145,.013],[0,.013]],80);
  wheel(china,mug,0,deck,[[0,.003,foot],[.032,.003,foot],[.033,0,foot],[.037,0,foot],
   [.038,.002,foot],[.038,.005],[.041,.007],[.043,.012],[.044,.021],[.045,.055],
   [.048,.083],[.049,.094],[.0486,.098,litEdge],[.047,.1,litEdge],[.045,.1,litEdge],
   [.043,.098],[.042,.095],[.042,.080,0xceb898],[.038,.021,foot],[0,.016,foot]]);
  // A stout oval handle seated into both ceramic shoulders.
  china.turn(12,Array.from({length:25},(_,j)=>[1,j]),([,j],a)=>{
   const b=(j/24-.5)*3.21,grip=.0075+.003*Math.abs(sin(b))**6;
   return [mug+.046-.0034*Math.max(0,-sin(b))**4+(.039+grip*cos(a))*cos(b),deck+.052+(.032+grip*cos(a))*sin(b),.009*sin(a),glaze];
  });
  // Draw the liquid separately. Only y changes, so the 64-segment
  // contact line stays on the matching vertical bore even at full tilt.
  const drink=batch('Coffee and foam',.14),spoon=batch('Stainless teaspoon',.245,.67);
  wheel(drink,mug,0,deck,[[.042,.0892,0x77401c],[.0415,.0879,0x5f3016],
   [.0406,.0871,0x3e1e0b],[.038,.0868,0x271608],[.031,.0868,0x21130c],
   [.024,.0868,0x21130c],[.017,.0868,0x21130c],[.009,.0868,0x21130c],[0,.0868,0x21130c]]);
  for(let i=0;i<36;i++){
   const a=3.26+rand()*2.69,r=.00045+.0013*rand()**2,d=.0406-r-rand()*.0018;
   // Seat each bubble in the same shallow slope, including its skirt.
   drink.turn(7,[[r,-.00008,0xaf7942],[r*.83,r*.4,0xcc9f58],[0,r*.46,0x562c10]],([w,h,t],b)=>{
    const x=cos(a)*d+cos(b)*w,z=sin(a)*d+sin(b)*w;
    return [mug+x,deck+.0868+h+Math.max(0,Math.hypot(x,z)-.038)*.0003/.0026,z,t];
   });
  }
  drink.finish();
  // Stamped concave bowl, short neck and flared, rolled grip. Rings are
  // cross sections along the shaft from the toe, specified in mm.
  spoon.turn(16,[[0,0,0],[4,1.8,.45,1.1],[9,5,.51,3.1],[12,11,.54,4.6],
   [12.8,19,.56,5],[11.4,27,.58,4],[8,34,.64,2.1],[4.2,39,.88,.7],
   [3.2,44,1.1],[3,51,1.2],[3.3,85,shaft*1000],[3.3,109,shaft*1000],
   [4.6,129,1.41],[6.3,143,1.55],[6.2,148,1.53],[5.2,151,1.3],
   [3.4,153.5,1],[1.9,154.5,.66],[0,155,0]],([w,h,t,cup=0],a)=>{
    const face=cos(a);
    return [(face*t-cup*face*face)/1000,h/1000,w*sin(a)/1000,
     face>.6?0xdadcd7:face<-.6?0x969e9d:0xc4c7c6];
   });
  spoon.finish();
  const handle=spoon.mesh,liquid=drink.mesh.geometry,p=liquid.attributes.position;
  const y0=new Float32Array(p.count),swell=new Float32Array(p.count),wake=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
   const x=(p.getX(i)-mug)/.042,z=p.getZ(i)/.042;
   y0[i]=p.getY(i);swell[i]=z;wake[i]=4*(z*z-x*x)*(1-z*z-x*x);
  }
  p.setUsage(T.DynamicDrawUsage);liquid.attributes.normal.setUsage(T.DynamicDrawUsage);
  liquid.computeBoundingSphere();liquid.boundingSphere.radius+=.0065;
  handle.position.set(mug+toe*Math.SQRT1_2,deck+floor,-toe*Math.SQRT1_2);
  let rise=0,ripple=0;
  data.setMug=m=>{
   handle.rotation.set(0,-3*pi/4,(m?.gap||0)-lean,'YXZ');
   if(rise===(m?.rise||0)&&ripple===(m?.ripple||0))return;
   rise=m?.rise||0;ripple=m?.ripple||0;
   for(let i=0;i<p.count;i++)p.setY(i,y0[i]+swell[i]*rise+wake[i]*ripple);
   p.needsUpdate=true;liquid.computeVertexNormals();
  };
  data.setMug();
  // Traced design contours in millimetres relative to the centre of the
  // plate. Interpolate around each cooked edge separately. The whites
  // rise in irregular islands in x/z rather than folds radiating from a hub.
  const outlines=[
   [[114,-55],[111,-34],[97,-27],[87,-11],[61,-8],[42,-5],[26,-12],[18,-28],[11,-49],[12,-72],[18,-82],[23,-100],[47,-111],[75,-99],[94,-91],[106,-79]],
   [[115,39],[113,60],[102,79],[82,89],[66,108],[52,112],[38,106],[23,97],[16,81],[6,64],[9,44],[18,37],[24,15],[51,6],[67,5],[97,13],[111,21]]
  ];
  function curve(path,u,k){
   const f=u*path.length,i=Math.floor(f),t=f-i;
   const at=j=>path[(i+j+path.length)%path.length][k];
   const a=at(-1),b=at(0),c=at(1),d=at(2);
   return .001*(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a))));
  }
  for(const s of sides){
   const front=s>0,x=plate+(front?.057:.066),z=front?.054:-.059;
   const path=outlines[front?1:0],fringe=[],crust=[],rim=[],n=80;
   for(let j=0;j<n;j++){
    const jitter=(rand()-.5)*.0048;
    const dx=plate+curve(path,j/n,0)-x,dz=curve(path,j/n,1)-z,d=Math.hypot(dx,dz);
    rim.push({u:dx/d,v:dz/d,r:d+jitter,colour:rand()});
   }
   const whiteRows=[[0,0,foot],[.96,0,0xbc7b39],[1,.001,0x9f571c],[.98,.0022,0xc47b2a],
    [.937,.0033,0xf3c481],[.852,.004,0xf9ebc9],[.72,.005,0xffeed1],[.575,.006,0xf9ebce],[.46,.0066,0xffecb4],[0,.0066,0xffebc9]];
   eggs.turn(n,whiteRows,([r,y,t],a,j)=>{
    const edge=rim[j],f=Math.max(0,(r-.46)/.54);
    const k=r===0?0:.029+(edge.r-.029)*f;
    const u=x+k*edge.u,v=z+k*edge.v;
    if(r===1)fringe.push([u,v]);
    const blister=sin(191*u+131*v)*cos(78*u-159*v)+.57*sin(432*u+181*v)+.43*sin(378*v);
    const lift=Math.min(1,3*f)*(blister*.00145+.0015*(rand()-.45));
    const tint=r>.91?(edge.colour>.71?0xeac18c:edge.colour<.23?0x9f571d:t):t;
    return [u,well+(y?Math.max(.0006,y+lift):0),v,tint,r>.91?.76+.42*rand():1+.051*blister];
   });
   footprint(fringe,1);
   // Sparse blisters at browned patches, rooted inside the skirt.
   for(let i=0;i<12;i++){
    const e=rim[Math.floor(rand()*n)],k=e.r*(.79+.145*rand()),r=.0012+.00175*rand();
    wheel(eggs,x+e.u*k,z+e.v*k,well+.0003,
     [[r,0,0xcf9040],[r*.92,.0034,0xf5d39b],[r*.66,.0048,0xf9e4c3],[0,.004,0xba7333]],6);
   }
   // The nearer yolk spreads low on the tilted white. Its longer axis,
   // offset crown and slope break up the reflected strip as the tray moves.
   gloss.turn(44,[[1,0,0xe79126],[.966,.13,0xed7809],[.894,.37,0xf37904],[.78,.61,0xf48505],
    [.635,.79,0xf99007],[.403,.925,0xfc9408],[.21,.975,0xfe9812],[0,1,0xf9970e]],
    ([r,l,t],a)=>{
     const radius=r*(1+.033*sin(3*a+s)+.013*cos(5*a));
     const u=radius*cos(a),v=radius*sin(a),crown=front?.0133:.0166;
     const drift=front?.0036:-.0021;
     const lift=l*(crown+.0018*u*s+.0011*v+.00055*r*sin(3*a+s));
     return [x+u*(front?.0268:.0216)+drift*l,well+.0066+lift,z+v*(front?.0202:.0235)+s*u*.002,t];
    });
   // Two slices from one loaf. The lower slice rests on the plate,
   // the upper sits across it. Crown, crust and cut face are distinct.
   const top=s>0,bx=plate-(top?.059:.069),bz=top?-.018:.025,angle=top?.19:-.087;
   const rows=[[0,0,foot],[.965,0,0x8b4d1e],[1,.002,0x984715],[1,.012,0x9d5421],
    [.99,.016,0xb36429],[.974,.0174,0x7f3c12],[.93,.018,0xb67636],[.89,.018,0xf7d399],
    [.79,.018,0xf6cb83],[.69,.018,0xe4a75e],[.5,.018,0xd5944b],[.26,.018,0xe1a45c],[0,.018,0xcf8540]];
   toast.turn(64,rows,([r,h,t],a)=>{
    // Intersect angular rays with the loaf. A signed cosine power
    // would leave one long flat facet across the middle of each side.
    const q=(Math.abs(cos(a))**5+Math.abs(sin(a))**5)**-.2;
    const u=q*cos(a),v=q*sin(a);
    const lobe=.96+.061*Math.exp(-((v+.75)**2)*17)-.043*Math.exp(-((v+.49)**2)*65);
    const dx=.052*r*u*lobe*(1+.014*sin(9*a)),dz=.056*r*v*(1+.024*sin(11*a+s));
    const y=well+(top?.018:0)+h;
    const px=bx+dx*cos(angle)-dz*sin(angle),pz=bz+dz*cos(angle)+dx*sin(angle);
    if(r===1&&h===.002)crust.push([px,pz]);
    const distance=pz+.018-.056-(px-bx)*.19;
    const contact=!top&&h>.016?1-.63/(1+(Math.max(0,distance)/.009)**2):1;
    return [px,y,pz,t,contact*(.91+rand()*.18),
     .5+dx/.123+h*2,.5+dz/.123+h*4];
   });
   footprint(crust,top?.52:1);
  }
  glazeShadows();
  for(const part of [pan,china,eggs,gloss,toast])part.finish();
 }
 function equipment(root,draw,plan,exhibit,lit){
  const {station:{x,z},diner}=plan,a=draw.frame(x,z),data=root.userData;
  const tray=data.tray=new T.Group();tray.name=diner?'Warming slide':'Cup and crema';
  tray.position.set(x,1.089,z);root.add(tray);
  const t=draw.frame(0,0,0,tray),metal=diner?steel:copper;
  a.metal(metal,0,1.064,0,.865,.049,.67,0);
  const through=review&&!exhibit&&diner;
  if(!through)a.metal(metal,0,1.29,diner?-.318:-.245,.865,.41,diner?.034:.18,0);
  for(const s of sides)a.rod(metal,s*.407,1.29,.244,.048,.41,0);
  a.metal(metal,0,1.535,0,.864,.162,.659,0);
  if(!through)for(let k=0;k<8;k++)a.metal(black,-.285+k*.081,1.265,diner?-.298:-.153,.018,.255,.009,2);
  if(diner){
   for(const s of sides)a.metal(black,s*.372,1.103,.014,.039,.029,.604,1);
   if(through){
    // The original cubic already brakes to rest. Two fixed rubber
    // buffers touch the front return at z=.205+.253 once fully docked.
    for(const s of sides){
     a.metal(steel,s*.296,1.0775,.473,.054,.075,.012,1);
     a.box(black,s*.296,1.102,.4625,.044,.019,.009,1);
     a.metal(steel,s*.363,1.096,.370,.023,.014,.164,1);
    }
    breakfast(data,lit);
   }
   t.metal(steel,0,.014,0,.682,.028,.506,0);
   t.disc(ivory,-.081,.045,0,.334,.034,0);
   for(const s of sides){
    t.disc(white,-.041,.072,s*.067,.132,.02,0);
    t.disc(0xf6a82b,-.045,.093,s*.067,.066,.022,0);
    t.box(0xb96a2d,-.176,.077,s*.073,.114,.03,.123,0,grain,0,s*.095);
   }
   mug(t,.215,.028,0,0);
  }else{
   a.add('dome','trim',copper,0,1.617,0,.856,.359,.65,0);
   a.rod(brass,0,1.813,0,.118,.06,1);
   for(const s of sides){
    a.rod(brass,s*.179,1.531,.344,.128,.039,1,H);
    a.rod(ivory,s*.179,1.531,.366,.101,.01,1,H);
    a.rod(black,s*.179,1.543,.373,.008,.043,2,0,s*.45);
    a.rod(brass,s*.179,1.411,.121,.16,.086,0);
    a.rod(steel,s*.179,1.328,.121,.024,.08,0);
    a.rod(black,s*.179,1.392,.264,.029,.19,1,H);
   }
   // Cup wall and inner floor. Fluid surface reaches the lip with 9 mm freeboard.
   if(review&&!exhibit)tray.position.y=foot;
   else{
    t.disc(ivory,.179,.005,.121,.073,.01,0);
    t.add('cup','glaze',ivory,.179,.043,.121,.073,.066,.073,0);
    t.add('loop','glaze',ivory,.219,.042,.121,.041,.05,.073,1);
   }
   data.fill=new T.Mesh(new T.CylinderBufferGeometry(.032,.032,.002,18),new T.MeshStandardMaterial({color:0x85512e,roughness:.22}));
   data.fill.name='Coffee surface';data.fill.position.set(.179,.126,.121);tray.add(data.fill);
   data.flow=new T.Mesh(new T.CylinderBufferGeometry(.004,.005,1,7),new T.MeshStandardMaterial({color:0x673017,roughness:.28}));
   data.flow.name='Brew stream';data.flow.position.set(x+.179,1.24,z+.121);root.add(data.flow);
  }
  data.indicator=new T.Mesh(new T.SphereBufferGeometry(.022,8,5),new T.MeshStandardMaterial());
  data.indicator.position.set(x+.33,1.544,z+.332);root.add(data.indicator);
 }
 // One captive coaster per cup. The centre slot is shared, the front
 // stops hold collected empties until the customer releases their latch.
 const berths=[.603,.494,.712,.389,.865,.24],dock=.184,track=.328,edge=.434,foot=1.146;
 function returnRack(draw,plan,d){
  const {bar,station}=plan,a=draw.frame(bar.x,bar.z),rack=d.magazine,head=station.x-bar.x+.179;
  rack.name='Marina return rack';
  rack.position.set(bar.x,foot,bar.z);
  const loans=d.loans=new T.Group(),sleds=d.sleds=new T.Group();
  const forks=d.forks=new T.Group();forks.name='Spring return stops';
  loans.name='Marina issued cups';sleds.name='Captive cup coasters';
  for(const group of [loans,sleds,forks]){group.position.copy(rack.position);rack.parent.add(group);}
  const out=draw.frame(0,0,0,loans),sled=draw.frame(0,0,0,sleds),fork=draw.frame(0,0,0,forks);
  // The deck bears on the existing rollers and the raised brewer bed.
  // Four berths between the brass uprights, one wing clear of each end.
  function bed(l,r,b,f,base){
   const u=(l+r)/2,v=(b+f)/2;
   if(base<1.128)a.metal(blue,u,(1.128+base)/2,v,r-l,1.128-base,f-b,1);
   a.metal(steel,u,1.130,v,r-l,.004,f-b,1);
  }
  bed(.18,.31,.13,.27,1.04);bed(.34,.78,.13,.27,1.128);bed(.81,.93,.13,.27,1.04);
  bed(.18,1.2075,.27,.335,1.04);
  bed(.18,1.909,.335,.49,1.04);
  bed(1.2075,1.909,.27,.335,1.0885);bed(1.68,1.909,.067,.27,1.0885);
  // Narrow black slots between flush guides. Each brass shoe is
  // drawn against a rubber stop at both ends of its private branch.
  a.metal(brass,1.0445,1.136,.488,1.729,.008,.004,1);
  a.metal(black,(head+.24)/2,1.1322,track,head-.24+.012,.0004,.012,1);
  for(const x of [...berths,head]){
   const start=x===head?.121:dock,end=x===head?track-.006:edge;
   a.metal(black,x,1.1322,(start+track-.006)/2,.012,.0004,track-.006-start,1);
   if(x!==head)a.metal(black,x,1.1322,(track+.006+end)/2,.012,.0004,end-track-.006,1);
   for(const s of sides)a.metal(brass,x+s*.009,1.1322,(start+end)/2,.003,.0004,end-start,1);
   if(x===head){
    a.metal(black,x,1.136,start-.046,.067,.008,.008,1);continue;
   }
   // Spring band and jaws on a common slider. At the junction the
   // 84 mm shoe runs laterally between the two stops. The jaws wait
   // on the crossing for the same shoe to return from the brewer.
   fork.metal(copper,x,-.0133,0,.008,.0005,1,1);
   fork.metal(brass,x,-.005,.046,.081,.018,.008,1);
   fork.metal(sage,x,-.004,.0505,.053,.010,.001,1);
   fork.metal(black,x,-.007,-.046,.066,.014,.008,1);
   // Matched ceramic parts share the same motion as their shoe. The
   // rubber pad sits on the brass, directly under the annular foot.
   out.add('returnCup','glaze',0xf6ead1,0,.038,0,.087,.082,.087,1);
   sled.add('loop','glaze',ivory,.04,.042,0,.041,.05,.073,1);
   sled.add('rim','glaze',sage,0,.064,0,.0738,.004,.0738,1);
   sled.metal(brass,0,-.007,0,.09,.01,.084,1);
   sled.metal(black,0,-.001,0,.081,.002,.08,1);
   for(const s of sides)sled.metal(steel,s*.025,-.013,0,.013,.002,.078,1);
   sled.metal(copper,0,.002,.040,.05,.008,.004,1);
  }
  a.box(blue,1.03,1.046,0,.304,.012,.088,1);
  for(const s of sides)a.metal(brass,1.03,1.094,s*.041,.304,.084,.006,1);
  a.box(ivory,1.03,1.126,0,.293,.148,.070,1);
  for(let j=0;j<9;j++)a.box(j%2?ivory:0xddcfb0,1.03,1.2,-.032+j*.008,.293,.005+.002*(j%3),.007,2);
 }
 function newRail(plan){
  return {head:plan.station.x-plan.bar.x+.179,queue:[],loans:[],
   cups:berths.map(home=>({home,x:home,z:dock,stock:true}))};
 }
 function travelCup(rail,cup,x,z,time,powered=false){
  rail.queue.push({cup,x,z,time,powered,elapsed:0});
 }
 // The return panel owns immediate credit. Keep its FIFO of collected
 // empties separate from the cup under the spout, even during a new sale.
 function creditCups(site){
  const rail=site.rail;
  while(rail.loans.length>site.returns){
   const cup=rail.loans.shift();cup.stock=true;
   travelCup(rail,cup,cup.home,dock,.64);
  }
 }
 function issueCup(site){
  const {rail,s}=site;
  creditCups(site);
  const cup=rail.serving=rail.cups.find(c=>c.stock);cup.stock=false;
  travelCup(rail,cup,cup.home,track,.36,true);
  travelCup(rail,cup,rail.head,track,1.12,true);
  travelCup(rail,cup,rail.head,.121,.42,true);
  // Intake starts into the brewer while the carriage approaches. Keep
  // the existing 3.6 s cycle unless queued traffic leaves <.6 s to pour.
  const due=rail.queue.reduce((t,q)=>t+q.time-q.elapsed,0);
  s.wait=Math.max(0,due-3);s.pourAt=due-s.wait;
 }
 function collectCup(site){
  const rail=site.rail,cup=rail.serving;
  rail.loans.push(cup);rail.serving=null;
  // The outward trip winds the return. No line power needed to release.
  travelCup(rail,cup,rail.head,track,.42);
  travelCup(rail,cup,cup.home,track,1.12);
  travelCup(rail,cup,cup.home,edge,.36);
  travelCup(rail,cup,cup.home,edge,.10);
 }
 function railBlocked(site){
  if(typeof PH==='undefined')return false;
  const {X,Z,y,plan:{bar}}=site,x=X+bar.x,z=Z+bar.z;
  // A loose object on even a thin strip of the shared deck trips the
  // clutch. Ignore fitted solids and triggers. No per-step tunnelling.
  for(const b of PH.w?.bodies||[]){
   if(!b.mass||b.isTrigger||!b.collisionResponse)continue;
   const p=b.position,r=b.boundingRadius;
   if(Math.abs(p.x-x-1.045)>r+.865||Math.abs(p.z-z-.278)>r+.212||Math.abs(p.y-y-1.177)>r+.045)continue;
   if(b.aabbNeedsUpdate)b.updateAABB();
   const {lowerBound:l,upperBound:h}=b.aabb;
   if(l.x<x+1.909&&h.x>x+.18&&l.z<z+.49&&h.z>z+.067&&l.y<y+1.222&&h.y>y+1.132)return true;
  }
  return false;
 }
 function advanceCups(site,dt,power,pressure){
  creditCups(site);
  site.blocked=site.rail.queue.length>0&&railBlocked(site);
  if(site.blocked||!Number.isFinite(dt)||dt<=0)return;
  const {queue}=site.rail;
  while(queue.length&&dt>0){
   const leg=queue[0],{cup,x,z,time,powered}=leg;
   const rate=powered?power&&pressure>=.12?Math.min(1,pressure):0:1;
   if(!rate)break;
   if(!leg.elapsed){leg.x0=cup.x;leg.z0=cup.z;}
   const step=Math.min(dt,(time-leg.elapsed)/rate);
   dt-=step;leg.elapsed+=step*rate;
   if(leg.elapsed>=time-1e-9){
    cup.x=x;cup.z=z;queue.shift();continue;
   }
   const u=leg.elapsed/time,t=u*u*(3-2*u);
   cup.x=leg.x0+(x-leg.x0)*t;cup.z=leg.z0+(z-leg.z0)*t;
  }
 }
 function rollCups(site){
  const {magazine,loans,sleds,forks,tier}=site.root.userData;
  if(!tier)return;
  const sliders=forks.children[0].instanceMatrix,retained=sliders.array;
  for(const [i,cup] of site.rail.cups.entries()){
   const z=cup.x===cup.home?cup.z:track,k=i*4*16;
   if(retained[k+16+14]===Math.fround(z+.046))continue;
   retained[k+10]=z+.046-.134;retained[k+14]=(.134+z+.046)/2;
   retained[k+16+14]=z+.046;retained[k+32+14]=z+.0505;retained[k+48+14]=z-.046;
   sliders.needsUpdate=true;
  }
  // Pack only the active range of each instancer. A ledger transition
  // transfers a body at identical coordinates, without a second cup.
  for(const group of [magazine,loans,sleds])for(const m of group.children){
   const matrix=m.instanceMatrix,base=m.userData.origins??=matrix.array.slice();
   const stride=group===sleds?matrix.count/berths.length:1;
   let n=0;
   for(const cup of site.rail.cups){
    if(group!==sleds&&cup.stock!==(group===magazine))continue;
    for(let j=0;j<stride;j++,n++){
     const i=16*n+12,x=Math.fround(base[i]+cup.x),z=Math.fround(base[i+2]+cup.z);
     if(matrix.array[i]===x&&matrix.array[i+2]===z)continue;
     matrix.array[i]=x;matrix.array[i+2]=z;matrix.needsUpdate=true;
    }
   }
   m.count=n;m.visible=!!n;
  }
 }
 function interior(draw,plan,exhibit){
  const {W,D,back,diner,lamps,walls,doors,bar}=plan,a=draw.frame(0,0);
  for(const {x0,x1,z} of walls){
   const w=x1-x0,x=(x0+x1)/2;
   a.box(ivory,x,soffit/2,z,w,soffit,.142);
   a.box(diner?sage:walnut,x,.58,z+.081,w,1.16,.019,0,diner?tile:grain);
   a.metal(brass,x,1.18,z+.091,w,.042,.036,0);
   a.box(walnut,x,.074,z+.094,w,.148,.029,0,grain);
  }
  for(const {x,z} of doors){
   a.box(ivory,x,(soffit+2.19)/2,z,1.48,soffit-2.19,.142);
   for(const s of sides)a.box(walnut,x+s*.746,1.12,z,.064,2.24,.204,0,grain);
   a.box(walnut,x,2.215,z,1.56,.069,.204,0,grain);
   if(exhibit)a.box(walnut,x,1.068,z,1.3,2.136,.058,0,grain);
  }
  for(const [x,y,z] of lamps){
   const gloss=y<3;
   a.pipe(black,x,(soffit+y)/2,z,.018,soffit-y,0);
   a.rod(brass,x,soffit-.028,z,.142,.056);
   a.rod(brass,x,y+.183,z,.087,.126);
   if(gloss&&diner)a.add('bell','glaze',sage,x,y+.093,z,.586,.236,.586,0);
   a.add('dome','lamp',ivory,x,y,z,gloss?(diner?.268:.371):.466,diner?.198:.361,gloss?(diner?.268:.371):.466,0);
  }
  const pitch=diner?4.6:1.05;
  for(let z=back+.27;z<D-.3;z+=pitch){
   a.box(diner?ivory:oak,W/2,3.794,z,W-.58,.246,diner?.39:.143,0,grain);
  }
  for(let i=0;i<5;i++){
   a.add('box','glaze',0xf2e4ca,bar.x-3.04+i*1.52,1.86,back+.097,1.52,1.38,.026,0,tile);
  }
  for(let i=0;i<(review&&!exhibit&&!diner?2:3);i++){
   const x=bar.x-5.29+i*1.856;
   a.box(walnut,x,2.108,back+.137,1.65,1.406,.104,0,grain);
   a.face(print(i),x,2.108,back+.191,1.56,1.32,0);
  }
  // Thin finishes on the physical slab. The warm tile strip doubles as a
  // queue line. Cafe terrazzo extends from the glazing to the pantry doors.
  if(!diner){
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const w=(W-.58)/8,d=(D-back-.4)/8;
    a.box(0xc9b99e,.29+(i+.5)*w,.0004,back+.11+(j+.5)*d,w-.004,.0008,d-.004,0,stone);
   }
  }
  for(const s of sides)a.metal(brass,bar.x,.0012,bar.z+1.93+.072*s,bar.w,.001,.027,1);
  if(!exhibit)return;
  a.box(0x68605a,W/2,-.06,D/2,W,.12,D,0,stone);
  if(diner){
   const pitch=(W-.58)/9,depth=(D-back-.4)/6;
   for(let i=0;i<9;i++)for(let j=0;j<6;j++){
    a.add('box','glaze',0x625e58,.29+(i+.5)*pitch,.0004,back+.11+(j+.5)*depth,pitch,.0008,depth,0,tile);
   }
  }
  a.box(0xe8dfce,W/2,soffit+.071,D/2,W,.142,D);
  // Measured inspection shell, matching cornerWall's pitches and openings.
  for(const [x,z,w,yaw,front,side] of [[W/2,D,W,0,true,false],[W/2,0,W,pi,false,false],
   [0,D/2,D,-H,false,diner],[W,D/2,D,H,false,!diner]]){
   const f=draw.frame(x,z,yaw),count=Math.max(4,Math.round(w/5.85)),pitch=w/count;
   const sill=front||side?.43:1.03,head=soffit-(front||side?.92:.66);
   for(let i=0;i<count;i++){
    const door=front?i===1||i===count-2:side&&i===(diner?count-2:Math.floor(count/2));
    const u=(i+.5-count/2)*pitch,win=door?.815:pitch*(front||side?.436:.267);
    for(const s of sides)f.box(ivory,u+s*(pitch/2+win)/2,soffit/2,-.134,pitch/2-win,soffit,.312);
    const top=door?2.51:head;
    f.box(ivory,u,(soffit+top)/2,-.134,2*win,soffit-top,.312);
    if(!door)f.box(ivory,u,sill/2,-.134,2*win,sill,.312);
    const b=door?0:sill,h=door?2.45:head,width=door?1.42:2*win;
    f.add('box','window',0x99b7ba,u,(h+b)/2,-.196,width,h-b,.017);
    for(const s of sides){
     f.metal(black,u+s*width/2,(h+b)/2,-.196,.076,h-b,.089,0);
     f.metal(black,u,s>0?h:b,-.196,width,.075,.089,0);
    }
    if(!door)for(const s of sides)f.metal(steel,u+s*width/6,(h+b)/2,-.196,.063,h-b,.073,0);
   }
  }
  for(let i=0;i<24;i++)a.box(0x8c8781,2.675,.17*i+.085,4.35+(i+.5)*.34,2.85,.17,.34);
  a.box(0xab9f88,11.6,soffit/2,6.65,3.48,soffit,3.3);
  for(const s of sides)a.metal(steel,11.6+s*.482,1.23,8.35,.954,2.46,.1,0);
 }
 // Short-range floor contact remains under the fixed footprint only.
 // No shadow follows a loose assembly after the player moves it.
 function contacts(root,plan){
  const g=new T.PlaneBufferGeometry(),n=32,pixels=new Uint8Array(n*n*4);
  for(let x=0;x<n;x++)for(let y=0;y<n;y++){
   const u=(2*x+1)/n-1,v=(2*y+1)/n-1;
   pixels[(x+n*y)*4+3]=Math.round(153*(1-u**4)*(1-v**4));
  }
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat);map.needsUpdate=true;
  map.magFilter=map.minFilter=T.LinearFilter;
  const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const parts=plan.fixed.filter(p=>p.kind!=='screen');
  const mesh=new T.InstancedMesh(g,m,parts.length);
  mesh.name='Fixed base contact';
  const mat=new T.Matrix4(),scale=new T.Vector3();
  for(const [i,b] of parts.entries()){
   const under=b.kind==='fern'?.46:b.kind==='post'?.63:0;
   mat.makeRotationX(-H).scale(scale.set(under||b.x1-b.x0+.26,under||b.z1-b.z0+.26,1)).setPosition(b.x,.002,b.z);
   mesh.setMatrixAt(i,mat);
  }
  mesh.userData.limits=[0,parts.length,parts.length];root.userData.batches.push(mesh);root.add(mesh);
  root.userData.contact=m;
 }
 function build(plan,exhibit=false,lit=null){
  const root=new T.Group();root.name=plan.diner?'24-Hour Diner':'Marina Coffee · Arcade';
  root.userData={batches:[],models:[],plan};const draw=workshop(root,plan.diner,lit);
  for(const p of plan.fixed){
   const a=draw.frame(p.x,p.z,p.yaw),{w,h,d}=p;
   switch(p.kind){
    case 'bar':bar(a,p,plan,exhibit);break;
    case 'kitchen':kitchen(a,p,plan.diner,exhibit);break;
    case 'prep':case 'reading':island(a,p);break;
    case 'stock':case 'shelf':case 'mail':shelving(a,p,review&&!exhibit&&!plan.diner&&p.kind==='shelf'&&!p.n&&!p.yaw);break;
    case 'fern':fern(a,Math.floor(p.x));break;
    case 'screen':
     a.box(walnut,0,h/2,0,w,h,.074,0,grain);
     for(let i=0;i<66;i++)a.box(oak,(i-32.5)*.162,h/2,0,.064,h,d,1,grain);
     break;
    case 'post':
     a.box(ivory,0,h/2,0,w,h,d);
     a.box(plan.diner?sage:walnut,0,.536,0,w+.018,1.072,d+.018,0,tile);
     a.metal(brass,0,1.091,0,w+.026,.038,d+.026);
     a.add('box','lamp',ivory,0,2.213,d/2+.051,.114,.398,.102,1);
     break;
    default:seat(a,p,plan.diner);
   }
  }
  interior(draw,plan,exhibit);equipment(root,draw,plan,exhibit,lit);
  if(!exhibit&&review){
   review.additions(root,draw,plan,grain);
   if(!plan.diner)returnRack(draw,plan,root.userData);
   else{
    warmer(root,draw,plan);
    const wet=root.userData.wet=new T.Mesh(new T.RingBufferGeometry(.037,.109,32),
     new T.MeshStandardMaterial({color:0x667873,transparent:true,depthWrite:false,roughness:.09}));
    wet.name='Wet enamel';wet.visible=false;wet.rotation.x=-H;
    wet.position.set(plan.sink.x,bowl.floor+.0004,plan.sink.z);root.add(wet);
   }
  }
  if(exhibit)for(const p of plan.loose){
   const model=RetailFixtures.build(p.kind,{variant:p.n,lod:1});
   model.position.set(p.x,0,p.z);model.rotation.y=p.yaw;
   root.add(model);root.userData.models.push(model);
  }
  draw.finish();contacts(root,plan);detail(root,2);setPower(root,true);pose(root,state());return root;
 }
 function state(){return {paid:false,ready:false,elapsed:0,cooldown:0};}
 function advance(s,dt,kind,on,pressure){
  if(!Number.isFinite(dt)||dt<=0)return;
  if(s.cooldown>0)s.cooldown=Math.max(0,s.cooldown-dt);
  if(!s.paid||s.ready||!on)return;
  const rate=kind==='diner'?1:pressure>=.12?Math.min(1,pressure):0;
  const end=products[kind].seconds;
  let step=dt*rate;
  if(s.wait>0&&s.elapsed+step>s.pourAt){
   const pause=Math.min(s.wait,s.elapsed+step-s.pourAt);s.wait-=pause;step-=pause;
  }
  s.elapsed=Math.min(end,s.elapsed+step);
  if(s.elapsed>=end-1e-8){s.elapsed=end;s.ready=true;}
 }
 function detail(root,tier,nearPass=true){
  const d=root.userData,fresh=nearPass&&tier===2;
  if(d.tier===tier&&(!d.breakfast||d.breakfast.visible===fresh))return;
  d.tier=tier;
  if(d.breakfast)d.breakfast.visible=fresh;
  for(const b of d.batches){
   b.count=b.userData.limits[tier];b.visible=b.count>0&&!(d.breakfast&&fresh&&b.parent===d.tray);
  }
 }
 function setPower(root,powered){
  const d=root.userData;
  d.powered=powered;d.lamp.emissiveIntensity=powered?1.87:0;
  d.lamp.color.setScalar(powered?1:.15);
  if(!powered){if(d.flow)d.flow.visible=false;d.indicator.material.emissiveIntensity=0;}
  for(const m of d.models)RetailFixtures.setPower(m,powered);
 }
 function pose(root,s,wet=true,stock){
  const d=root.userData,{station,kind}=d.plan,v=s.elapsed/products[kind].seconds;
  const empty=d.breakfast&&!s.paid&&stock===0;
  d.indicator.material.color.setHex(s.ready?0x72b24a:s.paid?0xeb7621:empty?0xc83b21:0x332d29);
  d.indicator.material.emissive.copy(d.indicator.material.color);
  d.indicator.material.emissiveIntensity=d.powered&&(s.paid||empty)?1.1:0;
  d.tray.visible=s.paid&&d.tier>0;
  if(d.plan.diner){
   const u=Math.min(1,Math.max(0,(v-.75)*4));
   if(d.setMug&&d.breakfast.visible&&d.tray.visible)d.setMug(s.mug);
   d.tray.position.z=station.z-.035+.24*(3-2*u)*u*u;
  }else{
   const start=s.pourAt||0,fill=Math.max(0,s.elapsed-start)/(products[kind].seconds-start);
   const level=.011+.056*fill;
   d.fill.position.y=level;d.fill.visible=fill>0;
   d.flow.visible=d.powered&&wet&&s.paid&&!s.ready&&d.tier>0&&s.elapsed>=start&&!s.wait;
   d.flow.scale.y=1.288-(d.tray.position.y+level);d.flow.position.y=1.288-d.flow.scale.y/2;
  }
 }
 function install(B,r,y,spec,lit){
  const kind=spec.kind;
  const column=kind==='diner'?10:9;
  if(B.i!==(globalThis.CompactCity?column-6:column)||B.j!==(globalThis.CompactCity?6:9)||
    !Object.hasOwn(products,kind)||sites.some(p=>p.kind===kind))return;
  const X=r.x0,Z=r.z0,plan=layout(kind),s=state(),item=products[kind];
  const {point,station,sink}=plan,x=X+point.x,z=Z+point.z;
  const inlet={x:X+station.x,y:y+1.04,z:Z+station.z};
  const site={kind,X,Z,y,plan,lit,s,inlet,root:null};sites.push(site);
  function solid(x0,x1,z0,z1,h,base=0,radius=0){
   B.bld.push({x0:X+x0,x1:X+x1,z0:Z+z0,z1:Z+z1,y0:y+base,h:y+h,radius});
  }
  for(const p of plan.fixed){
   const {x0,x1,z0,z1,x,z,h,kind,yaw}=p;
   // Split backs from seats. A cup placed on a seat rests at cushion height,
   // and the sill above a stool does not become an invisible solid block.
   if(kind==='chair'||kind==='bench'||kind==='booth'){
    const level=kind==='chair'?.479:.46,t=kind==='chair'?.157:.21;
    solid(x0,x1,z0,z1,level);
    if(yaw===H)solid(x0,x0+t,z0,z1,h,level);
    else if(yaw===-H)solid(x1-t,x1,z0,z1,h,level);
    else if(yaw===pi)solid(x0,x1,z1-t,z1,h,level);
    else solid(x0,x1,z0,z0+t,h,level);
   }else if(kind==='stool'){
    solid(x0,x1,z0,z1,.036,0,.205);
    solid(x-.046,x+.046,z-.046,z+.046,.614,.036,.046);
    solid(x0,x1,z0,z1,.75,.614,.225);
   }else if(kind==='kitchen'&&review&&plan.diner){
    solid(x0,x1,z0,z1,bowl.floor);
    sections(p.w,p.d,(l,r,f,b)=>solid(x+l,x+r,z+f,z+b,h,bowl.floor));
    solid(sink.x-.021,sink.x+.021,z-.271,z-.229,1.205,h);
    solid(sink.x-.021,sink.x+.021,z-.229,z+.021,1.207,bowl.outlet);
   }else if(kind==='fern')solid(x0,x1,z0,z1,.46,0,.194);
   else solid(x0,x1,z0,z1,h);
  }
  solid(station.x-.433,station.x+.433,station.z-.335,station.z+.335,plan.diner?1.616:1.843,1.04);
  solid(point.x-.007,point.x+.42,station.z-.013,station.z+.281,1.49,1.04);
  if(plan.diner){
   solid(sink.x+2.12,sink.x+(review?3.13:5.22),sink.z-.405,sink.z+.405,1.18,.953);
   if(review)solid(plan.bar.x+.703,plan.bar.x+1.179,sink.z-.238,sink.z+.238,1.579,1.18);
   solid(sink.x+1.88,sink.x+5.46,sink.z-.53,sink.z+.61,2.645,2.18);
  }
  review?.counter(site,solid);
  if(review&&!plan.diner){
   site.rail=newRail(plan);
   const {x:u,z:v}=plan.bar;
   solid(u+.18,u+1.909,v+.27,v+.49,1.132,1.04);
   for(const [l,r] of [[.18,.31],[.81,.93]])solid(u+l,u+r,v+.13,v+.27,1.132,1.04);
  }
  if(review&&plan.diner)for(const s of sides){
   const u=station.x+s*.296;
   solid(u-.027,u+.027,station.z+.460,station.z+.479,1.115,1.04);
  }
  for(const p of plan.loose)if(!review?.furnish(site,p))StreetFurniture.furnish(RetailFixtures,p.kind,X+p.x,y,Z+p.z,p.yaw,
   {variant:p.n,site:'palm-'+kind+'-'+p.kind+'-'+p.x+'-'+p.z});
  if(review&&site.bus)breakfastDocket(site.bus);
  for(const w of plan.walls)solid(w.x0,w.x1,w.z-.071,w.z+.071,soffit);
  for(const p of plan.doors){
   solid(p.x-.74,p.x+.74,p.z-.071,p.z+.071,soffit,2.19);
   registerDoor(new T.Matrix4().makeTranslation(X,0,Z+p.z),p.x,0,y,1.3,2.136,'wood');
  }
  if(review){
   const {bar}=plan;
   plan.lamps.push([bar.x-1.12,2.72,(bar.z+sink.z)/2]);
  }
  for(const [u,h,v] of plan.lamps)INTERIORS.emitters.push({x:X+u,y:y+h-.108,z:Z+v,floorY:y,
   colour:plan.diner?0xffdab0:0xffe2ba,intensity:1.41,reach:7.7,...review?.lamps(plan,u,h,v)});
  if(review&&plan.diner&&typeof CITY_WORKS!=='undefined')connectBasin(site);
  else buildBasin(X+sink.x,y,Z+sink.z);
  const available=()=>plan.diner||pressureAtFixture(inlet)>=.12;
  function label(){
   if(s.cooldown>0)return 'COLLECTED';
   if(s.ready)return 'COLLECT '+item.sku;
   if(review){
    if(!cityPowerAt(x,z))return 'REGISTER OFFLINE';
    if(!s.paid&&!site.stock)return plan.diner?(site.reserve?'LOAD TRAYS AT PASS':'SOLD OUT'):'RETURN CUP TO LEFT';
    if(site.blocked)return plan.diner?'CLEAR THE PASS':'CLEAR CUP TRACK';
   }
   if(!s.paid)return 'BUY '+item.sku+' · $'+item.price;
   if(!cityPowerAt(x,z))return 'PAUSED · NO POWER';
   if(!available())return 'PAUSED · LOW PRESSURE';
   return 'PREPARING '+item.sku;
  }
  worksPanel(x,y,z,label,()=>{
   if(s.cooldown>0)return;
   if(s.ready){
    Object.assign(s,state());s.cooldown=.45;player.hp=Math.min(100,player.hp+item.heal);
    if(s.mug)delete s.mug;
    if(site.rail){site.returns++;collectCup(site);}
    if(site.root){pose(site.root,s,true,site.stock);review?.sync(site);}
    return toast(item.name+' · collected',1450);
   }
   if(!cityPowerAt(x,z))return toast(s.paid?'Order paused · no power':'Register offline',1500);
   if(!available())return toast('Brewer needs water pressure',1500);
   if(review&&site.blocked)return toast(plan.diner?'Clear the pass':'Clear cup track',1200);
   if(s.paid)return toast('Preparing '+item.sku.toLowerCase()+' · already paid',1200);
   if(review){
    if(!site.stock)return toast(label(),1400);
    if(plan.diner&&review.blocked(site,0,0))return toast('Clear the pass',1200);
    if(site.rail&&railBlocked(site))return toast('Clear cup track',1200);
   }
   if(payAtCounter(x,z,item.sku,item.name,item.price,0)){
    s.paid=true;
    if(review){
     site.stock--;
     if(plan.diner)s.mug=filledMug();
     if(site.rail)issueCup(site);
     if(site.root){pose(site.root,s);review.sync(site);if(site.rail)rollCups(site);}
    }
   }
  },1.19);
  return site;
 }
 function release(root){
  scene.remove(root);
  const d=root.userData;
  for(const b of d.batches){b.dispose?.();b.geometry.dispose();}
  for(const m of [d.indicator,d.flow,d.fill,d.plateHeat,d.wet])if(m){m.geometry.dispose();m.material.dispose();}
  if(d.breakfast){
   d.element.geometry.dispose();
   for(const mesh of d.breakfast.children)mesh.geometry.dispose();
   for(const m of d.breakfastMaterials){m.map?.dispose();m.dispose();}
  }
  d.contact.map.dispose();d.contact.dispose();
  d.owned[0].map.dispose();for(const m of d.owned)m.dispose();
 }
 // Like civic cisterns, intake is sampled by the utility network. The cup
 // retains its 180 mL serving. Only the plumbed wash basin has a drain.
 function drawWater(){
  const site=sites.find(p=>p.kind==='arcade');
  if(!site||!site.s.paid||site.s.ready||site.blocked||site.s.wait>0&&site.s.elapsed>=site.s.pourAt)return;
  const f=site.inlet,lot=supplyAt(f.x,f.z),pressure=pressureAtFixture(f);
  if(lot&&lot.sector.power&&pressure>=.12)lot.draw+=.05*Math.min(1,pressure);
 }
 function update(dt,pos){
  for(const site of sites){
   const {X,Z,y,kind,s,inlet,plan}=site,{W,D}=plan,x=pos.x-X,z=pos.z-Z;
   const low=QUALITY.level===0,distance=Math.hypot(Math.max(0,-x,x-W),Math.max(0,-z,z-D),Math.max(0,pos.y-y-4));
   const power=cityPowerAt(inlet.x,inlet.z),pressure=plan.diner?1:pressureAtFixture(inlet);
   if(review)site.blocked=plan.diner&&s.paid&&!s.ready&&Number.isFinite(dt)&&dt>=0&&
    review.blocked(site,s.elapsed,s.elapsed+dt);
   if(site.rail)advanceCups(site,dt,power,pressure);
   const from=s.elapsed;
   advance(s,dt,kind,power&&!site.blocked,pressure);
   if(s.mug)jostle(plan,s.mug,from,s.elapsed,dt);
   if(site.tap)wash(site.tap,dt);
   if(distance>(low?83:123)){
    if(site.root){
     if(site.tap)site.root.remove(site.tap.stream);
     release(site.root);site.root=null;
    }
    continue;
   }
   if(!site.root){
    if(distance>(low?48:86))continue;
    site.root=build(plan,false,site.lit);site.root.position.set(X,y,Z);scene.add(site.root);
    if(site.tap)site.root.add(site.tap.stream);
   }
   const root=site.root;
   if(site.tap){
    const {wet}=site.tap,ring=root.userData.wet;
    ring.visible=wet>0;ring.material.opacity=wet*.38;
   }
   root.visible=distance<(low?57:94);
   if(root.userData.powered!==power)setPower(root,power);
   // The room is 38 m wide. Keep the detailed serving within reach
   // of the pass, including its full travel, rather than the whole lot.
   const close=!root.userData.breakfast||Math.hypot(x-plan.station.x,pos.y-y,
    Math.max(0,review.travel(plan,0)-z,z-review.travel(plan,5)))<(low?6:10);
   detail(root,distance<(low?4:10)?2:distance<(low?21:42)?1:0,close);
   pose(root,s,pressure>=.12&&!site.blocked,site.stock);review?.sync(site);
   if(site.rail)rollCups(site);
  }
 }
 function tour(kind){
  const diner=kind==='diner',W=diner?38.25:32.05,D=diner?36:34.1,bar=W-(diner?6.95:5.82),z=D-(diner?10.35:9.69);
  const u=W-(diner?4.73:4.18),entrance=diner?8.196:9.615;
  return {
   title:diner?'Palm Street · 24-Hour Diner':'Marina Arcade · Marina Coffee',size:[W,soffit,D],span:38,
   build:()=>build(layout(kind),true),
   lamps:[[bar,2.14,z],[bar-3,2.3,z],[4,2.24,D-4],[15,2.3,D-5],[14,2.4,23],[15,3,6.5],[23,3,10]],
   views:[
    ['Entrance',[entrance,1.61,D-.51],[15,1.31,D-8],68],
    ['Tables',diner?[8.43,1.49,31.62]:[10.98,1.51,29.63],diner?[13.21,1,32.96]:[16.24,1,30.23],61],
    ['Counter',[bar-5.8,1.5,z+3.28],[bar,1.15,z],57],
    [diner?'Plate':'Brewer',[u-.42,1.446,z+.933],[u,1.31,z],51],
    ['Kitchen',[bar-3.6,1.58,z-1.18],[bar+.55,1.39,D-(diner?15.22:16.15)],58],
    ['Pantry',[21,1.61,12.14],[W-5,1.13,3.21],67],
    ['Lobby',[9.09,1.62,12],[15.4,1.29,5.89],67],
    ['Windows',[8.83,1.63,D-9],[14.2,1.43,D-.45],65]
   ],proof:[0,1,2,3],
   advance(root,dt,selected){
    if(selected!==3&&selected!==2)return false;
    const d=root.userData,s=d.demo??=state();
    s.paid=true;
    if(s.ready&&d.powered){s.hold=(s.hold||0)+dt;if(s.hold>1.8)d.demo=state();}
    advance(s,dt,kind,d.powered,1);pose(root,s);
    return d.powered;
   }
  };
 }
 return {layouts:{diner:tour('diner'),arcade:tour('arcade')},layout,build,install,drawWater,update,detail,state,advance,pose,setPower,sites};
})();
