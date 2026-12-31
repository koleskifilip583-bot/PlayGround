import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const mats={};
function mat(color,roughness=.82,extra={}){return new THREE.MeshStandardMaterial({color,roughness,...extra});}
function box(parent,x,y,z,w,h,d,material,rx=0,ry=0,rz=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function sphere(parent,x,y,z,sx,sy,sz,material,segments=18){const o=new THREE.Mesh(new THREE.SphereGeometry(1,segments,Math.max(8,segments>>1)),material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function canvasTexture(draw,size=256){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');draw(ctx,size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
function makeMaterials(){
 const noise=(ctx,s,bg,colors,n=5000)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,s,s);for(let i=0;i<n;i++){ctx.globalAlpha=Math.random()*.2;ctx.fillStyle=colors[i%colors.length];const x=Math.random()*s,y=Math.random()*s,r=1+Math.random()*5;ctx.fillRect(x,y,r,r);}ctx.globalAlpha=1;};
 const grass=canvasTexture((c,s)=>{noise(c,s,'#69764d',['#8b8a55','#444f38','#a59b62','#65734c'],12000);for(let i=0;i<800;i++){c.strokeStyle=['#a2a36a','#777e4f','#424e38'][i%3];c.globalAlpha=.45;c.beginPath();let x=Math.random()*s,y=Math.random()*s;c.moveTo(x,y);c.lineTo(x-2+Math.random()*4,y-3-Math.random()*10);c.stroke();}c.globalAlpha=1;});grass.repeat.set(32,32);
 const dirt=canvasTexture((c,s)=>{noise(c,s,'#655b49',['#897957','#383b32','#b09a69','#555046'],8000);for(let i=0;i<700;i++){c.fillStyle=['#373d33','#a28b5b','#706954'][i%3];c.globalAlpha=.45;c.beginPath();c.ellipse(Math.random()*s,Math.random()*s,2+Math.random()*8,1+Math.random()*3,Math.random()*3,0,Math.PI*2);c.fill();}c.globalAlpha=1;});dirt.repeat.set(3,45);
 const plaster=canvasTexture((c,s)=>{noise(c,s,'#b7a986',['#ded2ad','#897e67','#eee0b4','#91866d'],2400);});
 const bark=canvasTexture((c,s)=>{c.fillStyle='#574632';c.fillRect(0,0,s,s);for(let i=0;i<80;i++){c.strokeStyle=['#392f25','#796044','#a08154'][i%3];c.globalAlpha=.45;c.lineWidth=1+Math.random()*4;c.beginPath();let x=Math.random()*s;c.moveTo(x,0);c.bezierCurveTo(x-12,90,x+14,170,x-4,s);c.stroke();}c.globalAlpha=1;});
 mats.grass=new THREE.MeshStandardMaterial({map:grass,roughness:1});mats.dirt=new THREE.MeshStandardMaterial({map:dirt,roughness:1});mats.wall=new THREE.MeshStandardMaterial({map:plaster,roughness:.92});mats.bark=new THREE.MeshStandardMaterial({map:bark,roughness:.96});
 mats.wood=mat('#735337');mats.darkWood=mat('#48382a');mats.trim=mat('#ddd1ae');mats.roof=mat('#5f433a');mats.roof2=mat('#79604c');mats.road=mat('#4b4b42');mats.stone=mat('#817b68');mats.glass=new THREE.MeshPhysicalMaterial({color:'#91aaa1',roughness:.22,metalness:.12,transparent:true,opacity:.66});mats.dark=mat('#2c322e');mats.leaf=mat('#526347');mats.leaf2=mat('#788153');mats.leaf3=mat('#3f5746');mats.gold=mat('#b8a16b',.3,{metalness:.65});mats.apple=mat('#a84e39',.26);mats.carrot=mat('#d07a37',.55);mats.sack=mat('#97865e');mats.pink=new THREE.MeshPhysicalMaterial({color:'#bb7970',roughness:.34,metalness:0,clearcoat:.34,clearcoatRoughness:.3,thickness:.55,attenuationColor:'#bd7773',attenuationDistance:.7});
}
function makeSky(scene,renderer){
 const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,18),new THREE.ShaderMaterial({uniforms:THREE.Sky?new THREE.Sky().material.uniforms:{},side:THREE.BackSide,vertexShader:'varying vec3 vWorldPosition; void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorldPosition=p.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 vWorldPosition; void main(){float h=normalize(vWorldPosition).y;vec3 c=mix(vec3(.72,.68,.57),vec3(.23,.42,.49),smoothstep(-.08,.5,h));c=mix(c,vec3(.84,.72,.55),smoothstep(.34,.02,abs(h-.05))*0.19);gl_FragColor=vec4(c,1.0);}',depthWrite:false}));
 // Physically based atmospheric sky, with a procedural HDR environment fallback.
 scene.add(sky);let skyObj;
 import('three/addons/objects/Sky.js').then(({Sky})=>{skyObj=new Sky();skyObj.scale.setScalar(450);skyObj.material.uniforms.turbidity.value=8;skyObj.material.uniforms.rayleigh.value=1.8;skyObj.material.uniforms.mieCoefficient.value=.004;skyObj.material.uniforms.mieDirectionalG.value=.82;const sun=new THREE.Vector3();sun.setFromSphericalCoords(1,THREE.MathUtils.degToRad(82),THREE.MathUtils.degToRad(210));skyObj.material.uniforms.sunPosition.value.copy(sun);scene.add(skyObj);sky.visible=false;const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(skyObj).texture;pmrem.dispose();}).catch(()=>{});
 // Poly Haven HDRI (licensed CC0); use atmospheric sky above if offline.
 import('three/addons/loaders/RGBELoader.js').then(({RGBELoader})=>new RGBELoader().load('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kiara_1_dawn_1k.hdr',t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.environment=t;scene.environmentIntensity=.72;})).catch(()=>{});
}
function buildHouse(scene){const h=new THREE.Group();h.position.set(-1,0,-81);scene.add(h);const foundation=mat('#797365'),door=mat('#493c2f'),roofMat=mat('#53453c'),paint=mat('#c3b58f');
 box(h,0,.22,0,11,.44,8,foundation);box(h,0,2.55,0,10.2,4.3,7.2,mats.wall);
 // gable roof, substantial overhang and visible timber fascia
 const roofGeo=new THREE.BufferGeometry();const verts=new Float32Array([-6,4.7,-4.35,0,7.35,-4.35,6,4.7,-4.35,-6,4.7,4.35,0,7.35,4.35,6,4.7,4.35]);roofGeo.setAttribute('position',new THREE.BufferAttribute(verts,3));roofGeo.setIndex([0,1,4,0,4,3,1,2,5,1,5,4,0,3,5,0,5,2,0,2,1,3,4,5]);roofGeo.computeVertexNormals();const roof=new THREE.Mesh(roofGeo,roofMat);roof.castShadow=true;roof.receiveShadow=true;h.add(roof);
 for(const z of [-3.8,3.8]){box(h,-3,4.7,z,.24,.23,.25,mats.trim);box(h,3,4.7,z,.24,.23,.25,mats.trim);}
 // front entrance porch with timber posts, two shallow steps and a handrail
 box(h,0,.16,-5.05,4.6,.32,2.35,mats.wood);box(h,0,.32,-5.95,3.8,.22,.45,mats.trim);box(h,0,.13,-6.36,4.2,.26,.35,foundation);
 for(const x of [-2,2]){box(h,x,1.75,-5.85,.17,3.2,.17,mats.wood);box(h,x,3.43,-5.85,.22,.2,.22,mats.trim);}
 box(h,0,3.42,-5.85,4.25,.2,.22,mats.wood);box(h,-.72,1.42,-3.68,1.25,2.52,.15,door);box(h,-.72,1.42,-3.77,.12,.14,.06,mats.gold);box(h,-.28,1.5,-3.79,.08,.09,.05,mats.gold);
 for(const x of [-3.35,3.25]){box(h,x,2.65,-3.68,1.38,1.42,.18,mats.trim);box(h,x,2.65,-3.79,1.16,1.2,.08,mats.glass);box(h,x,2.65,-3.85,.09,1.2,.07,mats.trim);box(h,x,2.65,-3.86,1.16,.09,.07,mats.trim);box(h,x,1.9,-3.73,1.55,.11,.3,mats.wood);}
 // chimney, rainwater barrel, flower boxes and porch lanterns
 box(h,3.4,6.1,.5,.85,2.7,.8,foundation);box(h,3.4,7.48,.5,1,.22,.95,roofMat);
 cylinder(h,4.7,.65,-4,.58,.62,1.25,mat('#645648'),16);for(const x of [-1.7,1.7]){const lamp=new THREE.PointLight('#e8b87c',1.1,6);lamp.position.set(x,2.9,-4.4);h.add(lamp);sphere(h,x,2.9,-4.4,.14,.22,.14,mat('#ffd99b',.2,{emissive:'#bd8852',emissiveIntensity:1.6}),12);}
 const flower=mat('#b66a60');for(const x of [-3.35,3.25]){box(h,x,1.75,-4.05,1.25,.34,.35,mats.wood);for(let i=0;i<5;i++)sphere(h,x-.48+i*.24,2.08,-4.08,.11,.11,.11,mat(i%2?'#b77a63':'#d1b478'),8);}
 // Front door interaction plaque.
 box(h,-.72,2.78,-3.88,.6,.42,.06,mats.darkWood);return h;}
function addBuilding(scene,x,z,variant=0){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const w=variant?11:9,d=variant?8:7;box(g,0,1.9,0,w,3.8,d,variant?mats.wall:mat('#a79a77'));box(g,0,3.9,0,w+.4,.25,d+.4,mats.wood);
 for(const side of [-1,1]){box(g,side*(w/2+.15),3.5,0,.25,.2,d+.5,mats.trim);}
 const roof=box(g,0,4.55,0,w+1,1,d+1,variant?mats.roof2:mats.roof,0,0,0);roof.rotation.z=.09;
 box(g,0,1.25,-d/2-.08,1.3,2.5,.18,mats.darkWood);for(const xw of [-w*.28,w*.28]){box(g,xw,2.25,-d/2-.12,1.3,1.2,.14,mats.trim);box(g,xw,2.25,-d/2-.22,1.08,1,.06,mats.glass);box(g,xw,2.25,-d/2-.26,.08,1,.04,mats.trim);box(g,xw,2.25,-d/2-.26,1.08,.08,.04,mats.trim);}return g;}
function addTree(scene,x,z,scale=1,kind='oak'){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);cylinder(g,0,2.2,0,.42,.62,4.5,mats.bark,10);
 if(kind==='pine'){for(let i=0;i<4;i++){const y=2.8+i*.85;const crown=new THREE.Mesh(new THREE.ConeGeometry(2.5-i*.35,3.5,8),i%2?mats.leaf3:mats.leaf);crown.position.set(0,y,0);crown.castShadow=true;crown.receiveShadow=true;g.add(crown);}}
 else{for(const [dx,dy,dz,s,m] of [[0,5.1,0,2.7,mats.leaf],[-1.4,4.6,.2,1.85,mats.leaf2],[1.3,4.65,-.3,1.9,mats.leaf3],[0,6.1,-.4,1.7,mats.leaf2]])sphere(g,dx,dy,dz,s,s*.78,s*.84,m,14);}
 return g;}
function addFence(scene,x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx),g=new THREE.Group();g.position.set((x1+x2)/2,0,(z1+z2)/2);g.rotation.y=angle;scene.add(g);const posts=Math.floor(len/2.3);for(let i=0;i<=posts;i++){let x=-len/2+i*len/posts;box(g,x,.66,0,.16,1.3,.17,mats.wood);box(g,x,.68,0,.21,.12,.22,mats.trim);}box(g,0,.43,0,len,.13,.13,mats.wood);box(g,0,1.02,0,len,.13,.13,mats.wood);}
function addCrate(parent,x,y,z,size=.8){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);box(g,0,size*.45,0,size,size*.9,size,mats.wood);for(let i=0;i<4;i++)box(g,0,.12+i*.17,-size*.505,size,.07,.07,i%2?mats.trim:mats.darkWood);for(let s of [-1,1])box(g,s*size*.5,size*.45,0,.08,size*.9,.1,mats.trim);return g;}
