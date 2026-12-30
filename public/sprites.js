'use strict';
const atlasImage=new Image();

function encounter(n){
 if(!atlasImage.src)atlasImage.src='assets/encounters.png';
 const el=document.createElement('canvas'),ctx=el.getContext('2d');
 el.width=el.height=n<3?104:78;
 el.className='encounter';
 const box=encounterBoxes[[2,0,1,3,4,5,6,7,8][n]];
 function paint(){
   const [x,y,w,h]=box;
   const scale=el.width/Math.max(w,h);
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(atlasImage,x,y,w,h,Math.round((el.width-w*scale)/2),Math.round((el.height-h*scale)/2),Math.round(w*scale),Math.round(h*scale));
 }
 if(atlasImage.naturalWidth)paint();else atlasImage.addEventListener('load',paint,{once:true});
 return el;
}
const encounterBoxes=[
 [25,28,349,369],[419,19,412,383],[861,55,363,297],
 [45,450,353,342],[450,434,358,360],[917,435,261,372],
 [73,852,277,379],[503,855,241,373],[863,865,352,354]
];
