'use strict';
function casinoBrief(){
 openBox('Казино','<div class="goal">1 000 → 1 000 000</div><p>Доведи банк до миллиона. Число раундов не ограничено.</p>'+
 '<ol><li>Выбери ставку с шагом 50.</li><li>Выбери длину записи. Чем короче звук, тем выше множитель.</li><li>Угадай героя. При победе получишь ставку с множителем. <b>Ошибка обнулит весь банк.</b></li></ol>'+
 '<p class="example">Ставка 500 при ×3 вернёт 1 500. Банк вырастет с 1 000 до 2 000.</p>'+
 '<p class="fine">Выше 100 000 есть 12% шанса на помеху. Купи BKB за 100 000 и применяй при помехах до конца игры.</p><button class="gold" id="enterCasino">К первой ставке</button>');
 $('modal').classList.add('brief');
 $('enterCasino').onclick=()=>{closeBox();start('casino',false,true)};
}
function summaryRow(r,i){
 const full=r.hit.every(Boolean),partial=r.hit.some(Boolean);
 const label=r.skip?'Пропуск':full?'Верно':partial?'Частично':'Ошибка';
 const mark=full?'✓':r.skip?'–':partial?'◈':'×';
 const names=r.right.map(h=>safe(h.name)).join(' → ');
 const roles=paired()?['Кто','Кому','Событие']:duo()?['Автор','Голос']:ending()?['Концовка']:['Герой'];
 const expected=ending()?[r.row.tail]:r.right.map(h=>h.name);
 const picked=ending()?[r.answer]:r.chosen.map(h=>h?.name);
 if(paired()){expected.push(events[r.row.event]);picked[2]=events[r.event]}
 const compare=roles.map((title,n)=>'<div class="compare"><b>'+title+'</b><span class="'+(r.hit[n]?'right':'miss')+'">'+safe(picked[n]||'—')+'</span><span>'+safe(expected[n])+'</span></div>').join('');
 const facts=[];
 if(mode==='fade'||stake())facts.push(durations[r.stage]);
 if(stake()){
   facts.push('Ставка '+fmt(r.wager)+' × '+multipliers[r.stage],'Банк '+fmt(r.bank));
   if(r.purchase)facts.push('Покупка BKB −100 000');
   if(r.curse)facts.push(['','Реверс','Замедление','Ускорение'][r.curse]+(r.cleared?' · снято BKB':''));
 }
 if(r.helped)facts.push('С подсказкой');
 if(!textOnly())facts.push('Прослушиваний '+r.listens);
 const quote=textOnly()?r.row:r.row.text;
 return '<details class="turn" style="--delay:'+Math.min(i*55,390)+'ms"><summary><span class="seal '+(full?'right':partial?'part':'miss')+'" title="'+label+'">'+mark+'</span><span class="roundNo">'+String(i+1).padStart(2,'0')+'</span>'+face(r.right[0])+'<span class="heroes">'+names+'<small>'+label+(paired()||duo()?' · '+r.hit.filter(Boolean).length+' из '+r.hit.length:'')+'</small></span><b>'+(r.points>0?'+':'')+fmt(r.points)+'</b><i>⌄</i></summary>'+
 '<div class="evidence">'+(quote?'<p>“'+safe(quote)+'”</p>':'')+'<div class="compare headrow"><span></span><b>Твой ответ</b><b>Правильно</b></div>'+compare+'<div class="facts">'+facts.join(' · ')+'</div></div></details>';
}
function finish(){
 const key=mode+'Best'+(stake()||ending()?'V2':'');
 const best=Math.max(score,+get(key,'0'));save(key,best);
 let streak=0,longest=0,full=0,partial=0,skips=0,peak=1000;
 for(const r of log){
   if(r.hit.every(Boolean)){full++;longest=Math.max(longest,++streak)}
   else{streak=0;if(r.skip)skips++;else if(r.hit.some(Boolean))partial++}
   peak=Math.max(peak,r.bank);
 }
 const hits=log.flatMap(r=>r.hit),accuracy=Math.round(100*hits.filter(Boolean).length/hits.length);
 const line=(n,t)=>'<span><b>'+n+'</b>'+t+'</span>';
 const outcome=stake()?(score>=1000000?1:-1):Math.sign(hits.filter(Boolean).length*2-hits.length);
 const title=stake()?(score>=1000000?'Миллион выигран!':'Банк сгорел'):full===log.length?'Идеальная партия':outcome===1?'Победа!':outcome===0?'Ничья':'Поражение';
 const extra=stake()?'Пиковый банк '+fmt(peak)+' · '+(wheel.bkb?'BKB куплен':'Без BKB'):mode==='fade'?'Угадано за 0,3 с · '+log.filter(r=>r.hit[0]&&!r.stage).length:'С подсказкой · '+log.filter(r=>r.helped).length;
 openBox(title,'<section class="tally"><div class="modeName">◆ '+safe(names[mode])+' ◆</div><div class="result"><b id="roll">0</b>'+(stake()?' очков':' / '+fmt(scoreMax()))+'</div>'+
 '<div class="personal">Личный рекорд · '+fmt(best)+'</div><div class="figures">'+line(full+'/'+log.length,'Без ошибок')+line(accuracy+'%','Точность')+line(longest,'Лучшая серия')+'</div>'+
 '<div class="detailsLine">Без очков '+ (log.length-full-skips-partial)+(partial?' · Частично '+partial:'')+' · Пропусков '+skips+'<br>'+extra+'</div></section>'+
 '<div class="logTitle">Раунды <small>Нажми для разбора</small></div><div class="records" tabindex="0">'+log.map(summaryRow).join('')+'</div>'+
 '<div class="ends"><button id="endMenu">‹ Режимы</button><button id="again" class="gold">Ещё раз</button></div>');
 $('modal').classList.add('ledger');
 $('again').onclick=()=>{closeBox();start(mode)};
 $('endMenu').onclick=()=>{closeBox();home()};
 const roll=$('roll'),startAt=performance.now(),final=score;
 function tick(now){
   if(!roll.isConnected)return;
   const k=matchMedia('(prefers-reduced-motion:reduce)').matches?1:Math.min(1,(now-startAt)/850);
   roll.textContent=fmt(Math.round(final*(1-(1-k)**3)));
   if(k<1)requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick);
 if(log.length===1)document.querySelector('.turn').open=true;
 finale(outcome,full===log.length);
}
