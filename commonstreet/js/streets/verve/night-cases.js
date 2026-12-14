/* Night Shift, review street. +Z towards the entry. Open service backs,
 * anchored cabinets, captive pans. All mass/friction values are estimates. */
globalThis.NightCases=(()=>{
 const T=THREE,tau=2*Math.PI,white=0xffffff,bronze=0x967040,brass=0xe5b573,
  steel=0xc9c4b7,ink=0x292325,walnut=0x965537;
 const centers=[.17,2.45],levels=[.816,1.084,1.352],front=[-3.365,-3.396,-3.494];
 const varieties=[
  ['Raised','Ring','3.50',0xe99237],['Glazed','Raised','3.75',0xffdaae],
  ['Chocolate','Vermicelli','3.75',0x54271c],['Berry','Raised','3.75',0xf39198],
  ['Cinnamon','Raised','3.75',0xbc6b33]
 ];
 const blank=[495,496,10,10],stone=[5,5,500,153];
 const {batch,grid,random,cube,plane}=ShopGeometry.create({blank,stone,width:512,height:512});
 const data=new WeakMap();
 function atlas(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext?.('2d');if(!g)return null;
  const rand=random(783);
  g.fillStyle='#fff';g.fillRect(0,0,512,512);
  // Quarter-sawn face veneer. Keep the figure continuous behind both grilles.
  for(let i=0;i<510;i++){
   const x=rand()*512;
   g.strokeStyle=i%8?'#471b0c14':'#5c27061f';g.lineWidth=rand()*1.9+.25;
   g.beginPath();
   for(let j=0;j<17;j++)g.lineTo(x+Math.sin(.09*x+.23*j)*4+Math.sin(.12*j+.3)*Math.cos(.024*x)*5+rand(),10*j);
   g.stroke();
  }
  for(const [f,[a,b,price]] of varieties.entries()){
   const x=102*f;
   g.fillStyle='#ffecc7';g.fillRect(x,164,102,74);g.fillStyle='#462221';
   g.font='italic 21px Georgia,serif';g.textAlign='center';
   g.fillText(a,x+51,185,94);g.fillText(b,x+51,206,94);g.fillText(price,x+51,229,94);
   // Chocolate threads, crushed fruit and sugar crystals follow the crown UVs.
   for(let j=0;j<850;j++){
    const u=x+rand()*100,v=248+rand()*248;
    g.strokeStyle=f===2?'#ffa654':f===3?'#670f2d':f===4?'#531a0060':'#76310833';
    g.lineWidth=f===3?2.4:1;g.beginPath();g.moveTo(u,v);
    g.lineTo(u+rand()*3-1.5,v+(f===2?rand()*11-5:rand()*3));g.stroke();
   }
  }
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  map.name='Walnut, handwritten price cards and toppings';return map;
 }
 // Trace the low-frequency reflection to NightFront's six panes and
 // transom. Use the actual viewing direction and the bent normal. There is
 // no second scene pass. Existing room light controls highlight brightness.
 function reflection(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    varying vec3 casePosition, caseRay;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    casePosition=position;
    caseRay=position-(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 casePosition, caseRay;`).replace('#include <tonemapping_fragment>',`
    vec3 ray=normalize(caseRay);
    vec3 bend=normalize(vec3(0.,max(casePosition.y-1.07,0.),max(casePosition.z+3.86,0.)) + vec3(0.,.00001,0.));
    float side=abs(abs(casePosition.x-(casePosition.x<1.31 ? .17 : 2.45))-1.055);
    if(side<.002) bend=vec3(1.,0.,0.);
    vec3 reflected=reflect(ray,bend);
    vec2 pane=casePosition.xy-casePosition.z*reflected.xy/max(.04,reflected.z);
    float x=abs(pane.x);
    float frame=min(abs(pane.y-2.824),min(abs(x-.732),min(abs(x-1.864),abs(x-2.996))));
    float inside=smoothstep(.02,.22,reflected.z)*(1.-smoothstep(4.09,4.15,x))
      *smoothstep(.49,.54,pane.y)*(1.-smoothstep(3.21,3.28,pane.y));
    float paneLight=inside*(.14+.48*smoothstep(.018,.065,frame)+.38*smoothstep(2.81,2.93,pane.y));
    float lipDistance=side<.002 ? .562-length(max(vec2(casePosition.y-1.07,casePosition.z+3.86),vec2(0.))) : side;
    float glassLip=1.-smoothstep(.004,.016,lipDistance);
    float grazing=1.-abs(dot(ray,bend));
    float shine=.085*paneLight+.19*glassLip+.29*grazing*grazing*grazing;
    gl_FragColor.rgb*=1.+vec3(.42,.60,.78)*paneLight+.60*glassLip;
    gl_FragColor.a=min(.53,gl_FragColor.a+shine);
    #include <tonemapping_fragment>`);
 }
 // Evaluate the glaze line along the dough's circumference, not the edges
 // of its triangles. The instance orientation seeds lobes, narrow runs and
 // crumb colour. A separate portion of the same draw shades the pan below.
 function glaze(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    attribute vec2 pastry;
    varying vec4 crust;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    crust=vec4(pastry.x,position.y,pastry.y,0.);
    if(pastry.y< -1.5)crust.xy=position.xz;
    #ifdef USE_INSTANCING
      crust.w=instanceMatrix[0].x*4.7+instanceMatrix[0].z*3.8;
    #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec4 crust;`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    float roll=0.;
    if(crust.z< -1.5){
      float r=length(crust.xy);
      float shade=1.-.60*smoothstep(.010,.038,r)*(1.-smoothstep(.049,.073,r));
      diffuseColor.rgb=vec3(.50289,.47353,.39676)*shade;
      roughnessFactor=.35;
      metalnessFactor=.48;
    }else if(crust.z>=0.){
      float a=crust.x, h=crust.y, seed=crust.w;
      float sugar=step(3.5,crust.z);
      float fold=sin(3.*a+seed);
      float run=max(0.,cos(8.*a+1.08*fold+seed));
      float depth=.003*fold+.002*sin(5.*a-seed)
        +(.016+.006*cos(2.*a-seed))*run*run*run*run*(1.-sugar);
      float line=h-.043+depth;
      float coat=smoothstep(-.0006,.0006,line);
      roll=smoothstep(-.0007,.0012,line)*(1.-smoothstep(.0012,.004,line))*(1.-sugar);
      vec3 baked=mix(vec3(.26,.068,.012),vec3(.89,.42,.093),smoothstep(.001,.022,h));
      baked*=.89+.07*fold+.06*cos(seed)+.10*sin(163.*h-1.7);
      if(abs(crust.z-2.)<.1){
        float threads=1.-clamp(diffuseColor.g/max(vColor.g,.0001),0.,1.);
        diffuseColor.rgb+=vec3(.59,.29,.10)*threads;
      }
      diffuseColor.rgb=mix(baked,diffuseColor.rgb*(.90+.09*cos(seed)+.06*fold),coat);
      roughnessFactor=mix(.57,mix(.19,.63,sugar),coat);
    }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal-.54*roll*viewMatrix[1].xyz);`);
 }
 function finishes(room,led){
  const map=atlas(),m={};
  function paint(key,name,roughness,metalness,props={}){
   const base=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...props});
   base.name=name;
   // Local strip contribution only inside the chilled volume. No extra
   // scene lights or shadow pass. Keep the room's directional field intact.
   if(key==='glass')base.onBeforeCompile=reflection;
   if(key==='food'||key==='pan')base.onBeforeCompile=shader=>{
    if(key==='food')glaze(shader);
    shader.uniforms.caseStrip=led;
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float caseStrip;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance += caseStrip * diffuseColor.rgb * vec3(.34,.22,.105)
       * (.24+.76*max(inverseTransformDirection(normal,viewMatrix).y,0.));`);
   };
   if(key==='food'||key==='pan'||key==='glass')base.customProgramCacheKey=()=>'night-case-'+key;
   m[key]=room?roomLightMaterial(base,room):base;
  }
  paint('wood','Bookmatched walnut and cards',.51,0,{map});
  paint('metal','Brass channels and trim',.26,.68);
  paint('pan','Brushed sheet and pan lips',.35,.48);
  paint('light','Warm shelf strips',.44,0,{emissive:0xffcb83});
  paint('glass','Bent display glass',.09,.14,{transparent:true,opacity:.068,depthWrite:false,side:T.DoubleSide});
  paint('food','Fried dough and glaze',.26,0,{map});
  return m;
 }

 // Continuous upright, quarter round and flat return. Distances are from
 // the front stile. Inner and outer rail edges follow concentric arcs.
 function profile(n,r){
  const path=[[.775,-3.86+r]];
  for(let j=0;j<=n;j++){
   const t=j*tau/(4*n);path.push([1.07+r*Math.sin(t),-3.86+r*Math.cos(t)]);
  }
  path.push([1.07+r,-4.14]);return path;
 }
 function cabinet(b,x,near){
  const {box,metal,add}=b,n=near?16:5;
  const sheet=(mat,color,dx,y,z,w,h,d)=>add(cube,mat,color,x+dx,y,z,w,h,d);
  const trim=(dx,y,z,w,h,d,c=brass)=>metal(c,x+dx,y,z,w,h,d);
  const glass=profile(n,.562);
  // Gasketed plinth, recessed return air slots and brass kick edge.
  trim(0,.207,-3.72,2.054,.066,.80,ink);
  box(walnut,x,.504,-3.72,2.15,.528,.86);
  trim(0,.7715,-3.72,2.15,.007,.88);
  for(const s of [-1,1]){
   trim(.505*s,.457,-3.287,.898,.202,.008,ink);
   if(near){
    for(let i=0;i<5;i++)trim(.505*s,.391+i*.033,-3.282,.898,.011,.004,0xaa714d);
    trim(s*1.063,.504,-3.285,.024,.528,.010,bronze);
    trim(.48*s,.5,-4.154,.76,.34,.008,0x68574b);
    for(let i=0;i<7;i++)trim(.48*s,.409+i*.025,-4.159,.69,.012,.002,ink);
   }
   trim(1.044*s,1.191,-4.128,.046,.832,.045,bronze);
   const edge=near?[[0,.542],[.031,.542],[.031,.58],[0,.58],[0,.542]]:[[0,.54],[0,.58]];
   const rails=edge.map(([,r])=>profile(n,r));
   const rail=grid(edge.length-1,n+2,(_u,_v,i,j)=>{
    const reverse=near?s<0:s>0,k=reverse?edge.length-1-i:i;
    return [s*(1.075-edge[k][0]),...rails[k][j]];
   });
   add(rail,'metal',brass,x,0,0);
   if(near){
    // The end fan spans the contour to the back bottom pin.
    const cap=new T.BufferGeometry(),points=[0,.775,-4.14],indices=[];
    for(const [y,z] of glass)points.push(0,y,z);
    for(let i=1;i<glass.length;i++)indices.push(0,i,i+1);
    cap.setAttribute('position',new T.Float32BufferAttribute(points,3));
    cap.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length*2/3),2));
    cap.setIndex(indices);cap.computeVertexNormals();
    add(cap,'glass',0xbbe1dd,x+s*1.055,0,0);
   }
  }
  add(grid(1,n+2,(u,_v,_i,j)=>[(u-.5)*2.10,...glass[j]]),'glass',0xd4eded,x,0,0);
  trim(0,1.617,-4.121,2.042,.03,.04);
  for(let i=0;i<3;i++){
   const y=levels[i],z=front[i],rear=-4.104,d=z-rear;
   sheet('pan',steel,0,y-.029,(z+rear)/2,2.07,.024,d+.024);
   if(near){
    if(i)for(const s of [-1,1]){
     const sx=s*1.019;
     trim(sx,y-.054,(z+rear)/2,.043,.026,d+.027,bronze);
     trim(sx,y-.124,rear+.004,.043,.114,.023,brass);
     // Compression strut from the clamped rear foot into the rail.
     const run=d*.59,rise=.097;
     metal(brass,x+sx,y-.067-rise/2,rear+.009+run/2,.025,.018,Math.hypot(run,rise),[-Math.atan2(rise,run),0,0]);
     trim(sx,y-.054,z+.011,.046,.028,.011,brass);
    }
    trim(0,y-.026,z+.016,2.07,.019,.008);
   }
   const h=i===2?1.632:levels[i+1]-.041,lightZ=i===2?-3.877:front[i+1]-.045;
   sheet('light',0xffe5ba,0,h-.007,lightZ,2.018,.014,.029);
   if(i===2)trim(0,h+.007,lightZ,2.09,.014,.041);
  }
 }

 function pan(b,p,near,rand){
  const {x,z0,z1,y,flavor}=p,z=.5*(z0+z1),d=z1-z0;
  b.add(cube,'pan',0xbcb7a9,x,y-.0085,z,.992,.017,d+.012);
  if(!near)return;
  for(const s of [-1,1]){
   b.add(cube,'pan',steel,x+.493*s,y+.009,z,.006,.018,d);
   b.add(cube,'pan',steel,x,y+.009,s===1?z1+.003:z0-.003,.992,.018,.006);
  }
  b.metal(bronze,x,y+.008,z1+.026,.016,.06,.016);
  b.add(plane,'wood',white,x,y+.05,z1+.037,.128,.088,1,[flavor*102+1,165,100,72],[-.22,0,0]);
  for(let i=0;i<14;i++){
   const r=.002+rand()*.005;
   b.add(plane,'wood',i%3?0x9b5725:0xd89447,x+.95*(rand()-.5),y+.0006,z+(d-.02)*(rand()-.5),r,r*.7,1,blank,[-tau/4,rand()*tau,0]);
  }
 }
 // A smooth, closed baked cross section. The two extra bands in the
 // close profile round the heel and shoulder under the poured icing.
 function ring(f,near,close=false){
  const n=close?26:near?17:6,rand=random(1393+f),icing=varieties[f][3];
  const pos=[],uv=[],normal=[],color=[],index=[],pastry=[];
  const section=near?[
   [.021,.004,-2.32],[.048,0,-1.57],[.069,.007,-.88],
   ...(close?[[.075,.015,-.48]]:[]),[.077,.029,-.02],
   ...(close?[[.076,.043,.28]]:[]),[.068,.057,.87],
   [.046,.065,1.56],[.025,.057,2.26],[.015,.033,3.08],[.021,.004,3.963185]
  ]:[[.077,0,0],[.054,.065,1.35],[.015,.02,2.65]];
  const tint=new T.Color(icing).convertSRGBToLinear();
  for(const [j,[radius,h,rise]] of section.entries())for(let i=0;i<=n;i++){
   const t=tau*i/n,a=Math.sin(t),b=Math.cos(t),k=pos.length/3;
   const wave=.0022*Math.sin(t*3+f)+.0012*Math.cos(t*5-f)+.001*Math.sin(2*t);
   const r=radius+wave*.61;
   pos.push(a*r,h+(h>.01?wave:0),b*r);
   normal.push(a*Math.cos(rise),Math.sin(rise),b*Math.cos(rise));
   pastry.push(t,f);
   color.push(tint.r,tint.g,tint.b);
   uv.push((102*f+4+94*j/(section.length-1))/512,(20+240*i/n)/512);
   if(i&&j)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
  }
  // Raised batons follow the actual crown vertices, including uneven rise.
  if(near&&(f===2||f===3))for(let i=0;i<(close?19:8);i++){
   const at=3*((section.length-4)*(n+1)+Math.floor(n*i/(close?19:8)));
   const c=new T.Color(f===2?(i%3?0xc88854:0x7a381e):0x932837).convertSRGBToLinear(),k=pos.length/3;
   const a=tau*rand(),length=f===2?.005:.003,width=f===2?.0014:.0028;
   for(const [u,v,h] of [[-length,-width,-.002],[length,0,-.002],[-length,width,-.002],[0,0,.003]]){
    const dx=u*Math.cos(a)-v*Math.sin(a),dz=u*Math.sin(a)+v*Math.cos(a);
    pos.push(pos[at]+dx,pos[at+1]+h,pos[at+2]+dz);
    color.push(c.r,c.g,c.b);uv.push(.97,.02);pastry.push(0,-1);
    normal.push(...new T.Vector3(dx,.003,dz).normalize().toArray());
   }
   index.push(k,k+3,k+1,k+1,k+3,k+2,k+2,k+3,k);
  }
  // The pan finish continues up to the contact patch. No detached dark
  // foot. Its edge fades before the shortest radius of the octagon.
  if(near){
   const start=pos.length/3;
   for(let i=0;i<8;i++){
    const t=tau*i/8;pos.push(.08*Math.sin(t),.00032,.08*Math.cos(t));
    color.push(1,1,1);normal.push(0,1,0);uv.push(.97,.02);pastry.push(0,-2);
    if(i>1)index.push(start,start+i-1,start+i);
   }
  }
  const g=new T.BufferGeometry();g.setIndex(index);
  for(const [key,a] of Object.entries({position:pos,normal,uv,color,pastry}))
   g.setAttribute(key,new T.Float32BufferAttribute(a,key==='uv'||key==='pastry'?2:3));
  return g;
 }
 function stockMeshes(node,items,m,near){
  return varieties.map(([a,b],f)=>{
   const pieces=items.filter(item=>item.flavor===f);
   const mesh=new T.InstancedMesh(ring(f,near),m.food,pieces.length);
   mesh.name=a+' '+b;mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);node.add(mesh);return mesh;
  });
 }
 const matrix=new T.Matrix4(),scale=new T.Vector3();
 function sync(state){
  const meshes=state.near.visible?state.high:state.low;
  for(const mesh of meshes)mesh.count=0;
  for(const q of state.items){
   const mesh=meshes[q.flavor];
   matrix.makeRotationY(q.angle);matrix.scale(scale.set(q.size,q.height,q.size*(.953+.047*Math.sin(q.angle*3))));
   matrix.setPosition(q.x,q.y,q.z);mesh.setMatrixAt(mesh.count++,matrix);
  }
  for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true;
 }
 function build(room){
  const group=new T.Group(),led={value:1},m=finishes(room,led);
  group.name='Night Shift • chilled service cases';
  group.userData.solids=centers.map(x=>[x-1.075,x+1.075,3.28,4.16,.174,1.65]);
  const cases=centers.map((x,i)=>({id:'night-case-'+i,x,kg:180,support:'shop slab',fixed:true}));
  const trays=[],items=[],rand=random(295);
  for(const [i,housing] of cases.entries())for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const id=housing.id+'-pan-'+j+'-'+k,x=housing.x+(k?1:-1)*.501;
   const flavor=[[0,4,3,4,1,2],[1,0,3,2,0,4]][i][2*j+k];
   const p={id,x,y:levels[j],z0:-4.104,z1:front[j],half:.49,kg:.85,flavor,support:housing.id,pieces:[]};
   trays.push(p);
   for(let row=0;row<2;row++)for(let col=0;col<5;col++){
    // Leave some sold positions, especially on the lower shelf.
    if((!row&&col===(i+j+k*2)%5)||(!j&&k&&col>=3&&row))continue;
    const size=.95+.06*rand(),height=.95+rand()*.15;
    const q={id:id+'-'+row+'-'+col,support:id,flavor,kg:.092*size*size*height,r:.08*size,
     x:x+.186*(col-2)+.014*(rand()-.5),y:p.y,z:p.z1-.113-row*.208-.016*rand(),
     vx:0,vz:0,angle:tau*rand(),size,height};
    p.pieces.push(q);items.push(q);
   }
  }
  group.userData.cases=cases;group.userData.trays=trays;
  function assemble(near){
   const b=batch(group,m,near?'Counter inspection':'Through front glass',near?9:55);
   for(const x of centers)cabinet(b,x,near);
   for(const p of trays)pan(b,p,near,rand);
   const node=b.finish(),meshes=stockMeshes(node,items,m,near);return {node,meshes};
  }
  const high=assemble(true),low=assemble(false);low.node.visible=false;
  // Cache both profiles with the inventory. Crossing a threshold only swaps
  // five shared geometry handles, with no new matrices or draw submissions.
  const standard=high.meshes.map(mesh=>mesh.geometry),detail=varieties.map((_,i)=>ring(i,true,true));
  const state={items,trays,cases,led,m,standard,detail,near:high.node,far:low.node,high:high.meshes,low:low.meshes,moving:false,lag:0};
  data.set(group,state);sync(state);return group;
 }
 function lod(group,near,range=Infinity){
  const s=data.get(group),close=near&&range<(s.close?3.05:2.70);
  if(!!s.close!==close){
   s.close=close;
   for(const [i,mesh] of s.high.entries())mesh.geometry=(close?s.detail:s.standard)[i];
  }
  if(s.near.visible===near)return;
  s.near.visible=near;s.far.visible=!near;sync(s);
 }
 function setPower(group,on){
  const s=data.get(group);s.led.value=s.m.light.emissiveIntensity=on?1:0;
 }
 function stock(group){return data.get(group).items.length;}
 function next(group){
  const items=data.get(group).items,q=items[items.length-1];if(!q)return null;
  const [a,b,price]=varieties[q.flavor];
  return {id:q.id,flavor:a+' '+b,price:Number(price)};
 }
 function take(group){
  const s=data.get(group),q=s.items.pop();if(!q)return null;
  const pan=s.trays.find(p=>p.id===q.support);
  pan.pieces.splice(pan.pieces.indexOf(q),1);sync(s);return q.id;
 }

 // The floor takes the bulk impulse. A short lateral kick through the
 // anchored frame makes loose contents slip opposite the pan acceleration.
 function impact(group,x,ix,iz){
  const s=data.get(group),c=s.cases.find(a=>Math.abs(x-a.x)<=1.075);
  if(!c||!Number.isFinite(Math.hypot(ix,iz))||Math.hypot(ix,iz)<12)return false;
  const trays=s.trays.filter(p=>p.support===c.id);
  let kg=c.kg;
  for(const p of trays){kg+=p.kg;for(const q of p.pieces)kg+=q.kg;}
  let touched=false;
  for(const p of trays)for(const q of p.pieces){
   const transfer=(.6-.1*Math.abs(q.x-x))/kg;
   q.vx-=ix*transfer;q.vz-=iz*transfer;
   const limit=Math.min(1,.70/Math.hypot(q.vx,q.vz));
   q.vx*=limit;q.vz*=limit;touched=true;
  }
  if(touched)s.moving=true;
  return touched;
 }
 function rim(p,a){
  const x=Math.max(p.x-p.half+a.r,Math.min(p.x+p.half-a.r,a.x));
  const z=Math.max(p.z0+a.r,Math.min(p.z1-a.r,a.z));
  if(x!==a.x){a.vx=Math.sign(x-a.x)*Math.abs(a.vx)*.12;a.x=x;}
  if(z!==a.z){a.vz=Math.sign(z-a.z)*Math.abs(a.vz)*.12;a.z=z;}
 }
 function resolve(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,r=a.r+b.r,d2=dx*dx+dz*dz;
  if(d2>=r*r)return false;
  const d=Math.sqrt(d2),nx=d?dx/d:1,nz=d?dz/d:0;
  const wa=b.kg/(a.kg+b.kg),wb=1-wa,depth=r-d;
  a.x-=nx*wa*depth;a.z-=nz*wa*depth;b.x+=nx*wb*depth;b.z+=nz*wb*depth;
  const impulse=-1.08*Math.min(0,(b.vx-a.vx)*nx+(b.vz-a.vz)*nz);
  a.vx-=nx*wa*impulse;a.vz-=nz*wa*impulse;b.vx+=nx*wb*impulse;b.vz+=nz*wb*impulse;
  return depth>1e-5;
 }
 const h=1/120;
 function step(group,dt){
  const s=data.get(group);
  if(!s.moving||!Number.isFinite(dt)||dt<=0)return false;
  s.lag+=Math.min(dt,.5);
  while(s.lag>=h&&s.moving){
   s.lag-=h;s.moving=false;
   for(const p of s.trays){
    const a=p.pieces;
    for(const q of a){
     const speed=Math.hypot(q.vx,q.vz);if(!speed)continue;
     const drag=Math.max(0,1-.22*9.81*h/speed);
     q.vx*=drag;q.vz*=drag;q.x+=q.vx*h;q.z+=q.vz*h;
     if(drag)s.moving=true;
    }
    for(let pass=0;pass<5;pass++){
     let overlap=false;
     for(let i=0;i<a.length;i++){
      rim(p,a[i]);
      for(let j=0;j<i;j++)if(resolve(a[j],a[i]))overlap=true;
     }
     for(const q of a)rim(p,q);
     if(!overlap)break;
     if(pass===4)s.moving=true;
    }
   }
  }
  if(!s.moving)s.lag=0;
  sync(s);return s.moving;
 }
 return {build,lod,setPower,stock,next,take,impact,step};
})();
