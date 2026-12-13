/* Ferry Street. The court and the single-house exhibit use the same metre plan
 * and the same geometry. References in Blender Sources/Coastal Renewal/References
 * (cottage, cottage-room). The four finishes follow the existing house variants.
 * Local +z is south. Frame coordinates use +z OUT of the wall. */
globalThis.CottageFittings=(()=>{
 const T=THREE,pi=Math.PI,H=pi/2,both=[-1,1],floor=.262;
 const cream=0xf6eddb,putty=0xece0c9,stone=0xb4a694,wood=0xb08760,brass=0xca9a55,
  iron=0x3c403e,chrome=0xd9d6cd,dark=0x242624,soil=0x554535;
 const paints=[0x426460,0x525f68,0x83604b,0x365954],cabinets=[0x869079,0x77908a,0xa19072,0x90977e];
 const lime=0,oak=1,steel=2,glaze=3,linen=4,carpet=5,print=6,grit=7,renderCoat=8,plinth=9,plaster=10,striped=11;
 let materials;
 function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 }
 function texture(data,w,h,srgb){
  const t=new T.DataTexture(data,w,h,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;
  t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  if(srgb)t.encoding=T.sRGBEncoding;
  return t;
 }
 // Plaster, oak, brushed steel, fired enamel, cloth, worn kilim, coastal
 // landscape and aggregate. Roughness and metal masks use the same coordinates.
 function finishes(){
  if(materials)return materials;
  const n=256,w=4*n,h=3*n,r=random(411),pixels=new Uint8Array(w*h*4),mask=new Uint8Array(pixels.length);
  const noise=Float32Array.from({length:n*n},()=>r());
  const mix=(x,y,k)=>x+k*(y-x);
  function mottling(u,v,scale){
   const a=Math.floor(u/scale),b=Math.floor(v/scale),x=u/scale-a,y=v/scale-b;
   const at=(i,j)=>noise[(i&255)+(j&255)*256];
   return mix(mix(at(a,b),at(a+1,b),x),mix(at(a,b+1),at(a+1,b+1),x),y);
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i%n)*.75,y=(j%n)*.75,k=Math.floor(i/n)+4*Math.floor(j/n),p=(i+j*w)*4;
   let tone=248+r()*7,colour;
   if(k===oak){
    const grain=y+1.3*Math.sin(.073*x+.09*y)+7*Math.exp(-((x-109)**2+(y-84)**2)/590);
    const knot=(x-114)**2/400+(y-85)**2/30;
    const rings=grain+.73*mottling(x*.16,y,9)+.6*mottling(x*.16,y,6);
    tone=182+r()*39+16*Math.sin(rings*3.21)+19*Math.sin(rings*.73)+13*Math.cos(rings*4.8)
     -66*Math.exp(-knot)*(.8+.7*Math.cos(10*knot))+24*mottling(x*.16,y,5);
    if(y<6||y>186)tone*=.87;
   }
   if(k===steel)tone=233+r()*12+10*Math.cos(y*13);
   if(k===linen||k===striped){
    tone=181+r()*36+11*(Math.floor(i)%2)+13*(Math.floor(j)%2)+23*Math.sin(.36*x+.24*Math.sin(.11*y))**12;
    if(k===striped)colour=(x>14&&x<18||x>22&&x<24||x>167&&x<169||x>173&&x<177)?[96,126,133]:[255,246,232];
   }
   if(k===renderCoat||k===plinth||k===plaster){
    const m=mottling(x,y,34)*.33+mottling(x,y,16)*.24+mottling(x,y,7)*.20+mottling(x,y,3)*.14+r()*.09;
    const splash=Math.max(0,.67-m)*Math.exp(-y/24);
    if(k===renderCoat)tone=177+112*m+16*r()-splash*304-(m<.32?33:0);
    if(k===plaster)tone=218+42*m+r()*9;
    if(k===plinth){
     const u=(x+(y<94?34:0))%63;
     const joint=Math.min(u,63-u,y%94,94-y%94);
     tone=112+132*m+r()*57-110*splash-(joint<2.8?47:0);
    }
   }
   if(k===grit)tone=202+r()*53;
   if(k===carpet){
    const edge=Math.min(x,y,192-x,192-y),diamond=Math.abs(x%24-12)+Math.abs(y%24-12);
    const leaf=Math.hypot(x%12-6,y%12-6)<2.3;
    colour=edge<3||edge>5&&edge<9||Math.abs(diamond-10)<1.7?[165,112,84]:diamond<4||edge<12?[97,114,113]:[173,139,111];
    if(leaf||Math.abs(diamond-6)<1.3)colour=[201,170,137];
    tone=139+r()*63+29*(Math.floor(y)%2)+42*mottling(x,y,11);
   }
   if(k===print){
    const hill=92+18*Math.sin(x*.034)+4*Math.sin(x*.131)+r()*3;
    colour=y>hill+16?[176,195,194]:y>80&&y<hill+16?[97,110,102]:y>28+x*.28?[95,143,155]:[199,163,111];
    if(x>90&&x<103&&y>=72&&y<72+(x-90)*2)colour=[249,234,197];
    tone=168+r()*44+40*mottling(x,y,4);
   }
   for(let a=0;a<3;a++)pixels[p+a]=Math.min(255,colour?colour[a]*tone/255:tone);
   pixels[p+3]=255;mask[p+1]=[223,156,78,69,244,238,208,233,237,214,233,251][k];mask[p+2]=k===steel?198:0;mask[p+3]=255;
  }
  const map=texture(pixels,w,h,true),control=texture(mask,w,h,false);
  const finish=new T.MeshStandardMaterial({vertexColors:true,map,roughnessMap:control,metalnessMap:control,
   roughness:1,metalness:1,bumpMap:map,bumpScale:.00031});
  const glass=new T.MeshStandardMaterial({color:0x9eb4bb,transparent:true,opacity:.23,depthWrite:false,
   roughness:.09,metalness:.68,side:T.DoubleSide,envMapIntensity:1.16});
  const tile=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,map:tileSheet(r)});
  tile.bumpMap=tile.map;tile.bumpScale=.0027;
  return materials={finish,glass,tile};
 }
 // Eight columns of hand-fired clay. The wave of each tile is geometry,
 // the lip and salt staining at each overlap are at the real course spacing.
 function tileSheet(r){
  const n=512,a=new Uint8Array(n*n*4),clay=Array.from({length:64},()=>.82+r()*.24);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=(x+y*n)*4,row=y%64,u=x%64,column=x>>6;
   const stain=.76+.19*r()+.08*Math.cos(.15*x+.114*y)+.055*Math.sin(.19*y-.043*x);
   const tone=stain*clay[column+8*(y>>6)]*(.94+r()*.10+.04*Math.sin(.35*x+.09*y))*
    (1-.51*Math.exp(-row*.27))*(1-.34*Math.exp(-Math.abs(u-32)*.51));
   a.set([194*tone,105*tone,67*tone,255],k);
  }
  return texture(a,n,n,true);
 }
 // Collect directly into indexed batches. CityView can drop nearby fittings
 // while retaining the complete walls, glass and roof on the next street.
 const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry(),up=new T.Vector3(0,1,0);
 class Batch{
  constructor(){this.p=[];this.c=[];this.uv=[];this.i=[];this.n=[];this.frame=new T.Matrix4();}
  add(g,x,y,z,col,swatch=lime,rot,scale=[1,1,1]){
   const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),rot||new T.Quaternion(),new T.Vector3(...scale)).premultiply(this.frame);
   const normal=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3(),c=new T.Color(col).convertSRGBToLinear();
   const p=g.attributes.position,a=g.attributes.uv,start=this.p.length/3;
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(matrix);this.p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal);this.n.push(v.x,v.y,v.z);
    this.c.push(c.r,c.g,c.b);
    const u=a.getX(j),t=a.getY(j);
    if(swatch===null)this.uv.push(u,t);
    else this.uv.push((swatch%4+.02+.96*u)*.25,((swatch>>2)+.02+.96*t)/3);
   }
   for(let j=0;j<g.index.count;j++)this.i.push(start+g.index.getX(j));
  }
  box(x,y,z,w,h,d,col,swatch,rot){this.add(cube,x,y,z,col,swatch,rot,[w,h,d]);}
  rod(a,b,r,c,k=steel,seg=8,r2=r,open=false){
   const v=new T.Vector3(...a),u=new T.Vector3(...b).sub(v),h=u.length();v.addScaledVector(u,.5);
   this.add(new T.CylinderGeometry(r2,r,h,seg,1,open),v.x,v.y,v.z,c,k,new T.Quaternion().setFromUnitVectors(up,u.normalize()));
  }
  geometry(near=false){
   const g=new T.BufferGeometry();
   for(const [key,a,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(a,n));
   g.setIndex(this.i);g.userData.nearDetail=near;
   return g;
  }
 }
 const turn=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 function plan(variant=3,front='W'){
  const w=3.61+variant*.118,d=5.61+(variant%2)*.24,s=front==='W'?1:-1;
  const win=(x,w)=>({x,w,y:1.13,h:1.075}),door={x:-1.39,w:1.03,y:.26,h:2.14,door:true};
  const faces=[];
  for(const [side,x,z,yaw,span] of [['N',0,-d,pi,w],['S',0,d,0,w],['E',w,0,H,d],['W',-w,0,-H,d]]){
   const openings=side===front?[win(-3.64,1.16),door,win(2.98,1.38)]:
    x===0?[win(-1.66,1.31),win(1.61,1.24)]:[win(-2.65,1.15),win(2.39,1.31)];
   faces.push({side,span,openings,frame:new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z)});
  }
  return {variant,front,w,d,s,faces,door,eave:3.03+(variant%3)*.138,rise:1.66+.107*(variant%3),
   sink:s*1.11-.137,hob:s*1.96,serviceZ:-d+.65,meter:s===1?2.03:-2.21,colliders:[],steps:[],
   furniture:[['sofa',s*(w-.69)],['coffee-table',s*(w-1.87)]]};
 }
 function collision(p,b,x,y,z,w,h,d,glass=false){
  const a=new T.Vector3(x-w/2,y,z-d/2).applyMatrix4(b.frame);
  const e=new T.Vector3(x+w/2,y+h,z+d/2).applyMatrix4(b.frame);
  const c={x0:Math.min(a.x,e.x),x1:Math.max(a.x,e.x),z0:Math.min(a.z,e.z),z1:Math.max(a.z,e.z),y0:y,h:y+h};
  if(glass)c.glass=true;
  p.colliders.push(c);return c;
 }
 // Continuous fabric surfaces. Tint the inside of a pleat at the vertex
 // so its shape stays visible both in bright sun and in diffuse light.
 function cloth(f,n,m,shape,col,swatch){
  const g=new T.PlaneGeometry(1,1,n,m),v=g.attributes.position,u=g.attributes.uv;
  const start=f.p.length,dye=[];
  for(let i=0;i<v.count;i++){
   const [x,y,z,d]=shape(u.getX(i),u.getY(i));
   v.setXYZ(i,x,y,z);dye.push(d);
  }
  g.computeVertexNormals();f.add(g,0,0,0,col,swatch);
  for(let i=0;i<dye.length;i++)for(let j=0;j<3;j++)f.c[start+i*3+j]*=dye[i];
 }
 function curtain(f,o,side){
  const {x,y,w,h}=o,top=y+h+.172,base=y+.028;
  f.rod([x-w/2-.163,top,-.252],[x+w/2+.163,top,-.252],.016,0x765539,steel);
  for(const a of both){
   const edge=x+a*(w/2+.076);
   f.rod([edge,top,-.253],[edge,top,-.164],.023,brass);
   for(const face of both)cloth(f,10,3,(u,t)=>{
    const q=face===1?u:1-u,theta=q*6*pi+.37*Math.sin(t*4.2);
    const width=.32-.091*Math.sin(t*pi)+.049*(1-t);
    return [edge-a*width*(a>0?1-q:q),base+(top-base)*t+.009*Math.sin(theta*1.52)*(1-t),
     -.269+.039*Math.sin(theta)+.006*Math.cos(t*6)+face*.002,.70+.23*Math.cos(theta)-.09*(t===1)];
   },side==='S'?0xe0cab1:0xe2dac2,striped);
  }
 }
 function sash(p,b,f,g,o,side){
  const {x,y,w,h}=o,c=y+h/2,trim=paints[p.variant];
  const bedroom=side==='S'&&x*p.s<0;
  const living=side!=='N'&&side!=='S'&&(side===p.front||x*p.s>0);
  if(bedroom||living)curtain(f,o,side);
  collision(p,b,x,y,-.03,w,h,.16,true);
  g.add(quad,x,c,-.036,0xffffff,lime,null,[w-.105,h-.105,1]);
  for(const a of both){
   b.box(x+a*(w/2-.029),c,-.041,.058,h,.148,cream);
   b.box(x,y+h*(a+1)/2-a*.026,-.048,w-.116,.052,.125,cream);
   b.box(x+a*(w/2+.041),c,.049,.094,h+.07,.062,trim);
   f.box(x+a*(w/2+.031),c,-.18,.073,h+.04,.038,cream);
   f.box(x+a*(w/2-.067),c,-.025,.019,h-.104,.084,putty);
   f.box(x+a*.12,c+.037,-.069,.048,.022,.035,brass,steel);
  }
  b.box(x,c,-.046,w-.1,.052,.081,cream);
  b.box(x,c,-.032,.028,h-.1,.056,cream);
  b.box(x,y+h+.042,.057,w+.204,.086,.086,trim);
  b.box(x,y-.04,.058,w+.246,.089,.251,0xc2b097,plinth);
  f.box(x,y-.026,-.143,w+.18,.051,.129,cream);
  f.box(x,y+h+.031,-.18,w+.153,.068,.041,cream);
 }
 function entry(p,b,f,o,studio){
  const {x,w,h,y}=o,trim=paints[p.variant];
  for(const a of both){
   // Rebate the hinge jamb for the last seven degrees of inward travel.
   b.box(x+a*(w/2+(a<0?.06:.026)),y+h/2,-.038,.052,h,.267,trim);
   b.box(x+a*.514,y+h/2,.069,.067,h,.036,trim);
   b.box(x+a*.67,2.36,.091,.092,.573,.079,trim);
   b.box(x+a*.67,2.57,.443,.086,.089,.84,trim);
   b.rod([x+a*.67,2.12,.105],[x+a*.67,2.56,.676],.048,trim,lime,4);
  }
  b.box(x,y+h+.019,-.026,w+.148,.08,.254,trim);
  b.box(x,2.68,.471,1.76,.079,1.028,iron,steel,turn(.134,0,0));
  for(let i=-3;i<=3;i++)f.box(x+i*.263,2.724,.478,.018,.026,1.024,0x6f7876,steel,turn(.134,0,0));
  for(const [depth,size,t] of [[.36,.68,.254],[.83,.29,.205]]){
   b.box(x,(.15+t)/2,depth,w+.22,t-.15,size,0xccc2af,grit);
   const a=new T.Vector3(x-w/2-.11,0,depth-size/2).applyMatrix4(b.frame);
   const e=new T.Vector3(x+w/2+.11,0,depth+size/2).applyMatrix4(b.frame);
   p.steps.push({x0:Math.min(a.x,e.x),x1:Math.max(a.x,e.x),z0:Math.min(a.z,e.z),z1:Math.max(a.z,e.z),y:t});
  }
  f.box(x,.257,.381,.82,.006,.43,0x886442,linen);
  if(studio){
   b.box(x,y+(h-.035)/2,.019,w-.061,h-.035,.048,0x583826,oak);
   for(const [cy,hh] of [[1.65,.87],[.75,.59]])b.box(x,cy,.043,.78,hh,.011,0x64422b,oak);
   b.box(x+.38,1.29,.063,.084,.032,.038,chrome,steel);
  }
 }
 function roof(p,b,f,t){
  const {w,d,eave:e,rise}=p,run=w+.23,depth=d*2+.42,waves=Math.round(depth/.234),n=waves*5;
  for(const a of both){
   const g=new T.PlaneGeometry(depth,1,n,1),{position:v,uv}=g.attributes;
   for(let j=0;j<v.count;j++){
    const u=uv.getX(j),y=uv.getY(j),relief=.028*Math.cos(u*waves*2*pi);
    v.setXYZ(j,a*run*(1-y),e+rise*y+relief,(u-.5)*depth);
    uv.setXY(j,u*waves/8,y*Math.round(Math.hypot(run,rise)/.319)/8);
   }
   if(a>0)for(let j=0;j<g.index.count;j+=3){
    const q=g.index.getX(j);g.index.setX(j,g.index.getX(j+1));g.index.setX(j+1,q);
   }
   // Analytic normals remove triangle-diagonal creases on the long rolls.
   for(let j=0;j<v.count;j++){
    const dz=.028*waves*2*pi/depth*Math.sin(uv.getX(j)*16*pi);
    const q=new T.Vector3(a*rise/run,1,dz).normalize();
    g.attributes.normal.setXYZ(j,q.x,q.y,q.z);
   }
   t.add(g,0,0,0,0xffffff,null);
   const slope=turn(0,0,-a*Math.atan2(rise,run));
   b.box(a*run/2,e+rise/2-.083,0,Math.hypot(run,rise),.101,depth-.032,0x796457,oak,slope);
   for(const end of both)b.box(a*run/2,e+rise/2-.089,end*(d+.196),Math.hypot(run,rise),.144,.055,0x947158,oak,slope);
   b.box(a*(run-.042),e-.123,0,.092,.17,depth,0xcdbfa6);
   const x=a*(run+.045);
   b.rod([x,e-.083,-depth/2],[x,e-.083,depth/2],.071,iron);
   b.rod([a*(w+.108),.166,d-.22],[a*(w+.108),e-.30,d-.22],.046,iron);
   b.rod([a*(w+.108),e-.30,d-.22],[x,e-.09,d-.22],.047,iron);
   for(const y of [.39,1.42,e-.37])f.box(a*(w+.091),y,d-.22,.146,.042,.12,0x565957,steel);
  }
  b.rod([0,e+rise-.023,-depth/2],[0,e+rise-.023,depth/2],.112,0xa65b3b,grit,12);
  for(let z=-depth/2;z<depth/2;z+=.456)
   f.rod([0,e+rise-.023,z],[0,e+rise-.023,z+.031],.12,0xb46747,grit,8,.12,true);
 }
 // Four sloping faces, no roots or degenerate tip triangles.
 const sprig=new T.BufferGeometry();
 sprig.setAttribute('position',new T.Float32BufferAttribute([1,0,0, 0,0,-1, -1,0,0, 0,0,1, 0,1,0],3));
 sprig.setAttribute('uv',new T.Float32BufferAttribute([0,0,.33,0,.67,0,1,0,.5,1],2));
 sprig.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);sprig.computeVertexNormals();
 const flower=sprig.clone().scale(.026,.068,.026);
 const frond=new T.BufferGeometry();
 frond.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.18,.58,-1,.18,.58,1,.60,.92,-.72,.60,.92,.72,1,1,0],3));
 frond.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.52,1,.52,0,.87,1,.87,.5,1],2));
 frond.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);frond.computeVertexNormals();
 function planting(b,x,y,z,size,v,potted){
  const r=random(417+Math.floor((x+7)*132)+v);
  if(potted){
   b.rod([x,y,z],[x,y+.307,z],.119,0xa46443,grit,12,.166);
   b.rod([x,y+.292,z],[x,y+.341,z],.18,0xc07e58,grit,12);
   y+=.341;b.rod([x,y,z],[x,y+.006,z],.152,soil,grit);
  }
  for(let i=0;i<15;i++){
   const a=i*2.399,h=size*(.41+r()*.65),d=size*(.36+r()*.63);
   const end=[x+Math.cos(a)*d,y+h,z+Math.sin(a)*d];
   const leaf=[0x708453,0x556439,0x81895b,0x465939][i%4];
   b.add(frond,x,y,z,leaf,lime,turn(0,-a,0),[d,h,size*.138]);
   if(i%5===0){
    const c=[0x8d7296,0xd9b968,0xeee3d0,0xb78ea8][v];
    b.add(flower,end[0],end[1],end[2],c);
   }
  }
 }
 function frontage(p,b,f,studio){
  const {s,d,variant:v,eave}=p;
  for(const [l,r] of [[-d+.29,-2.17],[-.59,d-.49]]){
   f.box((l+r)/2,.169,.38,r-l,.016,.63,soil,grit);
   const count=Math.round((r-l)/.57);
   for(let i=0;i<count;i++){
    const u=l+(r-l)*(i+.5)/count;
    const pot=i===(l< -1?count-1:0);
    planting(f,u,.177,pot?.515:.32+.085*Math.sin(i+v),pot?.515:.384+.137*Math.sin(4*i+v),v,pot);
    if(pot)collision(p,b,u,.17,.515,.32,.35,.32);
   }
  }
  // Seeded tufts where the mower cannot reach the bed edging.
  const r=random(710+v);
  for(let i=0;i<65;i++){
   const u=(r()-.5)*(2*d-.79);
   if(Math.abs(u+1.39)<.74)continue;
   const z=.669+r()*.25;
   for(let j=0;j<3;j++){
    const x=u+r()*.082;
    f.add(sprig,x,.16,z+r()*.05,j?0x6e814b:0x959553,lime,turn(.52*r(),0,r()-.5),[.008,.059+r()*.09,.011]);
   }
  }
  // The old overhead line ends 52 cm out from the face. A stand-off and
  // ceramic insulator take the drop, with conduit returning under the gutter.
  const {meter}=p,drop=p.door.x+s*2.95;
  b.rod([meter,.16,.068],[meter,eave-.231,.068],.019,iron);
  b.rod([meter,eave-.231,.068],[drop,eave-.231,.068],.019,iron);
  b.rod([drop,eave-.231,.045],[drop,eave-.231,.52],.027,iron);
  b.rod([drop,eave-.231,.52],[drop,eave+.04,.52],.023,iron);
  b.rod([drop,eave-.04,.52],[drop,eave+.06,.52],.048,putty,glaze);
  if(studio){
   b.box(meter,.856,.117,.278,.87,.162,stone,steel);
   b.box(meter,1.132,.204,.18,.124,.023,iron);
   b.box(meter,1.132,.22,.145,.083,.016,0x839291,glaze);
   b.box(-1.39,.164,3.3,.96,.012,5.6,stone,grit);
  }
 }
 function envelope(p,b,f,g,t,studio){
  const {w,d,eave:e,rise,variant:v}=p,render=[0xe4ddc9,0xebe1cf,0xe2cdb1,0xe9dcc2][v];
  b.box(0,.201,0,2*w,.09,2*d,stone,grit);
  b.box(0,e-.0515,0,2*w,.069,2*d,0xe1d9c9,plaster);
  collision(p,b,0,e-.086,0,2*w,.069,2*d);
  // Stagger oak butt joints. The support slab beneath the boards shows
  // through the narrow seams, including the threshold of the front door.
  const count=Math.round(w*2/.204),width=w*2/count,r=random(811+v);
  b.box(0,.25,0,w*2,.008,d*2,0x624832);
  for(let k=0;k<count;k++){
   let z=-d;
   while(z<d){
    let end=z+(z===-d?.85+r()*2.65:2.18+r()*1.96);
    if(end>d-.44)end=d;
    b.add(quad,-w+width*(k+.5),floor,(z+end)/2,
     [0x996c43,0xb38255,0x946747,0xb58a61][Math.floor(r()*4)],oak,turn(-H,0,H),[end-z-.004,width-.003,1]);
    z=end;
   }
  }
  for(const {side,span,openings,frame} of p.faces){
   b.frame=f.frame=g.frame=frame;
   const solid=(l,r,y,h)=>{
    const x=(l+r)/2;
    const start=b.p.length;
    b.box(x,(h+y)/2,-.07,r-l,h-y,.192,render,renderCoat);
    // Local occlusion at the exposed base coat and under the eaves.
    for(let k=start;k<b.p.length;k+=3){
     const shade=b.p[k+1]<.5?.72:b.p[k+1]>e-.1?.86:1;
     for(let j=0;j<3;j++)b.c[k+j]*=shade;
    }
    collision(p,b,x,y,-.07,r-l,h-y,.192);
    b.box(x,(h+y)/2,-.167,r-l,h-y,.003,0xdac9ad,plaster);
    if(y===.26){
     b.box(x,.385,-.045,r-l,.455,.173,0xb6a690,plinth);
     b.box(x,.322,-.182,r-l,.12,.032,0xb9a789);
     f.box(x,.387,-.185,r-l,.019,.043,0xd3c5ae);
    }
   };
   b.box(0,e-.163,-.189,2*span-.344,.145,.049,0xc1b297);
   f.box(0,e-.149,-.227,2*span-.432,.079,.051,0xd9cdb6);
   let l=-span;
   for(const o of openings){
    const a=o.x-o.w/2-(o.door?.034:0),r=o.x+o.w/2;
    solid(l,a,.26,e);solid(a,r,o.y+o.h,e);
    if(o.door)entry(p,b,f,o,studio);
    else {solid(a,r,.26,o.y);sash(p,b,f,g,o,side);}
    l=r;
   }
   solid(l,span,.26,e);
   if(side===p.front)frontage(p,b,f,studio);
   if(side==='N'||side==='S'){
    const face=new T.BufferGeometry();
    face.setAttribute('position',new T.Float32BufferAttribute([-w,e,0,w,e,0,0,e+rise+.023,0],3));
    face.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
    face.setIndex([0,1,2]);face.computeVertexNormals();b.add(face,0,0,.026,render,renderCoat);
    b.box(0,e+.611,.044,.457,.608,.057,cream);
    b.box(0,e+.611,.079,.382,.538,.027,dark);
    for(let j=0;j<8;j++)b.box(0,e+.371+j*.068,.105,.39,.032,.051,0xd0c5af,lime,turn(.42,0,0));
   }
  }
  b.frame=f.frame=g.frame=new T.Matrix4();
  roof(p,b,f,t);
 }
 function kitchen(p,f){
  const {s,d,w,sink:x,hob,serviceZ:z,variant:v}=p,t=floor+.95,c=cabinets[v];
  const lo=s*1.11-1.355,hi=lo+2.71,fridge=s*2.82;
  f.box(s*1.11,floor+.081,z,2.66,.162,.49,0x565847);
  f.box(s*1.11,floor+.53,z,2.705,.766,.57,0x4e5047);
  collision(p,f,s*1.11,floor,z,2.71,.95,.61);
  // Worktop in four sections, with a genuine recess under the tap.
  for(const [l,r] of [[lo,x-.292],[x+.292,hi]])f.box((l+r)/2,t-.024,z,r-l,.048,.61,cream,grit);
  for(const a of both){
   f.box(x,t-.024,z+a*.239,.584,.048,.132,cream,grit);
   f.box(x,t-.064,z+a*.17,.584,.136,.011,chrome,steel);
   f.box(x+a*.287,t-.064,z,.011,.136,.331,chrome,steel);
  }
  f.box(x,t-.125,z,.576,.012,.351,0x8e9191,steel);
  f.rod([x,t-.119,z],[x,t-.114,z],.038,iron);
  f.rod([x,t,z-.224],[x,t+.223,z-.224],.018,chrome);
  f.add(new T.TorusGeometry(.112,.016,6,14,pi),x,t+.223,z-.112,chrome,steel,turn(0,H,0));
  f.rod([x,t+.223,z],[x,t+.166,z],.017,chrome);
  f.rod([x,t+.063,z-.224],[x+.093,t+.063,z-.224],.012,chrome);
  f.rod([x+.093,t+.063,z-.224],[x+.093,t+.156,z-.224],.007,chrome);
  const front=z+.299;
  for(let j=0;j<4;j++){
   const cx=s*(-.021+j*.451);
   f.box(cx,t-.415,front,.444,.729,.025,c);
   f.box(cx,t-.415,front+.016,.338,.613,.011,0x75816f);
   f.rod([cx+(j%2?-.149:.149),t-.134,front+.022],[cx+(j%2?-.149:.149),t-.134,front+.055],.018,brass);
  }
  f.box(s*2.369,t-.415,front,.18,.729,.024,c);
  f.box(hob,t-.411,front,.633,.73,.026,dark,glaze);
  f.box(hob,t-.141,front+.021,.636,.146,.024,0x877e73,steel);
  f.box(hob,t-.466,front+.018,.526,.366,.015,0x393635,glaze);
  for(const a of both){
   f.rod([hob+a*.188,t-.14,front+.033],[hob+a*.188,t-.14,front+.064],.036,chrome);
   f.box(hob+a*.244,t-.258,front+.052,.027,.028,.096,chrome,steel);
  }
  f.box(hob,t-.258,front+.107,.53,.028,.025,chrome,steel);
  cloth(f,12,6,(u,v)=>{
   const fold=Math.sin(14*u+v*.5);
   return [hob-.192+.21*u,t-.644+.403*v+.009*Math.sin(10*u)*(1-v),
    front+.13+.014*fold+.009*Math.sin(v*pi),.76+.19*fold-(v===0?.20:0)];
  },cream,striped);
  f.box(hob,t+.007,z,.552,.014,.488,0x202424,glaze);
  for(const a of both)for(const b of both)f.add(new T.RingGeometry(.093,.097,16),hob+a*.125,t+.015,z+b*.111,0x8c9092,steel,turn(-H,0,0));
  // Enamel kettle stays on the front ring. Active heat is a separate mesh.
  const k=hob-.125;
  f.rod([k,t+.015,z+.111],[k,t+.153,z+.111],.083,paints[v],glaze,14,.057);
  f.rod([k,t+.153,z+.111],[k,t+.169,z+.111],.055,chrome,steel,12,.04);
  f.add(new T.TorusGeometry(.081,.012,6,12,pi),k,t+.124,z+.111,dark);
  f.rod([k-.052,t+.057,z+.111],[k-.128,t+.164,z+.111],.031,chrome,steel,8,.019);
  f.box(fridge,floor+.899,z-.097,.657,1.798,.63,0xaa987f,glaze);
  collision(p,f,fridge,floor,z-.065,.671,1.8,.701);
  for(const [cy,h] of [[.63,1.224],[1.519,.529]]){
   f.box(fridge,floor+cy,z+.251,.648,h,.069,0xd3c4ab,glaze);
   f.box(fridge-s*.171,floor+(cy<1?1.142:1.346),z+.319,.174,.027,.072,chrome,steel);
  }
  f.box(fridge,floor+1.211,z+.288,.646,.012,.005,iron);
  f.box(fridge+s*.112,floor+1.668,z+.288,.148,.028,.009,0x847762,steel);
  f.box(fridge-s*.118,floor+1.577,z+.29,.111,.143,.005,0xf5db9e,linen,turn(0,0,.11));
  f.rod([fridge-s*.118,floor+1.632,z+.294],[fridge-s*.118,floor+1.632,z+.31],.019,0x9e4b3a,glaze);
  const shelf=s*(w-.778),length=w-2.562;
  f.box(shelf,floor+1.974,-d+.323,length,.041,.288,wood,oak);
  for(const a of both)f.box(shelf+a*.355,floor+1.884,-d+.246,.052,.142,.145,0x875534,oak);
  // One cascade of kitchen ivy, with leaves from the same plant family
  // as the garden pots, a bottle and a crock of cooking spoons.
  const px=shelf-s*.367,py=floor+1.996;
  f.rod([px,py,-d+.388],[px,py+.133,-d+.388],.052,0xae7049,grit,10,.079);
  for(let j=0;j<14;j++){
   const a=2.399*j;
   f.add(frond,px,py+.117,-d+.387,j%2?0x4d6936:0x708550,lime,turn(0,a,0),[.085+.074*Math.sin(j),.067+.047*Math.cos(j),.043]);
  }
  for(const a of both){
   const q=x-s*.364+a*.041;
   f.rod([q,t,z-.128],[q,t+.176,z-.128],.033,a<0?0x6c6d28:0x9d6332,glaze,8,.029);
   f.rod([q,t+.176,z-.128],[q,t+.231,z-.128],.014,0x634530,oak,6);
  }
  for(let j=0;j<4;j++){
   const cx=shelf+s*(j-1)*.189,y=floor+1.995;
   f.rod([cx,y,-d+.332],[cx,y+(j===0?.226:.104),-d+.332],.064,
    [0x567079,0xc79444,0xb9784a,cream][j],glaze,10,j===0?.053:.087);
  }
  f.box(s*.159,t+.214,z-.198,.247,.427,.044,wood,oak);
  f.box(s*.159,t+.461,z-.198,.076,.079,.044,wood,oak);
  f.rod([s*.386,t,z-.164],[s*.386,t+.178,z-.164],.065,0x97744f,glaze);
  for(const a of [-1,0,1])f.rod([s*.386,t+.175,z-.164],[s*.386+a*.065,t+.336,z-.164],.009,wood,oak,6,.021);
  f.box(s*1.08,.265,z+.85,2.29,.006,.698,0xcbb38e,linen);
 }
 function duvet(f,x,y,z,w,h,d,c,seed){
  const n=w>1&&d>1?7:6,g=new T.BoxGeometry(w,h,d,n,3,n),v=g.attributes.position;
  for(let i=0;i<v.count;i++){
   const u=v.getX(i),t=v.getY(i),a=v.getZ(i),r=Math.min(.074,h*.38);
   const b=new T.Vector3(u,t,a).clamp(new T.Vector3(-w/2+r,-h/2+r,-d/2+r),new T.Vector3(w/2-r,h/2-r,d/2-r));
   const q=new T.Vector3(u,t,a).sub(b).setLength(r).add(b);
   v.setXYZ(i,q.x,q.y+.011*Math.sin(u*31+a*5+seed)*Math.cos(a*11)+.009*Math.cos(a*9),q.z);
  }
  g.computeVertexNormals();f.add(g,x,y,z,c,linen);
 }
 function bedroom(p,b,f){
  const {d,s,variant:v}=p,bx=-s*1.55,bz=d-1.59;
  const colour=[0x637673,0x888673,0x9e7364,0x78826c][v];
  f.box(bx,.267,bz,2.34,.01,2.65,0xdac4a2,linen);
  f.box(bx,.483,bz,1.48,.18,2.06,wood,oak);
  for(const a of both)for(const c of both)f.box(bx+.656*a,.334,bz+c*.932,.091,.144,.091,wood,oak);
  f.box(bx,.694,bz+1.029,1.53,.853,.05,wood,oak);
  duvet(f,bx,.694,bz,1.52,.251,2.07,cream,0);
  // Broad horizontal centre and curved drop over both rails and foot.
  // The lower edge stops just above the rug. A narrower throw follows it.
  const spread=(u,v,throwing)=>{
   const q=2*u-1,sign=Math.sign(q),side=Math.max(0,(Math.abs(q)-.667)*3);
   const foot=throwing?0:Math.max(0,(v-.81)/.19);
   const z=throwing?-.275-v*.559:.561-Math.min(.81,v)*1.961;
   const wave=Math.sin(24*z+q*4)+.52*Math.cos(57*z-q*7);
   const ripple=Math.sin(q*36+z*2)*.012+Math.cos(q*17+z*6)*.009;
   const dx=.755*Math.min(1,Math.abs(q)/.667)+.072*Math.sin(side*H);
   const edge=Math.max(side,foot),hem=u===0||u===1||v===0||v===1;
   const drop=.405*edge**1.22;
   return [bx+sign*(dx+side*wave*.031+(throwing?.023*side:0)),
    .892-drop+.013*wave+ripple+(throwing?.036:0),
    bz+z-.088*Math.sin(foot*H)+foot*ripple*2+.006*Math.sin(10*q),
    (.91+.06*wave+.05*Math.sin(37*q))*(hem?.71:1)*(1-.17*edge)];
  };
  cloth(f,24,18,(u,v)=>spread(u,v,false),0xe5dac7,linen);
  cloth(f,24,8,(u,v)=>spread(u,v,true),colour,striped);
  for(const a of both){
   duvet(f,bx+a*.372,.944,bz+.771,.715,.247,.475,cream,3+a);
   for(let i=0;i<11;i++){
    const [x,y,z]=spread(a<0?0:1,i/10,true);
    f.rod([x,y,z],[x+a*.009,y-.063-.012*Math.cos(i),z],.005,colour,linen,3);
   }
  }
  collision(p,b,bx,floor,bz,1.58,.721,2.12);
  const night=bx+s*1.102,nz=bz+.731;
  f.box(night,.631,nz,.511,.444,.434,wood,oak);
  for(const a of both)for(const j of both)f.box(night+a*.209,.34,nz+j*.181,.046,.156,.047,0x805339,oak);
  f.box(night,.835,nz,.549,.034,.451,0x996a43,oak);
  f.box(night,.714,nz-.226,.459,.21,.029,0xa1754e,oak);
  f.box(night,.718,nz-.264,.078,.027,.054,brass,steel);
  collision(p,b,night,floor,nz,.511,.59,.434);
  f.rod([night,.852,nz],[night,1.055,nz],.088,0xc2905f,glaze,12,.04);
  f.rod([night,1.054,nz],[night,1.234,nz],.144,0xf2c990,linen,12,.093);
  for(const j of [0,1]){
   const ex=s*(.078+.081*j);
   f.box(ex,1.57+.60*j,d-.203,.81,.51,.048,0x794925,oak);
   f.box(ex,1.57+.60*j,d-.232,.752,.46,.019,putty);
   f.add(quad,ex,1.57+.60*j,d-.244,0xe8dcca,print,turn(0,pi,0),[.653,.367,1]);
  }
  f.box(night+s*.124,.873,nz-.093,.149,.042,.211,0x7d4433,linen,turn(0,.12,0));
  f.box(night+s*.124,.875,nz-.098,.142,.027,.208,putty,linen,turn(0,.12,0));
  // Wardrobe stands on the blind part of the partition, clear of the sash.
  const wx=-s*.22,wz=1.312;
  f.box(wx,1.281,wz,1.036,2.038,.579,0x8c6447,oak);
  for(const a of both){
   f.box(wx+a*.246,1.287,wz+.306,.481,1.92,.039,wood,oak);
   f.box(wx+a*.046,1.248,wz+.344,.021,.128,.044,brass,steel);
  }
  collision(p,b,wx,floor,wz,1.036,2.038,.66);
 }
 function rooms(p,b,f){
  const {s,w,d,eave}=p,h=eave-.086;
  const wall=(x,z,width,depth,base=floor)=>{
   b.box(x,(h+base)/2,z,width,h-base,depth,0xd9c9ae,plaster);
   collision(p,b,x,base,z,width,h-base,depth);
   if(base===floor)f.box(x,.315,z,width+.02,.106,depth+.02,cream);
  };
  const across=(l,r,z,base)=>wall(s*(l+r)/2,z,r-l,.122,base);
  // The east door opens at +1.39, directly into the former straight wall.
  // Recess only that end, retaining the full 1.14 m bedroom opening.
  const end=s>0?-w+.17:-.84;
  across(end,1.12,.91);across(1.12,2.26,.91,2.44);across(2.26,w-.17,.91);
  if(s<0){
   across(-w+.17,end,2.31);wall(-s*.84,1.61,.122,1.522);
  }
  for(const q of [1.12,2.26])f.box(s*q,1.35,.91,.056,2.18,.183,cream);
  f.box(s*1.69,2.46,.91,1.236,.092,.183,cream);
  // Return the WC screen to the pier between the north windows. Its other
  // end meets the side wall past the entire window, on both handed plans.
  const wz=s>0?-2.829:-2.108;
  wall(-s*(w-.17+1.68)/2,wz,w-.17-1.68,.094);
  wall(-s*.85,-d+.348,.092,.36);
  wall(-s*1.265,-d+.528,.922,.094);
  wall(-s*1.68,-d+.659,.094,.262);
  wall(-s*1.68,(wz-d+1.85)/2,.094,wz+d-1.85);
  wall(-s*1.68,-d+1.32,.094,1.06,2.429);
  for(const a of both){
   f.box(-s*1.68,1.34,-d+1.32+.531*a,.169,2.155,.072,0xb19975,oak);
   f.box(s*1.69+.574*a,1.353,.795,.082,2.18,.04,0xaa8d6a,oak);
  }
  f.box(-s*1.68,2.45,-d+1.32,.168,.081,1.154,0xb19975,oak);
  f.box(s*1.69,2.46,.795,1.245,.087,.04,0xaa8d6a,oak);
  f.box(s*.086,1.93,.821,.935,.654,.051,0x936844,oak);
  f.box(s*.086,1.93,.79,.85,.568,.015,cream);
  f.add(quad,s*.086,1.93,.779,0xffffff,print,turn(0,pi,0),[.747,.457,1]);
  f.box(s*(w-1.604),.267,-1.68,2.32,.01,2.85,0xe8d6bd,carpet);
  // Framed harbour study on the window pier, opposite the kitchen.
  const pier=s*(w-.196);
  f.box(pier,1.81,-.55,.052,.664,1.065,0x7a4e32,oak);
  f.box(pier-s*.029,1.81,-.55,.011,.606,1.013,putty);
  f.add(quad,pier-s*.039,1.81,-.55,0xe4d8c5,print,turn(0,-s*H,0),[.899,.484,1]);
  const frameX=-s*1.616;
  f.box(frameX,1.754,-d+2.487,.035,.502,.672,0x73452e,oak);
  f.add(quad,frameX+s*.021,1.754,-d+2.487,0xeadcc7,print,turn(0,s*H,0),[.603,.43,1]);
  // A narrow breakfast ledge and stool tuck against the WC wall, outside the door sweep.
  const dx=-s*2.345,dz=wz+.316;
  f.box(dx,1.014,dz,1.088,.054,.532,wood,oak);
  for(const a of both)for(const q of both)f.box(dx+.464*a,.625,dz+q*.199,.051,.726,.051,wood,oak);
  collision(p,b,dx,floor,dz,1.088,.779,.532);
  f.rod([dx,.697,dz+.304],[dx,.741,dz+.304],.194,wood,oak,12);
  for(const a of both)for(const q of both)f.box(dx+.111*a,.48,dz+.304+q*.111,.039,.435,.039,wood,oak);
  collision(p,b,dx,floor,dz+.389,.382,.48,.215);
  f.rod([dx+.228,1.041,dz],[dx+.228,1.134,dz],.063,0x698879,glaze,12,.137);
  for(const q of [-1,0,1])f.add(new T.SphereGeometry(.043,7,5),dx+.223+.069*q,1.142,dz+.016*q,0xe2ac41);
  kitchen(p,f);bedroom(p,b,f);
 }
 function assemble(p,studio=false){
  const b=new Batch(),f=new Batch(),g=new Batch(),t=new Batch();
  envelope(p,b,f,g,t,studio);rooms(p,b,f);
  if(studio){
   const {s,d,eave}=p;
   for(const z of [-2.2,3.1]){
    f.rod([0,eave-.411,z],[0,eave-.085,z],.009,iron);
    f.rod([0,eave-.456,z],[0,eave-.348,z],.162,iron,glaze,18,.076);
    f.add(new T.SphereGeometry(.053,10,6),0,eave-.46,z,cream,glaze);
   }
   f.box(-s*2.71,.85,-d+.828,.44,.42,.17,cream,glaze);
   f.rod([-s*2.71,floor,-d+1.08],[-s*2.71,.695,-d+1.08],.129,cream,glaze,12,.214);
   f.box(s*2.5,1.017,d-.42,1.15,1.51,.4,wood,oak);
   for(let i=0;i<4;i++)f.box(s*2.5,.553+i*.343,d-.629,1.066,.279,.019,0x684e39,oak);
  }
  return {shell:b.geometry(),fittings:f.geometry(true),glass:g.geometry(),pantiles:t.geometry()};
 }
 function exhibit({variant=3,front='W'}={}){
  const root=new T.Group(),p=plan(variant,front),m=finishes(),geo=assemble(p,true);
  root.name='Ferry Street cottage';root.userData.plan=p;
  function mesh(name,geometry,material){
   const node=new T.Mesh(geometry,material);node.name=name;node.receiveShadow=true;
   node.castShadow=name!=='Glass'&&name!=='Court';root.add(node);
  }
  mesh('Shell and joinery',geo.shell,m.finish);mesh('Fittings and planting',geo.fittings,m.finish);
  mesh('Glass',geo.glass,m.glass);mesh('Clay courses',geo.pantiles,m.tile);
  const lawn=new T.PlaneGeometry(40,40,72,72),a=lawn.attributes.position,r=random(974),c=[];
  for(let i=0;i<a.count;i++){
   const dx=Math.max(0,Math.abs(a.getX(i))-p.w),dz=Math.max(0,Math.abs(a.getY(i))-p.d);
   const contact=1-.58*Math.exp(-Math.hypot(dx,dz)*3.2);
   const shade=(.61+.25*r()+.12*Math.sin(a.getX(i)*1.73+a.getY(i)*.91))*contact;
   c.push(.175*shade,.234*shade,.087*shade);
  }
  lawn.setAttribute('color',new T.Float32BufferAttribute(c,3));lawn.rotateX(-H).translate(0,.161,0);
  const n=256,grass=new Uint8Array(n*n*4);
  for(let j=0;j<n*n;j++){
   const shade=142+Math.floor(113*r());
   grass.set([shade,shade,shade,255],j*4);
  }
  for(let j=0;j<17000;j++){
   const x=r()*n,y=r()*n,ax=r()*8-4,ay=r()*8-4,light=126+Math.floor(117*r());
   for(let k=0;k<5;k++){
    const u=Math.round(x+ax*k/4)&255,v=Math.round(y+ay*k/4)&255;
    grass.set([light,light,light,255],(v*n+u)*4);
   }
  }
  const blades=texture(grass,n,n,true);blades.repeat.set(27,27);
  mesh('Court',lawn,new T.MeshStandardMaterial({vertexColors:true,map:blades,bumpMap:blades,bumpScale:.001,roughness:.96}));
  if(globalThis.RoomFurniture)for(const [id,x] of p.furniture){
   const node=RoomFurniture.build(id,{variant:variant%3});
   node.position.set(x,floor,-1.68);node.rotation.y=-p.s*H;root.add(node);
  }
  return root;
 }
 const hobs=new Set();
 let ring,element,water;
 function connectKitchen(p,cx,cz){
  const x=cx+p.sink,z=cz+p.serviceZ,y=floor,hot=cx+p.hob;
  water??=new T.CylinderGeometry(.01,.014,.279,8);
  const stream=new T.Mesh(water,CITY_WORKS.m.channel);
  stream.position.set(x,y+.977,z);stream.visible=false;scene.add(stream);
  const tap={x,y,z,time:0,stream};CITY_WORKS.fixtures.push(tap);
  worksPanel(x,y,z+.68,()=>'RUN BASIN TAP',()=>{
   if(pressureAtFixture(tap)<.12)return toast('No water pressure',1200);
   tap.time=3.5;toast('Basin tap open',1100);
  },.59);
  ring??=new T.RingGeometry(.082,.096,24).rotateX(-H);
  element??=new T.MeshBasicMaterial({color:0xff5124});
  const heat=new T.Mesh(ring,element);heat.position.set(hot-.125,y+.966,z+.111);heat.visible=false;scene.add(heat);
  const hob={x:hot,z,heat,seconds:0};
  worksPanel(hot,y,z+.68,()=>hob.seconds?'TURN HOB OFF':'HEAT KETTLE',()=>{
   if(!cityPowerAt(hot,z))return toast('Hob has no power',1100);
   if(hob.seconds){stop(hob);return;}
   hob.seconds=30;heat.visible=true;hobs.add(hob);
  },.59);
 }
 function stop(hob){hob.seconds=0;hob.heat.visible=false;hobs.delete(hob);}
 function updateHobs(dt){
  for(const hob of hobs)if(!cityPowerAt(hob.x,hob.z)||(hob.seconds-=dt)<=0)stop(hob);
 }
 return {plan,assemble,finishes,exhibit,connectKitchen,updateHobs};
})();
