// Ferry canteen still water. Profile dimensions below are millimetres.
// A shared mould and a printed wrap, with no imported type or brand assets.
globalThis.Soundings=(()=>{
 const T=THREE,pi=Math.PI,tau=pi*2,ink='#112d40',sea='#224c52',paper='#f2e6cd';
 const size=[.067,.210,.067],mass=.196,fill=.000170;
 const color=hex=>new T.Color(hex).convertSRGBToLinear();
 const stamps=[];
 function label(lod){
  if(stamps[lod])return stamps[lod];
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  canvas.width=1024>>lod;canvas.height=256>>lod;
  g.scale(canvas.width/1024,canvas.height/256);
  let seed=4937;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const path=(points,c,width)=>{
   g.beginPath();g.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
   if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
   else{g.closePath();g.fillStyle=c;g.fill();}
  };
  function print(text,x,y,px,tracking,colour=ink){
   g.font='bold '+px+'px Georgia, "Times New Roman", serif';
   g.fillStyle=colour;
   let left=x-(g.measureText(text).width+(text.length-1)*tracking)*.5;
   for(const ch of text){g.fillText(ch,left,y);left+=g.measureText(ch).width+tracking;}
  }
  rect(0,0,1024,256,paper);
  for(let i=0;i<5600;i++)rect(random()*1024,random()*256,2+random()*9,.55,
   random()<.5?'rgba(92,71,39,.11)':'rgba(255,255,255,.42)');
  print('SOUNDINGS',256,72,44,6.5);
  print('STILL WATER',768,37,16,1.65);
  print('FROM OUR COASTAL FERRY CANTEEN',768,57,11,1.25);
  print('500 mL',681,96,21,1);
  for(const [i,text] of ['BOTTLE MADE FROM','RECYCLED PET.','PLEASE RECYCLE.'].entries())
   print(text,680,136+i*14,10,.75);
  rect(775,103,139,66,'#fbf5e7');
  for(let x=781;x<907;){
   const w=random()<.47?1.2:random()<.7?2.2:3.1;
   rect(x,107,w,42+(x<785||x>900?4:0),ink);x+=w+(random()<.7?1.3:2.5);
  }
  print('5 060719 306271',844,163,10.5,1.5);
  // Two passes of dry-point hatching on the cliffs. The little orange buoy
  // sits on the opposite side of the channel from the lighthouse.
  function cape(x,y,k,tower){
   g.save();g.translate(x,y);g.scale(k,k);
   const coast=[-128,0,-109,-9,-88,-11,-68,-26,-46,-39,-14,-46,13,-46,36,-49,67,-38,82,-18,111,0];
   path(coast,sea);
   for(let i=0;i<139;i++){
    const x=-97+random()*164,h=Math.min(42,Math.max(4,(x+116)*.55));
    const y=-random()*h;
    path([x,y,x-3,y+4,x-9-random()*10,Math.min(1,y+13)],paper,.35+random()*.83);
   }
   if(tower){
    path([-8,-45,-5,-91,5,-91,9,-45],sea);
    path([-6,-46,-4,-87,0,-87,2,-46],paper);
    rect(-9,-91,18,3,sea);rect(-6,-101,12,10,sea);
    rect(-4,-99,4,7,paper);path([-9,-101,0,-110,9,-101],sea);
    rect(-.8,-115,1.6,9,sea);
    for(const y of [-81,-68,-55])rect(-3,y,3,5,sea);
    for(const x of [-34,19]){
     rect(x,-54,16,10,sea);rect(x+2,-53,8,8,paper);
     path([x-2,-54,x+5,-62,x+18,-54],sea);
    }
   }
   g.restore();
  }
  cape(362,208,1,true);cape(868,225,.75,false);
  const orange='#b34119';
  path([137,213,145,184,151,183,160,213],orange);
  rect(147,171,2.6,33,orange);path([144,181,148,174,153,181],orange);
  path([143,207,146,190,147,190,146,207],paper);
  for(let i=0;i<17;i++){
   const points=[];
   for(let x=0;x<=1024;x+=4){
    const y=211+3.4*i+6*Math.sin(tau*x/128+i*.45)+3*Math.sin(tau*x/64+i*.15)
     +2*Math.sin(tau*x/32+i*.2)+random()*1.4;
    points.push(x,y);
   }
   path(points.concat([1024,258,0,258]),sea);
   path(points,paper,.6+random()*1.4);
  }
  rect(0,0,4,256,'rgba(99,78,52,.16)');rect(4,0,1,256,'rgba(255,255,255,.72)');
  const tex=new T.CanvasTexture(globalThis.CityTextures?.fit?.(canvas)??canvas);tex.encoding=T.sRGBEncoding;tex.anisotropy=8;
  stamps[lod]=tex;return tex;
 }
 const bottom=[[10,0],[10,2],[11,2.5],[11,3.5],[10,4],[9,7,2,.3],[5.2,13,6,2],
  [1.6,20,9,3],[0,24,10,3],[.8,28,9,2.4],[4,30.4,8,1.8],[14,32.3,3.3,.8],[20,33.4]];
 function bottleProfile(lod){
  if(lod===2)return [[6,0],[0,25],[9,33.5],[60,33],[110,33],[149,33.5],[169,27],[182,15],[195,15],[195,0]];
  const rings=bottom.slice();
  for(const y of [23,34,45,115,126,137]){
   if(y===115)rings.push([55,33.5],[57,33],[111,33],[113,33.5]);
   rings.push([y,33.5],[y+1,33.1],[y+2,32.05]);
   if(!lod)rings.push([y+2.9,31.93]);
   rings.push([y+4,33.13],[y+5,33.5]);
  }
  return rings.concat([[148,33.5],[150,33.18],[152,32.24],[153,32.14],[154,33.27],
   [158,33.1],[162,32.1],[166,30.5],[170,28.1],[174,24.6],[178,20.1],[181,16.4],
   [182,15.5],[183,15.2],[186.6,15.2],[187.1,18.4],[187.7,18.9],[188.6,18.7],
   [189.2,15.2],[195,15.2],[195,0]]);
 }
 // The undercut at the punt and the five raised valleys between feet are
 // part of the shell. The closure uses the same turntable with grip flutes.
 function mould(profile,n,flutes=false){
  const p=[],idx=[];
  for(let j=0;j<profile.length;j++){
   const [y,r,arch=0,inset=0]=profile[j];
   for(let i=0;i<n;i++){
    const a=tau*i/n,u=(1-Math.cos(5*a))*.5;
    const valley=.28*u+.72*u**4;
    const radius=(r-inset*valley+(flutes&&y>=199&&y<=208&&i%2?.38:0))*.001;
    p.push(Math.sin(a)*radius,(y+arch*valley)*.001,Math.cos(a)*radius);
    if(!j)continue;
    const b=j*n+i,c=j*n+(i+1)%n;
    if(profile[j-1][1])idx.push(b-n,c-n,b);
    if(r)idx.push(b,c-n,c);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
 }
 // A horizontal cut through a bank of 1 mm discs. Integrating circular
 // segments below the gravity plane also works on the side and upside down.
 // The radial average replaces the five separate lobes in the first 10 mm.
 const inner=[[3,0],[5,18],[9,27],[14,31.2],[20,32.65],
  ...bottleProfile(0).filter(([y])=>y>=23&&y<=186.6).map(([y,r])=>[y,r-.52]),
  [193,14],[194,0]];
 const radii=new Float64Array(200);
 for(let y=0,i=1;y<radii.length;y++){
  if(y<3||y>=194)continue;
  while(y+.5>inner[i][0])i++;
  const [a,r]=inner[i-1],[b,s]=inner[i];radii[y]=.001*(r+(s-r)*(y+.5-a)/(b-a));
 }
 function volume(vertical,level){
  const h=Math.sqrt(Math.max(0,1-vertical*vertical));
  let v=0;
  for(let i=3;i<194;i++){
   const r=radii[i],d=level-(i+.5)*.001*vertical;
   if(h<.00001){v+=pi*r*r*Math.min(1,Math.max(0,.5+d*1000));continue;}
   if(d<=-r*h)continue;
   if(d>=r*h)v+=pi*r*r;
   else{
    const f=d/(r*h);
    v+=r*r*(Math.acos(-f)+f*Math.sqrt(1-f*f));
   }
  }
  return v*.001;
 }
 const levels=new Float64Array(129);
 function levelAt(vertical){
  const f=64*(vertical+1),a=Math.min(127,Math.max(0,Math.floor(f)));
  for(let i=a;i<=a+1;i++)if(!levels[i]){
   let lo=-.21,hi=.21;
   for(let j=0;j<17;j++){
    const mid=(lo+hi)/2;
    if(volume(i/64-1,mid)<fill)lo=mid;else hi=mid;
   }
   levels[i]=(lo+hi)*.5;
  }
  return levels[a]+(levels[a+1]-levels[a])*(f-a);
 }
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(),inverse=new T.Quaternion();
 function update(root,dt,body){
  const s=root.userData.liquid;
  if(!s)return;
  // Track the apparent vertical in the accelerating bottle. Angular pose is
  // instantaneous; only the response to translation is filtered.
  const v=body?.velocity;
  axis.copy(up);
  if(v&&s.valid&&dt>0&&dt<.12){
   axis.copy(v).sub(s.last).multiplyScalar(1/(9.81*dt)).clampLength(0,.43).add(up).normalize();
  }
  if(v)s.last.copy(v);
  s.valid=!!v;
  s.normal.lerp(axis,dt>0?1-Math.exp(-dt*10):1).normalize();
  inverse.copy(body?.quaternion||root.quaternion).invert();
  axis.copy(s.normal).applyQuaternion(inverse).normalize();
  if(Math.abs(s.plane.x-axis.x)+Math.abs(s.plane.y-axis.y)+Math.abs(s.plane.z-axis.z)<.00001)return;
  const level=levelAt(axis.y);
  s.plane.set(axis.x,axis.y,axis.z,-level);
  cut(s.surface.geometry,axis,level);
 }
 // Cross-section in the plane normal to apparent gravity. A strip follows
 // the water line all the way from punt to shoulder when the bottle tips.
 const strips=112;
 function cut(geo,n,level){
  const h=Math.hypot(n.x,n.z),u=h>.000001?n.x/h:1,v=h>.000001?n.z/h:0;
  const pos=geo.attributes.position,normal=geo.attributes.normal;
  // Travel along (u*ny, -h, v*ny); span the cut along (-v, 0, u).
  const reach=.033*Math.abs(n.y)+.099*h,start=-.099*h-reach;
  let first=-1,last=-1,count=0;
  for(let i=0;i<=strips;i++){
   const t=start+2*reach*i/strips,y=level*n.y-t*h,r=level*h+t*n.y;
   const k=y*1000-.5,j=Math.floor(k);
   if(j<2||j>=194)continue;
   const bore=radii[j]+(radii[j+1]-radii[j])*(k-j);
   if(Math.abs(r)>bore)continue;
   const w=Math.sqrt(bore*bore-r*r);
   if(first<0)first=i;
   // A shallow cut can cross two separate ridges. Do not draw triangles
   // through the dry gap, or retain points from the previous orientation.
   if(last===i-1&&last>=0){
    const k=last*2,idx=geo.index.array;
    idx[count++]=k;idx[count++]=k+1;idx[count++]=k+2;
    idx[count++]=k+1;idx[count++]=k+3;idx[count++]=k+2;
   }else if(last>=0)for(let j=last*2+2;j<i*2;j++)pos.copyAt(j,pos,last*2);
   last=i;
   for(let side=0;side<2;side++){
    const a=(side?1:-1)*w;
    pos.setXYZ(i*2+side,u*r-v*a,y,v*r+u*a);
    normal.setXYZ(i*2+side,n.x,n.y,n.z);
   }
  }
  for(let i=0;i<first*2;i++)pos.copyAt(i,pos,first*2);
  for(let i=last*2+2;i<pos.count;i++)pos.copyAt(i,pos,last*2);
  geo.setDrawRange(0,count);geo.index.needsUpdate=true;
  pos.needsUpdate=normal.needsUpdate=true;geo.computeBoundingSphere();geo.computeBoundingBox();
 }
 function finish(material,plane){
  material.onBeforeCompile=sh=>{
   sh.uniforms.fillPlane={value:plane};
   sh.vertexShader=sh.vertexShader.replace('#include <common>',
    '#include <common>\nvarying vec3 bottleP,mouldN;').replace('#include <begin_vertex>',
     '#include <begin_vertex>\nbottleP=position;mouldN=normal;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying vec3 bottleP,mouldN;uniform vec4 fillPlane;')
    .replace('#include <tonemapping_fragment>',`
     float level=dot(fillPlane,vec4(bottleP,1.));
     float wet=1.-smoothstep(-.0006,.0005,level);
     vec3 N=normalize(mouldN);
     vec3 ray=reflect(-normalize(vViewPosition),normal);
     float edge=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.8);
     float fold=abs(N.y);
     float base=1.-smoothstep(.013,.021,bottleP.y);
     // PET facets catch a thin reflection on the rolled ribs and star-shaped
     // valleys, with a dark grazing edge behind the reflected sky.
     float glint=min(1.,length(reflectedLight.indirectSpecular+reflectedLight.directSpecular));
     float side=abs(dot(N.xz,vec2(-bottleP.z,bottleP.x)))/max(.001,length(bottleP.xz));
     float curve=max(smoothstep(.1,.58,fold),base*smoothstep(.04,.41,side));
     float line=exp(-abs(ray.y-.37)*24.)+.66*exp(-abs(ray.x+.82)*39.);
     float shine=clamp(.80*line+glint*.62+.41*curve*max(0.,ray.y),0.,1.);
     float meniscus=1.-smoothstep(.00004,.00046,abs(level));
     vec3 tint=mix(vec3(.085,.124,.149),vec3(.035,.117,.139),wet);
     gl_FragColor.rgb=mix(tint,vec3(.017,.061,.074),edge+.24*curve);
     gl_FragColor.rgb+=vec3(1.,1.06,1.08)*shine*1.41+vec3(.38,.53,.54)*meniscus;
     gl_FragColor.a=clamp(.047+.038*wet+.58*edge+.38*curve+.72*shine+.32*meniscus,.055,.92);
     #include <tonemapping_fragment>`);
  };
  material.customProgramCacheKey=()=>'soundings-pet';
 }
 function liquid(root,shell){
  const plane=new T.Vector4(),geo=new T.BufferGeometry(),idx=[];
  for(let i=0;i<2*strips;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
  geo.setIndex(idx);
  for(const k of ['position','normal'])geo.setAttribute(k,
   new T.BufferAttribute(new Float32Array((strips+1)*6),3).setUsage(T.DynamicDrawUsage));
  const surface=new T.Mesh(geo,new T.MeshStandardMaterial({
   color:color(0xb7d7da),transparent:true,opacity:.23,roughness:.067,depthWrite:false,side:T.DoubleSide}));
  surface.name='Still water · 170 mL';surface.renderOrder=3;
  root.add(surface);
  root.userData.liquid={plane,surface,last:new T.Vector3(),normal:up.clone(),valid:false};
  finish(shell.material,plane);update(root,0);
 }
 function dew(){
  const positions=[],drop=new T.IcosahedronGeometry(1,0),a=drop.attributes.position;
  for(let k=0;k<44;k++){
   const angle=k*2.39996,u=Math.sin(angle),v=Math.cos(angle);
   const h=.019+((k*37)%43)*.00087,r=radii[Math.floor(h*1000)]+.00048;
   const d=.00021+.00029*Math.cos(k*2.4)**2;
   for(let i=0;i<a.count;i++){
    const dx=d*a.getX(i),dz=r+d*.78*a.getZ(i);
    positions.push(dx*v+dz*u,h+a.getY(i)*d*1.17,dz*v-dx*u);
   }
  }
  drop.dispose();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();return g;
 }
 function build(lod=0){
  if(![0,1,2].includes(lod))throw Error('Unknown canteen bottle detail');
  const root=new T.Group();root.name='Soundings · ferry canteen water';
  function add(name,geometry,settings,order=0){
   const part=new T.Mesh(geometry,new T.MeshStandardMaterial(settings));
   part.name=name;part.renderOrder=order;
   part.castShadow=!settings.transparent;part.receiveShadow=true;root.add(part);
   return part;
  }
  const n=[80,40,16][lod];
  const shell=add('Clear PET · five feet and six grips',mould(bottleProfile(lod),n),
   {color:color(0xbad5d9),roughness:.107,metalness:.13,transparent:true,opacity:.36,depthWrite:false,
    envMapIntensity:1.34},4);
  const cap=lod===2?[[191,0],[191,17],[210,17],[210,0]]:
   [[190,0],[190,16],[190.4,17.3],[194.7,17.3],[195,17],[195.2,16.5],[196,16.5],
    [196.3,17.25],[198,17.25],[199,17.22],[208,17.22],[208.7,17.2],[209.4,16.8],
    [209.85,16.1],[210,15],[209.65,14.3],[209.65,1.2],[209.2,.9],[209.2,0]];
  add('Ribbed screw closure and break ring',mould(cap,[144,48,16][lod],!lod),
   {color:color(0x12444a),roughness:.4,metalness:.04});
  // UV origin is the glued seam at -X. The front is +Z, back is -Z.
  const wrap=new T.CylinderGeometry(.03321,.03321,.046,n,1,true,-pi/2);
  wrap.translate(0,.084,0);
  const sleeve=add('Uncoated paper · 46 mm tall',wrap,{map:label(lod),roughness:.89,side:T.DoubleSide});
  sleeve.material.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.55,.49,.39);');
  };
  if(lod<2){
   liquid(root,shell);
   if(!lod){
    const liner=add('Inner wall',mould(bottleProfile(1),40),{color:color(0x337085),transparent:true,opacity:.087,
     roughness:.17,metalness:.1,depthWrite:false,side:T.BackSide},2);
    liner.castShadow=false;
    add('Condensation',dew(),{color:color(0xb9d6d9),roughness:.06,metalness:.34,
     transparent:true,opacity:.59,depthWrite:false},5);
   }
  }
  return root;
 }
 function pose(root,station){
  const specimen=root.children[0],prone=station===3||station===5;
  if(specimen.userData.prone===prone)return false;
  specimen.userData.prone=prone;
  root.children[1].userData.prone.value=prone?1:0;
  specimen.position.set(0,0,0);specimen.rotation.set(0,0,0);
  if(prone){
   specimen.rotation.set(-pi/2,-.83,0,'YXZ');specimen.rotateY(.57);
   specimen.position.set(0,.0335,0).addScaledVector(axis.copy(up).applyQuaternion(specimen.quaternion),-.105);
  }
  update(specimen,0);return true;
 }
 function exhibit(){
  const root=new T.Group();root.add(build());
  // A hard shadow map leaves two isolated shapes from the opaque printing
  // and cap. Approximate the optical depth of the whole shell on this table.
  root.children[0].traverse(n=>{n.castShadow=false;});
  const grain=new Uint8Array(128*128*4);
  let seed=19;
  for(let i=0;i<grain.length;i+=4){
   const v=149+((seed=seed*16807%2147483647)%22);
   grain.set([v,v-2,v-5,255],i);
  }
  const texture=new T.DataTexture(grain,128,128,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(58,58);
  texture.magFilter=texture.minFilter=T.LinearFilter;texture.encoding=T.sRGBEncoding;texture.needsUpdate=true;
  const table=new T.Mesh(new T.PlaneGeometry(4,4).rotateX(-pi/2),
   new T.MeshStandardMaterial({map:texture,roughness:.84}));
  table.name='Concrete table';table.userData.prone={value:0};root.add(table);
  table.material.onBeforeCompile=sh=>{
   sh.uniforms.prone=table.userData.prone;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 counterP;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ncounterP=position.xz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying vec2 counterP;uniform float prone;')
    .replace('#include <tonemapping_fragment>',`
     vec2 p=counterP,axis=normalize(vec2(.6,-.5));
     float along=dot(p,axis),across=dot(p,vec2(-axis.y,axis.x));
     float shade=0.;
     if(prone>.5){
      vec2 ax=vec2(.73793,-.67488);
      float lateral=dot(p,vec2(-ax.y,ax.x)),axial=dot(p,ax);
      float f=max(0.,abs(axial+.017)-.059);
      shade=.36*exp(-pow(max(0.,abs(axial-.011)-.064)/.033,2.)-pow(abs(lateral)/.028,2.))
       +.49*exp(-f*f/.000195-lateral*lateral/.000113);
     }else{
      float reach=clamp(along,0.,.151),w=.029+.21*reach;
      vec2 d=p-reach*axis;
      shade=.32*exp(-dot(d,d)/(w*w))*(1.-smoothstep(.08,.207,along));
      shade+=.38*exp(-dot(p,p)/.00104);
      for(int i=0;i<5;i++){
       float a=1.256637*float(i);
       vec2 foot=p-.024*vec2(sin(a),cos(a));
       shade+=.47*exp(-dot(foot,foot)/.000034);
      }
     }
     gl_FragColor.rgb*=1.-min(.89,shade)*vec3(1.,.93,.88);
     #include <tonemapping_fragment>`);
  };
  const backdrop=new T.Mesh(new T.CylinderGeometry(1.7,1.7,2,96,1,true),
   new T.MeshBasicMaterial({color:color(0xafada9),side:T.BackSide}));
  backdrop.name='Studio surround';root.add(backdrop);pose(root,0);return root;
 }
 const layout={
  title:'Soundings · canteen bottle',size,span:.24,lamps:[],build:exhibit,proof:[0,1,2,3],
  views:[
   ['Front',[0,.103,.479],[0,.096,0],32],
   ['Back',[0,.103,-.479],[0,.096,0],32],
   ['Cap',[-.083,.397,.273],[0,.121,0],34],
   ['On side',[0,.165,.283],[-.016,.022,0],36],
   ['Paper',[0,.084,.177],[0,.084,0],26],
   ['Feet',[-.185,.073,.17],[-.074,.034,.068],36]
  ],
  advance:(root,dt,station)=>pose(root,station),
  beginProof(root){
   const station=root.children[0].userData.prone?3:0;
   return {show:i=>pose(root,i),restore:()=>pose(root,station)};
  }
 };
 return {build,update,layout,size,mass};
})();
