/* Screen-space contact light for contained exhibits. The test room receives
 * light from its lamps, windows and the sampled sky. Depth obscurance keeps
 * indirect light out of creases, including under desks and behind cushions.
 * A single WebGL context and two reused buffers. No replay of scene meshes. */
globalThis.WorkshopLight=(()=>{
 function create(renderer,room) {
  const T=THREE;
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))return null;
  const options={minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.HalfFloatType};
  const shaded=new T.WebGLRenderTarget(1,1,options);
  shaded.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const mask=new T.WebGLRenderTarget(1,1,{...options,depthBuffer:false});
  const stage=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  quad.frustumCulled=false;stage.add(quad);
  const uniforms={
   tScene:{value:shaded.texture},depthImage:{value:shaded.depthTexture},visibility:{value:mask.texture},
   invProj:{value:new T.Matrix4()},texel:{value:new T.Vector2()},aoTexel:{value:new T.Vector2()},
   top:{value:new T.Color()},low:{value:new T.Color()},middle:{value:new T.Color()},
   up:{value:new T.Vector3()},range:{value:room?.93:.32},exposure:{value:1},strength:{value:room?2.1:1.52}
  };
  function shader(fragment) {
   return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
     varying vec2 st;
     uniform sampler2D tScene, depthImage, visibility;
     uniform vec2 texel,aoTexel;
     uniform float range,exposure,strength;
     uniform mat4 invProj;
     uniform vec3 up,top,low,middle;
     vec3 viewPoint(vec2 uv){
      // The depth texture is nearest-sampled. Unproject the exact texel
      // centre, even though the visibility target has a different pitch.
      vec2 q=(floor(uv/texel)+.5)*texel;
      vec4 p=invProj*vec4(q*2.-1.,2.*texture2D(depthImage,q).r-1.,1.);
      return p.xyz/p.w;
     }
    `+fragment
   });
  }
  const contact=shader(`
    void main(){
     vec3 p=viewPoint(st);
     vec3 px=viewPoint(st+vec2(aoTexel.x,0.))-p,mx=p-viewPoint(st-vec2(aoTexel.x,0.));
     vec3 py=viewPoint(st+vec2(0.,aoTexel.y))-p,my=p-viewPoint(st-vec2(0.,aoTexel.y));
     vec3 n=normalize(cross(abs(px.z)<abs(mx.z)?px:mx,abs(py.z)<abs(my.z)?py:my)+vec3(0.,0.,.000000001));
     if(texture2D(tScene,st).a<.6)n=up;
     if(-p.z>55.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
     float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     vec2 radii=.5*range/(max(.06,-p.z)*vec2(invProj[0].x,invProj[1].y));
     float sum=0.;
     for(int i=0;i<32;i++){
      float f=(float(i)+.5)/32.;
      float a=6.28318*noise+float(i)*2.399963;
      vec2 uv=st+vec2(cos(a),sin(a))*radii*(.011+.989*f*f);
      vec3 v=viewPoint(clamp(uv,vec2(.0005),vec2(.9995)))-p;
      float len=length(v);
      float horizon=max(0.,(dot(n,v)-.00065)/max(.0003,len)-.061);
      sum+=horizon*(1.-smoothstep(.045*range,range,len));
     }
     gl_FragColor=vec4(exp(-strength*sum*.118),-p.z,0.,1.);
    }
  `);
  const finish=shader(`
   vec3 film(vec3 v){
    v=max(vec3(0.),v*exposure);
    // Commonstreet's scene-linear film curve.
    v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;
    vec3 a=v*(v+.0245786)-.000090537;
    vec3 b=v*(.983729*v+.4329510)+.238081;
    vec3 c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b);
    return pow(clamp(c,0.,1.),vec3(1./2.2));
   }
   void main(){
    float z=-viewPoint(st).z;
    float sum=0.,weight=0.;
    vec2 centre=(floor(st/aoTexel)+.5)*aoTexel;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 tap=centre+vec2(float(x),float(y))*aoTexel;
     vec2 a=texture2D(visibility,tap).rg;
     vec2 d=(st-tap)/aoTexel;
     float w=exp(-.75*dot(d,d))/(1.+abs(a.y-z)*155./max(z,1.));
     sum+=w*a.r;weight+=w;
    }
    float occlusion=clamp(sum/max(weight,.000001),.19,1.);
    vec4 c=texture2D(tScene,st);
    vec3 color=film(c.rgb*occlusion/max(.0005,c.a));
    float edge=dot(st-.5,st-.5);
    color*=1.-.17*edge;
    // A transparent shadow receiver can still take contact from nearby soles.
    float alpha=c.a+(1.-c.a)*(1.-occlusion)*.69;
    // MediaRecorder drops the CSS behind a transparent WebGL canvas.
    // Composite the photographed backdrop here so both outputs agree.
    vec3 paper=mix(low,middle,smoothstep(.0,.49,st.y));
    paper=mix(paper,top,smoothstep(.49,1.,st.y));
    gl_FragColor=vec4(color*c.a+paper*(1.-alpha),1.);
   }
  `);
  function render(scene,camera,exposure,light) {
   const dusk=light==='sunset',cloud=light==='cloud';
   uniforms.top.value.setHex(dusk?0xe4cec0:cloud?0xc4d0d6:0xe5e9e6);
   uniforms.middle.value.setHex(dusk?0xebd9ca:cloud?0xd4dce0:0xd8ddda);
   uniforms.low.value.setHex(dusk?0xf3e4d3:cloud?0xe2e6e9:0xf0f1ec);
   const {width:w,height:h}=renderer.domElement;
   if(shaded.width!==w||shaded.height!==h){
    shaded.setSize(w,h);mask.setSize(Math.ceil(w*.66),Math.ceil(h*.66));
    uniforms.texel.value.set(1/w,1/h);
    uniforms.aoTexel.value.set(1/mask.width,1/mask.height);
   }
   camera.updateMatrixWorld();
   uniforms.up.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
   uniforms.invProj.value.copy(camera.projectionMatrix).invert();
   uniforms.exposure.value=exposure;
   const saved=renderer.getRenderTarget(),tone=renderer.toneMapping;
   renderer.toneMapping=T.NoToneMapping;
   renderer.info.autoReset=false;renderer.info.reset();
   try{
    renderer.setRenderTarget(shaded);renderer.render(scene,camera);
    quad.material=contact;renderer.setRenderTarget(mask);renderer.render(stage,screen);
    quad.material=finish;renderer.setRenderTarget(saved);renderer.render(stage,screen);
   }finally{
    renderer.setRenderTarget(saved);renderer.toneMapping=tone;renderer.info.autoReset=true;
   }
  }
  return {render,dispose(){
   shaded.dispose();mask.dispose();contact.dispose();finish.dispose();quad.geometry.dispose();
  }};
 }
 return {create};
})();
