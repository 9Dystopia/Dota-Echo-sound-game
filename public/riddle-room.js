'use strict';
function riddleWorkshop(){
 openBox('Своя загадка','<div class="workshop"><p>Выбери автора, конкретную английскую реплику и при желании другой голос. Друг откроет точную фразу по ссылке.</p><div class="nnPair"><label>Автор<select id="rwAuthor">'+all.filter(h=>poolOf(h,'speech').length).map(h=>'<option value="'+h.id+'">'+safe(h.name)+'</option>').join('')+'</select></label><label>Голос<select id="rwVoice"><option value="0">Оригинальный голос</option>'+voices().map(h=>'<option value="'+h.id+'">'+safe(h.name)+'</option>').join('')+'</select></label></div><input id="rwSearch" placeholder="Поиск по тексту реплики"><select id="rwLine" size="8" style="width:100%"></select><p id="rwCount"></p><div class="inline"><button id="rwPrev">‹ Назад</button><button id="rwNext">Далее ›</button><button id="rwListen">▶ Прослушать</button></div><button id="rwShare" class="gold">Создать ссылку</button><div id="rwResult" hidden><input readonly id="rwURL" aria-label="Ссылка на загадку"><button id="rwCopy">Копировать</button></div></div>');
 let page=0,rows=[],preview=0;
 function clearLink(){preview++;audio.stop();$('rwResult').hidden=true;$('rwCount').textContent='Найдено '+rows.length+' · страница '+(page+1);$('rwCopy').textContent='Копировать';}
 $('rwLine').onchange=$('rwVoice').onchange=clearLink;
 function filter(reset=true){clearLink();if(reset)page=0;const h=byId($('rwAuthor').value);const query=$('rwSearch').value.toLowerCase();rows=poolOf(h,'speech').filter(r=>r.text.toLowerCase().includes(query));page=Math.min(page,Math.max(0,Math.ceil(rows.length/100)-1));$('rwLine').innerHTML=rows.slice(page*100,(page+1)*100).map((r,i)=>'<option value="'+(page*100+i)+'">'+safe(r.text)+'</option>').join('');$('rwLine').selectedIndex=0;$('rwCount').textContent='Найдено '+rows.length+' · страница '+(page+1);$('rwPrev').disabled=!page;$('rwNext').disabled=(page+1)*100>=rows.length;}
 $('rwAuthor').onchange=$('rwSearch').oninput=()=>filter();$('rwPrev').onclick=()=>{page--;filter(false);};$('rwNext').onclick=()=>{page++;filter(false);};
 function question(){const a=byId($('rwAuthor').value),v=byId($('rwVoice').value)||null,row=rows[+$('rwLine').value];if(!row)throw Error('Нет подходящей фразы');if(a===v)throw Error('Для другого голоса выбери другого героя');return {a,v,row};}
 $('rwListen').onclick=async()=>{
  const button=$('rwListen'),id=++preview,stale=()=>id!==preview||!button.isConnected||!$('modal').open;
  if(button.classList.contains('playing'))return audio.stop();
  try{
   const q=question();audio.ready();
   const b=await renderClip(q,t=>{if(!stale())$('rwCount').textContent=t},stale);
   if(b&&!stale()){audio.play(b,button);$('rwCount').textContent='Найдено '+rows.length+' · страница '+(page+1)}
  }catch(e){if(!stale())$('rwCount').textContent=e.message}
 };
 $('rwShare').onclick=()=>{try{const q=question(),code=btoa([3,q.a.id,q.v?.id||0,q.row.part,q.row.index].join('.')).replace(/=+$/,'');$('rwResult').hidden=false;$('rwURL').value=location.href.split('#')[0]+'#riddle='+code;$('rwResult').scrollIntoView({block:'nearest'});}catch(e){$('rwCount').textContent=e.message;}};
 $('rwCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('rwURL').value);$('rwCopy').textContent='Скопировано'}catch{$('rwURL').select()}};filter();
}
function readRiddle(value=location.hash){const code=value.match(/^#riddle=([A-Za-z0-9+/]+)$/)?.[1];if(!code)return;try{const [ver,a,v,part,index]=atob(code).split('.').map(Number),hero=byId(a),voice=byId(v)||null;const row=poolOf(hero,'speech').find(r=>r.part===part&&r.index===index);if(ver!==3||!row||v&&!voices().includes(voice)||a===v)throw Error();closeBox();abort();mode=voice?'chameleon':'classic';manual=false;friend=true;score=0;log=[];recent=[];round=1;resetChoices();puzzle={a:hero,v:voice,row};$('menu').hidden=true;$('board').hidden=false;$('board').dataset.mode=mode;render();}catch{toast('Эта загадка не найдена в текущем каталоге');}}
const rwWait=setInterval(()=>{if(!all.some(h=>h.recordings))return;clearInterval(rwWait);$('create').onclick=riddleWorkshop;readRiddle();},100);
addEventListener('hashchange',()=>readRiddle());
