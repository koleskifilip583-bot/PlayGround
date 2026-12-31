import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const $=s=>document.querySelector(s);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#809087',.014);
const camera=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,700);
camera.position.set(0,6.2,24);camera.lookAt(0,2.5,-29);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
$('#viewport').appendChild(renderer.domElement);

const mats={};
function mat(color,roughness=.82,extra={}){return new THREE.MeshStandardMaterial({color,roughness,...extra});}
function box(p,x,y,z,w,h,d,m,rx=0,ry=0,rz=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function sphere(p,x,y,z,sx,sy,sz,m,n=16){const o=new THREE.Mesh(new THREE.SphereGeometry(1,n,10),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function cyl(p,x,y,z,r1,r2,h,m,n=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function tex(draw,rep=[1,1]){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'),256);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function makeMats(){
 const grass=tex((c,s)=>{c.fillStyle='#66744d';c.fillRect(0,0,s,s);for(let i=0;i<6500;i++){c.fillStyle=['#7d8754','#4b593e','#92965d'][i%3];c.globalAlpha=.38;c.fillRect(Math.random()*s,Math.random()*s,1+Math.random()*3,1+Math.random()*5)}c.globalAlpha=1},[28,28]);
 const dirt=tex((c,s)=>{c.fillStyle='#655e4c';c.fillRect(0,0,s,s);for(let i=0;i<4000;i++){c.fillStyle=['#897956','#3e4037','#a38d60'][i%3];c.globalAlpha=.25;c.fillRect(Math.random()*s,Math.random()*s,2+Math.random()*7,1+Math.random()*4)}c.globalAlpha=1},[3,30]);
 const plaster=tex((c,s)=>{c.fillStyle='#b6a987';c.fillRect(0,0,s,s);for(let i=0;i<1800;i++){c.fillStyle=i%3?'#e4d8b6':'#91856e';c.globalAlpha=.3;c.fillRect(Math.random()*s,Math.random()*s,1+Math.random()*4,1+Math.random()*4)}c.globalAlpha=1});
 mats.grass=new THREE.MeshStandardMaterial({map:grass,roughness:1});mats.dirt=new THREE.MeshStandardMaterial({map:dirt,roughness:1});mats.wall=new THREE.MeshStandardMaterial({map:plaster,roughness:.9});mats.wood=mat('#735337');mats.darkWood=mat('#44372b');mats.trim=mat('#d8cba8');mats.roof=mat('#59463e');mats.roof2=mat('#79604c');mats.stone=mat('#817b68');mats.glass=new THREE.MeshPhysicalMaterial({color:'#91aaa1',roughness:.18,metalness:.1,transparent:true,opacity:.66});mats.leaf=mat('#526347');mats.leaf2=mat('#788153');mats.leaf3=mat('#3f5746');mats.gold=mat('#b8a16b',.3,{metalness:.65});mats.apple=mat('#a84e39',.26);mats.carrot=mat('#d07a37',.55);mats.pink=new THREE.MeshPhysicalMaterial({color:'#b96f67',roughness:.36,clearcoat:.25,thickness:.5,attenuationColor:'#bd7773',attenuationDistance:.7});
}
makeMats();

// Atmospheric sky and environment
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,18),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 v;void main(){float h=v.y;vec3 c=mix(vec3(.66,.64,.54),vec3(.24,.43,.52),smoothstep(-.12,.55,h));c=mix(c,vec3(.87,.73,.52),smoothstep(.15,.02,abs(h-.05))*0.25);gl_FragColor=vec4(c,1.0);}'}));scene.add(sky);
import('three/addons/objects/Sky.js').then(({Sky})=>{const s=new Sky();s.scale.setScalar(450);s.material.uniforms.turbidity.value=8;s.material.uniforms.rayleigh.value=1.8;s.material.uniforms.mieCoefficient.value=.004;s.material.uniforms.mieDirectionalG.value=.82;s.material.uniforms.sunPosition.value.setFromSphericalCoords(1,THREE.MathUtils.degToRad(82),THREE.MathUtils.degToRad(210));scene.add(s);sky.visible=false;const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(s).texture;pm.dispose();}).catch(()=>{});

const hemi=new THREE.HemisphereLight('#d5dfc9','#3d4935',1.25);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffe1ad',3.2);sun.position.set(-38,58,-20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;sun.shadow.camera.far=180;sun.shadow.bias=-.0002;scene.add(sun);

// Ground, road and pond reflection
box(scene,0,-.25,0,220,.5,220,mats.grass);
box(scene,0,.01,-15,9,.08,150,mats.dirt);
const reflector=new Reflector(new THREE.CircleGeometry(11,40),{color:'#7a8d83',textureWidth:512,textureHeight:512,clipBias:.003});reflector.rotation.x=-Math.PI/2;reflector.position.set(-17,.09,-25);reflector.scale.set(1.5,.6,1);scene.add(reflector);

function house(){const h=new THREE.Group();h.position.set(-1,0,-81);scene.add(h);box(h,0,.22,0,11,.44,8,mat('#797365'));box(h,0,2.55,0,10.2,4.3,7.2,mats.wall);
 const roofGeo=new THREE.BufferGeometry();const v=new Float32Array([-6,4.7,-4.35,0,7.35,-4.35,6,4.7,-4.35,-6,4.7,4.35,0,7.35,4.35,6,4.7,4.35]);roofGeo.setAttribute('position',new THREE.BufferAttribute(v,3));roofGeo.setIndex([0,1,4,0,4,3,1,2,5,1,5,4,0,3,5,0,5,2,0,2,1,3,4,5]);roofGeo.computeVertexNormals();const r=new THREE.Mesh(roofGeo,mats.roof);r.castShadow=r.receiveShadow=true;h.add(r);
 box(h,0,.16,-5.05,4.6,.32,2.35,mats.wood);box(h,0,.32,-5.95,3.8,.22,.45,mats.trim);for(const x of [-2,2]){box(h,x,1.75,-5.85,.17,3.2,.17,mats.wood);box(h,x,3.43,-5.85,.22,.2,.22,mats.trim)}box(h,0,3.42,-5.85,4.25,.2,.22,mats.wood);
 box(h,-.72,1.42,-3.68,1.25,2.52,.15,mats.darkWood);box(h,-.72,1.42,-3.77,.12,.14,.06,mats.gold);for(const x of [-3.35,3.25]){box(h,x,2.65,-3.68,1.38,1.42,.18,mats.trim);box(h,x,2.65,-3.79,1.16,1.2,.08,mats.glass);box(h,x,2.65,-3.86,1.16,.09,.07,mats.trim)}box(h,3.4,6.1,.5,.85,2.7,.8,mat('#797365'));box(h,3.4,7.48,.5,1,.22,.95,mats.roof);
 return h
}
house();
function building(x,z,variant=0){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const w=variant?11:9,d=variant?8:7;box(g,0,1.9,0,w,3.8,d,mats.wall);box(g,0,3.9,0,w+.4,.25,d+.4,mats.wood);box(g,0,4.55,0,w+1,1,d+1,variant?mats.roof2:mats.roof,.09,0,0);box(g,0,1.25,-d/2-.08,1.3,2.5,.18,mats.darkWood);for(const xw of [-w*.28,w*.28]){box(g,xw,2.25,-d/2-.12,1.3,1.2,.14,mats.trim);box(g,xw,2.25,-d/2-.22,1.08,1,.06,mats.glass)}return g}
building(-15,-47,1);building(16,-39,0);building(-19,-68,0);building(21,-70,1);
function tree(x,z,s=1,pine=false){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);cyl(g,0,2.2,0,.42,.62,4.5,mat('#574632'),10);if(pine){for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(2.5-i*.35,3.5,8),i%2?mats.leaf3:mats.leaf);c.position.y=2.8+i*.85;c.castShadow=c.receiveShadow=true;g.add(c)}}else{for(const[a,b,c,r,m]of[[0,5.1,0,2.7,mats.leaf],[-1.4,4.6,.2,1.85,mats.leaf2],[1.3,4.65,-.3,1.9,mats.leaf3],[0,6.1,-.4,1.7,mats.leaf2]])sphere(g,a,b,c,r,r*.78,r*.84,m,14)}return g}
[[10,12,1],[17,2,.9],[-13,-5,1.1],[-22,10,.9],[24,-15,1.2],[-28,-22,1],[28,-35,1.1],[-24,-45,.9],[13,-57,1],[29,-62,.9],[-31,-72,1.1],[24,-78,1],[ -12,-91,1.1],[14,-88,.9],[-30,-4,.8]].forEach((a,i)=>tree(a[0],a[1],a[2],i%6===0));
function fence(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),g=new THREE.Group();g.position.set((x1+x2)/2,0,(z1+z2)/2);g.rotation.y=Math.atan2(-dz,dx);scene.add(g);const n=Math.floor(len/2.3);for(let i=0;i<=n;i++){const x=-len/2+i*len/n;box(g,x,.66,0,.16,1.3,.17,mats.wood)}box(g,0,.43,0,len,.13,.13,mats.wood);box(g,0,1.02,0,len,.13,.13,mats.wood)}fence(-12,-14,-12,-35);fence(12,-15,12,-36);fence(25,-48,25,-72);

// Particles: pollen and dust
const particleGeo=new THREE.BufferGeometry(),pts=[];for(let i=0;i<260;i++)pts.push((Math.random()-1)*90,Math.random()*14,(Math.random()-1)*90);particleGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const particles=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:'#eee1b2',size:.045,transparent:true,opacity:.45,depthWrite:false}));scene.add(particles);

// The pig is the playable star. The GLB remains the real pig model.
let pig, pigMixer, pigAnim, pigHealth=100;
new GLTFLoader().load('./public/models/giant-pig.glb',gltf=>{pig=gltf.scene;pig.position.set(0,.05,16);pig.rotation.y=Math.PI;pig.scale.setScalar(2.7);pig.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;if(o.material)o.material.roughness=.52}});scene.add(pig);pigMixer=new THREE.AnimationMixer(pig);if(gltf.animations.length){pigAnim=pigMixer.clipAction(gltf.animations[0]);pigAnim.play()}$('#loading').classList.add('done')},xhr=>{},()=>$('#loading').classList.add('done')); 

// The player is the pig. This invisible controller owns movement; the pig GLB renders the character.
const player=new THREE.Group();player.position.set(0,.05,16);scene.add(player);

// Detailed human NPCs keep the procedural character art in the living town.
const npcPositions=[[-3,8],[8,-8],[-11,-31],[12,-54],[-16,-74],[21,-18]];
const npcs=[];
function makeNPC(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const skin=new THREE.MeshStandardMaterial({color:'#9a6d52',roughness:.72});
 const cloth=new THREE.MeshStandardMaterial({color:'#6f7e68',roughness:.88});
 const denim=new THREE.MeshStandardMaterial({color:'#4f5e66',roughness:.82});
 const leather=new THREE.MeshStandardMaterial({color:'#4a3428',roughness:.68});
 const shirt=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.92,6,12),cloth);shirt.position.y=1.25;shirt.scale.set(.82,1,.55);shirt.castShadow=true;g.add(shirt);
 g.userData.baseX=x;g.userData.baseZ=z;g.userData.phase=Math.random()*6.28;npcs.push(g);return g}
npcPositions.forEach(p=>makeNPC(...p));

// Police pursuit: panic, sirens, and a brief chase begin when the pig rushes nearby.
const police=[];
function makePolice(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const body=new THREE.Mesh(new THREE.BoxGeometry(3.2,1.15,5.4),mat('#e8e8df'));body.position.y=1.1;body.castShadow=true;g.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(2.6,.9,2.4),mat('#3f4c55'));cabin.position.set(0,1.95,-.3);cabin.castShadow=true;g.add(cabin);
 for(const s of [-1,1])for(const zz of [-1.7,1.7]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.32,12),mat('#202020'));w.rotation.z=Math.PI/2;w.position.set(s*1.55,.55,zz);g.add(w)}
 g.userData.active=false;g.userData.phase=Math.random()*6;police.push(g);return g}
makePolice(-26,-38);makePolice(28,-65);
let chaseActive=false,chaseTime=0,funnyEventTimer=18+Math.random()*20;
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.12,16),leather);belt.position.y=.76;belt.scale.z=.58;belt.castShadow=true;player.add(belt);
const head=new THREE.Mesh(new THREE.SphereGeometry(.39,20,14),skin);head.position.set(0,2.15,0);head.scale.set(.84,1.05,.82);head.castShadow=true;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.41,18,10,0,Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:'#302923',roughness:.9}));hair.position.set(0,2.29,-.01);hair.scale.set(.88,.75,.86);hair.castShadow=true;player.add(hair);
const nose=new THREE.Mesh(new THREE.ConeGeometry(.055,.16,8),skin);nose.rotation.x=Math.PI/2;nose.position.set(0,2.13,.34);player.add(nose);
for(const side of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.72,5,8),cloth);arm.position.set(side*.66,1.28,0);arm.rotation.z=side*.09;arm.castShadow=true;player.add(arm);arm.userData.walkPart='arm';arm.userData.side=side;const hand=new THREE.Mesh(new THREE.SphereGeometry(.14,10,7),skin);hand.position.set(side*.66,.82,0);hand.castShadow=true;player.add(hand);hand.userData.walkPart='hand';hand.userData.side=side;const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.82,5,8),denim);leg.position.set(side*.23,.38,0);leg.castShadow=true;player.add(leg);leg.userData.walkPart='leg';leg.userData.side=side;const boot=new THREE.Mesh(new THREE.BoxGeometry(.28,.18,.42),leather);boot.position.set(side*.23,-.04,.07);boot.castShadow=true;player.add(boot);boot.userData.walkPart='boot';boot.userData.side=side}
const pack=new THREE.Mesh(new THREE.BoxGeometry(.76,.8,.34),new THREE.MeshStandardMaterial({color:'#70513b',roughness:.9}));pack.position.set(0,1.28,-.48);pack.castShadow=true;player.add(pack);

// Collectibles
const food=[], trees=[];function addFood(x,z){const g=new THREE.Group();g.position.set(x,.55,z);const a=new THREE.Mesh(new THREE.SphereGeometry(.22,10,7),mats.apple);a.position.y=.18;g.add(a);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.18,6),mat('#4d5736'));stem.position.y=.42;g.add(stem);scene.add(g);food.push(g)}[[-7,-8],[7,-16],[ -10,-24],[9,-35],[-8,-42],[8,-58],[-9,-65],[7,-73]].forEach(p=>addFood(...p));
const crates=[];function crate(x,z){const g=new THREE.Group();g.position.set(x,.7,z);box(g,0,0,0,1.4,1.2,1.2,mats.wood);for(const s of [-1,1])box(g,s*.72,.55,0,.08,.09,.08,mats.trim);scene.add(g);crates.push(g)}crate(-7,-51);crate(8,-62);

// Guards and cave props
for(const x of [-5,5]){const g=new THREE.Group();g.position.set(x,0,-43);const b=new THREE.Mesh(new THREE.CapsuleGeometry(.35,1,4,8),mat('#6a6f62'));b.position.y=1;g.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.34,12,8),mat('#9b7863'));h.position.y=1.75;g.add(h);g.userData.guard=true;scene.add(g)}
const cave=new THREE.Group();cave.position.set(15,0,-58);scene.add(cave);box(cave,0,1.2,0,7,2.4,1.2,mat('#4a4a41'));for(let i=-3;i<=3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.9,.22,6,12,Math.PI),mat('#686356'));r.position.set(i,1.7,0);r.rotation.z=Math.PI;cave.add(r)}
const chest=new THREE.Group();chest.position.set(17,.5,-66);scene.add(chest);box(chest,0,.45,0,2,1,1.2,mat('#75553a'));box(chest,0,.98,0,2,.35,1.25,mat('#5b422f'));let chestOpened=false;

const state={health:100,food:0,wood:0,coins:3,pigHealth:100,guardsPaid:false,caveClear:false,chest:false,started:false,ended:false};
const keys={};let yaw=0,pitch=.06,interactTarget='',lastHit=0;
function toast(t){$('#toastText').textContent=t;$('#toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('#toast').classList.remove('show'),1800)}
function updateHUD(){ $('#healthText').textContent=state.health;$('#healthBar').style.width=state.health+'%';$('#pigText').textContent=state.pigHealth;$('#pigBar').style.width=state.pigHealth+'%';$('#foodCount').textContent=state.food;$('#woodCount').textContent=state.wood;$('#coinCount').textContent=state.coins;$('#objectiveText').innerHTML=state.pigHealth<=0||state.food>=40?`Pig route cleared <b>${state.pigHealth<=0?'FIGHT WON':'FED'}</b>`:`Give the giant pig 40 food <b>${state.food} / 40</b>`;$('#foodProgress').style.width=Math.min(100,state.food/40*100)+'%';$('#objectiveState').textContent=state.pigHealth<=0||state.food>=40?'CLEARED':'IN PROGRESS'}

$('#startBtn').onclick=()=>{$('#startScreen').classList.add('hidden');state.started=true;toast('Find apples, then return to the road.');};
$('#helpToggle').onclick=()=>$('#helpPanel').classList.add('open');$('#closeHelp').onclick=$('#resumeBtn').onclick=()=>$('#helpPanel').classList.remove('open');
$('#restartBtn').onclick=()=>location.reload();
let audioCtx,master,muted=false;
function sound(freq=180,d=.12,type='sine',gain=.025){if(muted)return;audioCtx??=new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.72,audioCtx.currentTime+d);g.gain.setValueAtTime(gain,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}
$('#soundToggle').onclick=()=>{muted=!muted;$('#soundToggle').textContent=muted?'×':'♫'};

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'||e.code==='Space')e.preventKey;});addEventListener('keyup',e=>keys[e.code]=false);
function setPointerLook(e){if(e.buttons&1||e.pointerType==='touch'){yaw-=e.movementX*.003;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-.5,.55)}}renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);lookTouch=true});renderer.domElement.addEventListener('pointermove',setPointerLook);renderer.domElement.addEventListener('pointerup',()=>lookTouch=false);let lookTouch=false;

// Mobile joystick
const joy=$('#joystick'),knob=$('#joyKnob');let joyId=null,joyV={x:0,y:0};
function resetJoystick(){joyId=null;joyV.x=joyV.y=0;knob.style.transform='translate(-50%,-50%)'}
joy.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;joy.setPointerCapture(e.pointerId)});
joy.addEventListener('pointermove',e=>{if(e.pointerId!==joyId)return;e.preventDefault();const r=joy.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),len=Math.hypot(x,y),radius=Math.min(r.width,r.height)*.34,m=Math.min(len,radius),ang=Math.atan2(y,x);joyV.x=Math.cos(ang)*m/radius;joyV.y=Math.sin(ang)*m/radius;knob.style.transform=`translate(calc(-50% + ${joyV.x*radius}px),calc(-50% + ${joyV.y*radius}px))`});
joy.addEventListener('pointerup',e=>{if(e.pointerId===joyId)resetJoystick()});joy.addEventListener('pointercancel',resetJoystick);
$('#useBtn').onclick=use;$('#feedBtn').onclick=()=>use('feed');$('#hitBtn').onclick=()=>hit();

function nearest(a,pos,max=4){let n=null,d=max;for(const o of a){const dd=o.position.distanceTo(pos);if(dd<d){d=dd;n=o}}return n}
function use(feedOnly=false){if(!state.started)return;const pos=player.position;
 if(pig&&pos.distanceTo(pig.position)<7){if(feedOnly||state.food>0){if(state.food>0){state.food=Math.max(0,state.food-1);state.pigHealth=Math.max(0,state.pigHealth-2.5);toast('The giant pig accepts another serving.');sound(130,.18,'triangle','.035');pig.position.x+=(Math.random()-.5)*.2;updateHUD()}else toast('There is no food in your pack.')}return}
 const f=nearest(food,pos,2.2);if(f){scene.remove(f);food.splice(food.indexOf(f),1);state.food++;sound(440,.08,'sine','.03');toast('Apple found · +1 food');updateHUD();return}
 const c=nearest(crates,pos,2.5);if(c&&state.wood<2){state.wood++;scene.remove(c);crates.splice(crates.indexOf(c),1);toast('Wood collected · '+state.wood+'/2');sound(210,.12,'triangle','.025');updateHUD();return}
 if(pos.distanceTo(new THREE.Vector3(15,0,-58))<5){if(state.wood>=2&&!state.caveClear){state.caveClear=true;state.wood-=2;toast('The cave is clear. The chest is unlocked.');updateHUD()}else toast(state.wood>=2?'The cave is already clear.':'You need 2 wood to clear the cave.');return}
 if(pos.distanceTo(new THREE.Vector3(17,0,-66))<4&&state.caveClear){if(!state.chest){state.chest=true;state.coins+=5;chestOpened=true;chest.rotation.y=-.7;toast('Chest opened · +5 coins');sound(330,.3,'triangle','.04');updateHUD()}return}
 if(pos.z<-72&&Math.abs(pos.x)<7){endGame();}
 toast('Nothing to use here.');
}
function hit(){if(!state.started||performance.now()-lastHit<420)return;lastHit=performance.now();sound(95,.09,'square','.025');if(pig&&player.position.distanceTo(pig.position)<7){state.pigHealth=Math.max(0,state.pigHealth-8);pig.position.x+=(player.position.x<pig.position.x?-0.25:.25);toast('Punch · pig vitality '+state.pigHealth);updateHUD();if(state.pigHealth<=0)toast('The pig is down. The road is open!')}else toast('Swing and miss.')}
function endGame(){if(state.ended)return;state.ended=true;$('#ending').classList.add('show');$('#endingText').textContent=state.pigHealth<=0?'The pig moved aside, the path opened, and your farmhouse was waiting.':'The giant was fed, the road was clear, and the farmhouse door was open.'}

let clock=new THREE.Clock(),groundTime=0,blocked=false;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);const moving=state.started&&!state.ended;
 if(moving){let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joyV.x,mz=(keys.KeyS?1:0)-(keys.KeyW?1:0)-joyV.y;if(Math.abs(mx)+Math.abs(mz)>.05){const len=Math.hypot(mx,mz);mx/=len;mz/=len;const speed=keys.ShiftLeft?9:6;const fx=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));const rx=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw));const move=fx.multiplyScalar(mz).add(rx.multiplyScalar(mx)).multiplyScalar(speed*dt);const nx=THREE.MathUtils.clamp(player.position.x+move.x,-72,72),nz=THREE.MathUtils.clamp(player.position.z+move.z,-105,55);player.position.set(nx,0,nz);player.rotation.y=Math.atan2(move.x,move.z);groundTime+=dt*speed}}
 if(pig){pig.position.lerp(new THREE.Vector3(player.position.x,.05,player.position.z),.32);pig.rotation.y=THREE.MathUtils.lerp(pig.rotation.y,player.rotation.y||pig.rotation.y,.12);pig.position.y=.05+Math.sin(performance.now*.001*4)*.018;if(pigMixer)pigMixer.update(dt)}
 yaw+=0;camera.position.lerp(new THREE.Vector3(player.position.x-Math.sin(yaw)*12,6.2+pitch*6,player.position.z-Math.cos(yaw)*12),.08);camera.lookAt(player.position.x,1.8,player.position.z-7);
 particles.rotation.y+=dt*.015;particles.position.y=Math.sin(performance.now*.0002)*.15;
 for(const npc of npcs){const d=npc.position.distanceTo(player.position);if(d<9){const away=npc.position.clone().sub(player.position).setY(0).normalize();npc.position.addScaledVector(away,dt*(d<4?5:2));npc.rotation.y=Math.atan2(away.x,away.z)}else npc.position.x=npc.userData.baseX+Math.sin(performance.now*.00025+npc.userData.phase)*1.2}
 if(moving){if(!chaseActive&&player.position.x< -18&&player.position.z<-25){chaseActive=true;chaseTime=15;toast('POLICE! Those sirens are for your hooves.')}if(chaseActive){chaseTime-=dt;for(const cop of police){const d=cop.position.distanceTo(player.position);if(d<38){const dir=player.position.clone().sub(cop.position).setY(0).normalize();cop.position.addScaledVector(dir,dt*5.5);cop.rotation.y=Math.atan2(dir.x,dir.z)}if(d<3.2){state.health=Math.max(0,state.health-dt*12);toast('The constabulary is unimpressed.')}}if(chaseTime<=0){chaseActive=false;toast('The police gave up. Very professional.')}}}
 funnyEventTimer-=dt;if(moving&&funnyEventTimer<=0){funnyEventTimer=22+Math.random()*20;const events=['A runaway wheelbarrow has opinions.','Someone just challenged you to a staring contest.','A chicken crossed the road and looked suspicious.','Town rumor: the pig is “getting strategy.”'];toast(events[Math.floor(Math.random()*events.length)]);sound(260+Math.random()*180,.12,'sine','.018')}
 let loc='WILLOW CREEK';if(player.position.z<-65)loc='WEST FARM ROAD';else if(player.position.z<-45)loc='MARKET CROSSING';else if(player.position.z<-20)loc='PIG PARADE';else if(player.position.x>35)loc='EAST YARDS';else if(player.position.x<-35)loc='POLICE DISTRICT';$('#locationName').textContent=loc;
 interactTarget='';let near=false;if(pig&&player.position.distanceTo(pig.position)<7)near=true;if(nearest(food,player.position,2.2)||nearest(crates,player.position,2.5))near=true;if(player.position.distanceTo(new THREE.Vector3(15,0,-58))<5||player.position.distanceTo(new THREE.Vector3(17,0,-66))<4||player.position.z<-72&&Math.abs(player.position.x)<7)near=true;$('#interaction').classList.toggle('visible',near);if(near)$('#interactionText').textContent='USE / E';
 renderer.render(scene,camera)}
animate();

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
addEventListener('keydown',e=>{if(e.code==='KeyE')use();if(e.code==='Space')hit();if(e.code==='Escape')$('#helpPanel').classList.toggle('open')});
