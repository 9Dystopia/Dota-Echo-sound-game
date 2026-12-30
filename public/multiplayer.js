'use strict';
(()=>{
 const root=document.createElement('section');
 root.id='network';root.hidden=true;document.body.append(root);
 const solo=$('menu'),nav=document.createElement('button');
 nav.id='netNav';nav.textContent='Сетевая игра';document.querySelector('header nav').append(nav);
 const local=location.protocol==='file:';
 const base=local?'http://127.0.0.1:8790/':location.origin+'/';
 const esc=s=>safe(s??''), fmtNet=n=>Number(n).toLocaleString('ru-RU');
 const btn=(id,label,disabled=false,cls='')=>'<button class="nb '+cls+'" id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const field=(id,label,value,extra='')=>'<label>'+label+'<input id="'+id+'" autocomplete="off" value="'+esc(value)+'" '+extra+'></label>';
 const player=id=>state.players.find(p=>p.id===id),me=()=>player(state.me),host=()=>state.host===state.me,turn=()=>state.players[state.turn];
 const can=()=>state.phase==='play'&&!state.loading&&turn().id===state.me;
 const faceId=id=>face(byId(id)||byId(2));
 const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
 let state,ws,code='',nick=get('net-name',''),avatar=+get('net-avatar',2),profile='',activeTab=0,selected=[],event=-1,query='',seq=0,cache,serverOffset=0,form,ready=false,attempt=0,retry,identity,track='',stage='gate',lastRound='',draft,feedback='';
 const show=html=>{root.hidden=false;document.body.classList.add('inNet');root.innerHTML=html;};
 function hide(){root.hidden=true;document.body.classList.remove('inNet');stage='solo'}
 function gate(){
  stage='gate';show('<div class="nnGate"><div class="nnBrand"><img src="assets/mark.svg" alt=""> DOTA <b>ECHO</b></div><small>◆ &nbsp; ВИКТОРИНА ПО DOTA 2 &nbsp; ◆</small><h1>КАК ИГРАЕМ?</h1><div class="nnDoors">'+
   btn('netSolo','<i>'+emblem('helmet')+'</i><strong>Одиночный режим</strong><span>Угадывай голоса в своём темпе</span><b>Играть одному &nbsp; ›</b>',false,'nnSolo')+
   btn('netOnline','<i>'+emblem('talk')+'</i><strong>Сетевой режим</strong><span>Собери компанию от 2 до 8 игроков</span><b>Войти в таверну &nbsp; ›</b>',false,'nnMulti')+
   '</div><button class="nnLink" id="netRiddle">✦ &nbsp; Загадать фразу другу</button></div>');
 }
 function entry(){
  stage='entry';show('<div class="nnEntry"><article class="nnBox"><div class="nnBanner"><b>Таверна Древних</b></div><section>'+
   field('netName','Твой ник',nick,'maxlength="20" placeholder="Имя за столом"')+
   '<div class="nnJoin">'+field('netCode','Код или ссылка',code,'placeholder="8 символов"')+btn('netJoin','Войти',false,'primary')+'</div><div class="nnDivider">или</div>'+
   btn('netCreate','＋ Создать свою комнату',false,'golden')+'<div id="netError" role="status"></div><button class="nnLink" id="netBack">‹ &nbsp; К выбору игры</button></section></article></div>');
 }
 function send(type,data={}){
  if(ws?.readyState!==1)return toast('Нет соединения с таверной');
  ws.send(JSON.stringify({type,...data,serial:state?.serial}));
 }
 function connect(create,reconnect=false){
  if(!reconnect){
   if(!all.some(h=>h.recordings))return $('netError').textContent='Загружаем каталог. Повтори через пару секунд.';
   nick=$('netName').value.trim();
   if(!nick)return $('netError').textContent='Введи ник, чтобы сесть за стол.';
   const value=$('netCode').value.trim().toUpperCase().split('#ROOM=').pop();
   code=create?Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join(''):value;
   if(!/^[A-Z2-9]{8}$/.test(code))return $('netError').textContent='Проверь код комнаты. В нём восемь символов.';
   if(local){location.href=base+'#room='+code;return}
   audio.ready();save('net-name',nick);
   const key='tavern-'+code;
   identity=sessionStorage.getItem(key)||stamp();sessionStorage.setItem(key,identity);
   $('netError').textContent='Открываем дверь…';$('netCreate').disabled=$('netJoin').disabled=true;
   attempt=0;profile='';cache=null;lastRound='';track='';draft=null;
  }
  const socket=ws=new WebSocket(base.replace(/^http/,'ws')+'rooms/'+code+(create?'?create=1':''),identity);
  socket.onmessage=e=>{
   if(socket!==ws)return;
   const s=JSON.parse(e.data);
   if(s.error){toast(s.error);return}
   if(!s.players.some(p=>p.id===s.me))return;
   const old=state;state=s;stage='room';attempt=0;
   serverOffset=s.now-Date.now();
   history.replaceState(null,'','#room='+code);
   if(!me().name&&profile!=='sent'){profile='sent';send('profile',{name:nick,avatar})}
   if(old?.phase!==s.phase||old.serial!==s.serial){root.scrollTop=0;feedback='';audio.stop();seq++}
   if(old?.phase==='play'&&s.result&&s.result.id!==old.result?.id)sfx(s.result.hit?'good':'fail');
   if(lastRound!==s.round+':'+s.serial){
    lastRound=s.round+':'+s.serial;selected=[];activeTab=0;event=-1;query='';form=null;
   }
   if(s.phase==='lobby'&&(!draft||old?.phase!=='lobby'||JSON.stringify(old.rules)!==JSON.stringify(s.rules)))draft={...s.rules};
   if(s.phase==='lobby'&&old?.phase!=='lobby'){mode='';stopFinale()}
   draw();
   const key=[s.serial,s.phase,s.replay,s.loading,s.stage,s.curse,s.bet].join('/');
   if(key!==track){
    track=key;
    if(s.phase==='play'&&s.q)listen();
    if(s.phase==='results')victory();
    if(s.phase==='reveal'&&['ending','reverse','fade'].includes(s.rules.mode))listen();
   }
  };
  socket.onclose=e=>{
   if(socket!==ws)return;
   if(!state){entry();$('netError').textContent='Таверна недоступна. Проверь код и убедись, что партия ещё не началась.';return}
   if(e.code===4001||e.code===1000||attempt>=5){leave();toast('Соединение закрыто. Можно войти снова.');return}
   $('nnStatus').textContent='Восстанавливаем соединение…';
   retry=setTimeout(()=>connect(false,true),Math.min(6000,900*++attempt));
  };
 }
 function leave(){
  clearTimeout(retry);if(ws?.readyState===1)send('leave');
  const old=ws;ws=null;old?.close();state=null;seq++;stopFinale();audio.stop();mode='';code='';history.replaceState(null,'',location.pathname);home();gate();
 }
 const portrait=p=>faceId(p.avatar||avatar);
 const rules=m=>({
  classic:'Узнай героя по оригинальной английской реплике. Верный ответ приносит 1 000 очков.',
  fade:'Начните с 0,3 с. Каждое продление уменьшает награду на 200. Следующий игрок наследует открытый фрагмент.',
  context:'Назови говорящего, адресата и событие. Все три совпадения приносят 1 000 очков.',
  chameleon:'Назови автора и новый голос. Оба совпадения приносят 1 000 очков. Первая загрузка модели занимает время.',
  laugh:'Узнай героя по смеху, крику или вздоху. За точный ответ получишь 1 000 очков.',
  reverse:'Узнай героя по фразе задом наперёд. Верный ответ приносит 1 000 очков.',
  ending:'Выбери продолжение из четырёх. Точная концовка приносит 1 000 очков.',
  casino:'Личный банк 1 000. Ошибка или пропуск обнуляет банк. Следующий игрок получает новую фразу. После 100 000 возможна помеха, BKB снимает её. До миллиона или конца партии.'
 })[m];
 function sidebar(){
  return '<aside class="nnSide"><div class="nnSideTitle">ЗА СТОЛОМ <b>'+state.players.filter(p=>p.online).length+' / 8</b></div><div class="nnPlayers">'+state.players.map((p,i)=>{
   const active=state.phase==='play'&&i===state.turn;
   const note=!p.online?'Нет связи':state.phase==='lobby'?(p.ready?'Готов':'В таверне'):active?'Ходит':p.score<50&&state.rules.mode==='casino'?'Наблюдает':'';
   return '<div class="netPlayer '+(active?'netTurn ':'')+(p.ready&&state.phase==='lobby'?'isReady':'')+'"><i>'+(active?'»':i+1)+'</i>'+portrait(p)+'<div><b>'+esc(p.name||'Странник')+'</b><small>'+(p.id===state.host?'♛ ':'')+(p.id===state.me?'Вы · ':'')+note+(p.bkb?' ◆ BKB':'')+'</small></div><strong>'+(state.phase==='lobby'?(p.ready?'✓':'·'):fmtNet(p.score))+'</strong></div>';
  }).join('')+'</div></aside>';
 }
 function draw(){
  const s=state;
  const focused=root.contains(document.activeElement)?document.activeElement.id:'',pos=document.activeElement?.selectionStart;
  const scroll=$('netRoster')?.scrollTop||0;
  show('<div class="nnShell"><div class="netTop"><b>◆ DOTA ECHO</b><span>'+code+'</span>'+btn('netCopy','Копировать код')+btn('netLink','Ссылка')+btn('netSound',$('music').getAttribute('aria-pressed')==='true'?'♫ Вкл':'♫ Выкл')+btn('netLeave','Выйти')+'</div><div id="nnStatus" role="status"></div>'+
   (s.phase==='lobby'?'<div class="nnBanner nnWide"><b>Таверна Древних</b><i>✦</i></div>':'')+
   '<div class="nnLayout">'+sidebar()+'<section class="nnMain">'+(s.phase==='lobby'?lobby():s.phase==='results'?results():game())+'</section></div></div>');
  if($('netRoster'))$('netRoster').scrollTop=scroll;
  const seat=root.querySelector('.netTurn');if(seat&&seat.parentElement.scrollWidth>seat.parentElement.clientWidth)seat.parentElement.scrollLeft=seat.offsetLeft-seat.parentElement.offsetLeft;
  if(focused&&$(focused)){ $(focused).focus({preventScroll:true});if(pos!=null)$(focused).setSelectionRange(pos,pos) }
  clock();
 }
 const roundLabel=n=>n<0?'По '+(-n)+' '+(n===-5?'стартов':'старта')+' каждому':n+' раундов';
 const options=(values,cur,format=String)=>values.map(x=>'<option value="'+x+'" '+(+x===cur?'selected':'')+'>'+format(x)+'</option>').join('');
 function lobby(){
  const p=me(),r=host()?draft:state.rules,dirty=host()&&JSON.stringify(draft)!==JSON.stringify(state.rules);
  return '<div class="nnPanels"><article class="nnBox"><h2>Твой герой</h2><div class="nnProfile">'+faceId(avatar)+field('profileName','Ник',nick,'maxlength="20"')+'</div>'+
   '<div class="nnFilter"><b id="heroLabel">'+esc(byId(avatar).name)+'</b><input id="avatarSearch" placeholder="Найти героя" aria-label="Найти аватар"></div><div class="netAvatars">'+all.map(h=>'<button title="'+esc(h.name)+'" data-avatar="'+h.id+'" aria-label="'+esc(h.name)+'" aria-pressed="'+(avatar===h.id)+'">'+faceId(h.id)+'</button>').join('')+'</div>'+btn('netProfile','Сохранить образ')+'</article>'+
   '<article class="nnBox"><h2>'+(host()?'Правила стола':'Правила партии')+'</h2>'+
   (host()?'<label>Режим<select id="netMode">'+Object.entries(trials).map(([k,v])=>'<option value="'+k+'" '+(k===r.mode?'selected':'')+'>'+v[0]+'</option>').join('')+'</select></label><div class="nnPair"><label>Длина игры<select id="netRounds">'+options([-2,-3,-5,5,10,15,20],r.rounds,roundLabel)+'</select></label><label>Секунд на ход<select id="netSeconds">'+options([30,60,90],r.seconds)+'</select></label></div>':'<h3>'+trials[r.mode][0]+' · '+roundLabel(r.rounds)+' · '+r.seconds+' с</h3>')+
   '<p id="netRulesText">'+rules(r.mode)+'</p><p>Первый ход переходит по кругу. После промаха у каждого соперника есть одна попытка.</p>'+
   (host()?btn('netRules',state.confirmed?'Подтвердить заново':'Подтвердить правила',false,'golden'):'')+'</article></div>'+
   '<div class="nnReady"><div><strong>'+(state.confirmed?'Готовы '+state.players.filter(p=>p.ready).length+' из '+state.players.filter(p=>p.online).length:'Хозяин выбирает правила')+'</strong><small>Игра начнётся, когда все готовы. Нужно хотя бы двое.</small></div>'+btn('netReady',p.ready?'Снять готовность':'Я готов',dirty||!state.confirmed||!p.name,'primary')+'</div>';
 }
 function clock(){
  if(!$('netClock')||state?.phase!=='play')return;
  const remain=Math.min(state.rules.seconds,Math.max(0,Math.ceil((state.deadline-Date.now()-serverOffset)/1000)));
  $('netClock').textContent=state.loading?'Загрузка · '+state.loaded.length+' / '+state.players.filter(p=>p.online).length:'Ход · '+remain+' с';
  $('netClock').classList.toggle('late',!state.loading&&remain<=8);
 }
 function casino(){
  const p=turn(),s=state;
  if(s.bet)return '<p>Ставка '+fmtNet(s.bet)+' · '+durations[s.stage]+' · ×'+multipliers[s.stage]+'</p>'+(s.curse?'<p>Помеха · '+['','Реверс','Замедление','Ускорение'][s.curse]+(p.bkb?btn('netBKB','Применить BKB',!can()):'')+'</p>':'');
  if(!can())return '<p>Ждём ставку игрока '+esc(p.name)+'</p>';
  form??={amount:Math.min(500,Math.floor(p.score/50)*50),step:2};
  return '<section class="nnBet"><h2>Ставка <b id="nnAmount">'+fmtNet(form.amount)+'</b></h2><input id="netBet" type="range" min="50" max="'+Math.floor(p.score/50)*50+'" step="50" value="'+form.amount+'"><div class="nnStages">'+durations.map((t,i)=>'<button data-bet="'+i+'" aria-pressed="'+(i===form.step)+'">'+t+'<b>×'+multipliers[i]+'</b></button>').join('')+'</div><p id="nnProfit">При победе в банке '+fmtNet(p.score+form.amount*(multipliers[form.step]-1))+'</p>'+btn('netLock','Сделать ставку',false,'primary')+btn('netBuy',p.bkb?'BKB в инвентаре':'BKB · 100 000',p.bkb||p.score<100050)+'</section>';
 }
 function game(){
  const s=state,q=s.q,m=s.rules.mode,duo=['context','chameleon'].includes(m),reveal=s.phase==='reveal',mine=can();
  const title=reveal?(s.result?.hit?esc(player(s.result.id).name)+' угадывает!':'Никто не угадал'):mine?'Твой ход':'Ходит '+esc(turn().name);
  let html='<article class="nnBox nnStage"><div class="nnLine"><b>'+trials[m][0]+' · '+s.round+' / '+s.total+'</b><span id="netClock"></span></div><h1>'+title+'</h1>';
  if(!reveal&&s.result)html+='<small>'+esc(player(s.result.id).name)+' не угадал. Ход переходит дальше.</small>';
  if(!reveal&&m==='casino')html+=casino();
  if(q)html+='<div class="nnAudio">'+btn('netPlay','▶',false,'playRune')+'<div><b>'+(reveal?'Полная запись':mine?'Повторить для всех':'Слушать ещё раз')+'</b><small id="netAudioStatus">'+esc(feedback)+'</small></div></div>';
  if(reveal){
   const desc=m==='context'?events[q.right[2]]:m==='ending'?q.right[0]:'';
   return html+'<div class="nnReveal">'+[q.a,q.v].filter(Boolean).map(i=>'<div>'+faceId(i)+'<b>'+esc(byId(i).name)+'</b></div>').join('<span>→</span>')+'</div><h3>'+esc(desc)+'</h3><p>'+esc(q.text)+'</p><p>'+(s.result?.hit?'Награда +'+fmtNet(s.result.delta):'Раунд завершён')+'</p>'+btn('netNext',host()?(s.final?'Итоги':'Следующий раунд'):'Ждём хозяина',!host(),'primary')+'</article>';
  }
  if(m==='fade')html+='<div class="nnStages">'+durations.map((d,i)=>'<span aria-pressed="'+(i<=s.stage)+'">'+d+'<b>'+(1000-i*200)+'</b></span>').join('')+'</div>'+btn('netMore','Удлинить фрагмент',!mine||s.stage===4);
  if(q&&m==='ending')html+='<div class="nnEndings">'+q.options.map((t,i)=>'<button data-ending="'+i+'" '+(!mine?'disabled':'')+'>'+esc(t)+'</button>').join('')+'</div>';
  if(q&&m!=='ending'){
   if(m==='context')html+='<div class="nnEvents">'+events.map((t,i)=>'<button data-event-net="'+i+'" aria-pressed="'+(event===i)+'" '+(!mine?'disabled':'')+'>'+t+'</button>').join('')+'</div>';
   html+='<div class="nnSlots">'+(duo?[0,1]:[0]).map(i=>'<button data-slot="'+i+'" aria-pressed="'+(activeTab===i)+'" '+(!mine?'disabled':'')+'>'+(selected[i]?faceId(selected[i]):'◇')+'<span>'+(i?(m==='context'?'Кому?':'Чей голос?'):'Чья фраза?')+'<b>'+(selected[i]?esc(byId(selected[i]).name):'Выбери героя')+'</b></span></button>').join('')+'</div>'+btn('netAnswer','Ответить',!mine,'primary');
  }
  if(q)html+=btn('netPass',m==='casino'?'Сдаться и потерять банк':'Передать ход',!mine);
  html+='</article>';
  if(q&&m!=='ending')html+='<div class="nnPicker"><input id="netSearch" placeholder="Поиск героя" value="'+esc(query)+'"><div class="netRoster" id="netRoster">'+[0,1,2,3].map((a,i)=>'<section><h3>'+['Сила','Ловкость','Интеллект','Универсалы'][i]+'</h3>'+all.filter(h=>h.a===a).map(h=>'<button draggable="'+mine+'" data-net-hero="'+h.id+'" aria-label="'+esc(h.name)+'" '+(!matches(h,norm(query))?'hidden':'')+' '+(!mine?'disabled':'')+'>'+faceId(h.id)+'<span>'+esc(h.name)+'</span></button>').join('')+'</section>').join('')+'</div></div>';
  return html;
 }
 function results(){
  const s=state,rank=s.players.slice().sort((a,b)=>b.score-a.score),winners=rank.filter(p=>p.score===rank[0].score);
  const badges=rank.map(p=>{
   const rows=s.history.filter(r=>r.id===p.id),wins=rows.filter(r=>r.hit),steals=wins.filter(r=>r.steal).length,timeouts=rows.filter(r=>r.timeout).length;
   const mix=rows.filter(r=>!r.hit&&r.answer.length>=2&&r.answer[1]===r.right[0]&&r.answer[0]===r.right[1]).length;
   const few=wins.filter(r=>s.rules.mode==='fade'&&r.stage===0).length;
   const fact=mix?'«Всё наоборот» · перепутал героев местами '+mix+' раз':few?'«Абсолютный слух» · за 0,3 с угадано '+few:p.best>=3?'«Неудержимый» · серия из '+p.best+' побед':steals?'«Перехватчик» · забрал чужих раундов '+steals:timeouts?'«Ушёл за руной» · пропущено по таймеру '+timeouts:p.misses>p.wins?'«Разведка боем» · неудачных попыток '+p.misses:p.wins?'«Знаток таверны» · точность '+Math.round(100*p.wins/rows.length)+'%':'«Свидетель битвы» · пока без побед';
   return '<article>'+portrait(p)+'<div><b>'+esc(p.name)+' · '+fmtNet(p.score)+'</b><small>Угадано '+p.wins+' · Ошибок '+p.misses+' · Серия '+p.best+'</small><p>'+fact+'</p></div></article>';
  }).join('');
  return '<div class="nnScroll"><div><small>◆ '+trials[s.rules.mode][0]+' · Раундов '+s.round+' ◆</small><h1>'+(winners.length===1?'Победитель':'Ничья')+'</h1><h2>'+winners.map(p=>esc(p.name)).join(' и ')+'</h2>'+badges+
   '<details><summary>Хроника ходов · '+s.history.length+'</summary>'+s.history.map(r=>'<p>№ '+r.round+' · '+esc(player(r.id).name)+' · '+esc(byId(r.hero)?.name)+' · '+(r.timeout?'Время вышло':r.hit?'Верно':'Промах')+' · '+(r.delta>=0?'+':'')+fmtNet(r.delta)+'</p>').join('')+'</details>'+btn('netAgain',host()?'Вернуться в таверну':'Ждём хозяина',!host(),'primary')+'</div></div>';
 }
 async function victory(){
  audio.ready();sfx('open');const current=state;
  const b=await loadMusic();if(!b||state!==current||$('music').getAttribute('aria-pressed')!=='true')return;
  const win=me().score===Math.max(...state.players.map(p=>p.score));
  const index=({casino:6,laugh:2,ending:2,chameleon:4,reverse:4,fade:4}[state.rules.mode]||0)+(win?0:1);
  const [start,len]=FINAL_TIMES[index],node=audio.ctx.createBufferSource();stinger=node;node.buffer=b;
  const gain=audio.ctx.createGain();gain.gain.value=.48;node.connect(gain).connect(audio.out);node.start(0,start,len);node.onended=()=>{if(stinger===node)stinger=null};
 }
 async function listen(){
  const s=state,q=s.q,serial=++seq;
  if(!q)return;
  const key=[q.part,q.index,q.voice].join('/'),m=s.rules.mode;
  const status=t=>{if(seq===serial&&$('netAudioStatus')){feedback=t;$('netAudioStatus').textContent=t}};
  try{
   audio.ready();status('Готовим запись…');
   if(cache?.key!==key){
    const a=all.find(h=>h.recordings?.some(r=>r.part===q.part&&r.index===q.index));
    if(!a)throw Error('Реплика не найдена');
    const row=a.recordings.find(r=>r.part===q.part&&r.index===q.index);
    const question={a,row,v:q.voice?byId(q.voice):null};
    cache={key,row,task:renderClip(question,status,()=>false)};
   }
   let b=await cache.task;
   if(seq!==serial)return;
   if(s.loading){status('Ждём остальных…');send('loaded');return}
   const delay=s.playAt-Date.now()-serverOffset;
   if(delay>0&&delay<2000)await new Promise(resolve=>setTimeout(resolve,delay));
   if(seq!==serial)return;
   if(s.phase==='play'){
    if(m==='reverse')b=clip(b,Infinity,true);
    if(m==='fade'||m==='casino')b=clip(b,timings[s.stage]);
    if(m==='ending')b=clip(b,cutAt(b,cache.row.ratio));
    if(s.curse===1)b=clip(b,Infinity,true);
   }
   audio.play(b,$('netPlay'));
   if(s.curse>1&&s.phase==='play')audio.node.playbackRate.value=s.curse===2?.923:1.083;
   status(audio.ctx.state==='running'?'Английская озвучка':'Нажми ▶, чтобы включить звук');
  }catch(e){if(seq===serial){cache=null;status('Нажми ▶ для повторной загрузки. '+e.message)}}
 }
 function pick(id,slot=activeTab){
  if(!can())return;
  if(selected[1-slot]===id)return toast('Выбери разных героев');
  selected[slot]=id;query='';if(['context','chameleon'].includes(state.rules.mode))activeTab=1-slot;draw();if(root.scrollTop>160)root.querySelector('.nnSlots').scrollIntoView({block:'center'});
 }
 async function copy(text){
  try{await navigator.clipboard.writeText(text);toast('Скопировано')}catch{prompt('Скопируй приглашение',text)}
 }
 function submitNet(){
  const m=state.rules.mode,answer=[selected[0]];
  if(['chameleon','context'].includes(m))answer.push(selected[1]);
  if(answer.some(v=>!v)||m==='context'&&event<0)return toast('Заполни все части ответа');
  if(m==='context')answer.push(event);
  send('answer',{answer});
 }
 const actions={
  netSolo:hide,netOnline:()=>local?location.assign(base+'#online'):entry(),netBack:gate,
  netRiddle:()=>{if(!ready&&!all.some(h=>h.recordings))return toast('Загружаем каталог…');hide();riddleWorkshop()},
  netJoin:()=>connect(false),netCreate:()=>connect(true),netLeave:leave,
  netCopy:()=>copy(code),netLink:()=>copy(base+'#room='+code),
  netSound:()=>{$('music').click();draw()},
  netProfile:()=>{save('net-name',nick);save('net-avatar',avatar);send('profile',{name:nick,avatar})},
  netReady:()=>{audio.ready();if(!me().ready&&(me().name!==nick||avatar!==me().avatar)){if(!nick)return toast('Введи ник');if(state.players.some(p=>p.id!==state.me&&p.online&&p.name.toLowerCase()===nick.toLowerCase()))return toast('Этот ник уже занят');actions.netProfile()}send('ready')},
  netRules:()=>send('rules',draft),netAnswer:submitNet,netPass:()=>send('pass'),netNext:()=>send('next'),
  netPlay:()=>{audio.ready();if(can())send('replay');else listen()},netMore:()=>send('more'),
  netLock:()=>send('bet',{stage:form.step,wager:form.amount}),netBuy:()=>{form=null;send('buy')},
  netBKB:()=>send('bkb'),netAgain:()=>send('again')
 };
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const d=b.dataset;
  if(actions[b.id])return actions[b.id]();
  if(d.avatar){avatar=+d.avatar;root.querySelectorAll('[data-avatar]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('heroLabel').textContent=byId(avatar).name;root.querySelector('.nnProfile .face').outerHTML=faceId(avatar)}
  if(d.netHero)pick(+d.netHero);
  if(d.slot!=null){activeTab=+d.slot;draw()}
  if(d.bet!=null){form.step=+d.bet;draw()}
  if(d.eventNet!=null){event=+d.eventNet;draw()}
  if(d.ending!=null)send('answer',{answer:[state.q.options[+d.ending]]});
 };
 root.ondragstart=e=>{const b=e.target.closest('[data-net-hero]');if(b&&can()){e.dataTransfer.setData('text/plain',b.dataset.netHero);root.classList.add('nnDrag')}};
 root.ondragend=()=>root.classList.remove('nnDrag');
 root.ondragover=e=>{if(e.target.closest('[data-slot]'))e.preventDefault()};
 root.ondrop=e=>{root.classList.remove('nnDrag');const slot=e.target.closest('[data-slot]'),h=byId(e.dataTransfer.getData('text/plain'));if(slot&&h){e.preventDefault();pick(h.id,+slot.dataset.slot)}};
 root.oninput=e=>{
  const {id,value}=e.target;
  if(id==='profileName')nick=value.trim();
  if(id==='netSearch'||id==='avatarSearch'){
   if(id==='netSearch')query=value;
   for(const b of root.querySelectorAll(id==='netSearch'?'[data-net-hero]':'[data-avatar]'))b.hidden=!matches(byId(b.dataset.netHero||b.dataset.avatar),norm(value));
  }
  if(id==='netBet'){form.amount=+value;$('nnAmount').textContent=fmtNet(+value);$('nnProfit').textContent='При победе в банке '+fmtNet(turn().score+form.amount*(multipliers[form.step]-1))}
 };
 root.onchange=e=>{
  if(['netMode','netRounds','netSeconds'].includes(e.target.id)){
   draft={mode:$('netMode').value,rounds:+$('netRounds').value,seconds:+$('netSeconds').value};
   $('netRulesText').textContent=rules(draft.mode);$('netRules').textContent='Подтвердить правила';$('netReady').disabled=true;
  }
 };
 nav.onclick=()=>{home();if(local)location.assign(base+'#online');else entry()};
 setInterval(clock,300);
 if(!/^#(?:echo|riddle)=/.test(location.hash))gate();
 const initialized=setInterval(()=>{
  if(!all.some(h=>h.recordings))return;
  clearInterval(initialized);ready=true;
  const match=location.hash.match(/^#room=([A-Z2-9]{8})$/);
  if(match||location.hash==='#online'){
   code=match?.[1]||'';entry();
   if(code&&nick&&sessionStorage.getItem('tavern-'+code))connect(false);
  }
 },100);
})();
