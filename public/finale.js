const FINAL_TIMES=[[0,2.77],[4,3.1],[8,3.98],[12,1.9],[16,3.68],[20,2.75],[24,2.95],[28,3.97]];
'use strict';
let fanfares,stinger,fxGeneration=0;
const motifs={
 classic:['metal','good','◆✦+'],chameleon:['magic','select','◇◈✧'],context:['open','select','≪◆≫'],
 ending:['open','good','?✎!'],text:['open','select','+•✧'],laugh:['select','magic','♪♫*'],
 fade:['select','coin','░▒▓'],reverse:['magic','metal','≪‹◇'],casino:['coin','metal','◎◆✦']
};
function loadMusic(){
 if(!fanfares)fanfares=fetch('soundtrack/finale.mp3').then(r=>r.arrayBuffer()).then(b=>audio.ctx.decodeAudioData(b)).catch(()=>null);
 return fanfares;
}
function stopFinale(){
 fxGeneration++;
 if(stinger){stinger.stop();stinger=null}
 document.querySelectorAll('.inkSpark').forEach(el=>el.remove());
}
function inkSpray(positive,letters,n){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 for(let i=0;i<n;i++){
   const d=document.createElement('span');
   d.className='inkSpark';d.textContent=letters[i%letters.length];
   d.style.color=positive?rand(['#f8d988','#fff2ae','#87efc6']):rand(['#ff924f','#db503a','#ffc083']);
   d.style.left=(i%2?89:10)+'%';d.style.top=(positive?70:22)+'%';
   $('modal').append(d);
   const dir=i%2?1:-1;
   d.animate([{transform:'scale(.6)',opacity:0},{offset:.28,opacity:1},{transform:'translate('+dir*(Math.random()*37-6)+'px,'+(positive?-1:1)*(48+Math.random()*225)+'px) rotate('+dir*95+'deg)',opacity:0}],{delay:i*26,duration:1100,easing:'steps(16)'}).onfinish=()=>d.remove();
 }
}
function roundChime(result){
 const good=result.hit.every(Boolean),partial=result.hit.some(Boolean);
 const item=motifs[mode]||motifs.classic,token=session;
 const title=$('title');
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   title.animate(good?[{transform:'scale(.92)'},{transform:'scale(1.06)',color:'#84ffcd'},{transform:'scale(1)'}]:[{translate:'0'},{translate:'-6px'},{translate:'6px',color:'#ff8766'},{translate:'-3px'},{translate:'0'}],{duration:390,easing:'steps(8)'});
 }
 sfx(good?item[0]:partial?'select':'fail');
 if(!['fade','reverse','ending'].includes(mode))setTimeout(()=>{if(token===session&&answered)sfx(good?item[1]:partial?'open':'metal')},190);
}
async function finale(outcome,perfect){
 stopFinale();
 const token=fxGeneration,won=outcome>0,style=motifs[mode]||motifs.classic;
 const dialog=$('modal');
 dialog.dataset.outcome=String(outcome);
 const live=()=>token===fxGeneration&&dialog.open&&dialog.classList.contains('ledger');
 sfx('open');
 if(!outcome){setTimeout(()=>{if(live())sfx('select')},560);return}
 const family=stake()?3:perfect?0:({laugh:1,ending:1,text:1,classic:0,context:0,reverse:2,chameleon:2,fade:2}[mode]||0);
 const index=2*family+(won?0:1);
 const buffer=await loadMusic();
 if(!live())return;
 if(buffer&&$('music').getAttribute('aria-pressed')==='true'){
   const node=audio.ctx.createBufferSource(),gain=audio.ctx.createGain();
   node.buffer=buffer;node.connect(gain).connect(audio.out);
   const t=audio.ctx.currentTime,[offset,length]=FINAL_TIMES[index];
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.5,t+.035);
   gain.gain.setValueAtTime(.5,t+length-.24);gain.gain.linearRampToValueAtTime(0,t+length);
   stinger=node;node.onended=()=>{if(stinger===node)stinger=null};node.start(t,offset,length)
 }
 const pulse=(delay,name,count)=>setTimeout(()=>{
   if(!live())return;
   sfx(name);inkSpray(won,won?style[2]:'×•✧',count);
 },delay);
 pulse(460,won?style[0]:'fail',12);
 pulse(1100,won?style[1]:'metal',8);
 if(won&&(perfect||stake()))pulse(1850,'coin',20);
}
