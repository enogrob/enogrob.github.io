import * as THREE from 'three';
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js';

// Sunstone Reach — generated proposal. Simulation state is independent of meshes.
const $ = selector => document.querySelector(selector);
const canvas = $('#scene'), world = $('#world'), dialog = $('#details');
const portal = { x: 0, z: -8 };
const crystals = [[-5, 1], [4, 3], [3, -5]].map(([x,z]) => ({x,z, collected:false}));
const trees = [[-8,2],[-8,-1],[-6,-5],[-4,-8],[5,-8],[8,-4],[9,0],[7,5],[-7,6],[3,8],[-3,9]];
const start = {x:0, z:5.8};
const state = { x:start.x, z:start.z, heading:0, jumpTime:0, elapsed:0, count:0, won:false, destination:null };
const pressed = new Set();
const hint = $('#message');
let hintTime = 0;
const clamp = (n,min,max) => Math.max(min, Math.min(max,n));
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const forward = {x:-.466,z:-.885}, right = {x:.885,z:-.466};

let renderer, fallback = false;
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  $('#renderer-mode').textContent = 'Renderização WebGL';
} catch {
  fallback = true;
  renderer = new SVGRenderer();
  renderer.setQuality('low');
  renderer.setPrecision(1);
  renderer.domElement.setAttribute('aria-hidden','true');
  world.insertBefore(renderer.domElement,canvas);
  $('#renderer-mode').textContent = 'Renderização SVG';
}
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8c91c7);
scene.fog = new THREE.FogExp2(0x8c91c7,.012);
const camera = new THREE.PerspectiveCamera(42,1,.1,160);
scene.add(new THREE.HemisphereLight(0xffe4ca,0xb2b0ff,2.1));
const sun = new THREE.DirectionalLight(0xffdf9f,fallback ? .85 : 3.0);
sun.position.set(10,22,-12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:75});
sun.shadow.bias = -.0005;
scene.add(sun);
if(fallback) scene.add(new THREE.AmbientLight(0x9999aa,1));
const rim = new THREE.DirectionalLight(0xbab5ff,fallback ? .3 : 1.2);
rim.position.set(-15,8,10); scene.add(rim);

function mat(color,options={}) {
  return new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.82,...options});
}
function place(geometry,material,parent,x=0,y=0,z=0) {
  const object = new THREE.Mesh(geometry,material);
  parent.add(object); object.position.set(x,y,z);
  object.castShadow=true; object.receiveShadow=true;
  return object;
}
function group(parent,x=0,y=0,z=0) {
  const g = new THREE.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
let seed=731;
function random() { seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
const grass=mat(0x65a274), cliff=mat(0x85718c), rock=mat(0x625671);
const sand=mat(0xd1b18a), bark=mat(0x795464), leaf=mat(0x32816d);
const leafLight=mat(0x5ca87d), flower=mat(0xf0a5b8);
const gold=mat(0xffc85d,{metalness:.3,roughness:.35,emissive:0x644000,emissiveIntensity:.3});
const island=group(scene);
const ground=place(new THREE.CylinderGeometry(12,11.7,.7,24),grass,island,0,-.35,0);
place(new THREE.CylinderGeometry(11.8,8.1,3,24),cliff,island,0,-2.1,0);
place(new THREE.CylinderGeometry(8.2,2.2,3.5,16),rock,island,0,-5.2,0);
function patch(x,z,rx,rz) {
  const p=place(new THREE.CircleGeometry(1,20),sand,island,x,.015,z);
  p.rotation.x=-Math.PI/2; p.scale.set(rx,rz,1); p.castShadow=false;
}
patch(0,0,2.3,2); patch(-2.5,2,3.2,.65); patch(1.5,-3,1.1,4.5); patch(0,-8,2.1,1.7);
for(let i=0;i<25;i++){
  const a=i*2.4,r=11.3+random()*.5;
  const stone=place(new THREE.DodecahedronGeometry(.4+random()*.5),rock,island,Math.cos(a)*r,-.6,Math.sin(a)*r);
  stone.scale.y=1.4;
}
trees.forEach(([x,z],i)=>{
  const t=group(island,x,0,z), h=2.8+random()*.9;
  place(new THREE.CylinderGeometry(.12,.21,h*.55,7),bark,t,0,h*.275,0);
  if(i%3===0){
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2;
      place(new THREE.IcosahedronGeometry(h*.28),flower,t,Math.cos(a)*h*.2,h*.76,Math.sin(a)*h*.2);
    }
  } else {
    place(new THREE.ConeGeometry(h*.34,h*.67,7),leaf,t,0,h*.62,0);
    place(new THREE.ConeGeometry(h*.25,h*.52,7),leafLight,t,0,h*.88,0);
  }
});
for(let i=0;i<(fallback?35:150);i++){
  const a=random()*Math.PI*2,r=Math.sqrt(random())*10.8,x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(r<3.2 || Math.abs(x)<1.6 || (z< -5 && Math.abs(x)<3)) continue;
  const detail=place(i%4===0 ? new THREE.IcosahedronGeometry(.12) : new THREE.ConeGeometry(.07,.28,4),i%4===0?flower:leafLight,island,x,.13,z);
  detail.castShadow=false;
}
const water=place(new THREE.CircleGeometry(120,64),mat(0x748dc2,{roughness:.4}),scene,0,-7.2,0);
water.rotation.x=-Math.PI/2; water.castShadow=false;
if(!fallback){
  const cloudMat=mat(0xf2c5c3);
  for(let i=0;i<16;i++){
    const a=random()*Math.PI*2,r=26+random()*30;
    const cloud=group(scene,Math.cos(a)*r,-2+random()*12,Math.sin(a)*r);
    for(let j=0;j<3;j++){
      const puff=place(new THREE.IcosahedronGeometry(1+random(),1),cloudMat,cloud,j*1.5,0,0);
      puff.scale.set(1.4,.43,.85); puff.castShadow=false;
    }
  }
}
const gateway=group(scene,portal.x,0,portal.z);
place(new THREE.CylinderGeometry(1.5,1.7,.25,12),rock,gateway,0,.125,0);
place(new THREE.TorusGeometry(1.03,.16,8,32),gold,gateway,0,1.45,0);
const veilMat=new THREE.MeshBasicMaterial({color:0x6a97cc,transparent:true,opacity:.22,side:THREE.DoubleSide});
place(new THREE.CircleGeometry(.88,32),veilMat,gateway,0,1.45,0).castShadow=false;
const orbit=place(new THREE.TorusGeometry(1.24,.035,6,40),gold,gateway,0,1.45,0);
const crystalMat=mat(0xffd16a,{emissive:0xff8c23,emissiveIntensity:.65,roughness:.28});
const crystalViews=crystals.map(c=>{
  const root=group(scene,c.x,0,c.z);
  const crystal=place(new THREE.OctahedronGeometry(.45),crystalMat,root,0,1.05,0);
  crystal.scale.y=1.5;
  const ring=place(new THREE.TorusGeometry(.44,.025,5,20),gold,root,0,.08,0);
  ring.rotation.x=Math.PI/2;
  return {root,crystal};
});
const avatar=group(scene);
const fur=mat(0xf4a64f), cream=mat(0xffe0a7), dark=mat(0x25223b), scarf=mat(0x51c6c4);
const body=place(new THREE.SphereGeometry(.42,10,8),fur,avatar,0,.53,0);
body.scale.set(.84,1.12,.86);
const head=place(new THREE.SphereGeometry(.42,12,9),fur,avatar,0,.94,.12);
head.scale.set(1,.88,.9);
const muzzle=place(new THREE.SphereGeometry(.23,10,7),cream,avatar,0,.87,.39);
muzzle.scale.set(1,.55,.6);
place(new THREE.SphereGeometry(.075,8,6),dark,avatar,0,.91,.5);
for(const s of [-1,1]){
  const ear=place(new THREE.ConeGeometry(.17,.42,4),fur,avatar,s*.23,1.29,.1);
  ear.rotation.z=-s*.2;
  place(new THREE.SphereGeometry(.075,8,6),dark,avatar,s*.18,1,.45);
  const foot=place(new THREE.SphereGeometry(.14,8,6),dark,avatar,s*.2,.15,.08);
  foot.scale.z=1.4;
}
const collar=place(new THREE.TorusGeometry(.29,.08,6,14),scarf,avatar,0,.75,.04);
collar.rotation.x=Math.PI/2;
const tail=place(new THREE.SphereGeometry(.23,9,7),fur,avatar,0,.48,-.43);
tail.scale.set(.8,.8,1.9); tail.rotation.x=.3;
place(new THREE.SphereGeometry(.16,8,6),cream,avatar,0,.55,-.74);
const shadow=place(new THREE.CircleGeometry(.39,20),new THREE.MeshBasicMaterial({color:0x302746,transparent:true,opacity:.25,depthWrite:false}),scene);
shadow.rotation.x=-Math.PI/2; shadow.castShadow=false;

function message(text,seconds=3) {
  hint.textContent=text; hint.classList.add('show'); hintTime=seconds;
}
function directionTo(point) {
  const dx=point.x-state.x, dz=point.z-state.z;
  const horizontal=dx*right.x+dz*right.z;
  const vertical=dx*forward.x+dz*forward.z;
  if(Math.abs(vertical)>Math.abs(horizontal)) return vertical>0?'à frente':'atrás';
  return horizontal>0?'à direita':'à esquerda';
}
function updateHud(){
  $('#count').textContent=state.count+' / 3';
  document.querySelectorAll('#gems i').forEach((el,i)=>el.classList.toggle('found',i<state.count));
  let text='Reúna as três pedras e alcance o portal.';
  if(state.count===2){
    const remaining=crystals.find(c=>!c.collected);
    text='Falta uma pedra. Procure '+directionTo(remaining)+'.';
  }
  if(state.count===3) text='O portal está aberto. Alcance-o.';
  if(state.won) text='Missão concluída.';
  $('.hud p').textContent=text;
}
function reset(){
  Object.assign(state,{x:start.x,z:start.z,heading:0,jumpTime:0,count:0,won:false,destination:null});
  crystals.forEach(c=>c.collected=false);
  pressed.clear(); updateHud(); message('Jornada reiniciada.');
}
$('#reset').onclick=reset;
$('#about').onclick=()=>{pressed.clear();dialog.showModal();};
$('#close').onclick=()=>dialog.close();
const allowed=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ']);
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(dialog.open || !allowed.has(key)) return;
  e.preventDefault(); pressed.add(key); state.destination=null;
  if(key===' ' && !e.repeat && !state.jumpTime && !state.won) state.jumpTime=.001;
});
window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>pressed.clear());
document.querySelectorAll('[data-key]').forEach(button=>{
  const key=button.dataset.key;
  button.addEventListener('pointerdown',e=>{
    e.preventDefault(); button.setPointerCapture(e.pointerId); pressed.add(key); state.destination=null;
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(event,()=>pressed.delete(key));
});
const ray=new THREE.Raycaster(), pointer=new THREE.Vector2();
canvas.addEventListener('pointerdown',e=>{
  if(dialog.open || state.won) return;
  const r=canvas.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObject(ground)[0];
  if(hit && Math.hypot(hit.point.x,hit.point.z)<11.2)
    state.destination={x:hit.point.x,z:hit.point.z};
});
function resize(){
  const w=world.clientWidth,h=world.clientHeight;
  if(!w || !h) return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(world); resize();
function step(dt){
  if(dialog.open || state.won) return;
  let dx=0,dz=0;
  const has=(a,b)=>pressed.has(a)||pressed.has(b);
  if(has('w','arrowup')) {dx+=forward.x;dz+=forward.z;}
  if(has('s','arrowdown')) {dx-=forward.x;dz-=forward.z;}
  if(has('d','arrowright')) {dx+=right.x;dz+=right.z;}
  if(has('a','arrowleft')) {dx-=right.x;dz-=right.z;}
  if(!dx && !dz && state.destination){
    dx=state.destination.x-state.x; dz=state.destination.z-state.z;
    if(Math.hypot(dx,dz)<.22){state.destination=null;dx=dz=0;}
  }
  const length=Math.hypot(dx,dz);
  if(length){
    dx/=length; dz/=length;
    const next={x:state.x+dx*4.1*dt,z:state.z+dz*4.1*dt};
    if(Math.hypot(next.x,next.z)<11.25 && !trees.some(([x,z])=>distance(next,{x,z})<.66)){
      state.x=next.x; state.z=next.z;
    } else state.destination=null;
    state.heading=Math.atan2(dx,dz);
  }
  if(state.jumpTime){
    state.jumpTime+=dt;
    if(state.jumpTime>.8) state.jumpTime=0;
  }
  for(const c of crystals){
    if(!c.collected && distance(state,c)<.85){
      c.collected=true; state.count++; updateHud();
      message(state.count===3?'As três pedras foram reunidas. Vá ao portal.':'Pedra coletada · '+state.count+' / 3');
    }
  }
  if(state.count===3 && distance(state,portal)<1.4){
    state.won=true; state.destination=null; updateHud();
    message('Missão concluída! Reinicie para explorar novamente.',12);
  }
}
camera.position.set(10,15,19); camera.lookAt(0,0,0);
function syncView(){
  const leap=state.jumpTime ? Math.sin(state.jumpTime/.8*Math.PI)*1.05 : 0;
  avatar.position.set(state.x,leap+.03+Math.sin(state.elapsed*6)*.018,state.z);
  let turn=state.heading-avatar.rotation.y;
  turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  avatar.rotation.y+=turn*Math.min(1,1/3);
  shadow.position.set(state.x,.035,state.z); shadow.material.opacity=.25-leap*.12;
  crystalViews.forEach((view,i)=>{
    view.root.visible=!crystals[i].collected;
    view.crystal.rotation.y=state.elapsed*1.2+i;
    view.crystal.position.y=1.05+Math.sin(state.elapsed*2.2+i)*.15;
  });
  const open=state.count===3;
  veilMat.color.setHex(open?0x50f4dd:0x6a97cc);
  veilMat.opacity=(open?.7:.22)+Math.sin(state.elapsed*2)*.07;
  orbit.rotation.z=state.elapsed*.25;
  const fx=state.x*.24, fz=state.z*.24;
  camera.position.lerp(new THREE.Vector3(10+fx,15,19+fz),.08);
  camera.lookAt(fx,0,fz-1);
}
let previous=performance.now(), rendered=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=clamp((now-previous)/1000,0,.04); previous=now;
  state.elapsed+=dt;
  if(hintTime>0 && (hintTime-=dt)<=0) hint.classList.remove('show');
  step(dt); syncView();
  if(!fallback || now-rendered>=50){
    renderer.render(scene,camera); rendered=now;
  }
}
updateHud(); requestAnimationFrame(frame);
