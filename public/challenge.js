'use strict';
const specific=()=>['fade','laugh','context','casino','ending'].includes(mode);
function showClips(h,request,own){
 const list=h.recordings||[];
 openBox(h.name,'<button class="link" id="backToPool">‹ К героям</button><input id="find" type="search" placeholder="Поиск по реплике или имени файла"><div class="answers"><select id="edition" aria-label="Голос"></select><select id="topic" aria-label="Категория"></select></div><small id="matches"></small><div class="soundRows"></div>');
 $('backToPool').onclick=()=>library(request,own);
 const area=document.querySelector('.soundRows');
 function options(id,key,labels,allLabel){
   $(id).innerHTML='<option value="">'+allLabel+'</option>'+[...new Set(list.map(r=>r[key]))].sort((a,b)=>a-b).map(i=>'<option value="'+i+'">'+safe(labels[i])+'</option>').join('');
 }
 options('edition','variant',STEAM.variants,'Все голоса');
 options('topic','cat',cats,'Все категории');
 const filter=()=>{
   const query=$('find').value.trim().toLowerCase();
   const matches=list.filter(r=>(!$('edition').value||r.variant===+$('edition').value)&&(!$('topic').value||r.cat===+$('topic').value)&&(r.text+' '+r.source).toLowerCase().includes(query));
   $('matches').textContent='Найдено '+matches.length+' из '+list.length;
   area.innerHTML=matches.map((r,i)=>'<button class="row" data-n="'+i+'"><i>'+icon('volume')+'</i><span><strong>'+safe(cats[r.cat])+' · '+safe(STEAM.variants[r.variant])+' · '+(r.ms/1000).toFixed(1)+' с</strong>'+safe(r.text||r.source)+'</span></button>').join('');
   area.scrollTop=0;
   area.onclick=async e=>{
     const b=e.target.closest('[data-n]');
     if(!b)return;
     if(b.classList.contains('playing'))return audio.stop();
     audio.stop();const token=audio.token;
     try{
       const clip=await decodeLine(h,matches[+b.dataset.n]);
       if(audio.token===token&&b.isConnected)audio.play(clip,b);
     }catch{b.textContent='Ошибка чтения записи'}
   };
 };
 $('find').oninput=$('edition').onchange=$('topic').onchange=filter;
 filter();
}
function prepare(q){
 const r=q.row;
 if(paired()){q.v=byId(r.to);q.event=-1}
 if(mode==='fade')q.stage=0;
 if(ending()){
   const choices=[r.tail];
   for(const opt of shuffle(endings)){
     if(choices.every(x=>words(x)!==words(opt)))choices.push(opt);
     if(choices.length===4)break;
   }
   q.options=shuffle(choices);q.answer='';
 }
 if(stake()){q.wager=Math.min(wheel.last,Math.floor(score/50)*50);q.stage=wheel.stage;q.locked=false}
 return q;
}
function roundLabel(){
 if(paired())return 'Кто кому?';
 if(ending())return 'Закончи фразу';
 if(betting())return 'Сделай ставку';
 return manual?'Выбери героев':duo()?'Угадай обоих':'Угадай героя';
}
function judge(skip){
 const q=puzzle;
 const right=[q.a,q.v].slice(0,duo()?2:1);
 const hit=right.map((h,i)=>!skip&&h===chosen[i]);
 if(paired())hit.push(!skip&&q.event===q.row.event);
 if(ending())hit[0]=!skip&&words(q.answer)===words(q.row.tail);
 let points=hit.filter(Boolean).length;
 
 if(mode==='fade')points*=1000-q.stage*200;
 if(stake()){
   points=hit[0]?q.wager*(multipliers[q.stage]-1):-score;
   const key='played-'+q.row.key;
   const [wins,games]=get(key,'0/0').split('/').map(Number);
   save(key,(wins+Number(hit[0]))+'/'+(games+1));
 }
 score+=points;
 log.push({right,hit,skip,points,bank:score,chosen:chosen.slice(),row:q.row,answer:q.answer,event:q.event,
   stage:q.stage,wager:q.wager,curse:q.curse,cleared:q.cleared,purchase:q.purchase,listens:q.listens||0,helped:q.helped});
}
function showRoundInfo(){
 const q=puzzle;
 const spec=$('special'),ladder=$('ladder');
 const waiting=betting();
 const noPicker=ending()||waiting;
 const fade=mode==='fade'&&!answered;
 document.querySelector('.choice').hidden=noPicker;
 document.querySelector('.roster').hidden=noPicker;
 document.querySelector('.actions').hidden=waiting;
 document.querySelector('.wave').hidden=waiting||textOnly();
 $('caption').hidden=waiting;
 $('board').classList.toggle('hasLadder',fade);
 $('hint').hidden=answered||ending()||stake()||mode==='fade';
 $('skip').hidden=answered||stake();
 if(stake()&&wheelOver())$('check').textContent='Итоги';
 if(stake())$('score').textContent='Банк · '+fmt(score);
 ladder.hidden=!fade;
 spec.hidden=true;spec.innerHTML='';
 if(!q)return;
 const r=q.row;
 if(fade){
   drawTimeline(q);
   spec.hidden=false;
   spec.innerHTML='<div class="grow">'+(q.stage<4?'<button id="more">Слушать дальше <em>−200</em></button>':'Вся реплика')+'</div>';
   if($('more'))$('more').onclick=()=>{
      if(processing)return;
      audio.stop();q.stage++;q.time=0;render();play()
   };
 }
 if(paired()){
   spec.hidden=false;
   spec.innerHTML='<div class="answers events">'+events.map((s,i)=>'<button data-event="'+i+'" class="'+(answered&&r.event===i?'correct':q.event===i?answered?'wrong':'active':'')+'" '+(answered?'disabled':'')+'>'+s+'</button>').join('')+'</div>';
   for(const b of $$('[data-event]'))b.onclick=()=>{q.event=+b.dataset.event;render()};
 }
 if(ending())endingPanel(spec,q);
 if(stake()&&!answered)wheelPanel(spec,q);
 if(answered){
   const last=log.at(-1);
   const answer=ending()?q.answer:chosen.slice(0,duo()?2:1).map(h=>h?.name||'—').join(' / ')+(paired()?' / '+(events[q.event]||'—'):'');
   $('extra').textContent=(ending()?q.a.name+' · ':'')+(last.skip?'Пропуск':'Ваш ответ · '+(answer||'—'))+'   ·   '+(last.points>=0?'+':'')+fmt(last.points)+(stake()?' · Банк '+fmt(score):'');
   if(!textOnly()&&!ending()&&r.text){
     const line=document.createElement('p');line.textContent='“'+r.text+'”';
     $('extra').append(line);
   }
 }
}
function gameRules(){
 openBox('Правила игры','<div class="paperText"><label for="whichRule">Режим</label><select id="whichRule">'+Object.entries(trials).map(([k,t])=>'<option value="'+k+'">'+t[0]+'</option>').join('')+'</select><div id="ruleText"></div></div>');
 $('modal').classList.add('paperRules');
 const sel=$('whichRule');
 sel.value=trials[mode]?mode:$('begin').dataset.mode;
 sel.onchange=()=>{
   const [name,desc]=trials[sel.value];
   const more={fade:'0,3 / 0,6 / 1 / 2 секунды и вся запись. Награда от 1 000 до 200. Повторы бесплатны.',context:'Сначала выбери событие, затем два портрета. Тип события определён по категории в архиве.',ending:'Выбери один из четырёх вариантов. После ответа появится портрет и прозвучит вся фраза.',casino:'Старт 1 000. Выигрыш равен ставке с множителем, включая возврат ставки. Ошибка обнуляет банк. После 100 000 возможны помехи. BKB снимает их до конца игры.',chameleon:'Перенос тембра выполняется на компьютере. Первый запуск может занять время.'};
   $('ruleText').innerHTML='<h3>'+name+'</h3><p>'+desc+'</p><p>'+(more[sel.value]||'Выбери портрет и нажми «Проверить». Повторное прослушивание бесплатно.')+'</p><p>'+(sel.value==='casino'?'До миллиона.':'10 раундов.')+' Пробел повторяет звук.</p>';
 };
 sel.onchange();
}
