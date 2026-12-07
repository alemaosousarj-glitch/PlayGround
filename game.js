const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let W=1280,H=720,DPR=1,keys={},running=false,cameraOpen=false,phoneOpen=false;
let day=1,health=100,clockIndex=0,timeAcc=0,dayAcc=0,phoneAcc=0,phoneCooldown=18;
let inventory={cookie:3,milk:2,coffee:2},dead=false,won=false,completed=0;
const player={x:640,y:390,dir:1,step:0};
let creatures=[],phoneActive=false,flash=0,glitch=0,shake=0;
const rooms=[{n:'SALA',x:.5,y:.48},{n:'COZINHA',x:.25,y:.48},{n:'CORREDOR',x:.5,y:.38},{n:'PORTA',x:.5,y:.43},{n:'QUINTAL',x:.5,y:.52},{n:'QUARTO',x:.72,y:.48}];
let activeCamera='sala';

function resize(){DPR=Math.min(devicePixelRatio||1,2);const r=canvas.getBoundingClientRect();canvas.width=Math.floor(r.width*DPR);canvas.height=Math.floor(r.height*DPR);W=r.width*DPR;H=r.height*DPR}addEventListener('resize',resize);
function sx(x){return x/1280*W}function sy(y){return y/720*H}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(sx(x),sy(y),sx(w),sy(h))}
function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(sx(x1),sy(y1));ctx.lineTo(sx(x2),sy(y2));ctx.stroke()}

function drawHouse(){
  let grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#08131b');grd.addColorStop(.55,'#11191c');grd.addColorStop(1,'#07090a');ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
  // floor and walls
  rect(0,510,1280,210,'#141816');rect(0,490,1280,20,'#263033');rect(0,150,1280,340,'#151d1d');
  // wallpaper pattern
  for(let x=0;x<1280;x+=64)for(let y=155;y<490;y+=62){line(x,y,x+64,y+62,'#1b2525',1);line(x+64,y,x,y+62,'#1b2525',1)}
  // rooms dividers
  rect(330,150,10,340,'#303938');rect(790,150,10,340,'#303938');rect(820,150,460,12,'#252d2d');
  // back door / windows
  rect(55,250,180,210,'#080d10');rect(68,264,154,150,'#1d3337');for(let y=300;y<410;y+=35)line(68,y,222,y,'#263c40',2);
  rect(945,220,230,220,'#080d10');rect(960,235,200,175,'#20383b');line(1060,235,1060,410,'#10191a',8);line(960,322,1160,322,'#10191a',8);
  // moonlight spill
  ctx.globalAlpha=.14;let g=ctx.createLinearGradient(sx(1050),sy(220),sx(760),sy(510));g.addColorStop(0,'#9ae2ef');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(sx(1040),sy(235));ctx.lineTo(sx(1160),sy(235));ctx.lineTo(sx(920),sy(510));ctx.lineTo(sx(760),sy(510));ctx.fill();ctx.globalAlpha=1;
  // furniture
  rect(390,335,180,22,'#26211b');rect(405,357,18,90,'#1a1714');rect(545,357,18,90,'#1a1714');rect(410,300,140,35,'#35302a');
  rect(855,360,150,30,'#25211c');rect(870,390,18,70,'#171613');rect(972,390,18,70,'#171613');
  rect(1020,420,165,14,'#34332d');rect(1035,434,14,58,'#1b1c1a');rect(1160,434,14,58,'#1b1c1a');
  // door shadows
  rect(660,205,95,285,'#090c0c');rect(675,220,65,270,'#151817');rect(730,350,10,10,'#82979a');
  // food table
  rect(88,430,170,18,'#30291f');rect(105,448,16,52,'#1c1915');rect(225,448,16,52,'#1c1915');
  // floor perspective
  for(let x=0;x<1280;x+=80){line(x,510,x+(x-640)*.12,720,'#202522',2)}
  for(let y=550;y<720;y+=48)line(0,y,1280,y,'#202522',2);
}
function drawPlayer(){
  let x=player.x,y=player.y;ctx.save();ctx.translate(sx(x),sy(y));ctx.scale(player.dir,1);
  // shadow
  ctx.fillStyle='#050606';ctx.beginPath();ctx.ellipse(0,sy(68),sx(28),sy(8),0,0,Math.PI*2);ctx.fill();
  rect(-15,-58,30,57,'#202a2d');rect(-12,-50,24,40,'#31484d');rect(-15,-73,30,18,'#9a8b78');rect(-10,-88,20,17,'#b09d88');rect(-12,-82,24,7,'#17191a');rect(-15,-43,8,65,'#171b1c');rect(7,-43,8,65,'#171b1c');ctx.restore();
}

function drawCameraView(){
  ctx.fillStyle='#080d0f';ctx.fillRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.rect(sx(12),sy(12),sx(1256),sy(696));ctx.clip();
  if(activeCamera==='sala'){drawHouse();drawCreatureIf('sala')}
  if(activeCamera==='cozinha'){drawKitchen();drawCreatureIf('cozinha')}
  if(activeCamera==='corredor'){drawCorridor();drawCreatureIf('corredor')}
  if(activeCamera==='porta'){drawDoor();drawCreatureIf('porta')}
  if(activeCamera==='quintal'){drawYard();drawCreatureIf('quintal')}
  if(activeCamera==='quarto'){drawBedroom();drawCreatureIf('quarto')}
  ctx.restore();
  // camera HUD
  ctx.fillStyle='rgba(5,10,12,.65)';ctx.fillRect(sx(18),sy(18),sx(210),sy(38));ctx.fillStyle='#b9d0d2';ctx.font=`${18*DPR}px monospace`;ctx.fillText('CAM '+(rooms.findIndex(r=>r.n.toLowerCase()===activeCamera)+1).toString().padStart(2,'0'),sx(32),sy(43));
  ctx.fillStyle='#d45a55';ctx.beginPath();ctx.arc(sx(205),sy(38),sx(5),0,Math.PI*2);ctx.fill();
  if(glitch>0||Math.random()<.025&&day>=4){for(let i=0;i<8;i++){rect(0,Math.random()*720,1280,1+Math.random()*4,'rgba(155,220,225,.12)')}}
}
function drawKitchen(){rect(0,0,1280,720,'#101718');rect(0,150,1280,360,'#1a2323');rect(0,510,1280,210,'#121513');rect(50,260,1180,190,'#273033');rect(70,310,1140,20,'#151c1d');for(let x=90;x<1160;x+=180){rect(x,330,150,110,'#1c2424');line(x,330,x+150,440,'#303a3a',2)}rect(430,170,260,150,'#11191a');rect(450,190,220,105,'#1d3336');}
function drawCorridor(){rect(0,0,1280,720,'#080d0f');rect(300,100,680,620,'#151d1d');rect(380,0,520,120,'#101719');rect(430,180,420,330,'#0b1011');rect(470,220,340,290,'#182020');rect(0,510,1280,210,'#111513');rect(485,300,310,210,'#090c0c');}
function drawDoor(){rect(0,0,1280,720,'#090e10');rect(0,120,1280,600,'#151b1a');rect(430,100,420,620,'#232724');rect(470,140,340,580,'#151918');rect(510,180,260,540,'#090c0b');rect(765,430,12,12,'#b3a66d');rect(0,560,1280,160,'#171b18');}
function drawYard(){rect(0,0,1280,720,'#071018');rect(0,390,1280,330,'#101812');rect(0,300,1280,100,'#10191b');for(let i=0;i<14;i++){let x=i*100;rect(x,250+(i%3)*25,12,240,'#1a201c');for(let j=0;j<5;j++){rect(x-45+j*20,220+j*8,15,65,'#101712')}}rect(500,330,280,180,'#1b211f');rect(530,350,220,130,'#0b1010');}
function drawBedroom(){rect(0,0,1280,720,'#0c1214');rect(0,130,1280,390,'#171f20');rect(0,520,1280,200,'#121515');rect(210,380,480,160,'#242824');rect(230,330,430,60,'#303330');rect(250,310,390,35,'#3a4140');rect(760,250,300,250,'#111718');rect(780,270,260,210,'#1d292b');}

function drawCreatureIf(room){let c=creatures.find(v=>v.room===room&&v.visible);if(!c)return;ctx.save();ctx.translate(sx(c.x||640),sy(c.y||400));let tall=c.type==='tall'?190:130;ctx.fillStyle=c.type==='tall'?'#080809':'#101717';ctx.beginPath();ctx.ellipse(0,0,sx(tall*.22),sy(tall*.3),0,0,Math.PI*2);ctx.fill();ctx.fillRect(sx(-tall*.12),sy(-tall*.1),sx(tall*.24),sy(tall*.55));ctx.fillStyle='#c9d8d6';ctx.globalAlpha=.8;ctx.fillRect(sx(-24),sy(-35),sx(7),sy(6));ctx.fillRect(sx(17),sy(-35),sx(7),sy(6));ctx.restore()}

function update(dt){
  if(!running||dead||won)return;
  timeAcc+=dt;dayAcc+=dt;phoneAcc+=dt;
  if(timeAcc>16){timeAcc=0;clockIndex++;if(clockIndex<=4){const clocks=['11:00 PM','12:00 AM','1:00 AM','2:00 AM','3:00 AM'];$('#clock').textContent=clocks[clockIndex]}}
  if(dayAcc>90){dayAcc=0;completed=day;if(day>=10){win();return}day++;health=Math.min(100,health+8);$('#dayNum').textContent=day;toast(`DIA ${day}: novas presenças despertaram`);spawnEvent(true)}
  if(phoneAcc>phoneCooldown){phoneAcc=0;phoneCooldown=Math.max(8,18-day*.8);if(Math.random()<.28+day*.03&&!phoneActive){phoneActive=true;phoneOpen=true;$('#phonePanel').classList.remove('hidden');shake=1}}
  // movement
  let dx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),dy=(keys.s||keys.Down?1:0)-(keys.w||keys.Up?1:0);if(dx||dy){player.x=Math.max(80,Math.min(1200,player.x+dx*190*dt));player.y=Math.max(250,Math.min(590,player.y+dy*150*dt));if(dx)player.dir=dx>0?1:-1;player.step+=dt*8}
  // decay
  health-=dt*(.08+day*.018);if(health<=0){health=0;lose()}updateHud();updateEntities(dt);
}
function updateEntities(dt){
  creatures.forEach(c=>{if(!c.visible)return;c.life-=dt;if(c.life<=0)c.visible=false});
}
function updateHud(){let h=Math.max(0,health);$('#healthText').textContent=Math.ceil(h)+'%';$('#healthBar').style.width=h+'%';$('#healthBar').style.background=h<30?'linear-gradient(90deg,#a53736,#df665f)':'linear-gradient(90deg,#64bfcd,#a1edf3)'}

function spawnEvent(initial=false){
  if(Math.random()<.55||initial){let choices=['sala','cozinha','corredor','porta','quintal','quarto'];let room=choices[Math.floor(Math.random()*choices.length)];if(day===3&&room==='corredor'){} creatures.push({room,x:room==='porta'?640:600+Math.random()*120,y:room==='quintal'?420:400,type:day>6?'tall':'shadow',visible:true,life:4+day*1.2});}
}

function openCamera(){if(!running||dead||won)return;cameraOpen=!cameraOpen;$('#cameraPanel').classList.toggle('hidden',!cameraOpen);if(cameraOpen){toast('CÂMERAS ATIVAS — ruídos podem indicar presença')}}
function setCamera(name){activeCamera=name;$$('.camera-grid button').forEach(b=>b.classList.toggle('active',b.dataset.camera===name));$('#camName').textContent=rooms.find(r=>r.n.toLowerCase()===name).n;if(Math.random()<.12+day*.015)glitch=.15}
function takePhoto(){if(!cameraOpen)return;let c=creatures.find(v=>v.room===activeCamera&&v.visible);if(c){c.visible=false;flash=.12;toast('PRESENÇA EXPELIDA');health=Math.min(100,health+3)}}

function answerPhone(){phoneActive=false;phoneOpen=false;$('#phonePanel').classList.add('hidden');health-=12+day*2;toast('A voz encontrou você. Vida perdida.') }
function ignorePhone(){phoneActive=false;phoneOpen=false;$('#phonePanel').classList.add('hidden');toast('Ligação ignorada.')}

function useItem(type){if(!running||dead||won)return;const names={cookie:'Cookie',milk:'Leite',coffee:'Café'};if(inventory[type]<=0){toast('Sem '+names[type].toLower();return}inventory[type]--;$('#'+type+'Count').textContent=inventory[type];let gain=type==='milk'?12:type==='cookie'?20:18;health=Math.min(100,health+gain);toast(names[type]+' consumido. +'+gain+' VIDA')}

function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2200)}
function win(){won=true;running=false;$('#endTag').textContent='10 NOITES CONCLUÍDAS';$('#endTitle').textContent='VOCÊ SOBREVIVEU!';$('#endText').textContent='A casa ficou em silêncio. Você viveu até o amanhecer.';$('#daysList').innerHTML=Array.from({length:10},(_,i)=>`<div class="day-mark done">${i+1}</div>`).join('');$('#restartBtn').textContent='JOGAR NOVAMENTE';$('#message').classList.remove('hidden')}
function lose(){dead=true;running=false;$('#endTag').textContent='FIM DE JOGO';$('#endTitle').textContent='Você não conseguiu sobreviver.';$('#endText').textContent='Tente novamente antes que a próxima ligação toque.';$('#daysList').innerHTML=Array.from({length:10},(_,i)=>`<div class="day-mark ${i<day?'done':''}">${i+1}</div>`).join('');$('#restartBtn').textContent='RECOMEÇAR NO DIA 1';$('#message').classList.remove('hidden')}

function reset(){day=1;health=100;clockIndex=0;timeAcc=0;dayAcc=0;phoneAcc=0;phoneCooldown=18;inventory={cookie:3,milk:2,coffee:2};dead=false;won=false;creatures=[];phoneActive=false;cameraOpen=false;player.x=640;player.y=390;['cookie','milk','coffee'].forEach(t=>$('#'+t+'Count').textContent=inventory[t]);$('#dayNum').textContent='1';$('#clock').textContent='11:00 PM';$('#cameraPanel').classList.add('hidden');$('#phonePanel').classList.add('hidden');$('#message').classList.add('hidden');running=true;toast('NOITE 1 — observe as câmeras')}

function render(){ctx.save();if(shake>.02){ctx.translate((Math.random()-.5)*shake*8*DPR,(Math.random()-.5)*shake*8*DPR);shake*=.92}drawHouse();drawPlayer();
  // atmospheric particles
  ctx.globalAlpha=.08;ctx.fillStyle='#b2dbe0';for(let i=0;i<28;i++){let x=(i*97+performance.now()*0.01)%1280,y=(i*67)%700;ctx.fillRect(sx(x),sy(y),1*DPR,1*DPR)}ctx.globalAlpha=1;
  if(creatures.some(c=>c.visible&&c.room==='sala')){drawCreatureIf('sala')}
  if(cameraOpen){ctx.restore();drawCameraView();ctx.save()} 
  if(flash>.01){ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(220,245,255,${flash*2})`;ctx.fillRect(0,0,W,H);flash-=.016}
  // vignette
  let vg=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.7);vg.addColorStop(0,'transparent');vg.addColorStop(1,'rgba(0,4,6,.72)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);ctx.restore();
}
function loop(t){let dt=Math.min(.05,(t-(loop.last||t))/1000);loop.last=t;update(dt);render();requestAnimationFrame(loop)}

addEventListener('keydown',e=>{keys[e.key]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key.toLower==='c')openCamera();if(e.key==='Escape'&&cameraOpen)openCamera();if(e.key.toLower==='f')takePhoto();});addEventListener('keyup',e=>keys[e.key]=false);
$('#cameraBtn').onclick=openCamera;$('#closeCam').onclick=openCamera;$$('.camera-grid button').forEach(b=>b.onclick=()=>setCamera(b.dataset.camera));$('#phoneBtn').onclick=()=>{if(!phoneActive)toast('Nenhuma chamada ativa.')};$('#ignorePhone').onclick=ignorePhone;$('#answerPhone').onclick=answerPhone;$$('.item').forEach(b=>b.onclick=()=>useItem(b.dataset.item));canvas.addEventListener('click',()=>{if(cameraOpen)takePhoto()});$('#startBtn').onclick=()=>{$('#tutorial').classList.add('hidden');$('#hud').classList.remove('hidden');$('#inventory').classList.remove('hidden');$('#controls').classList.remove('hidden');reset()};$('#restartBtn').onclick=reset;
resize();setCamera('sala');$('#inventory').classList.remove('hidden');$('#controls').classList.remove('hidden');$('#tutorial').classList.remove('hidden');requestAnimationFrame(loop);