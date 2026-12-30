const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
let W,H,DPR,last=0,started=false,won=false,t0=0,coins=0,checkpoint=0,currentStage=0;
const keys={};
const stages=[
 {name:'START',c:'#baff3e',y:430,parts:[[-260,430,180,24],[80,430,180,24],[350,430,150,24]]},
 {name:'THE STEPS',c:'#6eebff',y:360,parts:[[-80,360,110,24],[70,330,100,24],[210,300,100,24],[350,270,100,24],[490,240,100,24]]},
 {name:'GAPS',c:'#ff69ce',y:300,parts:[[70,300,90,24],[220,300,70,24],[350,300,90,24],[500,300,90,24],[650,300,80,24]]},
 {name:'SPINNER',c:'#ffae4a',y:260,parts:[[120,260,520,24],[700,260,140,24]]},
 {name:'FINAL CLIMB',c:'#a983ff',y:210,parts:[[220,210,100,24],[360,175,100,24],[500,140,100,24],[640,105,100,24],[780,70,150,24]]}
];
const platforms=[];
let coinItems=[];
function makeWorld(){platforms.length=0;coinItems=[];let baseX=60;
 stages.forEach((s,si)=>s.parts.forEach(p=>platforms.push({x:p[0]+baseX,y:p[1],w:p[2],h:p[3],stage:si})));
 for(let i=0;i<30;i++) coinItems.push({x:120+(i%10)*95+(i<10?0:0),y:240-Math.floor(i/10)*65+(i%3)*18,got:false,stage:Math.floor(i/6)});
 platforms.push({x:955,y:70,w:210,h:24,stage:4,goal:true});
 coinItems.forEach((c,i)=>{c.x=100+(i%10)*100;c.y=390-Math.floor(i/10)*70-(i%3)*15});
}
makeWorld();
const player={x:120,y:360,vx:0,vy:0,r:19,on:false,angle:0};
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
function cam(){return started?Math.max(0,Math.min(690,player.x-W*.38)):0}
function groundAt(x,y){for(const p of platforms){if(x+player.r>p.x&&x-player.r<p.x+p.w&&y+player.r>=p.y&&y+player.r-p.vy<=p.y+8)return p}return null}
function resetPlayer(){const cp=[[120,360],[250,285],[180,250],[120,210],[250,160]][checkpoint];player.x=cp[0];player.y=cp[1];player.vx=player.vy=0}
function update(dt){if(!started||won)return;dt=Math.min(dt,.025);const left=keys.KeyA||keys.ArrowLeft,right=keys.KeyD||keys.ArrowRight,acc=1900;
 if(left)player.vx-=acc*dt;if(right)player.vx+=acc*dt;player.vx*=Math.pow(.002,dt);player.vx=Math.max(-330,Math.min(330,player.vx));
 if((keys.KeyW||keys.ArrowUp||keys.Space)&&player.on){player.vy=-650;player.on=false}
 player.vy+=1450*dt;player.x+=player.vx*dt;player.y+=player.vy*dt;player.on=false;
 for(const p of platforms){if(player.x+player.r>p.x&&player.x-player.r<p.x+p.w&&player.y+player.r>=p.y&&player.y+player.r-player.vy*dt<=p.y+12&&player.vy>=0){player.y=p.y-player.r;player.vy=0;player.on=true}}
 if(player.y>570){resetPlayer()}
 for(let i=0;i<coinItems.length;i++){const c=coinItems[i];if(!c.got&&Math.hypot(player.x-c.x,player.y-c.y)<38){c.got=true;coins++;document.querySelector('#coinCount').textContent=coins}}
 const stageIndex=stages.findIndex(s=>player.x>=(-120+stages.indexOf(s)*220)&&player.x<(-120+(stages.indexOf(s)+1)*220));
 if(stageIndex>=0&&stageIndex!==currentStage){currentStage=stageIndex;document.querySelector('#stageName').textContent=stages[currentStage].name;document.querySelector('#stageTag').textContent=stages[currentStage].name}
 checkpoint=Math.max(checkpoint,currentStage);
 if(player.x>990&&player.y<180)finish();
 const prog=Math.max(3,Math.min(100,player.x/10.4));document.querySelector('#progressBar').style.width=prog+'%';
}
function finish(){won=true;document.querySelector('#winText').textContent=`TIME ${document.querySelector('#timer').textContent} · ${coins} COINS`;document.querySelector('#win').classList.remove('hidden')}
function draw(){ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#7788db');sky.addColorStop(.55,'#d9c8a4');sky.addColorStop(1,'#7d89aa');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // soft distant blocks
 ctx.fillStyle='rgba(76,92,150,.25)';for(let i=-1;i<12;i++){const x=i*180-(cam()*0.12%180);ctx.beginPath();ctx.moveTo(x,H*.55);ctx.lineTo(x+70,H*.25);ctx.lineTo(x+150,H*.55);ctx.closePath();ctx.fill()}
 ctx.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<8;i++)ctx.fillRect((i*260-cam()*.25)%1500,100+(i%3)*80,170,8);
 const c=cam();ctx.save();ctx.translate(-c,0);
 // shadows and platforms
 platforms.forEach(p=>{ctx.fillStyle='rgba(25,29,70,.18)';ctx.fillRect(p.x+8,p.y+12,p.w,p.h);ctx.fillStyle=p.goal?'#fff7a3':stages[p.stage]?.c||'#fff';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='rgba(255,255,255,.48)';ctx.fillRect(p.x,p.y,p.w,5);ctx.fillStyle='rgba(15,22,60,.12)';ctx.fillRect(p.x,p.y+p.h-6,p.w,6)});
 // coins
 coinItems.forEach(co=>{if(co.got)return;ctx.save();ctx.translate(co.x,co.y);ctx.rotate(performance.now()/700+co.x);ctx.fillStyle='#ffd83d';ctx.beginPath();ctx.ellipse(0,0,15,15,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffb52b';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,8,12,0,0,Math.PI*2);ctx.stroke();ctx.restore()});
 // player Roblox style
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.vx*.0008);ctx.fillStyle='#2a3163';ctx.fillRect(-player.r,-player.r,38,38);ctx.fillStyle='#f1c4a3';ctx.beginPath();ctx.arc(0,-27,17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#76523b';ctx.fillRect(-17,-40,34,10);ctx.fillStyle='#5bd8d1';ctx.fillRect(-19,-12,38,31);ctx.fillStyle='#fff';ctx.fillRect(-10,-5,6,4);ctx.fillRect(4,-5,6,4);ctx.fillStyle='#f1c4a3';ctx.fillRect(-26,14,13,25);ctx.fillRect(13,14,13,25);ctx.fillStyle='#3650a8';ctx.fillRect(-17,19,14,20);ctx.fillRect(3,19,14,20);ctx.restore();ctx.restore();
 requestAnimationFrame(loop)}
function loop(now){const dt=(now-last)/1000||0;last=now;update(dt);if(started&&!won){const ms=now-t0;const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,c=Math.floor(ms/10)%100;document.querySelector('#timer').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(c).padStart(2,'0')}`}draw()}
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code))e.preventEventDefault?.()});addEventListener('keyup',e=>keys[e.code]=false);
document.querySelector('#play').onclick=()=>{started=true;t0=performance.now();document.querySelector('#start').classList.add('hidden');document.querySelector('#stageTag').textContent='START'};
document.querySelector('#again').onclick=()=>location.reload();
document.querySelectorAll('#controls button').forEach(b=>{const c=b.dataset.key;const down=e=>{e.preventDefault();keys[c]=true};const up=e=>{e.preventDefault();keys[c]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)});
requestAnimationFrame(loop);
