// KF26-068 viewer. Mounts in [data-inspect=kf26-068]; same controls as jz61202-viewer.js: free zoom, pan, draws only when something moves.
// data-glb may be a .glb, or a .js module whose default export is the same file in base64 (for hosts that do not serve .glb to everyone).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const root=document.querySelector('[data-inspect=kf26-068]');
const GLB=root.dataset.glb,BYTES=+root.dataset.bytes;
const stage=root.querySelector('.insp-stage'),$=s=>root.querySelector(s)||stage.querySelector(s),status=$('.insp-status');
const ui=s=>root.querySelectorAll(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOV=26,BRASS=new THREE.Color(0xb08a52);

/* ---------- colorways: frame color, lens tint and how dark the lens looks (no transmission: it shimmers on phones) ---------- */
const WAYS={ // see-through lens tints in the JZ61202 colors (owner, 2026-12-31)
  blue:{name:'Matte Black, Cerulean Blue lenses',frame:0x1b1b1d,lens:0x1593c9,tint:.6},
  black:{name:'Matte Black, Black lenses',frame:0x1b1b1d,lens:0x1d1e20,tint:.84},
  pink:{name:'Matte Black, Light Pink lenses',frame:0x1b1b1d,lens:0xe88cc8,tint:.52},
  plum:{name:'Matte Black, Plum lenses',frame:0x1b1b1d,lens:0x5e0432,tint:.8}};
// mirror coatings: four colors from straight on to steep angles, sampled from the owner's reference photos. Ruby Sunset: violet, rose, ruby, orange. Sky Blue: aqua, sky, azure, royal. Pink Flash: orchid pink, orchid, rose, dusty rose
const MIRROR={on:{value:0},ramp:{value:[0,0,0,0].map(()=>new THREE.Color())}};

/* ---------- views: direction from the target (front = +z), target in mm, width of the area shown in mm ---------- */
const ALL=[0,-13,-62];
const VIEWS={
  angle:{d:[-.6,.36,.86],t:[2,-12,-58],w:262,m:.9},front:{d:[0,0,1],t:[0,-9,0],w:166},side:{d:[-1,.02,.02],t:[0,-14,-72],w:206},back:{d:[.42,.42,-1],t:[0,-11,-66],w:266},top:{d:[0,1,.02],t:[0,0,-74],w:308},
  bridge:{d:[-.32,.3,1],t:[0,1,-4],w:54,m:.85,part:['bridge']},hinge:{d:[.62,.5,-.62],t:[-61,0,-36],w:42,m:.8,part:['end','block','screw_hinge','screw_lens']},pads:{d:[.62,.02,-.78],t:[-11.5,-9,-12],w:38,m:.75,part:['pad']},
  lens:{d:[-1,.12,1],t:[-37,-8,-16],w:112,part:['lens']},temple:{d:[-1,.16,.12],t:[-60,-3,-78],w:120,part:['temple']},tip:{d:[-.8,.35,-.5],t:[-24,-10,-124],w:84,m:.7,part:['tip']}};

let renderer,scene,camera,controls,hit,model,ready=false,starting=false,dirty=true,goal=null,part=null,partT=0,way='blue';
const meshes={},frames=[];

const std=o=>new THREE.MeshPhysicalMaterial(o);
const mats={
  acetate:std({roughness:.6,envMapIntensity:.62}),                      // matte TR90: broad, soft highlights
  blackmetal:std({roughness:.5,envMapIntensity:.72}), // matte black coating on metal: a touch tighter than TR90
  silicone_black:std({color:0x121213,roughness:.8,sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color(0x3a3a3c),envMapIntensity:.45}),
  metal:std({color:0x6d6e70,metalness:1,roughness:.34,envMapIntensity:.9}),
  pad:std({color:0xe9edec,roughness:.62,transparent:true,opacity:.86,envMapIntensity:.7}), // frosted: writes depth, so it sits right on both sides of the dark lens
  lens:std({roughness:.29,transparent:true,clearcoat:.8,clearcoatRoughness:.27,envMapIntensity:.85,depthWrite:false})};
mats.lens.onBeforeCompile=s=>{s.uniforms.mirrorOn=MIRROR.on;s.uniforms.ramp=MIRROR.ramp;
  s.fragmentShader='uniform float mirrorOn;uniform vec3 ramp[4];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float nv=saturate(abs(dot(normalize(vViewPosition),normal))),edge=pow(1.-nv,3.);
diffuseColor.a=clamp(mix(diffuseColor.a,1.,edge*.8),0.,1.);
if(mirrorOn>.5){ // coating on the outside face only: the cut edge stays gray
  vec3 wn=inverseTransformDirection(normal,viewMatrix),wp=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition);
  float outer=smoothstep(.45,.6,dot(wn,vec3(sign(wp.x)*.457,0.,.889)));
  float t=acos(nv)/1.5708;vec3 c=mix(ramp[0],ramp[1],smoothstep(.08,.27,t));c=mix(c,ramp[2],smoothstep(.24,.42,t));c=mix(c,ramp[3],smoothstep(.42,.7,t));
  float l=dot(outgoingLight-totalEmissiveRadiance,vec3(.2126,.7152,.0722));
  outgoingLight=mix(outgoingLight,c*(.66+1.9*l)+vec3(l*.16)+totalEmissiveRadiance,outer);diffuseColor.a=mix(diffuseColor.a,.95,outer);
  // anti-reflective coating on the inside face: glare toward the wearer is cut, and what is left is a faint tint of the same colors
  float inner=smoothstep(.45,.6,-dot(wn,vec3(sign(wp.x)*.457,0.,.889)));
  outgoingLight=mix(outgoingLight,outgoingLight*.3/(1.+7.*l)+mix(c,ramp[0],.4)*(.09+.6*l/(1.+2.2*l))+totalEmissiveRadiance,inner);
}
#include <opaque_fragment>`)}; // darker where you look along the lens
mats.lens.customProgramCacheKey=()=>'sunlens-mirror';

function lightbox(){ // product-photo light tent: pale all round, soft boxes above, left, right and behind, dark strips so metal has something to reflect
  const s=new THREE.Scene(),b=(c,w,h,p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c,c,c),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.5,.5),side:THREE.BackSide})));
  b(5.2,13,9,[0,11,2]);b(3.4,5,11,[-11,3,8]);b(2.8,4,11,[12,3,6]);b(2.6,12,6,[0,5,-13]);b(1.5,7,5,[1,2,14]);b(.3,30,30,[0,-11,0]);
  b(.05,1.6,12,[-7,2,11]);b(.05,1.6,12,[8,2,-9]);b(.05,1.4,12,[7,2,12]);b(.05,1.4,12,[-12,2,-4]);
  return s;
}
function paint(){
  const w=WAYS[way];for(const m of frames)m.color.set(w.frame);for(const o of meshes.lens)for(const m of [o.userData.base,o.userData.hi]){m.color.set(w.lens);m.opacity=w.tint}MIRROR.on.value=w.mirror?1:0;w.mirror?.forEach((c,i)=>MIRROR.ramp.value[i].set(c));
  ui('[data-way]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.way===way));
  ui('.insp-way').forEach(e=>e.textContent=w.name);dirty=true;
}

/* ---------- selecting a part: bright brass glow that settles, so the finish can still be judged ---------- */
const outlines=[];
function glow(){
  const lit=part?(1*Math.max(0,1-(performance.now()-partT-900)/900)):0,k=Math.min(1,lit);
  for(const [n,list] of Object.entries(meshes))for(const o of list){const h=o.userData.hi,on=!!part&&part.includes(n);o.material=on?h:o.userData.base;if(on){h.emissive.copy(BRASS);h.emissiveIntensity=(n==='lens'?.3:.6)*k}}
  for(const o of outlines)o.visible=!!part&&part.includes('lens');
  return part&&performance.now()-partT<1900;
}
function select(p){part=p||null;partT=performance.now();dirty=true}

/* ---------- camera ---------- */
const V=(a)=>new THREE.Vector3(...a);
const distFor=w=>(camera.aspect<1.2&&w>150?w*.77:w)/(2*Math.tan(THREE.MathUtils.degToRad(FOV/2))*Math.min(camera.aspect,1.75));
function go(name,instant){
  const v=VIEWS[name];if(!v)return;
  const t=V(v.t),p=t.clone().add(V(v.d).normalize().multiplyScalar(distFor(v.w*(v.m&&camera.aspect<1.2?v.m:1))));
  root.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.go===name));
  select(v.part);
  if(instant||reduce){controls.target.copy(t);camera.position.copy(p);goal=null}
  else goal={t0:performance.now(),ms:900,ta:controls.target.clone(),tb:t,sa:new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),sb:new THREE.Spherical().setFromVector3(p.clone().sub(t))};
  if(goal){let d=goal.sb.theta-goal.sa.theta;d=Math.atan2(Math.sin(d),Math.cos(d));goal.sb.theta=goal.sa.theta+d}
  dirty=true;
}
function step(){
  if(!goal)return;const k=Math.min(1,(performance.now()-goal.t0)/goal.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,m=THREE.MathUtils.lerp;
  controls.target.lerpVectors(goal.ta,goal.tb,e);
  const s=new THREE.Spherical(Math.exp(m(Math.log(goal.sa.radius),Math.log(goal.sb.radius),e)),m(goal.sa.phi,goal.sb.phi,e),m(goal.sa.theta,goal.sb.theta,e));
  camera.position.setFromSpherical(s).add(controls.target);if(k>=1)goal=null;dirty=true;
}
function free(){goal=null;if(part)select(null);root.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-pressed','false'))}
function dolly(f){free();const o=camera.position.clone().sub(controls.target);o.setLength(THREE.MathUtils.clamp(o.length()*f,controls.minDistance,controls.maxDistance));
  goal={t0:performance.now(),ms:reduce?1:260,ta:controls.target.clone(),tb:controls.target.clone(),sa:new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),sb:new THREE.Spherical().setFromVector3(o)};dirty=true}
function turn(dx,dy){free();const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.theta+=dx;s.phi=THREE.MathUtils.clamp(s.phi+dy,.02,Math.PI-.02);camera.position.setFromSpherical(s).add(controls.target);dirty=true}
const ray=new THREE.Raycaster();
function focusAt(x,y){ // double-click or double-tap: bring that point to the centre and move closer
  const r=hit.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);
  const h=ray.intersectObjects(Object.values(meshes).flat().filter(o=>o.name!=='lens'),false)[0];if(!h)return;
  free();const off=camera.position.clone().sub(controls.target),d=Math.max(34,Math.min(off.length()*.5,camera.position.distanceTo(h.point)*.5));
  goal={t0:performance.now(),ms:reduce?1:700,ta:controls.target.clone(),tb:h.point.clone(),sa:new THREE.Spherical().setFromVector3(off),sb:new THREE.Spherical().setFromVector3(off.clone().setLength(d))};dirty=true;
}

function size(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!renderer)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
function scaleBar(){
  const mm=stage.clientHeight/(2*camera.position.distanceTo(controls.target)*Math.tan(THREE.MathUtils.degToRad(FOV/2)));
  const n=[1,2,5,10,20,50].find(v=>v*mm>=56)||50;$('.insp-scale i').style.width=(n*mm).toFixed(1)+'px';$('.insp-scale span').textContent=n+' mm';
}
function frame(){
  if(!ready||!stage.closest('.view,body').matches('.view.on,body')||document.hidden)return;
  step();if(controls.update())dirty=true;if(glow())dirty=true;if(!dirty)return;dirty=false;
  const d=camera.position.distanceTo(controls.target);camera.near=THREE.MathUtils.clamp(d*.12,2,8);camera.far=d+420;camera.updateProjectionMatrix(); // tight depth range: no flicker on inlays
  renderer.render(scene,camera);scaleBar();
}

async function download(){
  if(/\.js(\?|$)/.test(GLB)){const m=await import(new URL(GLB,document.baseURI).href),b=atob(m.default),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer}
  const r=await fetch(GLB);if(!r.ok)throw new Error('HTTP '+r.status);
  if(!r.body?.getReader)return r.arrayBuffer();
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;status.textContent=`Hanging the work… ${Math.min(99,Math.round(n/BYTES*100))}%`}
  return new Blob(parts).arrayBuffer();
}
async function start(){
  if(starting)return;starting=true;
  let file=null;
  try{
    file=await download();
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,logarithmicDepthBuffer:false});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(lightbox(),.025).texture;
    const key=new THREE.DirectionalLight(0xffffff,.95);key.position.set(220,320,300);const rim=new THREE.DirectionalLight(0xffffff,.4);rim.position.set(-260,120,-200);
    scene.add(key,rim,new THREE.HemisphereLight(0xffffff,0x8a8070,.2));
    camera=new THREE.PerspectiveCamera(FOV,1,8,1200);
    hit=document.createElement('div');hit.className='hit3d';hit.setAttribute('data-lenis-prevent-wheel','');stage.prepend(renderer.domElement);stage.insertBefore(hit,renderer.domElement.nextSibling);
    controls=new OrbitControls(camera,hit);Object.assign(controls,{enableDamping:!reduce,dampingFactor:.09,rotateSpeed:.75,zoomSpeed:1.1,zoomToCursor:true,enablePan:true,screenSpacePanning:true,minDistance:22,maxDistance:900});
    controls.addEventListener('start',free);controls.addEventListener('change',()=>{dirty=true});
    hit.addEventListener('wheel',()=>{if(goal||part)free()},{passive:true});
    hit.addEventListener('dblclick',e=>focusAt(e.clientX,e.clientY));
    let tap=0,tx=0,ty=0,dn=0,sx=0,sy=0,many=false;
    hit.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;many=!e.isPrimary;dn=performance.now();sx=e.clientX;sy=e.clientY});
    hit.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||many||performance.now()-dn>250||Math.hypot(e.clientX-sx,e.clientY-sy)>10)return;
      const n=performance.now();if(n-tap<320&&Math.hypot(e.clientX-tx,e.clientY-ty)<28){tap=0;focusAt(e.clientX,e.clientY)}else{tap=n;tx=e.clientX;ty=e.clientY}});
    const g=await new GLTFLoader().parseAsync(file,'');
    model=g.scene;model.traverse(o=>{if(o.name==='kf26-068')o.scale.setScalar(1)}); // file is in metres, the viewer works in mm
    const list=[];model.traverse(o=>{if(o.isMesh)list.push(o)});
    for(const o of list){
      const n=(o.name||o.parent.name).replace(/_[LR]$/,'');o.name=n;(meshes[n]??=[]).push(o);
      const m=o.material.name;o.material=mats[m]||mats.acetate;o.renderOrder=n==='lens'?4:n==='pad'?3:0;
      o.userData.base=o.material;const h=o.material.clone();if(n==='lens'){h.onBeforeCompile=mats.lens.onBeforeCompile;h.customProgramCacheKey=mats.lens.customProgramCacheKey}o.userData.hi=h;if(m==='acetate'||m==='blackmetal')frames.push(h);
      if(n==='lens'){const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,14),new THREE.LineBasicMaterial({color:BRASS,transparent:true}));e.renderOrder=5;e.visible=false;e.raycast=()=>{};o.add(e);outlines.push(e)}
    }
    frames.push(mats.acetate,mats.blackmetal);scene.add(model);new ResizeObserver(size).observe(stage);size();paint();go('angle',true);ready=true;root.classList.add('is-ready');
    renderer.setAnimationLoop(frame);
    window.__view={go,camera,controls,renderer,meshes,setWay:w=>{way=w;paint()},redraw:()=>{dirty=true;frame()}};
  }catch(e){console.error(e);root.classList.add('no-gl');stage.classList.add('no-gl');status.textContent=file?'This browser cannot show 3D. Showing a still picture instead.':'The 3D model could not load here. Showing a still picture instead.'}
}

root.addEventListener('click',e=>{
  const w=e.target.closest('[data-way]');if(w){way=w.dataset.way;try{localStorage.setItem('rz-kf26-068',way)}catch(_){}
    if(ready)paint();else{ui('[data-way]').forEach(b=>b.setAttribute('aria-pressed',b===w));ui('.insp-way').forEach(e=>e.textContent=WAYS[way].name)}return}
  if(!ready)return;
  const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);if(stage.getBoundingClientRect().top<-60)stage.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});return}
  const z=e.target.closest('[data-zoom]');if(z)dolly(z.dataset.zoom==='in'?.68:1.47);
});
stage.addEventListener('keydown',e=>{if(!ready)return;
  const k={ArrowLeft:()=>turn(-.12,0),ArrowRight:()=>turn(.12,0),ArrowUp:()=>turn(0,-.1),ArrowDown:()=>turn(0,.1),'+':()=>dolly(.8),'=':()=>dolly(.8),'-':()=>dolly(1.25),'0':()=>go('angle')}[e.key];
  if(k){e.preventDefault();k()}});
try{const s=localStorage.getItem('rz-kf26-068');if(WAYS[s])way=s}catch(_){}
const shown=()=>{const v=stage.closest('.view');return !v||v.classList.contains('on')};
addEventListener('pv:route',()=>{if(shown()){start();dirty=true;if(ready){size();go('angle',true)}}});
if(shown())start();
