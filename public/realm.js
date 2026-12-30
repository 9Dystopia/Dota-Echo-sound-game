'use strict';
(()=>{
 const panel=$('menu'),toggle=$('motion'),sky=$('sky'),c=sky.getContext('2d');
 const entities=[
 ['Io','Перетащи к другому трону'],
 ['Puck','Нажми для прыжка в сферу'],
 ['Phoenix','Разбуди сверхновую'],
 ['Tango','Перетащи в крону дерева'],
 ['Blink Dagger','Брось кинжал, чтобы мигнуть'],
 ['Observer Ward','Поставь обзор у кристалла'],
 ['Rune of Haste','Поднеси к трону Тьмы'],
 ['Rune of Regeneration','Поднеси к трону Света'],['Золото','Нажми, чтобы рассыпать монеты']
 ];
 let t=0,last=0,next=.4,rare=42+Math.random()*65,paused=get('paused','0')==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches;
 let queue=[],actor=null,grab=null;
 const hits=[];
 const surface=document.createElement('div');surface.className='relics';panel.append(surface);
 const toy=document.createElement('button');toy.className='toy';toy.hidden=true;surface.append(toy);
 const peek=document.createElement('button');peek.className='peek';peek.hidden=true;
 $('preview').append(peek);
 function glint(x,y,color){
   const r=panel.getBoundingClientRect();
   burst(r.left+x,r.top+y,color,17);sfx('magic');
   hits.push({x,y,start:t,color});
 }
 function vanish(){
   toy.hidden=true;actor=null;grab=null;next=t+5+Math.random()*8;
 }
 function spawn(){
   if(!queue.length)queue=shuffle([0,1,2,3,4,5,6,7,8]);
   if(t<1){queue.splice(queue.indexOf(1),1);queue.push(1)}
   const n=queue.pop(),[name,hint]=entities[n],left=n===6||n!==7&&Math.random()<.5;
   actor={n,start:t,left,x:0,y:0};
   toy.replaceChildren(encounter(n));toy.classList.toggle('flying',n<3);
   toy.title=name+' · '+hint;toy.setAttribute('aria-label',toy.title);toy.hidden=false;
 }
 function release(e){
   if(!actor||!grab)return;
   const {x,y,n}=actor,w=panel.clientWidth,h=panel.clientHeight;
   const side=x<w*.19||x>w*.81;
   const tree=side&&y<h*.3;
   const shrine=side&&Math.abs(y-(innerWidth<=740?w*.24:h*.41))<h*.25;
   const good=n===3?tree:n===6?shrine&&x>w/2:n===7?shrine&&x<w/2:n===4||n===1||n===2||shrine;
   if(n===8){burst(x,panel.getBoundingClientRect().top+y,'#ffcb4f',24);sfx('coin');vanish();return}
   glint(x,y,good?'#ffe693':'#95dbfa');
   if(n===3&&tree)for(let i=0;i<9;i++)hits.push({x:x+Math.random()*100-50,y:y+Math.random()*85,start:t+i*.08,color:'#aeec57'});
   else if(n===0||n===4||n===1)glint(w-x,y,'#86edff');
   else if(n===5)hits.push({x,y,start:t+.25,color:'#ffe68c',ward:true});
   else if(good)glint(x<w/2?w*.104:w*.9,h*.41,x<w/2?'#5ef0ee':'#ff633c');
   vanish();
 }
 toy.onpointerdown=e=>{if(!actor)return;e.preventDefault();toy.setPointerCapture(e.pointerId);grab=true;sfx('select')};
 toy.onpointermove=e=>{if(!grab||!actor)return;const r=panel.getBoundingClientRect();actor.x=e.clientX-r.left;actor.y=e.clientY-r.top};
 toy.onpointerup=release;toy.onpointercancel=()=>grab=null;
 toy.onclick=e=>{if(!e.detail&&actor){grab=true;release(e)}};
 panel.addEventListener('click',e=>{
   if(e.target!==panel||paused)return;
   const r=panel.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   glint(x,y,x<r.width/2?'#76eeed':'#ff9955');
   if(!actor&&t>next-12)next=t+.55;
 });
 function visit(){
   const n=rand([0,1,2]),h={name:entities[n][0]};
   peek.innerHTML='<span class="visitor"><b>'+safe(h.name)+'</b></span><i></i><i></i>';
   peek.querySelector('.visitor').prepend(encounter(n));peek.title=h.name;peek.setAttribute('aria-label',h.name);peek.hidden=false;peek.classList.remove('peekIn');void peek.offsetWidth;peek.classList.add('peekIn');
   peek.onclick=()=>{const r=peek.getBoundingClientRect();burst(r.left+30,r.top+30,'#ffc36c',18);sfx('coin');peek.hidden=true};
   setTimeout(()=>{peek.hidden=true;peek.classList.remove('peekIn')},6500);
   rare=t+75+Math.random()*120;
 }
 function paint(){
   const w=panel.clientWidth,h=panel.clientHeight,compact=innerWidth<=740;
   c.clearRect(0,0,w,h);
   for(let n=0;n<48;n++){
     const f=(n*.618+t*(.066+n%4*.02))%1;
     const x=w*((n%2?.9:.1)+.071*Math.sin(n*42+f)),y=(compact?w*.33:h*.68)*(1-f);
     c.fillStyle=n%2?'#ff8f44':'#abfdfa';c.globalAlpha=Math.sin(Math.PI*f)*.72;
     c.fillRect(x,y,2,2);
   }
   c.globalAlpha=1;
   if(!actor&&t>=rare)visit();
   if(!actor&&t>next&&peek.hidden)spawn();
   if(actor){
    const a=actor,life=t-a.start,f=life/12;
    if(!grab){
      const side=a.left?1:-1;
      a.x=(a.left?0:w)+side*(compact?w*.12:Math.max(74,w*(.104+.043*Math.sin(6*f))));
      a.y=compact?w*.21+7*Math.sin(t*3):h*(a.n<3?.73-.55*f:.28+.39*f)+7*Math.sin(t*2);
    }
    const {x,y,n}=a;
    toy.style.opacity=grab?1:Math.max(0,Math.min(1,life*2,(12-life)*2));
    toy.style.left=x+'px';toy.style.top=y+'px';
    const size=compact?3:4;
    c.save();c.translate(Math.round(x),Math.round(y));
    c.globalAlpha=grab?1:Math.max(0,Math.min(1,life*2,(12-life)*2));
    if(n===0){
      c.strokeStyle='#8bdfff88';c.setLineDash([4,4]);c.beginPath();c.moveTo(0,0);c.lineTo(w*(a.left?.1:.9)-x,(compact?w*.24:h*.4)-y);c.stroke();
      for(let i=0;i<5;i++){const v=t*2+i*1.2566;c.fillStyle='#aafaff';c.fillRect(Math.cos(v)*34,Math.sin(v)*24,5,5)}
    }
    c.restore();if(life>12&&!grab)vanish();
   }
   for(let i=hits.length-1;i>=0;i--){
     const b=hits[i],f=(t-b.start)/(b.ward?2:1.15);
     if(f>1){hits.splice(i,1);continue}if(f<0)continue;
     c.globalAlpha=1-f;c.fillStyle=b.color;c.font='bold 15px monospace';
     for(let j=0;j<18;j++){
       const angle=j*.349+t*.4,d=(b.ward?165:92)*Math.sqrt(f);
       c.fillText('*+<>:·'[j%6],b.x+d*Math.cos(angle),b.y+d*Math.sin(angle));
     }
     c.globalAlpha=1;
   }
 }
 function update(){
   toggle.textContent=paused?'▶':'Ⅱ';toggle.title=paused?'Включить анимацию':'Остановить анимацию';toggle.setAttribute('aria-label',toggle.title);
   if(paused){vanish();peek.hidden=true;c.clearRect(0,0,sky.width,sky.height)}
 }
 toggle.onclick=()=>{paused=!paused;save('paused',+paused);update()};
 new ResizeObserver(()=>{sky.width=panel.clientWidth;sky.height=panel.clientHeight}).observe(panel);
 update();
 function frame(now){
   if(!panel.hidden&&!paused&&!document.hidden&&now-last>=40){t+=Math.min(.08,(now-last)/1000);last=now;paint()}
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
})();
