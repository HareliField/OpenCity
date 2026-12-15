/* Local optical trial. Keep the rendered vertices, wet edge, flotation grid,
 * seabed, tracks and active body's meniscus under their existing owners. */
globalThis.CoastalSwellReview=(()=>{
 const site=globalThis.location;
 if(!site||!['127.0.0.1','localhost','[::1]'].includes(site.hostname)||
    new URLSearchParams(site.search).get('swell')!=='review')return null;

 // Wavelength (m), propagation bearing from east towards south, slope.
 // Fixed world directions avoid spinning a wave field about the city origin
 // as a front turns. Wind redistributes power continuously between the bands.
 const bands=[
  [9.83,  68,.036],[6.14,-129,.042],[4.62, -52,.045],[3.07, 121,.044],
  [1.83,  29,.051],[1.16, -87,.052],[ .69, 167,.047],[ .43,  83,.046],
  [ .26, -14,.038],[ .17,-162,.032]
 ];
 const n=x=>x.toFixed(6);
 // The stand-alone optical comparison has no world grid.
 const width=globalThis.CompactCity?W:1024,pierZ=(width*.42).toFixed(2);
 const waves=bands.map(([length,angle,slope],i)=>{
  const a=angle*Math.PI/180,k=2*Math.PI/length;
  const dir=`vec2(${n(Math.cos(a))},${n(Math.sin(a))})`;
  // Deep-water dispersion for the short optical waves only. Fade each
  // frequency using the actual projected length per pixel along that wave.
  return `{
     vec2 bearing=${dir};
     float phase=dot(bearing,p)*${n(k)}-uTime*${n(Math.sqrt(9.81*k))}+${n(i*2.39)};
     float pass=1.-smoothstep(.85,2.88,fwidth(phase));
     float gain=.65+.35*dot(bearing,breeze);
     crossing+=bearing*(${n(slope)}*gain*pass*cos(phase+${i%2?'-':''}bend));
    }`;
 }).join('\n');

 const foam=`
    float seaPixel=max(length(dFdx(p)),length(dFdy(p)));
    float readable=1.-smoothstep(.38,2.9,seaPixel);
    float windPatch=vnoise((p-uDrift*.14)*vec2(.077,.102));
    float breakPatch=vnoise(p*vec2(.21,.12)+vec2(uTime*.31,windPatch));
    float torn=smoothstep(.23,.81,breakPatch*.71+windPatch*.29+.22*(lace-.5));
    // Foamy portions of the same physical crest have different lifetimes.
    // Keep the actual contact line and suppress subpixel whitecap flashes.
    float froth=mix(.23,1.16,torn)*mix(1.,.69,smoothstep(5.,24.,d));
    bubbles=max(edgeFoam,bubbles*mix(1.,froth,smoothstep(.43,3.6,d)));
    bubbles=min(1.,bubbles)*readable;
    detail*=1.-smoothstep(.025,.097,seaPixel);
    // The existing water mesh ends at the moving wet edge. Only its wet
    // fragments can form a contact rim. Never draw a second plane.
    vec2 station=vec2(p.x-${width+40}.,abs(p.y-${pierZ}));
    vec2 outside=max(vec2(abs(station.x-55.)-55.,station.y-4.),0.);
    float pierCover=1.-smoothstep(.0,1.18,length(outside));
    float pileShade=0.;
    if(pierCover>.0){
     vec2 arm=station-vec2(6.*clamp(floor(station.x/6.+.5),0.,18.),3.6);
     float r=length(arm),gap=max(0.,r-.266);
     float incident=.5+.5*dot(arm/max(.001,r),vec2(.99,.14*sign(p.y-${pierZ})));
     float surgeHeight=smoothstep(-.1,.18,vSea.y+.24*smoothstep(${width+64}.,${width+77}.,p.x));
     float skin=exp(-gap*9.)*smoothstep(.01,.42,d)*(.21+.79*incident);
     float fizz=skin*(.13+.66*surgeHeight)*smoothstep(.11,.77,lace+.25*broken);
     bubbles=max(bubbles,min(.77,fizz)*readable);
     pileShade=exp(-gap*3.);
    }

    `;
 const slopes=`
    vec2 breeze=uWind/max(.1,length(uWind));
    float bend=3.6*(windPatch-.5)+1.3*(breakPatch-.5);
    vec2 crossing=vec2(0.);
    ${waves}
    // Differentiate the existing swell and the curved breaker in both
    // directions. No second displacement is added to the water mesh.
    float riseHere=swell(p,uTime);
    vec2 east=p+vec2(.15,0.),south=p+vec2(0.,.15);
    vec2 grade=(vec2(swell(east,uTime),swell(south,uTime))-riseHere)/.15;
    float deep=smoothstep(7.,23.,d)*(1.-dock);
    grade*=mix(smoothstep(.6,5.5,d),.30,dock)*(1.-.36*deep);
    if(d<30.){
     vec2 crest=vec2(breaker(east,d+.15,uTime),breaker(south,d,uTime));
     grade+=(crest-breaking)*((.16+.12*seaState())*(1.-dock)/.15);
    }
    float exposure=(1.-.67*dock)*smoothstep(.08,2.1,d);
    float textureStrength=seaState()*exposure*mix(.61,1.44,windPatch);
    vec2 slopes=grade*readable+crossing*textureStrength;
    vec3 seaNormal=normalize(vec3(-slopes.x,1.,-slopes.y));
    roughnessFactor+=.084*(1.-readable)*(1.-bubbles);
    `;

 // Streaks of coarser, darker deposits below the wind-rippled upper beach.
 // Use the undisturbed grade and last high water, not the moving wet edge,
 // so strata stay put as the tide breathes and tread still cuts through.
 const sand=`
    float aboveTide=intertidalEdge(shoreP.y)-shoreP.x;
    float pocket=vnoise(shoreP*vec2(.082,.043));
    float lee=vnoise(shoreP*vec2(.47,.17)+pocket*2.6);
    float highWater=aboveTide-5.8+3.6*(pocket-.5)+1.4*(wash-.5);
    float deposits=(1.-smoothstep(.15,2.6,abs(highWater)))*(.29+.71*lee);
    float fine=smoothstep(3.1,15.,highWater)*smoothstep(.18,.78,pocket+.24*(lee-.5));
    float ridge=dot(shoreP,vec2(25.6,6.83))+lee*7.1+irregular*3.2;
    float corrugation=sin(ridge)*(1.-smoothstep(.71,2.67,fwidth(ridge)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.55,.48),deposits);
    diffuseColor.rgb*=1.+(1.-wet)*fine*(.18+.081*corrugation);
    `;
 // The road and sea share this capture. On High, ease an escaping ripple
 // back to the undistorted ray on that axis. Clamping every escaping ripple
 // to one texel would stretch a bright pane. Fade only when neither ray
 // reaches the map, e.g. a displaced crest or an older camera pose.
 const reflection=`
    if(reflOn>.5&&vMirror.w>=.001){
     vec4 uv=vMirror;
     vec3 perturbed=(viewMatrix*vec4(seaNormal-vec3(0.,1.,0.),0.)).xyz;
     uv.xy+=perturbed.xy*.046*uv.w;
     vec2 inFrame=uv.xy/uv.w;
     vec2 margin=min(inFrame,1.-inFrame);
     float edge=min(margin.x,margin.y),capture=1.;
     if(uSeaRim>0.){
      if(edge<0.){
       vec2 anchor=vMirror.xy/uv.w;
       vec2 ripple=smoothstep(vec2(-uSeaRim),vec2(0.),margin);
       uv.xy=clamp(mix(anchor,inFrame,ripple),0.,1.)*uv.w;
       vec2 room=max(margin,min(anchor,1.-anchor));
       capture=smoothstep(-.04,-.005,min(room.x,room.y));
      }
     }else capture=smoothstep(.003,.049,edge);
     if(capture>.0)gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2DProj(tRefl,uv).rgb,fres*.89*(1.-bubbles)*capture);
    }
    `;
 // Filter the reflected ray, preserving the same solar and lunar bearings
 // and cloud-filtered radiance used by the sky. Keep the quay shadow hook.
 const glint=`
    vec3 rayToSky=reflect(-eye,seaNormal);
    float blur=clamp(length(fwidth(rayToSky))*1.7,0.,1.);
    float spread=mix(206.,64.,blur);
    float sunTrail=pow(max(dot(rayToSky,uSun),0.),spread)*smoothstep(-.012,.075,uSun.y);
    float moonTrail=pow(max(dot(rayToSky,uMoon),0.),spread*.75);
    vec3 shine=uSunlight*sunTrail*1.62+vec3(.19,.25,.35)*moonTrail*uMoonLight*(1.-uDay);
    gl_FragColor.rgb+=shine*(1.-bubbles)*(1.-.73*uMist)*(spread/206.);
    gl_FragColor.rgb*=1.-.39*pierCover-.15*pileShade;
    `;
 return {foam,slopes,sand,reflection,glint};
})();
