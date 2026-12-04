import { sampleXianovaMark } from "./xianova-mark";

export type ParticleShape = 0 | 1 | 2;
export type ParticleField = {
  setShape: (shape: ParticleShape) => void;
  setAnimated: (animated: boolean) => void;
  dispose: () => void;
};

// Independently parameterised offset ribbon and soft optical-density grains.
// Retain the broad, closed silhouette; no reference-site node or shader runs here.
const VERTEX = `
precision highp float;
attribute vec2 a_surface;
attribute vec4 a_grain;
attribute vec3 a_mark;
attribute vec4 a_markMeta;
uniform float u_time, u_dpr, u_density, u_reveal, u_scatter;
uniform vec3 u_weights;
uniform vec4 u_layout, u_title;
uniform vec2 u_size, u_pointer, u_tilt;
uniform float u_hover;
varying mediump float v_alpha, v_tone, v_signal, v_pixelMode;
const float TAU = 6.283185307179586;

mat3 turnX(float a) { float c=cos(a),s=sin(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); }
mat3 turnY(float a) { float c=cos(a),s=sin(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); }
mat3 turnZ(float a) { float c=cos(a),s=sin(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }

void surface(float u, float v, out vec3 point, out vec3 normal) {
  float c=cos(u),s=sin(u),c3=cos(3.*u+.2),s3=sin(3.*u+.2);
  float radius=1.+.075*c3+.045*sin(2.*u-.6);
  float radiusSlope=-.225*s3+.09*cos(2.*u-.6);
  vec3 centre=vec3(1.13*radius*c+.07*cos(2.*u+.3),
    .92*radius*s+.045*sin(3.*u), .18*sin(2.*u-.4)+.06*cos(3.*u));
  vec3 centreSlope=vec3(1.13*(radiusSlope*c-radius*s)-.14*sin(2.*u+.3),
    .92*(radiusSlope*s+radius*c)+.135*cos(3.*u), .36*cos(2.*u-.4)-.18*sin(3.*u));
  float breathing=.96+.04*cos(.17*u_time);
  float width=(.40+.055*cos(u-.4)+.025*sin(3.*u+.12*u_time))*breathing;
  float widthSlope=(-.055*sin(u-.4)+.075*cos(3.*u+.12*u_time))*breathing;
  float fold=.5*u+1.22+.052*u_time+.17*sin(2.*u-.11*u_time);
  float foldSlope=.5+.34*cos(2.*u-.11*u_time);
  vec3 radial=vec3(c,s,0.), radialSlope=vec3(-s,c,0.);
  vec3 span=cos(fold)*radial+vec3(0.,0.,sin(fold));
  vec3 spanSlope=cos(fold)*radialSlope-sin(fold)*foldSlope*radial+vec3(0.,0.,cos(fold)*foldSlope);
  point=centre+v*width*span;
  normal=normalize(cross(centreSlope+v*(widthSlope*span+width*spanSlope),span));
}

void main() {
  float angle=TAU*fract(a_surface.x+u_time*.0034);
  float across=(a_surface.y*2.-1.)*1.08;
  // A local geometric pattern is learned, carried along the surface, and
  // repeated in new regions: an abstract object-centric transfer sequence.
  // Remain on the existing ribbon; never replace it with a diagram or logo.
  float lesson=mod(u_time,24.);
  float transfer=smoothstep(4.,7.,lesson)*(1.-smoothstep(21.,24.,lesson));
  float progress=smoothstep(6.,20.,lesson);
  float source=smoothstep(.88,.997,cos(angle-.70));
  float targetA=smoothstep(.88,.997,cos(angle-2.85));
  float targetB=smoothstep(.88,.997,cos(angle-4.95));
  float learning=.2+.8*smoothstep(0.,2.,lesson)*(1.-smoothstep(4.,8.,lesson));
  float learned=source*learning;
  float reused=transfer*(targetA*smoothstep(9.,12.,lesson)+targetB*smoothstep(15.,18.,lesson));
  float aggregation=clamp(learned+reused,0.,1.);
  float constraint=(1.-smoothstep(.65,1.05,abs(across)))*u_weights.z;
  across-=sin(across*9.)*.035*aggregation*constraint;
  vec3 ribbon, ribbonNormal;
  surface(angle,across,ribbon,ribbonNormal);
  float phi=a_surface.y*TAU;
  vec3 ringNormal=vec3(cos(angle)*cos(phi),sin(angle)*cos(phi),sin(phi));
  vec3 ring=vec3(cos(angle),sin(angle),0.)+ringNormal*.26;
  float spatial=1.-u_weights.x;
  float isExtra=step(a_markMeta.z,-.5);
  if (isExtra>.5 && u_weights.x>.995) {
    gl_Position=vec4(2.,2.,2.,1.);
    gl_PointSize=0.;
    return;
  }

  float isRing=step(a_markMeta.w,0.);
  float isAmbient=step(2.5,a_markMeta.w);
  float isLower=step(1.,a_markMeta.w)*(1.-isAmbient);
  float isUpper=(1.-isRing)*(1.-isLower)*(1.-isAmbient);
  float edgeWeight=max(0.,a_markMeta.z);
  float ambientRad=clamp(a_markMeta.w-3.,0.,1.);

  float ringU=clamp((-a_markMeta.w-.02)/.96,0.,1.);
  float ringArc=min(ringU,1.-ringU)*2.;
  float ringAngle=ringU*TAU+u_time*.12;
  float ringBreath=1.+.005*sin(ringAngle*3.-u_time*1.2);
  mat3 ringSpin=turnZ(u_time*.08);
  vec3 ringPos=vec3((ringSpin*a_mark).xy*ringBreath,a_mark.z);
  vec3 ringNormLocal=normalize(vec3((ringSpin*vec3(a_markMeta.xy,0.)).xy*.68,.73));

  float upperPos=clamp((a_markMeta.w-.05)/.90,0.,1.);
  float lowerPos=clamp((a_markMeta.w-1.05)/.90,0.,1.);
  float swirlPhase=u_time*1.05+a_mark.y*7.+a_grain.x*TAU;
  float swirlAmp=.006*(1.-edgeWeight)*(isUpper+isLower);
  vec3 bladeSwirl=vec3(vec2(-a_markMeta.y,a_markMeta.x)*sin(swirlPhase)*swirlAmp,.003*cos(swirlPhase)*(1.-edgeWeight));

  // Opening Causal Genesis (0.0s - 4.15s): Ring -> Upper Human -> Waist -> Permanent Lower Humanoid
  float ringGen=smoothstep(ringArc*.85,ringArc*.85+.28,u_time);
  float ringLead=ringGen*(1.-ringGen)*4.;
  float upperDelay=.75+upperPos*.85+a_grain.w*.22;
  float upperGen=smoothstep(upperDelay,upperDelay+.52,u_time);

  float lowerGenStart=2.05+lowerPos*.85+a_grain.w*.32;
  float gGen=clamp((u_time-lowerGenStart)/.95,0.,1.);
  float gEase=gGen*gGen*(3.-2.*gGen);
  vec3 pUpperSrc=vec3(-a_mark.x,-a_mark.y,a_mark.z+.02);
  vec3 pWaist=vec3(.04*sin(a_grain.x*TAU),0.,.085+.03*a_grain.y);
  vec3 lowerGenPos=(1.-gEase)*(1.-gEase)*pUpperSrc+2.*(1.-gEase)*gEase*pWaist+gEase*gEase*a_mark;
  float lowerVisibility=step(.002,gGen)*smoothstep(0.,.12,gGen);
  float lowerGenFlight=sin(gEase*3.14159265);

  vec3 lowerPosLocal=lowerGenPos+bladeSwirl*gEase;
  vec3 upperPosLocal=a_mark+bladeSwirl;
  vec3 markPoint=ringPos*isRing+upperPosLocal*isUpper+lowerPosLocal*isLower+a_mark*isAmbient;
  vec3 bladeNormLocal=normalize(vec3(a_markMeta.xy*.68,.73));
  vec3 markNormLocal=normalize(ringNormLocal*isRing+bladeNormLocal*(isUpper+isLower)+vec3(0.,0.,1.)*isAmbient);
  vec3 spatialPoint=ring*u_weights.y+ribbon*u_weights.z;
  vec3 spatialNormal=ringNormal*u_weights.y+ribbonNormal*u_weights.z;
  // A small subset of the existing buffer draws three different objects.
  // The same two contact anchors and constraint axis recur on each object.
  // Object shape changes, manipulation relationships remain transferable.
  float semantic=0., semanticActivation=0., route=0.;
  if (a_grain.x<.025 && u_weights.z>0.) {
    float scene=floor(a_grain.z*3.);
    float sceneAngle=scene<.5 ? .70 : (scene<1.5 ? 2.85 : 4.95);
    semanticActivation=scene<.5 ? learning : transfer*smoothstep(scene<1.5 ? 9. : 15.,scene<1.5 ? 12. : 18.,lesson);
    vec3 centre, objectNormal;
    surface(sceneAngle,0.,centre,objectNormal);
    vec3 tangent=normalize(vec3(-sin(sceneAngle),cos(sceneAngle),.12));
    vec3 transverse=normalize(cross(objectNormal,tangent));
    float contourAngle=a_surface.x*TAU;
    vec2 direction=vec2(cos(contourAngle),sin(contourAngle));
    float exponent=scene<.5 ? .30 : (scene<1.5 ? 1. : .42);
    vec2 contour=sign(direction)*pow(abs(direction),vec2(exponent));
    vec2 local=contour*vec2(scene>1.5 ? .25 : .21,scene<1.5 && scene>.5 ? .18 : .15);
    if (a_grain.x>=.017 && a_grain.x<.021) {
      local=vec2((a_surface.x*2.-1.)*.16,0.);
    } else if (a_grain.x>=.021) {
      float side=a_surface.x<.5 ? -1. : 1.;
      local=vec2(side*.16,0.)+vec2(cos(a_surface.y*TAU),sin(a_surface.y*TAU))*.010*sqrt(a_grain.y);
    }
    vec3 objectPoint=centre+tangent*local.x+transverse*local.y+objectNormal*.055;
    spatialPoint=mix(spatialPoint,objectPoint,u_weights.z);
    spatialNormal=normalize(mix(spatialNormal,objectNormal,u_weights.z));
    semantic=u_weights.z;
  }
  if (a_grain.x>=.025 && a_grain.x<.029 && u_weights.z>0.) {
    vec3 routePoint, routeNormal;
    surface(.70+TAU*a_surface.x,0.,routePoint,routeNormal);
    spatialPoint=mix(spatialPoint,routePoint+routeNormal*.055,u_weights.z);
    spatialNormal=normalize(mix(spatialNormal,routeNormal,u_weights.z));
    semantic=u_weights.z;
    semanticActivation=transfer*(1.-smoothstep(progress,progress+.06,a_surface.x));
    route=1.;
  }
  float arrival=clamp(u_reveal*1.35-a_grain.w*.35,0.,1.);
  arrival=arrival*arrival*(3.-2.*arrival);
  float rim=across*across;
  vec3 drift=normalize(a_grain.yzw-vec3(.4999));
  float spread=(1.-arrival)*(1.-arrival)*.65+u_scatter*u_scatter*.95;
  markPoint+=drift*(.18+.62*a_grain.w)*spread;
  spatialPoint+=drift*(.18+.62*a_grain.w)*spread+spatialNormal*(a_grain.z-.5)*.016*rim;

  float humanT=u_time*.60;
  float robotT=(u_time-.55)*.60;
  mat3 ambRot=turnX(.028*sin(u_time*.24)+u_tilt.y*.85)
    *turnY(-.045+.035*cos(u_time*.20)+u_tilt.x*1.05);
  mat3 ringRot=turnX(.048*sin(u_time*.32)+u_tilt.y*1.25)
    *turnY(-.07+.055*cos(u_time*.26)+u_tilt.x*1.55)*turnZ(.02*sin(u_time*.20));
  mat3 upperRot=turnX(.055*sin(humanT)+u_tilt.y*1.45)
    *turnY(-.08+.085*cos(humanT*.78)+u_tilt.x*1.75)*turnZ(.028*sin(humanT*.56));
  mat3 lowerRot=turnX(.050*sin(robotT)+u_tilt.y*1.35)
    *turnY(-.08+.078*cos(robotT*.78)+u_tilt.x*1.65)*turnZ(-.022*sin(robotT*.56));
  mat3 markRot=ringRot*isRing+upperRot*isUpper+lowerRot*isLower+ambRot*isAmbient;
  mat3 rotation=turnX(-.86+.06*sin(u_time*.09)+u_tilt.y)
    *turnY(.22+.10*sin(u_time*.06)+u_tilt.x)*turnZ(.72+.10*sin(u_time*.07));
  vec3 markNormal=normalize(markRot*markNormLocal);
  vec3 point=(markRot*markPoint)*u_weights.x+(rotation*spatialPoint);
  vec3 normal=normalize(markNormal*u_weights.x+(rotation*spatialNormal));
  float cameraDepth=4.8-point.z;
  vec2 projected=point.xy*2.95/cameraDepth*vec2(1./u_layout.w,1.)*u_layout.z+u_layout.xy;
  vec2 pixel=(projected*.5+.5)*u_size;

  vec2 delta=pixel-u_pointer;
  float distance=length(delta);
  float proximity=exp(-dot(delta,delta)/(88.*88.))*u_hover;
  float wave=sin(distance*.045-u_time*2.2)*proximity;
  vec2 markCenterPx=(u_layout.xy*.5+.5)*u_size;
  vec2 mirrorPtr=2.*markCenterPx-u_pointer;
  vec2 mirrorDelta=pixel-mirrorPtr;
  float mirrorDist=length(mirrorDelta);
  float mirrorProx=exp(-dot(mirrorDelta,mirrorDelta)/(84.*84.))*u_hover*step(.01,u_weights.x);
  float mirrorWave=sin(mirrorDist*.045-u_time*2.2+.35)*mirrorProx*.85;
  float touchStrength=max(proximity,mirrorProx);
  pixel+=delta/max(distance,1.)*wave*3.4+mirrorDelta/max(mirrorDist,1.)*mirrorWave*3.0;

  float edgeFade=smoothstep(0.,28.,pixel.x)*smoothstep(0.,28.,u_size.x-pixel.x)
    *smoothstep(0.,24.,pixel.y)*smoothstep(0.,24.,u_size.y-pixel.y);
  float facing=abs(dot(normal,normalize(vec3(-.32,.79,.52))));
  float grazing=pow(1.-facing,.85);
  float edgeProfile=exp(-pow(abs(across)/.96,8.));
  float softness=mix(.42,1.,smoothstep(0.,1.,cameraDepth/6.));
  float inkDensity=(.09+.53*grazing)*mix(1.,edgeProfile,u_weights.z);

  float markFacing=abs(dot(markNormal,normalize(vec3(-.36,.74,.56))));
  float orbPhase=ringAngle-u_time*(TAU/10.);
  float twinArc=pow(max(1e-4,cos(orbPhase)),10.)*.82+pow(max(1e-4,-cos(orbPhase)),12.)*.46;

  float upperDensity=mix(.48+.14*(1.-markFacing),.78,edgeWeight)*upperGen;
  float lowerDensity=mix(.48+.14*(1.-markFacing),.78,edgeWeight)*lowerVisibility*(1.+.32*lowerGenFlight);
  float ringDensity=.76*ringGen*(1.+.24*twinArc+.38*ringLead);
  float ambGen=smoothstep(.15,1.35,u_time);
  float ambFalloff=1.-smoothstep(.35,1.,ambientRad);
  float ambRest=.065*ambFalloff;
  float ambDensity=(ambRest+(.44*proximity+.38*mirrorProx)*ambFalloff)*ambGen;
  float markDensity=(ringDensity*isRing+upperDensity*isUpper+lowerDensity*isLower+ambDensity*isAmbient)*(1.+.22*touchStrength);

  float bladeTone=mix(.54*smoothstep(.05,.95,markFacing),.08+.12*smoothstep(.2,.95,markFacing),edgeWeight);
  float markTone=bladeTone*(1.-isAmbient)+.24*isAmbient;
  float pointerLift=max(0.,wave)*.035;
  float spatialAlpha=inkDensity*softness*edgeFade*arrival*(1.-smoothstep(.2,1.,u_scatter))*u_density*1.75;
  float markAlpha=markDensity*edgeFade*(1.-smoothstep(.2,1.,u_scatter));
  v_alpha=mix(markAlpha,spatialAlpha,spatial)*(1.-isExtra*u_weights.x);
  v_tone=mix(markTone,.8*smoothstep(.08,.95,facing),spatial);
  float carrier=smoothstep(.89,.998,cos(angle-(.70+TAU*progress)))*transfer;
  float relationLane=exp(-across*across/.18);
  float pattern=.5+.5*cos(across*9.);
  v_alpha*=1.+aggregation*pattern*.24*u_weights.z;
  float objectClearance=max(source,max(targetA,targetB))*exp(-across*across/.16);
  v_alpha*=1.-objectClearance*.68*u_weights.z;
  float spatialSignal=(aggregation*pattern*.30+carrier*relationLane*.58+pointerLift)*u_weights.z;
  float ringFlowSignal=isRing*max(min(.84,twinArc),ringLead*.90);
  float upperFlowSignal=isUpper*(upperGen*(1.-upperGen)*.95);
  float lowerFlowSignal=isLower*(lowerGenFlight*.88);
  float hoverSignal=max(proximity*.88,mirrorProx*.82);
  float markSignal=ringFlowSignal+upperFlowSignal+lowerFlowSignal+hoverSignal;
  v_signal=clamp(mix(markSignal,spatialSignal,spatial),0.,.94);
  float anchor=step(.021,a_grain.x);
  float axis=step(.017,a_grain.x);
  float trace=smoothstep(a_surface.x-.08,a_surface.x+.08,.25+.75*semanticActivation);
  float featureAlpha=mix(.24,.64,anchor)*(.24+.76*semanticActivation)*mix(trace,1.,axis);
  featureAlpha=mix(featureAlpha,.24*semanticActivation,route);
  featureAlpha*=edgeFade*arrival*(1.-smoothstep(.2,1.,u_scatter));
  v_alpha=mix(v_alpha,featureAlpha,semantic);
  v_tone=mix(v_tone,.24,semantic);
  v_signal=mix(v_signal,mix(.30,.92,axis)*(.4+.6*semanticActivation),semantic);

  float basePx=clamp(u_size.y/162.,3.0,5.8);
  float sealPx=basePx*(.94+.14*edgeWeight)*(1.+.18*touchStrength);
  float ambPx=basePx*mix(.42,1.02,clamp(proximity+mirrorProx*.85,0.,1.));
  float pixelDiam=sealPx*(1.-isAmbient)+ambPx*isAmbient;
  float spatialDiam=mix(.60,1.04,a_grain.y*a_grain.y)*clamp(4.8/cameraDepth,.86,1.12);
  float cssDiameter=mix(pixelDiam,spatialDiam,spatial);
  float physicalDiameter=cssDiameter*u_dpr;
  v_alpha*=mix(1.,min(1.,physicalDiameter*physicalDiameter),spatial);
  v_alpha=min(.92,v_alpha);
  v_pixelMode=u_weights.x;
  gl_Position=vec4(pixel/u_size*2.-1.,0.,1.);
  gl_PointSize=max(1.,physicalDiameter);
}
`;

const FRAGMENT = `
precision mediump float;
varying mediump float v_alpha, v_tone, v_signal, v_pixelMode;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float r2=dot(q,q);
  vec2 ad=abs(q);
  float squareMask=1.-smoothstep(.78,.98,max(ad.x,ad.y));
  float roundMask=r2<=1. ? exp(-1.6*r2)*(1.-smoothstep(.35,1.,r2)) : 0.;
  float optical=mix(roundMask,squareMask,v_pixelMode);
  if(optical<.01) discard;
  float alpha=v_alpha*optical;
  vec3 graphite=vec3(.11,.17,.21), silver=vec3(.73,.78,.82);
  vec3 pigment=mix(mix(graphite,silver,v_tone),vec3(.11,.40,.47),v_signal);
  gl_FragColor=vec4(pigment*alpha,alpha);
}
`;

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const STRIDE = 13 * 4;

export type ParticleFieldOptions = {
  shape?: ParticleShape;
  animated?: boolean;
  prefersStatic?: boolean;
};

export function createParticleField(canvas: HTMLCanvasElement, initial?: ParticleFieldOptions): ParticleField | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const compile = (kind: number, source: string) => {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error("Particle shader allocation failed");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const reason = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(reason || "Particle shader compilation failed");
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  let fragment: WebGLShader;
  try { fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT); }
  catch (error) { gl.deleteShader(vertex); throw error; }
  const program = gl.createProgram();
  if (!program) { gl.deleteShader(vertex); gl.deleteShader(fragment); return null; }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const reason = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(reason || "Particle program linking failed");
  }

  const capacity = Math.round(clamp(Math.max(innerWidth * innerHeight, (window.screen?.width || 0) * (window.screen?.height || 0) * .4) * .22, 90000, 140000));
  const points = new Float32Array(capacity * 13);
  const { positions: markPos, meta: markMeta } = sampleXianovaMark(capacity);
  let seed = 46297;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < capacity; i++) {
    const offset = i * 13;
    const pOff = i * 3;
    const mOff = i * 4;
    // Low-discrepancy surface coverage, with small deterministic jitter. This
    // avoids the coarse clumps produced by entirely random UV sampling.
    points[offset] = (i * .7548776662466927 + random() * .005) % 1;
    points[offset + 1] = (i * .5698402909980532 + random() * .005) % 1;
    for (let j = 2; j < 6; j++) points[offset + j] = random();
    points[offset + 6] = markPos[pOff];
    points[offset + 7] = markPos[pOff + 1];
    points[offset + 8] = markPos[pOff + 2];
    points[offset + 9] = markMeta[mOff];
    points[offset + 10] = markMeta[mOff + 1];
    points[offset + 11] = markMeta[mOff + 2];
    points[offset + 12] = markMeta[mOff + 3];
  }
  const grains = gl.createBuffer();
  if (!grains) { gl.deleteProgram(program); return null; }
  gl.bindBuffer(gl.ARRAY_BUFFER, grains);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.useProgram(program);
  const attributes = [
    gl.getAttribLocation(program, "a_surface"),
    gl.getAttribLocation(program, "a_grain"),
    gl.getAttribLocation(program, "a_mark"),
    gl.getAttribLocation(program, "a_markMeta"),
  ];
  attributes.forEach(attribute => gl.enableVertexAttribArray(attribute));
  gl.vertexAttribPointer(attributes[0], 2, gl.FLOAT, false, STRIDE, 0);
  gl.vertexAttribPointer(attributes[1], 4, gl.FLOAT, false, STRIDE, 8);
  gl.vertexAttribPointer(attributes[2], 3, gl.FLOAT, false, STRIDE, 24);
  gl.vertexAttribPointer(attributes[3], 4, gl.FLOAT, false, STRIDE, 36);
  const uniforms = Object.fromEntries(["time", "dpr", "density", "reveal", "scatter", "weights", "layout", "title", "size", "pointer", "tilt", "hover"].map(name => [name, gl.getUniformLocation(program, `u_${name}`)]));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const hero = canvas.closest("section");
  const heading = hero?.querySelector("h1");
  const copy = heading?.parentElement;
  let width = 1, height = 1, dpr = 1, wanted = capacity, activeCount = capacity;
  let quality = 1, slowFrames = 0, sampleFrames = 0;
  let titleRight = 0, titleTop = 0, copyBottom = 0;
  let titleZone = [0, 0, 0, 0];
  const prefersStatic = Boolean(initial?.prefersStatic);
  let disposed = false, animated = Boolean(initial?.animated), visible = true;
  let frame = 0, previous = 0, time = prefersStatic ? 4.6 : 0, revealAge = 1.9;
  let hasPlayed = animated, scatter = 0;
  let shape: ParticleShape = initial?.shape ?? 0;
  const weights = [shape === 0 ? 1 : 0, shape === 1 ? 1 : 0, shape === 2 ? 1 : 0];
  let pointerX = -9999, pointerY = -9999, hover = 0, hoverTarget = 0;
  let tiltX = 0, tiltY = 0, targetTiltX = 0, targetTiltY = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  canvas.dataset.renderer = "webgl";
  canvas.dataset.surface = "xianova-offset-ribbon";
  canvas.dataset.grain = "soft-subpixel";
  canvas.dataset.narrative = "different-objects-shared-constraints";

  const draw = () => {
    if (disposed || gl.isContextLost()) return;
    const compact = width <= 767;
    const tablet = !compact && width <= 1023;
    const aspect = width / height;
    const markScale = compact
      ? clamp(aspect * 1.18, 0.46, 0.64)
      : tablet
        ? clamp(Math.min(aspect / 1.24, 0.96), 0.64, 0.96)
        : clamp(Math.min(aspect / 1.18, 1.30), 0.72, 1.30);
    const spatialScale = markScale * 0.84;
    const scale = (markScale * weights[0] + spatialScale * (1 - weights[0])) * (1 + .005 * Math.sin(time * .23));
    const centreX = compact ? 0 : tablet ? 0.32 : 0.36;
    const centreY = compact ? -0.09 : -0.02;
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.dpr, dpr);
    gl.uniform1f(uniforms.density, clamp(wanted / activeCount, 1, 1.6));
    gl.uniform1f(uniforms.reveal, Math.min(1, revealAge / 1.9));
    gl.uniform1f(uniforms.scatter, scatter);
    gl.uniform3f(uniforms.weights, weights[0], weights[1], weights[2]);
    gl.uniform4f(uniforms.layout, centreX, centreY, scale, aspect);
    gl.uniform4f(uniforms.title, titleZone[0], titleZone[1], titleZone[2], titleZone[3]);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform2f(uniforms.pointer, pointerX, height - pointerY);
    gl.uniform2f(uniforms.tilt, tiltX, tiltY);
    gl.uniform1f(uniforms.hover, hover);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, activeCount);
  };

  const running = () => animated && visible && !document.hidden && !disposed;
  const tick = (now: number) => {
    frame = 0;
    if (!running()) return;
    const elapsed = previous ? now - previous : 16.67;
    if (elapsed >= 15) {
      const dt = Math.min(elapsed / 1000, .1);
      const easing = 1 - Math.exp(-dt * 4.5);
      time += dt;
      revealAge += dt;
      hover += (hoverTarget - hover) * easing;
      tiltX += (targetTiltX - tiltX) * easing * .5;
      tiltY += (targetTiltY - tiltY) * easing * .5;
      for (let i = 0; i < 3; i++) weights[i] += ((shape === i ? 1 : 0) - weights[i]) * easing;
      draw();
      if (previous && elapsed > 30 && elapsed < 250) slowFrames++;
      if (++sampleFrames === 90) {
        if (slowFrames > 25 && quality > .36) {
          quality = Math.max(.36, quality * .8);
          activeCount = Math.round(clamp(wanted, 65000, capacity) * quality);
          canvas.dataset.particles = String(activeCount);
        }
        sampleFrames = slowFrames = 0;
      }
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (running()) {
      canvas.dataset.motion = "running";
      if (!frame) { previous = 0; frame = requestAnimationFrame(tick); }
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = previous = 0;
      canvas.dataset.motion = "paused";
    }
  };
  const measure = () => {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    const wasNarrow = width <= 1023;
    width = Math.max(rect.width, 1);
    height = Math.max(rect.height, 1);
    if (!wasNarrow && width <= 1023) { hover = hoverTarget = 0; tiltX = tiltY = targetTiltX = targetTiltY = 0; }
    const title = heading?.getBoundingClientRect();
    if (title) {
      titleRight = title.right - rect.left;
      titleTop = title.top - rect.top;
      copyBottom = (copy?.getBoundingClientRect().bottom ?? title.bottom) - rect.top;
      titleZone = [title.left - rect.left + title.width / 2, height - (title.top - rect.top + title.height / 2), title.width / 2, title.height / 2];
    }
    wanted = width * height * .22;
    activeCount = Math.round(clamp(wanted, 65000, capacity) * quality);
    canvas.dataset.particles = String(activeCount);
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4000000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  };
  const leave = () => { hoverTarget = 0; };
  const move = (event: PointerEvent) => {
    if (!animated || event.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    const lx = event.clientX - rect.left;
    const ly = event.clientY - rect.top;
    const inHero = ly >= 0 && ly <= rect.height;
    pointerX = lx;
    pointerY = ly;
    hoverTarget = inHero ? 1 : 0;
    targetTiltX = (event.clientX / innerWidth - .5) * .12;
    targetTiltY = (event.clientY / innerHeight - .5) * .08;
    clearTimeout(idleTimer);
    if (inHero) idleTimer = setTimeout(leave, 2200);
  };
  const scroll = () => {
    if (!hero) return;
    scatter = clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight * .85), 0, 1);
  };
  const visibility = () => { sync(); };
  const lost = (event: Event) => { event.preventDefault(); if (frame) cancelAnimationFrame(frame); frame = 0; };
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && entry.intersectionRatio > .1; sync(); }, { threshold: .1 });
  const resizeObserver = new ResizeObserver(measure);
  observer.observe(canvas);
  resizeObserver.observe(canvas);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave, { passive: true });
  window.addEventListener("scroll", scroll, { passive: true });
  hero?.addEventListener("animationend", measure);
  canvas.addEventListener("webglcontextlost", lost);
  document.fonts?.ready.then(() => { if (!disposed) measure(); });
  measure();
  scroll();
  sync();

  return {
    setShape(next) {
      shape = next;
      if (!animated) { weights.forEach((_, i) => { weights[i] = i === next ? 1 : 0; }); draw(); }
    },
    setAnimated(value) {
      if (value) hasPlayed = true;
      animated = value;
      if (!value) {
        clearTimeout(idleTimer);
        hoverTarget = 0;
        // Commit the complete mark when paused mid-genesis or under reduced-motion.
        if (hasPlayed || prefersStatic) {
          if (time < 4.2) time = 4.6;
          if (revealAge < 1.9) revealAge = 1.9;
          draw();
        }
      }
      sync();
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      clearTimeout(idleTimer);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", scroll);
      hero?.removeEventListener("animationend", measure);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteBuffer(grains);
      gl.deleteProgram(program);
      canvas.dataset.motion = "disposed";
    },
  };
}
