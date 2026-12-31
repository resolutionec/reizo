// Jz61202 inspect viewer. Mounts in [data-inspect=jz61202]; same controls as vesper-viewer.js: free zoom, pan, draws only when something moves.
// data-glb may be a .glb, or a .js module whose default export is the same file in base64 (for hosts that do not serve .glb to everyone).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const root=document.querySelector('[data-inspect=jz61202]');
const GLB=root.dataset.glb,BYTES=+root.dataset.bytes;
const stage=root.querySelector('.insp-stage'),$=s=>root.querySelector(s)||stage.querySelector(s),status=$('.insp-status');
const ui=s=>root.querySelectorAll(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOV=26,BRASS=new THREE.Color(0xb08a52);

/* ---------- colorways: alpha is how solid the acetate looks face-on (no transmission: it shimmers on phones) ---------- */
const WAYS={
  blue:{name:'Cerulean Blue, semi-transparent',c:0x1593c9,rough:.36,coat:0,front:.55,back:.5,metal:0x0b5f8c},
  black:{name:'Black, semi-transparent',c:0x131315,rough:.38,coat:0,front:.86,back:.6,metal:0x0c0c0d},
  pink:{name:'Light Pink, semi-transparent',c:0xe88cc8,rough:.36,coat:0,front:.42,back:.36,metal:0xc06fa0},   // chip TRLT-PURPLE
  plum:{name:'Plum, semi-transparent',c:0x5e0432,rough:.37,coat:0,front:.8,back:.58,metal:0x450a28}};           // chip TPK-PT7562C

/* ---------- views: direction from the target (front = +z), target in mm, width of the area shown in mm ---------- */
const ALL=[0,-13,-62];
const VIEWS={
  angle:{d:[-.62,.34,.86],t:[2,-18,-50],w:256},front:{d:[0,0,1],t:[0,-14,0],w:170},side:{d:[-1,.02,.02],t:[0,-14,-66],w:196},back:{d:[.42,.42,-1],t:ALL,w:262},top:{d:[0,1,.02],t:[0,0,-66],w:300},
  rivets:{d:[-.7485,.4693,-.4685],t:[-61.4,.45,-.2],w:18,m:.56,part:'rivet'},hinge:{d:[-1,.32,.38],t:[-67,0,-6],w:32,part:'temple'},bridge:{d:[0,0,1],t:[0,-3,4],w:50,part:'front'},
  pads:{d:[.72,.07,-.7],t:[-10,-14.2,-1],w:36,part:'pad'},lens:{d:[-1,.12,1],t:[-35,-14,0],w:112,part:'lens'},tip:{d:[-1,.18,.1],t:[-60,-9,-112],w:96,part:'core'}};

let renderer,scene,camera,controls,hit,model,ready=false,starting=false,dirty=true,goal=null,part=null,partT=0,way='blue';
const meshes={},acetate=[],metals=[];

function acetateMat(side){
  const m=new THREE.MeshPhysicalMaterial({side,transparent:true,clearcoatRoughness:.05,envMapIntensity:.5});
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 vd=normalize(vViewPosition);float nv=dot(normal,vd);if(nv<.06)normal=normalize(normal+vd*(.06-nv));} // no dark fringe on silhouettes`)
    // satin nylon: denser where you look along it, and edges pick up light travelling through the material
    .replace('#include <opaque_fragment>',`float edge=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),2.6);
if(diffuseColor.a<.995){diffuseColor.a=clamp(mix(diffuseColor.a,1.,edge*.7),0.,1.);outgoingLight+=diffuseColor.rgb*edge*.55;}
#include <opaque_fragment>`);
  };
  return m;
}
const paintMat=()=>new THREE.MeshPhysicalMaterial({roughness:.27,clearcoat:.35,clearcoatRoughness:.2,envMapIntensity:.75});
const mats={front:acetateMat(THREE.FrontSide),back:acetateMat(THREE.BackSide),metal:paintMat(),
  pad:new THREE.MeshPhysicalMaterial({color:0xeef1f0,roughness:.14,transparent:true,opacity:.21,clearcoat:1,clearcoatRoughness:.1,side:THREE.DoubleSide,depthWrite:false}),
  lens:new THREE.MeshPhysicalMaterial({color:0xf3f7f6,roughness:.29,transparent:true,opacity:.1,clearcoat:.8,clearcoatRoughness:.27,envMapIntensity:.85,depthWrite:false,side:THREE.DoubleSide})};
mats.front.customProgramCacheKey=mats.back.customProgramCacheKey=()=>'nylon';mats.back.depthWrite=false;

function lightbox(){ // product-photo light tent: pale all round, soft boxes above, left, right and behind, dark strips so metal has something to reflect
  const s=new THREE.Scene(),b=(c,w,h,p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c,c,c),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.5,.5),side:THREE.BackSide})));
  b(5.2,13,9,[0,11,2]);b(3.4,5,11,[-11,3,8]);b(2.8,4,11,[12,3,6]);b(2.6,12,6,[0,5,-13]);b(1.5,7,5,[1,2,14]);b(.3,30,30,[0,-11,0]);
  b(.05,1.6,12,[-7,2,11]);b(.05,1.6,12,[8,2,-9]);b(.05,1.4,12,[7,2,12]);b(.05,1.4,12,[-12,2,-4]);
  return s;
}
function paint(){
  const w=WAYS[way];for(const m of metals)m.color.set(w.metal);
  for(const [k,m] of [['front',mats.front],['back',mats.back]]){m.color.set(w.c);m.roughness=w.rough;m.clearcoat=w.coat;m.opacity=w[k];m.transparent=w.front<1;m.needsUpdate=true}
  mats.front.depthWrite=true;for(const o of acetate)o.visible=w.front<1; // back faces only matter when you can see through
  ui('[data-way]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.way===way));
  ui('.insp-way').forEach(e=>e.textContent=w.name);dirty=true;
}

/* ---------- selecting a part: bright brass glow that settles, so the finish can still be judged ---------- */
const outlines=[];
function glow(){
  const lit=part?(1*Math.max(0,1-(performance.now()-partT-900)/900)):0,k=Math.min(1,lit);
  for(const [n,list] of Object.entries(meshes))for(const o of list){const h=o.userData.hi;if(!h)continue;const on=part===n;o.material=on?h:o.userData.base;if(on){h.emissive.copy(BRASS);h.emissiveIntensity=(n==='lens'?.5:.6)*k;if(n==='pad')h.opacity=.21+.3*k;if(n==='lens')h.opacity=.1+.2*k+.05}}
  mats.front.emissive.copy(BRASS);mats.front.emissiveIntensity=part==='front'?.35*k:0;
  for(const o of outlines)o.visible=part==='lens';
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
    model=g.scene;model.traverse(o=>{if(o.name==='jz61202')o.scale.setScalar(1)}); // file is in metres, the viewer works in mm
    const list=[];model.traverse(o=>{if(o.isMesh)list.push(o)});
    for(const o of list){
      const n=(o.name||o.parent.name).replace(/_[LR]$/,'');o.name=n;(meshes[n]??=[]).push(o);
      if(n==='front'||n==='tip'){o.material=mats.front;o.renderOrder=2;const b=new THREE.Mesh(o.geometry,mats.back);b.renderOrder=1;b.raycast=()=>{};o.add(b);acetate.push(b);continue}
      o.material=n==='lens'?mats.lens:n==='pad'?mats.pad:mats.metal;o.renderOrder=n==='lens'?4:n==='pad'?3:0;
      o.userData.base=o.material;const h=o.material.clone();o.userData.hi=h;if(o.material===mats.metal)metals.push(h);
      if(n==='lens'){const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,14),new THREE.LineBasicMaterial({color:BRASS,transparent:true}));e.renderOrder=5;e.visible=false;e.raycast=()=>{};o.add(e);outlines.push(e)}
    }
    metals.push(mats.metal);scene.add(model);new ResizeObserver(size).observe(stage);size();paint();go('angle',true);ready=true;root.classList.add('is-ready');
    renderer.setAnimationLoop(frame);
    window.__view={go,camera,controls,renderer,meshes,setWay:w=>{way=w;paint()},redraw:()=>{dirty=true;frame()}};
  }catch(e){console.error(e);root.classList.add('no-gl');stage.classList.add('no-gl');status.textContent=file?'This browser cannot show 3D. Showing a still picture instead.':'The 3D model could not load here. Showing a still picture instead.'}
}

root.addEventListener('click',e=>{
  const w=e.target.closest('[data-way]');if(w){way=w.dataset.way;try{localStorage.setItem('rz-jz61202',way)}catch(_){}
    if(ready)paint();else{ui('[data-way]').forEach(b=>b.setAttribute('aria-pressed',b===w));ui('.insp-way').forEach(e=>e.textContent=WAYS[way].name)}return}
  if(!ready)return;
  const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);if(stage.getBoundingClientRect().top<-60)stage.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});return}
  const z=e.target.closest('[data-zoom]');if(z)dolly(z.dataset.zoom==='in'?.68:1.47);
});
stage.addEventListener('keydown',e=>{if(!ready)return;
  const k={ArrowLeft:()=>turn(-.12,0),ArrowRight:()=>turn(.12,0),ArrowUp:()=>turn(0,-.1),ArrowDown:()=>turn(0,.1),'+':()=>dolly(.8),'=':()=>dolly(.8),'-':()=>dolly(1.25),'0':()=>go('angle')}[e.key];
  if(k){e.preventDefault();k()}});
try{const s=localStorage.getItem('rz-jz61202');if(WAYS[s])way=s}catch(_){}
const shown=()=>{const v=stage.closest('.view');return !v||v.classList.contains('on')};
addEventListener('pv:route',()=>{if(shown()){start();dirty=true;if(ready){size();go('angle',true)}}});
if(shown())start();
