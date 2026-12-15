/* Market Flats, ground floor. Fixed fittings in the SupplyReview study.
 * World X and Z, heights from the trading floor. The fitted samples describe
 * work in progress. Sales, stock, water and power stay with the city. */
globalThis.MarketFloor=globalThis.SupplyReview?function(root,block,ground,room){
 const T=THREE,sides=[-1,1],white=0xffffff,oak=0xdab27d,green=0x557967,brick=0xa05b44,
  cream=0xefe4c8,brass=0xc69250,iron=0x37403c,tin=0xa6ada6;
 const blank=[458,416,34,48],cane=[4,132,248,120],linen=[260,132,248,120],
  crust=[4,260,248,120],skin=[260,260,248,120],tile=[4,388,380,120];
 const {batch,random,rod,cube}=ShopGeometry.create({width:512,height:512,blank,stone:blank});
 const rand=random(15941);
 function finishes(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d'),r=random(15942);
  function ink(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  ink('#fff',0,0,512,512);
  for(let i=0;i<1400;i++)ink(i%5?'#52280821':'#a4572d38',r()*512,r()*127,r()**3*118,1);
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const x=i*16,y=128+j*8;
   ink('#805631',x,y,16,8);ink((i+j)%2?'#ae7544':'#d7a668',x,y,15,7);
   ink('#ffeac666',x,y,15,2);
  }
  for(const x of [266,276,490,500])ink('#ac5746',x,128,5,128);
  // Scoring and flour on the curved top of each loaf. Rounded ends turn
  // down into a darker heel. Leave the adjacent patch for orchard fruit.
  for(let j=0;j<128;j++){
   const y=j-64;
   ink(Math.abs(y)<35?'#eaa158':Math.abs(y)<51?'#c4793b':'#995527',0,256+j,256,1);
   if(Math.abs(y)<36)for(let k=0;k<3;k++){
    const x=60+k*65+y*.54,w=13*Math.sqrt(1-y*y/1296);
    ink('#9b4928',x-w,256+j,2*w,1);ink('#ffdf9c',x-w+2,256+j,1.56*w,1);
   }
  }
  for(let i=0;i<3300;i++)ink(i%3?'#fff6d657':'#77370b38',r()*512,256+r()*126,1+r()*3,1+r());
  ink('#786e59',0,384,390,128);
  for(let j=0;j<4;j++)for(let i=-1;i<6;i++)
   ink(r()>.3?'#dcdcca':'#eeead5',i*64+32*(j%2),384+j*32,62,30);
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  function material(name,roughness,metalness){
   const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness});
   mat.name=name;return roomLightMaterial(mat,room);
  }
  return {wood:material('Market worktops and provisions',.69,0),
   metal:material('Market enamel and steel',.37,.34),lamp:SupplyReview.diffuser(room)};
 }
 const a=batch(root,finishes(),'Market work floor',65);
 a.node.position.y=ground;
 function solid(x,b,z,w,h,d){
  block.bld.push({x0:x-w/2,x1:x+w/2,y0:ground+b,h:ground+b+h,z0:z-d/2,z1:z+d/2});
 }
 function timber(c,x,y,z,w,h,d){
  a.box(c,x,y,z,w,h,d,[4,4+rand()*58,504,62]);
 }
 function drum(c,x,b,z,r,h,material='metal'){
  a.add(rod,material,c,x,b+h/2,z,r,h,r);
 }
 // On the two islands the replenishment shelf opens to the central
 // aisle. The closed side faces the customer at the existing till.
 function bench(x,z,w,d,c,open=0){
  if(open){
   const center=x-open*.263,depth=w-.618;
   a.metal(c,center,.43,z,depth,.86,d-.104);
   solid(center,0,z,depth,.86,d-.104);
   const ledge=x+open*(w/2-.316);
   timber(oak,ledge,.162,z,.512,.052,d-.104);
   solid(ledge,.136,z,.512,.052,d-.104);
   for(const i of [-1,0,1]){
    const u=x+open*(w/2-.091),v=z+i*(d/2-.104);
    a.metal(c,u,.43,v,.09,.86,.104);
    solid(u,0,v,.09,.86,.104);
    // End boards close the short return, with a diagonal under the lip.
    if(i){
     a.metal(c,ledge-open*.035,.524,v,.43,.672,.093);
     solid(ledge-open*.035,.188,v,.43,.672,.093);
     a.metal(c,u,.701,v-i*.206,.078,.05,.447,[i*.785,0,0]);
    }
   }
   a.metal(c,x+open*(w/2-.091),.818,z,.084,.084,d-.104);
   for(const t of sides){
    const u=x+open*(w/2-.156);
    a.line(brass,[u,.834,z+t*(d/2-.48)],[u+open*.129,.834,z+t*(d/2-.48)],.021);
   }
   const rail=x+open*(w/2-.027);
   a.line(brass,[rail,.834,z-d/2+.48],[rail,.834,z+d/2-.48],.023);
  }else{
   a.metal(iron,x,.052,z,w-.18,.104,d-.18);
   a.metal(c,x,.482,z,w-.104,.756,d-.104);
   solid(x,0,z,w-.18,.104,d-.18);solid(x,.104,z,w-.104,.756,d-.104);
  }
  for(const s of sides){
   for(const y of [.15,.814]){
    a.metal(c,x,y,z+s*(d/2-.04),w-.056,.092,.024);
    if(open!==s)a.metal(c,x+s*(w/2-.04),y,z,.024,.092,d-.104);
   }
   if(open!==s){
    const n=Math.ceil(d/.8);
    for(let i=0;i<=n;i++)a.metal(c,x+s*(w/2-.04),.482,z+(d-.2)*(i/n-.5),.024,.572,.096);
   }
   timber(oak,x+s*(w/4+.0005),.89,z,w/2-.001,.06,d-.014);
   a.metal(brass,x,.89,z+s*(d/2-.0035),w,.06,.007);
  }
  solid(x,.86,z,w,.06,d);
 }
 function tray(x,b,z,w,d,c,h=.077){
  a.box(c,x,b+.009,z,w,.018,d);
  for(const s of sides){
   a.box(c,x+s*(w/2-.008),b+.018+h/2,z,.016,h,d-.032);
   a.box(c,x,b+.018+h/2,z+s*(d/2-.008),w,h,.016);
  }
  solid(x,b,z,w,h+.018,d);
 }
 function bowl(x,b,z,r,h,wicker){
  const geo=new T.LatheGeometry([[0,0],[.61,0],[1,.91],[1,1],[.915,1],[.59,.10],[0,.10]]
   .map(p=>new T.Vector2(...p)),14);
  a.add(geo,wicker?'wood':'metal',wicker?white:tin,x,b,z,r,h,r,wicker?cane:blank);
  solid(x,b,z,r*2,h,r*2);
 }
 // A roll sits on an axle between fixed cheeks. The kraft web leaves
 // tangentially, runs down to the worktop and lies under the cutter.
 function paper(x,z){
  const paper=0xd3ae7c;
  for(const s of sides){
   a.metal(iron,x+s*.355,1.028,z,.03,.216,.106);
   a.metal(iron,x+s*.355,.93,z+.175,.03,.02,.456);
  }
  a.line(brass,[x-.384,1.091,z],[x+.384,1.091,z],.024);
  a.add(new T.CylinderGeometry(.125,.125,.65,20),'wood',paper,x,1.091,z,1,1,1,skin,[0,0,Math.PI/2]);
  a.box(paper,x,1.006,z+.125,.65,.17,.002);
  a.box(paper,x,.921,z+.285,.65,.002,.32);
  a.metal(brass,x,.95,z+.365,.72,.02,.031);
  a.metal(tin,x,.931,z+.365,.655,.018,.006);
  solid(x,.92,z,.74,.296,.25);solid(x,.92,z+.285,.74,.04,.32);
 }
 function sorting(){
  bench(348,356.6,1.36,4.6,green,1);
  const shelf=348.366;
  parcel(shelf,.188,355.04,.39,.666,3);
  parcel(shelf,.188,355.936,.39,.587,2);
  tray(shelf,.188,357.12,.446,.704,0xa5774c,.264);
  for(let j=0;j<7;j++)a.box(j%2?oak:cream,shelf,.211+j*.046,358.07,.387,.046,.56,skin);
  solid(shelf,.188,358.07,.387,7*.046,.56);
  paper(348,354.73);
  tray(348,.92,355.78,1.05,.75,0x956548);
  // Six rows of folding paper sleeves in one fitted sorter.
  for(let i=0;i<6;i++){
   const x=348+(i%3-1)*.319,z=355.78+(i<3?-.17:.17),n=[3,7,5,8,4,6][i];
   for(let j=0;j<n;j++)a.box(j%2?0xd5b682:0xe4c998,x,.951+j*.026,z,.295,.026,.301,skin);
   solid(x,.938,z,.295,n*.026,.301);
  }
  // A single layer in a divided sorting tray. The till owns the sale.
  tray(348,.92,356.95,1.082,.772,0xb88556,.072);
  const apple=new T.SphereGeometry(1,8,5);
  for(let j=0;j<3;j++){
   const x=347.64+j*.36;
   if(j<2)timber(oak,x+.18,.987,356.95,.016,.098,.74);
   for(let i=0;i<5;i++){
    const radius=.059+rand()*.008,u=x+(i===4?0:i%2?-.076:.076),
     v=356.95+(i===4?.22:i<2?-.186:0);
    a.add(apple,'wood',[0xb3ba57,0xe38b2a,0xbc4335][j],u,.938+radius,v,radius,radius,radius,skin);
   }
  }
  for(const s of sides)bowl(348+s*.31,.92,358.214,.263,.173,true);
 }
 function loafTray(x,z,n){
  tray(x,.92,z,.81,.7,0x705039,.042);
  a.box(white,x,.941,z,.766,.006,.652,linen);
  const g=new T.SphereGeometry(1,10,6),{position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
   uv.setXY(i,.5+p.getX(i)*.5,.5+p.getZ(i)*.5);
   p.setY(i,Math.max(-.5,p.getY(i)));
  }
  g.computeVertexNormals();
  for(let i=0;i<n;i++){
   const u=x+(i%2?-.178:.178),v=z+(Math.floor(i/2)-1)*.201;
   a.add(g,'wood',i%2?0xfff4db:white,u,.99,v,.161,.092,.086,crust,[0,rand()*.17-.085,0]);
   solid(u,.944,v,.32,.138,.17);
  }
 }
 function parcel(x,b,z,w,d,n){
  for(let i=0;i<n;i++){
   const y=b+i*.155;
   a.box(i%2?0xceaa78:0xe2c28f,x,y+.067,z,w-.012,.134,d,skin);
   a.box(cream,x,y+.144,z,w,.02,d);
   a.box(brick,x,y+.1545,z,.045,.001,d);
   for(const s of sides)a.box(brick,x,y+.077,z+s*d/2,.045,.154,.002);
  }
  solid(x,b,z,w,n*.155,d);
 }
 function bakery(){
  bench(356,356.36,1.18,4.04,brick,-1);
  const shelf=355.73;
  for(const v of [354.928,355.662])bowl(shelf,.188,v,.212,.212,true);
  for(const v of [357.03,357.57])can(shelf,.188,v,.166,.36,v<357.5?cream:green);
  for(const s of sides)parcel(356+s*.245,.92,354.83,.425,.534,s>0?3:2);
  paper(356,355.62);
  loafTray(356,356.741,4);loafTray(356,357.746,5);
 }
 function can(x,b,z,r,h,c){
  // Glazed stoneware with a pressed tin lid and a central grip.
  drum(c,x,b,z,r,h-.04);drum(brass,x,b+h-.04,z,r+.009,.04);
  drum(iron,x,b+h,z,.039,.038);
  solid(x,b,z,2*r,h+.038,2*r);
 }
 function dryStore(){
  // The stack from the service gallery rises here. Keep an open cavity
  // for the 360 mm pipe and pass its south branch above the header.
  const cx=349.94,cz=341.25;
  for(const s of sides){
   timber(green,cx+s*.3,1.68,cz,.06,3.36,.54);
   timber(green,cx,1.68,cz+s*.3,.66,3.36,.06);
   a.metal(brass,cx,3.29,cz+s*.339,.66,.068,.018);
  }
  solid(cx,0,cz,.66,3.36,.66);
  for(const s of sides){
   const w=s<0?3.2:2.56,x=cx+s*(.33+w/2);
   for(const end of [-1,0,1]){
    const u=x+end*(w/2-.034);
    for(const t of sides){
     a.metal(green,u,1.113,cz+t*.38,.068,2.226,.056);
     solid(u,0,cz+t*.38,.068,2.226,.056);
    }
   }
   for(const b of [.214,.92,1.54,2.226]){
    timber(oak,x,b-.03,cz,w,.06,.704);
    solid(x,b-.06,cz,w,.06,.704);
   }
   for(const t of sides){
    const u=x+t*w/4;
    // Bound supplies on the dunnage rack, a pair of low return trays
    // and rows of glazed storage jars within easy reach of either side.
    for(const j of sides)parcel(u+j*w/9,.214,cz,w*.187,.587,2+(s===j?1:0));
    if(t===s)tray(u,.92,cz,w*.405,.6,green,.28);
    else for(let i=-1;i<=1;i++)can(u+i*.354,.92,cz,.157,.394,[tin,green,cream][1+s*i]);
    for(let i=-1;i<=1;i++){
     const v=u+i*.343,h=.308+rand()*.142;
     a.box(i===0?0xe2c698:0xcda572,v,1.54+h/2,cz,.295,h,.353,skin);
     a.box(cream,v,1.56+h,cz,.302,.04,.357);
     solid(v,1.54,cz,.302,h+.04,.357);
    }
   }
  }
 }
 function doughBench(){
  const z=344;
  bench(363,z,4.7,1.24,0x778981);
  a.add(cube,'metal',white,363,1.515,z-.56,4.7,1.19,.12,tile);
  solid(363,.92,z-.56,4.7,1.19,.12);
  timber(oak,363,2.145,z-.51,4.76,.07,.24);
  solid(363,2.11,z-.51,4.76,.07,.24);
  timber(oak,363,1.676,z-.315,4.68,.054,.37);
  solid(363,1.649,z-.315,4.68,.054,.37);
  for(const u of [360.88,363,365.12]){
   a.line(brass,[u,1.313,z-.5],[u,1.649,z-.165],.018);
   a.metal(brass,u,1.313,z-.491,.074,.08,.018);
  }
  for(const [x,c] of [[361,green],[361.39,cream],[361.78,brick],[364.53,cream],[364.92,cream]])
   can(x,1.703,z-.31,.129,x<363?.285:.22,c);
  for(const x of [361.13,361.74])can(x,.92,z+.027,.25,.46,x<361.5?cream:green);
  // Pastry board and rolling pin. The barrel sits on the board. Handles
  // are concentric with the barrel and clear the board by 33 mm.
  timber(0xebc994,362.89,.94,z+.11,1.26,.04,.829);
  solid(362.89,.92,z+.11,1.26,.04,.829);
  const roll=new T.CylinderGeometry(1,1,1,12);
  for(const [r,w,c] of [[.055,.472,oak],[.022,.744,0x995c32]])
   a.add(roll,'wood',c,362.901,1.015,z+.094,r,w,r,skin,[0,0,Math.PI/2]);
  solid(362.901,.96,z+.094,.744,.11,.11);
  bowl(363.97,.92,z+.17,.296,.214,false);
  for(let i=0;i<3;i++)tray(364.79,.92+i*.11,z+.067,.76,.726,0x97816a,.092);
 }
 function wash(){
  // Existing tap and drain are at (371.1,351.26). Attach at the back
  // of the tiled plinth and turn a ribbed draining surface toward it.
  const x=371.25,b=1.06-ground;
  a.metal(green,x,b/2,350.836,2.5,b,.128);
  solid(x,0,350.836,2.5,b,.128);
  a.add(cube,'metal',white,x,b+.52,350.821,2.5,1.04,.098,tile);
  solid(x,b,350.821,2.5,1.04,.098);
  a.metal(green,x,b+1.061,350.821,2.53,.042,.113);
  solid(x,b+1.04,350.821,2.53,.042,.113);
  a.metal(tin,371.98,b+.017,351.236,.957,.034,.611);
  for(let i=0;i<8;i++)a.metal(tin,371.61+i*.103,b+.039,351.236,.018,.01,.506);
  solid(371.98,b,351.236,.957,.044,.611);
 }
 function pendant(x,z,c){
  const ceiling=CITY_WORKS.levels[2]-.163-ground,base=2.882;
  drum(iron,x,ceiling-.04,z,.095,.04);
  a.line(iron,[x,base+.227,z],[x,ceiling-.04,z],.014);
  a.turn('metal',c,x,base,z,[[.29,0],[.29,.024],[.14,.164],[.08,.174],[.08,.23],[0,.23]],16);
  a.add(new T.CylinderGeometry(.289,.289,.012,16),'lamp',white,x,base+.006,z);
  solid(x,base,z,.58,.23,.58);
  INTERIORS.emitters.push({x,y:ground+base-.23,z,colour:0xffdaaa,intensity:1.48,
   reach:6.9,floorY:ground,municipal:true});
 }
 sorting();bakery();dryStore();doughBench();wash();
 for(const [x,z,c] of [[348,357.1,green],[356,358.7,brick],[348.1,342.8,green],
   [352.75,346.6,green],[363,344.76,brick],[371.1,352.2,green]])pendant(x,z,c);
 a.finish();
}:null;
