import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ca9aa);
scene.fog = new THREE.FogExp2(0x9ca9aa, 0.021);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 180);
camera.position.set(0, 1.68, 9);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const hemi = new THREE.HemisphereLight(0xc9d8df, 0x343b3c, 1.15); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xc9d5dc, 2.15); moon.position.set(-24, 34, 18); moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.left = -48; moon.shadow.camera.right = 48; moon.shadow.camera.top = 48; moon.shadow.camera.bottom = -48; moon.shadow.bias = -0.00025; scene.add(moon);
const ambientBlue = new THREE.Color(0x91a9b7);

const mat = (color, roughness=.85, metalness=0, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const snow = mat(0xd0d5d2, .95); const packedSnow=mat(0x9ca8a7,1); const timber=mat(0x403b34); const oldWood=mat(0x51483c); const darkWood=mat(0x211f1c); const roofMat=mat(0x353b3b); const stone=mat(0x565c59); const metal=mat(0x353a39,.36,.72); const amber=mat(0xffa844,.28,0,{emissive:0xff6419,emissiveIntensity:2});
const world = new THREE.Group(); scene.add(world);
const blockers=[]; const collidables=[]; const sigils=[]; const lamps=[];
const boxGeo = new THREE.BoxGeometry(1,1,1);
function addMesh(geo, material, parent=world, pos=[0,0,0], cast=true, receive=true){const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m;}
function block(x,z,w,d){blockers.push({x,z,w,d});}

// A wind-cut, slightly uneven sheet of snow; vertex tinting breaks up the uniform ground.
const groundGeo = new THREE.PlaneGeometry(150,150,100,100); groundGeo.rotateX(-Math.PI/2);
const gpos=groundGeo.attributes.position; const colors=[];
for(let i=0;i<gpos.count;i++){const x=gpos.getX(i),z=gpos.getZ(i);let y=.035*Math.sin(x*.31)*Math.cos(z*.27)+.025*Math.sin(z*.8+x*.4);gpos.setY(i,y);const n=.82+Math.random()*.17;colors.push(n*.83,n*.88,n*.9)}
groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));groundGeo.computeVertexNormals();
const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98});const floor=addMesh(groundGeo,groundMat,world,[0,-.08,0],false,true);

function cabin(x,z,w=7,d=6,seed=1){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const wall=mat(seed%2?0x554c40:0x4c4941,.94);const house=addMesh(new THREE.BoxGeometry(w,3.8,d),wall,g,[0,1.9,0]);
 // rough timber courses, corner posts, and a deep, snow-weighted roof
 for(let y=.45;y<3.65;y+=.52){const band=addMesh(new THREE.BoxGeometry(w+.08,.075,d+.08),oldWood,g,[0,y,0],false);}
 for(const sx of [-1,1]) for(const sz of [-1,1]) addMesh(new THREE.BoxGeometry(.2,4.2,.2),darkWood,g,[sx*(w/2-.12),2,sz*(d/2-.12)]);
 const roof=new THREE.Group();roof.position.set(0,3.88,0);g.add(roof);
 const left=addMesh(new THREE.BoxGeometry(w*.59,.22,d+1.15),roofMat,roof,[-w*.25,.36,0]);left.rotation.z=-.49;
 const right=addMesh(new THREE.BoxGeometry(w*.59,.22,d+1.15),roofMat,roof,[w*.25,.36,0]);right.rotation.z=.49;
 const cap=addMesh(new THREE.BoxGeometry(.52,.23,d+1.16),snow,roof,[0,.76,0]);
 // thick snow lips on eaves
 addMesh(new THREE.BoxGeometry(.27,.18,d+1.25),snow,roof,[-w*.52,.06,0]);addMesh(new THREE.BoxGeometry(.27,.18,d+1.25),snow,roof,[w*.52,.06,0]);
 // front door and small leaded panes
 const door=addMesh(new THREE.BoxGeometry(1.05,2.25,.12),darkWood,g,[0,1.13,d/2+.065]);
 addMesh(new THREE.BoxGeometry(.05,.4,.15),metal,g,[.36,1.15,d/2+.15],false);
 for(const wx of [-w*.29,w*.29]){
  addMesh(new THREE.BoxGeometry(1.05,1.15,.12),darkWood,g,[wx,2.1,d/2+.08]);
  addMesh(new THREE.BoxGeometry(.74,.82,.035),mat(0x4c6164,.4,0,{emissive:0x22343a,emissiveIntensity:.3}),g,[wx,2.12,d/2+.16]);
  addMesh(new THREE.BoxGeometry(.055,.9,.04),oldWood,g,[wx,2.12,d/2+.19],false);
  addMesh(new THREE.BoxGeometry(.78,.055,.04),oldWood,g,[wx,2.12,d/2+.19],false);
 }
 // crooked chimney
 const chimney=addMesh(new THREE.BoxGeometry(.8,2.2,.85),stone,g,[w*.28,4.85,-d*.17]);
 addMesh(new THREE.BoxGeometry(1.1,.18,1.1),snow,g,[w*.28,5.94,-d*.17]);
 block(x,z,w*.82,d*.82);
 // subtle warm window glow
 const glow=new THREE.PointLight(0xc8854d,.7,8,2);glow.position.set(x,2.1,z+d*.52);world.add(glow);
 return g;
}

function pine(x,z,height=8){
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const trunk=addMesh(new THREE.CylinderGeometry(.13,.25,height*.25,7),mat(0x39362f),g,[0,height*.12,0]);
 const tiers=4;
 for(let i=0;i<tiers;i++){
  const y=height*(.26+i*.145),r=height*(.23-i*.036),h=height*.4;
  const crown=addMesh(new THREE.ConeGeometry(r,h,7,2),mat(i%2?0x394342:0x414847,.98),g,[0,y,0]);
  crown.rotation.y=(i%2)*.24;
  // wind-loaded white cap on the exposed upper side
  const cap=addMesh(new THREE.ConeGeometry(r*.77,h*.64,7,1),mat(0xc5cecc,.98),g,[0,y+h*.09,.05]);
  cap.rotation.y=.18;
 }
 return g;
}

// Settlement arranged around a frozen main lane.
cabin(-11,-7,7,6,2); cabin(12,-10,8,7,3); cabin(-13,-20,8,7,4); cabin(13,-23,7,7,5); cabin(-3,-34,8,7,6);
// Chapel at the far end of the lane.
function chapel(){const x=0,z=-42,g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 addMesh(new THREE.BoxGeometry(9,6,11),mat(0x444541),g,[0,3,0]);
 for(let y=.5;y<5.7;y+=.8)addMesh(new THREE.BoxGeometry(9.1,.09,11.1),oldWood,g,[0,y,0],false);
 const roofA=addMesh(new THREE.BoxGeometry(5.8,.28,12),roofMat,g,[-2.25,6.45,0]);roofA.rotation.z=-.57;
 const roofB=addMesh(new THREE.BoxGeometry(5.8,.28,12),roofMat,g,[2.25,6.45,0]);roofB.rotation.z=.57;
 addMesh(new THREE.BoxGeometry(1.5,3.5,.4),darkWood,g,[0,1.75,5.65]);
 addMesh(new THREE.BoxGeometry(1.7,.16,.18),metal,g,[0,3.6,5.8]);
 for(const px of [-3,3]){addMesh(new THREE.BoxGeometry(1,2.2,.2),mat(0x43575c,.35,0,{emissive:0x16333d,emissiveIntensity:.45}),g,[px,3.6,5.58]);addMesh(new THREE.BoxGeometry(.08,2.4,.08),oldWood,g,[px,3.6,5.75],false)}
 // bell tower, cross, and iron bell
 addMesh(new THREE.BoxGeometry(2.5,3.7,2.5),mat(0x393b38),g,[0,7.4,-1]);
 addMesh(new THREE.ConeGeometry(1.85,2.8,4),roofMat,g,[0,10.55,-1]);
 addMesh(new THREE.BoxGeometry(.18,2.2,.18),metal,g,[0,12.95,-1],false);addMesh(new THREE.BoxGeometry(1.1,.16,.16),metal,g,[0,13.3,-1],false);
 addMesh(new THREE.SphereGeometry(.52,10,8),metal,g,[0,7.9,.35]);
 block(0,z,8,9);
 return g;
}chapel();
// Sparse tree line beyond the houses; the lane stays readable in fog.
for(let i=0;i<105;i++){
 const side=Math.random()<.5?-1:1;const x=side*(20+Math.random()*34);const z=-58+Math.random()*91;
 if(Math.abs(x)<26&&z>-40&&z<3)continue;
 pine(x,z,5.7+Math.random()*7.2);
}
// Fence fragments and a crooked roadside sign.
function fence(x,z,length,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;world.add(g);
 for(let i=0;i<=length;i++){addMesh(new THREE.BoxGeometry(.16,1.3,.16),oldWood,g,[i*1.6,.65,0]);}
 for(const y of [.48,1])addMesh(new THREE.BoxGeometry(length*1.6+.2,.14,.12),timber,g,[length*.8,y,0]);}
fence(-19,-12,7,.04);fence(19,-31,6,-.08);fence(-20,-31,4,.1);
const sign=addMesh(new THREE.BoxGeometry(2.1,.8,.12),oldWood,world,[-3,1.3,-5]);sign.rotation.y=-.12;addMesh(new THREE.BoxGeometry(.16,2.5,.16),darkWood,world,[-3,1.1,-5]);

function makeLantern(){const rig=new THREE.Group();camera.add(rig);rig.position.set(.47,-.42,-.75);rig.rotation.set(.16,-.18,-.12);
 const base=addMesh(new THREE.CylinderGeometry(.12,.16,.2,12),metal,rig,[0,-.05,0]);
 const cage=addMesh(new THREE.CylinderGeometry(.105,.13,.34,8,1,true),mat(0x5e5c4e,.32,.5,{transparent:true,opacity:.48,side:THREE.DoubleSide}),rig,[0,.19,0]);
 const top=addMesh(new THREE.CylinderGeometry(.15,.12,.1,10),metal,rig,[0,.42,0]);const cap=addMesh(new THREE.ConeGeometry(.15,.12,10),metal,rig,[0,.52,0]);
 const flame=addMesh(new THREE.SphereGeometry(.055,8,8),mat(0xffc674,.26,0,{emissive:0xff7c18,emissiveIntensity:2.4}),rig,[0,.2,0]);
 for(let s=-1;s<=1;s+=2)addMesh(new THREE.CylinderGeometry(.018,.018,.4,5),metal,rig,[s*.105,.2,0]);
 const light=new THREE.PointLight(0xffb76b,2.2,12,2);light.position.set(0,.22,-.05);rig.add(light);
 const beam=new THREE.SpotLight(0xffdfae,14,30,Math.PI/8,.42,1.45);beam.position.set(0,.2,-.08);beam.target.position.set(0,-.1,-8);rig.add(beam,beam.target);
 return {rig,light,beam};
}
const lantern=makeLantern();

// Warding marks: small hand-built relics, each with a pulsing core and ground halo.
const relicPositions=[[-8,-15],[8,-19],[7,-35]];
for(let i=0;i<relicPositions.length;i++){
 const [x,z]=relicPositions[i],g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 const base=addMesh(new THREE.CylinderGeometry(.65,.8,.28,9),stone,g,[0,.14,0]);
 const ring=addMesh(new THREE.TorusGeometry(.44,.035,6,18),mat(0x8c785a,.48,.3),g,[0,.65,0]);ring.rotation.x=Math.PI/2;
 const shard=addMesh(new THREE.OctahedronGeometry(.35,1),mat(0x8ce4db,.22,.12,{emissive:0x36b8b2,emissiveIntensity:2.5}),g,[0,1.15,0]);
 const point=new THREE.PointLight(0x62d8d1,1.65,7,2);point.position.set(0,1.2,0);g.add(point);
 sigils.push({g,shard,point,ring,x,z,found:false,index:i});
}

// Original 9-foot-6 vampire matriarch: long formal silhouette, pale face, and predatory claw hands.
// The build is procedural and does not reproduce Lady Dimitrescu or any Resident Evil asset.
const enemy=new THREE.Group();world.add(enemy);enemy.position.set(5,0,-29);enemy.rotation.y=Math.PI;
const enemySkin=mat(0xb8aa96,.72,0,{roughness:.64});
const enemyDress=mat(0x171719,.96);const enemyTrim=mat(0x4b4140,.78,.12);
const enemyCorset=mat(0x24201f,.82,.08);const enemyGold=mat(0x8d7856,.38,.72);

// 9 ft 6 in overall scale (1 game meter ~= 7.5 feet here).
enemy.scale.setScalar(2.82);

const torso=addMesh(new THREE.CapsuleGeometry(.48,1.12,7,10),enemyCorset,enemy,[0,1.62,0]);torso.scale.set(1.05,.94,.58);
const skirt=addMesh(new THREE.ConeGeometry(.82,2.05,12,3),enemyDress,enemy,[0,.82,0]);skirt.scale.set(.72,1,.48);skirt.rotation.y=.08;
const train=addMesh(new THREE.ConeGeometry(.92,1.75,12,2),enemyDress,enemy,[0,.75,.18]);train.scale.set(.88,1.1,.38);train.rotation.x=.14;
for(let i=0;i<5;i++){
 const pleat=addMesh(new THREE.BoxGeometry(.035,1.72,.16),enemyTrim,enemy,[-.42+i*.21,.78,-.08]);pleat.rotation.z=(i-2)*.035;
}

const enemyLegs={};
for(const side of [-1,1]){
 const hip=new THREE.Group();hip.position.set(side*.25,1.02,0);enemy.add(hip);
 const thigh=addMesh(new THREE.CapsuleGeometry(.115,.82,5,7),enemyDress,hip,[0,-.42,0]);
 const knee=new THREE.Group();knee.position.set(side*.02,-.82,0);hip.add(knee);
 const shin=addMesh(new THREE.CapsuleGeometry(.085,.72,5,7),enemySkin,knee,[0,-.38,0]);
 const shoe=addMesh(new THREE.BoxGeometry(.22,.12,.58),mat(0x151313,.45,.28),knee,[0,-.76,-.14]);shoe.rotation.x=-.08;
 enemyLegs[side===-1?'left':'right']={hip,knee,thigh,shin,shoe};
}

const enemyArms={};
for(const side of [-1,1]){
 const shoulder=new THREE.Group();shoulder.position.set(side*.58,2.05,-.02);enemy.add(shoulder);
 const upper=addMesh(new THREE.CapsuleGeometry(.13,.95,5,8),enemyDress,shoulder,[side*.06,-.48,0]);upper.rotation.z=side*.28;
 const elbow=new THREE.Group();elbow.position.set(side*.33,-.92,0);shoulder.add(elbow);
 const forearm=addMesh(new THREE.CapsuleGeometry(.095,.92,5,7),enemySkin,elbow,[side*.05,-.45,0]);forearm.rotation.z=side*-.12;
 const hand=addMesh(new THREE.SphereGeometry(.16,8,6),enemySkin,elbow,[side*.09,-.98,-.02]);hand.scale.set(.72,1.1,.58);
 for(let finger=0;finger<5;finger++){
  const f=addMesh(new THREE.CapsuleGeometry(.018,.42,3,5),enemySkin,elbow,[side*.09+(finger-2)*.07,-1.25,-.04]);f.rotation.z=(finger-2)*.06;
 }
 enemyArms[side===-1?'left':'right']={shoulder,elbow,upper,forearm,hand};
}

// Tall pale head, severe widow's crest, sunken eyes, and black-red smile.
const neck=addMesh(new THREE.CapsuleGeometry(.18,.38,5,7),enemySkin,enemy,[0,2.42,-.02]);
const head=addMesh(new THREE.SphereGeometry(.32,14,10),enemySkin,enemy,[0,2.78,-.05]);head.scale.set(.82,1.12,.78);
const face=addMesh(new THREE.SphereGeometry(.275,12,8),mat(0xd1c8b6,.68),enemy,[0,2.78,-.26]);face.scale.set(.73,.86,.42);
const crest=addMesh(new THREE.CylinderGeometry(.22,.48,.38,8),mat(0xf0eee4,.88),enemy,[0,3.28,-.02]);crest.scale.set(.82,1,.72);
const veilLeft=addMesh(new THREE.ConeGeometry(.28,.95,7,2),mat(0xd8d5c8,.95),enemy,[-.32,2.77,-.05]);veilLeft.rotation.z=.18;
const veilRight=addMesh(new THREE.ConeGeometry(.28,.95,7,2),mat(0xd8d5c8,.95),enemy,[.32,2.77,-.05]);veilRight.rotation.z=-.18;
for(const x of [-.105,.105]){
 addMesh(new THREE.SphereGeometry(.052,8,6),mat(0x090909,.35),enemy,[x,2.82,-.43]);
 addMesh(new THREE.SphereGeometry(.012,5,5),mat(0xf1c1a2,.2,0,{emissive:0xecc59d,emissiveIntensity:.8}),enemy,[x,2.82,-.47]);
}
const mouth=addMesh(new THREE.BoxGeometry(.22,.035,.018),mat(0x18080a,.4),enemy,[0,2.61,-.47]);
for(let i=-2;i<=2;i++)addMesh(new THREE.CapsuleGeometry(.009,.07,3,4),mat(0xe2ded3,.7),enemy,[i*.035,2.59,-.49]).rotation.z=(i%2)*.14;

// A single ivory blade replaces a weak-looking hand silhouette.
for(const side of [-1,1]){
 const weapon=addMesh(new THREE.ConeGeometry(.055,.72,5),mat(0xdedbd1,.3,.45),enemy,[side*1.0,1.08,-.1]);weapon.rotation.z=side*.12;
}

const collar=addMesh(new THREE.TorusGeometry(.31,.055,8,18),enemyGold,enemy,[0,2.42,-.03]);collar.rotation.x=Math.PI/2;
const enemyLight=new THREE.PointLight(0x9b4432,.65,6);enemyLight.position.y=2.8;enemy.add(enemyLight);
const enemyStart=new THREE.Vector3(5,0,-29);

let yaw=0,pitch=0,started=false,paused=false,ended=false,foundCount=0,threat=0,health=3,time=0,voiceReady=false;
const lookSettings={mouse:0.00155,drag:0.0028,touch:0.0028};
const velocity=new THREE.Vector3(), moveInput={x:0,y:0};let activeTarget=null,subtitleTimer=0,lastLine=-1,enemyAwake=false,lastAttack=0,jumpScareUntil=0,jumpScareUsed=false;
const subtitles=[
 ['Mara','If you can hear this... don’t follow the bells.'],
 ['Mara','Three marks. The chapel door. That’s all that matters.'],
 ['Mara','I can see the lantern between the houses. Keep it lit.'],
 ['Mara','It’s too tall for the doorway. Don’t let her touch you.'],
 ['Mara','The path is open. Please tell me the road still exists.']
];
let audioCtx=null,heartbeatOsc=null;
function initAudio(){if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();}if(audioCtx.state==='suspended')audioCtx.resume();voiceReady=true;}
function speak(text){if(!voiceReady||!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.83;u.pitch=.79;u.volume=.72;const voices=window.speechSynthesis.getVoices();u.voice=voices.find(v=>/en|English/i.test(v.lang)&&/female|samantha|victoria|zira/i.test(v.name))||voices.find(v=>/en/i.test(v.lang))||null;window.speechSynthesis.speak(u);}
function line(text,voice=text){const el=$('subtitle');el.textContent=`“${text}”`;el.classList.add('show');clearTimeout(subtitleTimer);subtitleTimer=setTimeout(()=>el.classList.remove('show'),4600);speak(voice);}
function sound(freq=180,duration=.24,wave='sine',volume=.07){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(32,freq*.55),audioCtx.currentTime+duration);g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);}
function toast(text){const el=$('toast');el.textContent=text;el.classList.remove('hidden');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.add('hidden'),2400);}
function startGame(){initAudio();started=true;paused=false;ended=false;$('title-screen').classList.remove('visible');$('pause-screen').classList.remove('visible');$('end-screen').classList.remove('visible');$('hud').classList.remove('hidden');camera.position.set(0,1.68,9);yaw=0;pitch=0;camera.rotation.set(0,0,0);foundCount=0;health=3;threat=0;enemyAwake=false;enemy.position.copy(enemyStart);sigils.forEach(s=>{s.found=false;s.g.visible=true});updateHud();setTimeout(()=>line(subtitles[0][1]),1200);}
function pauseGame(){if(!started||ended)return;paused=true;$('pause-screen').classList.add('visible');if(document.pointerLockElement)document.exitPointerLock();}
function resumeGame(){paused=false;$('pause-screen').classList.remove('visible');initAudio();}
$('start-button').addEventListener('click',startGame);$('resume-button').addEventListener('click',resumeGame);$('again-button').addEventListener('click',startGame);$('pause-button').addEventListener('click',pauseGame);
function updateHud(){$('sigil-count').innerHTML=`<b>${foundCount}</b> <i>/ 3</i>`;$('objective-text').textContent=foundCount<3?'Find the three warding marks':'Reach the chapel doors';$('status-line').textContent=health===3?'LANTERN · STEADY':`WOUNDS · ${health}`;}

function setEnded(won){ended=true;started=false;paused=false;if(document.pointerLockElement)document.exitPointerLock();$('hud').classList.add('hidden');$('end-title').textContent=won?'DAWN':'TAKEN';$('end-copy').textContent=won?'The bell rings once. The pines let go of the road. Somewhere behind you, a voice finally goes quiet.':'The snow swallows the lantern. The village keeps what it is given.';$('end-screen').classList.add('visible');if(won)line(subtitles[4][1]);}

function triggerJumpScare(){
 if(jumpScareUsed||ended)return;
 jumpScareUsed=true;jumpScareUntil=time+.72;
 $('game-shell').classList.add('jump-scare');
 sound(38,.72,'sawtooth',.34);sound(920,.18,'square',.12);
 setTimeout(()=>{$('game-shell').classList.remove('jump-scare')},720);
}

// Mouse, touch drag, keyboard, and optional phone motion share the same look axes.
const keys={};window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyE'||e.code==='Space')interact();if(e.code==='Escape'&&started)paused?resumeGame():pauseGame();});window.addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener('click',()=>{if(started&&!paused&&innerWidth>700&&canvas.requestPointerLock)canvas.requestPointerLock();});
document.addEventListener('mousemove',e=>{if(!started||paused)return;if(document.pointerLockElement===canvas){yaw-=e.movementX*lookSettings.mouse;pitch-=e.movementY*lookSettings.mouse*.92;pitch=THREE.MathUtils.clamp(pitch,-1.25,1.15)}});
function dragStart(e){if(!started||paused)return;if(e.target.closest('#mobile-controls,#pause-button'))return;dragging=true;lastX=e.clientX;lastY=e.clientY;}
function dragMove(e){if(!dragging||!started||paused)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*lookSettings.drag;pitch=THREE.MathUtils.clamp(pitch-dy*lookSettings.touch,-1.25,1.15)}
function dragEnd(){dragging=false;}
canvas.addEventListener('pointerdown',dragStart);window.addEventListener('pointermove',dragMove);window.addEventListener('pointerup',dragEnd);
let motionEnabled=false,baseAlpha=null,baseBeta=null;
$('look-mode').addEventListener('click',async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted')throw new Error('permission denied')}motionEnabled=!motionEnabled;$('look-mode').classList.toggle('active',motionEnabled);toast(motionEnabled?'MOTION LOOK ENABLED':'MOTION LOOK DISABLED');}catch{toast('MOTION LOOK UNAVAILABLE — DRAG TO LOOK')}});
window.addEventListener('deviceorientation',e=>{if(!motionEnabled||!started||paused||e.alpha===null)return;if(baseAlpha===null){baseAlpha=e.alpha;baseBeta=e.beta;return;}const alpha=((e.alpha-baseAlpha+540)%360)-180;yaw=THREE.MathUtils.clamp(-alpha*.012,-2.5,2.5);pitch=THREE.MathUtils.clamp((e.beta-baseBeta)*.012,-.85,.85);});

const joy=$('joystick'),stick=$('stick');let joyPointer=null;
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)joyMove(e)});joy.addEventListener('pointerup',()=>{joyPointer=null;moveInput.x=moveInput.y=0;stick.style.transform='translate(0,0)'});
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=39,d=Math.hypot(dx,dy),s=Math.min(1,max/d);moveInput.x=dx*s/max;moveInput.y=dy*s/max;stick.style.transform=`translate(${moveInput.x*max}px,${moveInput.y*max}px)`;}
$('mobile-interact').addEventListener('pointerdown',e=>{e.preventDefault();interact()});

function playerForward(){return new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));}
function blocked(x,z){for(const b of blockers){if(Math.abs(x-b.x)<b.w/2+.38&&Math.abs(z-b.z)<b.d/2+.38)return true;}return false;}
function interact(){if(!started||paused||ended)return;if(activeTarget?.type==='sigil'){
 const s=activeTarget.data;s.found=true;s.g.visible=false;foundCount++;sound(520,.48,'triangle',.11);sound(730,.4,'sine',.055);updateHud();toast('WARDING MARK RECOVERED');
 if(foundCount===1)line('One mark. Something heard that.','One mark. Something heard that.');else if(foundCount===2)line('The chapel is close. Don’t look behind you.','The chapel is close. Don’t look behind you.');else line('The door is waiting. Get there now.','The door is waiting. Get there now.');
 if(foundCount===1)enemyAwake=true;
 }else if(activeTarget?.type==='exit'){
 if(foundCount<3){toast('THE CHAPEL SEAL IS STILL CLOSED');sound(90,.3,'sawtooth',.05);}else setEnded(true);
 }}

// Environmental audio: wind, bell tones, and an accelerating pulse near the watcher.
function ambientAudio(){if(!audioCtx)return;if(!ambientAudio.next||time>ambientAudio.next){ambientAudio.next=time+11+Math.random()*13;const f=[110,147,196][Math.floor(Math.random()*3)];sound(f,.65,'sine',.018)}if(threat>.28&&(!ambientAudio.heart||time>ambientAudio.heart)){ambientAudio.heart=time+THREE.MathUtils.lerp(1.3,.48,threat);sound(72,.12,'sine',.035+threat*.035)}}

let lastFrame=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.04,(now-lastFrame)/1000);lastFrame=now;time+=dt;
 if(started&&!paused&&!ended){
  const keyboardX=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),keyboardY=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  const ix=Math.abs(keyboardX)+Math.abs(keyboardY)>0?keyboardX:moveInput.x,iy=Math.abs(keyboardX)+Math.abs(keyboardY)>0?keyboardY:moveInput.y;
  const forward=playerForward(),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const speed=(keys.ShiftLeft||keys.ShiftRight)?5.05:3.05;
  const dx=(right.x*ix+forward.x*-iy)*speed*dt,dz=(right.z*ix+forward.z*-iy)*speed*dt;
  const nx=camera.position.x+dx,nz=camera.position.z+dz;if(!blocked(nx,camera.position.z))camera.position.x=THREE.MathUtils.clamp(nx,-48,48);if(!blocked(camera.position.x,nz))camera.position.z=THREE.MathUtils.clamp(nz,-66,40);
  camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
  const walking=Math.abs(ix)+Math.abs(iy)>.05;lantern.rig.position.y=-.42+(walking?Math.sin(time*10)*.018:Math.sin(time*1.7)*.006);lantern.rig.rotation.z=-.12+(walking?Math.sin(time*5)*.02:0);lantern.light.intensity=2.05+Math.sin(time*8)*.1+Math.random()*.12;
  sigils.forEach(s=>{if(!s.found){s.shard.rotation.y+=dt*.65;s.shard.position.y=1.15+Math.sin(time*1.8+s.index)*.12;s.point.intensity=1.4+Math.sin(time*2.7+s.index)*.38;}});
  const p=camera.position;let closest=99;for(const s of sigils)if(!s.found)closest=Math.min(closest,Math.hypot(p.x-s.x,p.z-s.z));
  const ed=Math.hypot(p.x-enemy.position.x,p.z-enemy.position.z);if(enemyAwake){const to=new THREE.Vector3(p.x-enemy.position.x,0,p.z-enemy.position.z);const dist=to.length();to.normalize();const moveSpeed=dist<15?1.12:0.43;enemy.position.x+=to.x*moveSpeed*dt;enemy.position.z+=to.z*moveSpeed*dt;enemy.rotation.y=Math.atan2(to.x,to.z)+Math.PI;enemy.position.y=Math.sin(time*3)*.035;
   threat=THREE.MathUtils.clamp(1-(dist-2)/18,0,1);
   if(dist<9&&!jumpScareUsed)triggerJumpScare();

   // Alternating, uneven gait: opposite legs swing, arms drag, head tracks and jolts.
   const stride=Math.sin(time*(dist<15?7.2:4.1));
   const opposite=Math.sin(time*(dist<15?7.2:4.1)+Math.PI);
   enemyLegs.left.hip.rotation.x=stride*.62;enemyLegs.right.hip.rotation.x=opposite*.62;
   enemyLegs.left.knee.rotation.x=-Math.max(0,stride)*.72;enemyLegs.right.knee.rotation.x=-Math.max(0,opposite)*.72;
   enemyArms.left.shoulder.rotation.x=stride*.38;enemyArms.right.shoulder.rotation.x=opposite*.38;
   enemyArms.left.shoulder.rotation.z=stride*.13-.10;enemyArms.right.shoulder.rotation.z=opposite*.13+.10;
   enemyArms.left.elbow.rotation.x=-.42-Math.max(0,opposite)*.28;enemyArms.right.elbow.rotation.x=-.42-Math.max(0,stride)*.28;
   head.rotation.z=-.12+Math.sin(time*2.1)*.16;head.rotation.x=Math.sin(time*1.3)*.08;
   hood.rotation.z=Math.sin(time*1.7)*.09;
   torso.rotation.z=.035+Math.sin(time*3.4)*.035;
   enemy.position.y=Math.sin(time*7.0)*.035;

   if(dist<1.45&&time-lastAttack>2.2){health--;lastAttack=time;updateHud();sound(54,.38,'sawtooth',.15);toast('THE WATCHER FOUND YOU');camera.position.add(new THREE.Vector3((Math.random()-.5)*.5,.06,(Math.random()-.5)*.5));if(health<=0)setEnded(false);else{enemy.position.x+=to.x*3;enemy.position.z+=to.z*3;}}
   if(threat>.72&&time-lastLine>22){lastLine=time;line('It knows you can see it. Keep moving.','It knows you can see it. Keep moving.');}
  }else threat=0;
  $('threat-indicator').classList.toggle('active',threat>.22);$('game-shell').classList.toggle('danger',threat>.55);ambientAudio();
  activeTarget=null;let best=2.75;for(const s of sigils){if(s.found)continue;const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<best){best=d;activeTarget={type:'sigil',data:s}}}
  const chapelD=Math.hypot(p.x,p.z+36);if(chapelD<4.2&&chapelD<best+1){activeTarget={type:'exit'};}
  if(activeTarget){$('interact-prompt').classList.remove('hidden');$('prompt-text').textContent=activeTarget.type==='exit'?(foundCount<3?'THE SEAL IS CLOSED':'OPEN THE CHAPEL'): 'TAKE THE WARDING MARK';}else $('interact-prompt').classList.add('hidden');
  if(p.z<-66&&foundCount===3)setEnded(true);
 }
 // Slow drifting snow in the near air.
 renderer.render(scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)});
