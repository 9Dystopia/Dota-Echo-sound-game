'use strict';
const wheel={},multipliers=[10,5,3,2,1.5],durations=['0,3 с','0,6 с','1 с','2 с','Вся фраза'];
const wheelOver=()=>score>=1000000||score<50;
function resetWheel(){Object.assign(wheel,{last:500,stage:2,bkb:false})}
function endingPanel(el,q){
 el.hidden=false;
 const r=q.row;
 el.innerHTML=(answered?'<div class="revealed">'+face(q.a)+'<b>'+safe(q.a.name)+'</b></div>':'')+
 '<div class="verse">“'+safe(r.prefix)+' <span>'+(answered?safe(r.tail):'…')+'</span>”</div>'+
 '<div class="endGrid">'+q.options.map((s,i)=>'<button data-option="'+i+'" '+(answered?'disabled':'')+' class="'+(answered&&s===r.tail?'correct':s===q.answer?answered?'wrong':'active':'')+'"><i>'+'ABCD'[i]+'</i>'+safe(s)+'</button>').join('')+'</div>';
 for(const b of $$('[data-option]'))b.onclick=()=>{q.answer=q.options[+b.dataset.option];render()};
}
function wheelClip(q,b){
 const source=clip(b,timings[q.stage]);
 if(!q.curse||q.cleared)return source;
 if(q.curse===1)return clip(source,Infinity,true);
 const speed=q.curse===2?.923:1.083;
 const out=audio.ctx.createBuffer(source.numberOfChannels,Math.floor(source.length/speed),source.sampleRate);
 for(let c=0;c<source.numberOfChannels;c++){
   const x=source.getChannelData(c),y=out.getChannelData(c);
   for(let i=0;i<y.length;i++){
     const t=i*speed,j=Math.floor(t);y[i]=x[j]+((x[j+1]??x[j])-x[j])*(t-j);
   }
 }
 return out;
}
function wheelPanel(el,q){
 el.hidden=false;
 const purse='<div class="purse">Банк <b>'+fmt(score)+'</b> <span> / 1 000 000</span></div>';
 if(q.locked){
   const effect=['','Реверс','Замедление','Ускорение'][q.curse];
   el.innerHTML=purse+'<div class="ticket">'+fmt(q.wager)+' × '+multipliers[q.stage]+' · '+durations[q.stage]+(q.curse?'<br>'+(q.cleared?'◆ BKB · Эффект снят':'☠ '+effect+(wheel.bkb?' <button id="purge">Применить BKB</button>':'')):'')+'</div>';
   if($('purge'))$('purge').onclick=()=>{abort();q.cleared=true;render();play()};
   return;
 }
 const max=Math.floor(score/50)*50;
 el.innerHTML='<section class="fortune"><div class="dials"><div class="pointer">▼</div><div class="disc">'+Array.from({length:10},(_,i)=>'<span style="--i:'+i+'">'+String(multipliers[i%5]).replace('.',',')+'×</span>').join('')+'</div><b>◆</b></div>'+
 '<div class="controls">'+purse+'<label for="wager">1. Выбери ставку <output id="money"></output></label><div class="sliderRune"><input type="range" id="wager" step="50" min="50" max="'+max+'" value="'+q.wager+'"></div><div class="limits">50 <small>Шаг 50</small><span>'+fmt(max)+'</span></div>'+
 '<b class="stepTitle">2. Сколько слушать?</b><div class="odds">'+multipliers.map((n,i)=>'<button data-length="'+i+'"><b>×'+String(n).replace('.',',')+'</b>'+durations[i]+'</button>').join('')+'</div>'+
 '<div id="forecast" aria-live="polite"></div><button class="gold" id="commit">Сделать ставку</button></div>'+
 '<div class="shop"><button id="buy" '+(wheel.bkb||score<100050?'disabled':'')+'><i>╱✦</i> '+(wheel.bkb?'BKB в инвентаре':'BKB · 100 000')+'</button><small>'+(wheel.bkb?'При помехе нажми «Применить BKB». Предмет остаётся до конца игры.':'Защита от помех до конца игры. Для покупки и минимальной ставки нужно 100 050 очков.')+'</small></div></section>';
 const sync=()=>{
   $('money').textContent=fmt(q.wager);
   const gain=q.wager*(multipliers[q.stage]-1);
   $('wager').style.setProperty('--fill',100*(q.wager-50)/Math.max(1,max-50)+'%');
   $('forecast').innerHTML='<span>Верно <b>+'+fmt(gain)+'</b> → '+fmt(score+gain)+'</span><span>Ошибка → 0</span>';
   for(const b of $$('[data-length]'))b.setAttribute('aria-pressed',+b.dataset.length===q.stage);
   el.querySelector('.disc').style.transform='rotate('+(-36*q.stage)+'deg)';
 };
 $('wager').oninput=e=>{q.wager=+e.target.value;sync()};
 for(const b of $$('[data-length]'))b.onclick=()=>{q.stage=+b.dataset.length;sync()};
 $('buy').onclick=()=>{
   if(wheel.bkb||score<100050||q.locked)return;
   score-=100000;q.purchase=true;wheel.bkb=true;q.wager=Math.min(q.wager,Math.floor(score/50)*50);render();sfx('metal')
 };
 $('commit').onclick=()=>{
   if(q.locked||q.spinning)return;
   q.spinning=true;wheel.stage=q.stage;wheel.last=q.wager;
   q.curse=score>100000&&Math.random()<.12?1+Math.floor(Math.random()*3):0;
   el.querySelectorAll('button,input').forEach(b=>b.disabled=true);
   const disc=el.querySelector('.disc');
   disc.style.transitionDuration='.78s';disc.style.transform='rotate('+(720-36*q.stage)+'deg)';
   sfx('coin');
   setTimeout(()=>{if(puzzle!==q||!stake())return;abort();q.locked=true;render();play()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:820);
 };
 sync();
}
function drawTimeline(q){
 const el=$('ladder'),max=q.buffer?.duration||q.row.ms/1000;
 const edge=i=>100*Math.min(timings[i]/max,1);
 el.style.setProperty('--limit',edge(q.stage)+'%');
 el.innerHTML='<div class="marker"><b>'+(q.stage===4?'Всё':durations[q.stage])+'</b></div>'+
  '<div class="strip" role="progressbar" aria-label="Время реплики" aria-valuemin="0" aria-valuemax="'+max+'">'+
  timings.slice(0,4).map((t,i)=>'<i style="left:'+edge(i)+'%"></i>').join('')+
  '<span class="flame"></span></div><div class="readout"><span>◆ '+(1000-200*q.stage)+' очков</span><span><b id="ticks"></b><span id="total"></span></span></div>';
 positionTime(q.time||0,q);
}
function timeLabel(t){
 return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
}
function positionTime(t,q){
 const max=q.buffer?.duration||q.row.ms/1000;
 q.time=t;
 $('ladder').style.setProperty('--p',Math.min(100,100*t/max)+'%');
 $('ladder').querySelector('.strip').setAttribute('aria-valuenow',t.toFixed(3));
 $('ticks').textContent=timeLabel(t);
 $('total').textContent=' / '+timeLabel(max);
}
function traceTime(duration,stage){
 const start=audio.ctx.currentTime,token=audio.token,q=puzzle;
 q.time=0;drawTimeline(q);
 function frame(){
  if($('ladder').hidden||q!==puzzle||mode!=='fade'||q.stage!==stage)return;
  const t=Math.min(duration,audio.ctx.currentTime-start);
  if(audio.token!==token){if(t>=duration-.045)positionTime(duration,q);return}
  positionTime(t,q);
  if(t<duration)requestAnimationFrame(frame);
 }
 frame();
}
let cueBank,theme;
const cues={click:[.045,.19,1,.62],open:[3.15,.44,1,.8],select:[4.43,.44,1.4,.66],coin:[10.36,.93,1,.82],metal:[13.4,.46,.86,.9],fail:[.045,.27,.46,.75],good:[10.4,.89,1.35,.82],hover:[4.45,.18,1.75,.23],magic:[10.43,.8,.72,.65],mode:[3.15,.48,1.2,.8]};
function sfx(name){
 if(!cueBank||!audio.ctx||!audio.level)return;
 const [at,len,speed,vol]=cues[name]||cues.click;
 const node=audio.ctx.createBufferSource(),g=audio.ctx.createGain();
 node.buffer=cueBank;node.playbackRate.value=speed;
 node.connect(g).connect(audio.out);
 const t=audio.ctx.currentTime;g.gain.setValueAtTime(vol*(audio.node?.buffer?.duration?.25:1),t);
 g.gain.setTargetAtTime(.0001,t+len/speed*.8,.025);node.start(t,at,len);
}
function burst(x,y,color='#ffdf92',count=8){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<count;i++){
  const d=document.createElement('i'),a=Math.random()*6.28,r=22+Math.random()*50;
  d.className='glyph';d.style.cssText='left:'+x+'px;top:'+y+'px;color:'+color;
  d.textContent=rand(['+','✦','*','·','×','◇','≡']);document.body.append(d);
  d.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+Math.round(Math.cos(a)*r)+'px,'+Math.round(Math.sin(a)*r-24)+'px)',opacity:0}],{duration:480,easing:'steps(8)'}).onfinish=()=>d.remove()
 }
}
function feedback(result){
 const won=result.hit.every(Boolean);
 roundChime(result);
 const box=$('title').getBoundingClientRect();
 burst(innerWidth/2,box.top+18,won?'#6dffd5':'#ff6341',18);
}
function arcadeInit(){
 theme=new Audio();theme.preload='none';theme.src='soundtrack/music.mp3';theme.loop=true;theme.volume=.095;
 let active=get('music','1')==='1',started=false;
 function sync(){
   $('music').setAttribute('aria-pressed',active);
   $('music').title=active?'Выключить музыку':'Включить музыку';
   if(!active||document.hidden||!audio.level)theme.pause();
   else if(started&&theme.paused)theme.play().catch(()=>{});
 }
 $('music').onclick=()=>{active=!active;if(!active)stopFinale();save('music',active?'1':'0');sync()};
 const unlock=()=>{
   started=true;audio.ready();
   fetch('soundtrack/cues.mp3').then(r=>r.arrayBuffer()).then(b=>audio.ctx.decodeAudioData(b)).then(b=>cueBank=b).catch(()=>{});
   sync();
   window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true);
 };
 sync();window.addEventListener('pointerdown',unlock,true);window.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',sync);
 setInterval(()=>{
   if(!started)return;
   const goal=audio.level*(stinger||audio.node?.buffer?.duration?.005:mode?.065:.17);
   theme.volume=Math.min(1,Math.max(0,theme.volume+(goal-theme.volume)*(audio.node?.buffer?.duration?.95:.17)));
   if((!audio.level&&!theme.paused)||(audio.level&&active&&!document.hidden&&theme.paused))sync();
 },85);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  sfx(b.dataset.pick?'mode':b.classList.contains('card')?'select':b.id==='begin'?'open':'click');
  if(e.detail)burst(e.clientX,e.clientY,undefined,5);
 },true);
 let last=0;
 $('teams').addEventListener('pointerover',e=>{
   const b=e.target.closest('.card');
   if(b&&!b.contains(e.relatedTarget)&&performance.now()-last>130){
     last=performance.now();burst(e.clientX,e.clientY,'#f9c467',3);
   }
 });
 const clear=()=>{document.body.classList.remove('aiming');$$('.slot.over').forEach(el=>el.classList.remove('over'))};
 $('teams').addEventListener('dragstart',e=>{
   if(!answered&&e.target.closest('.card'))requestAnimationFrame(()=>document.body.classList.add('aiming'));
 });
 window.addEventListener('dragend',clear);window.addEventListener('drop',clear);window.addEventListener('blur',clear);
}
