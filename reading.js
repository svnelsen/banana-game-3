"use strict";

const pyramids=[
  'I can see a green tree.',
  'The sheep can sleep.',
  'He can eat meat.',
  'I can see a big green frog.'
].map(text=>text.split(' '));

function button(text,action,className=''){
  const node=document.createElement('button');node.type='button';node.textContent=text;node.className=className;
  node.addEventListener('click',action);return node;
}
function grapheme(text){
  const node=document.createElement('span');node.textContent=text;node.className='grapheme has-hint';return node;
}
function wordParts(text){
  const parts=text.match(/^(.*?)(ee|ea)(.*)$/);
  return parts?[parts[1],grapheme(parts[2]),parts[3]]:[text];
}
async function markedSound(file,nodes,volume=.85){
  const add=()=>nodes.forEach(n=>n.classList.add('speaking'));
  try{return await playDemo(file,volume,false,add);}
  finally{nodes.forEach(n=>n.classList.remove('speaking'));}
}
const blendExamples=[
  {word:'bee',parts:[['b','b'],['ee','i-long']]},
  {word:'sheep',parts:[['sh','sh'],['ee','i-long'],['p','p']]},
  {word:'pea',parts:[['p','p'],['ea','i-long']]},
  {word:'beak',parts:[['b','b'],['ea','i-long'],['k','k']]}
];
const blendStage=byId('blend-stage'), blendOptions=byId('blend-examples');
let selectedBlend=0,blendBusy=false;
const blendComplete=new Set();
function selectBlend(index){
  selectedBlend=index;
  for(const [i,node] of [...blendOptions.children].entries())node.setAttribute('aria-pressed',String(i===index));
  blendStage.replaceChildren(...blendExamples[index].parts.map(([letters,sound])=>{
    const span=sound==='i-long'?grapheme(letters):document.createElement('span');
    span.textContent=letters;span.classList.add('word-font');return span;
  }));
}
function lockBlend(locked){
  blendBusy=locked;
  for(const b of byId('meet').querySelectorAll('button'))b.disabled=locked;
}
for(const [i,example] of blendExamples.entries())blendOptions.append(button(example.word,()=>selectBlend(i),'toy word-font'));
for(const b of byId('meet').querySelectorAll('[data-grapheme]')){
  b.replaceChildren(grapheme(b.dataset.grapheme));
  b.addEventListener('click',async()=>{
    if(blendBusy)return;
    const token=roundEpoch;lockBlend(true);
    await markedSound('phoneme-i-long',[b.firstElementChild]);
    if(still(token))lockBlend(false);
  });
}
byId('blend-play').addEventListener('click',async()=>{
  if(blendBusy)return;
  const token=roundEpoch;lockBlend(true);
  const steps=blendExamples[selectedBlend].parts.map(([,sound],i)=>MeridianBlend.cue('phoneme-'+sound,[blendStage.children[i]]));
  if(!await MeridianBlend.play(steps)&&still(token))byId('blend-play').title='Звук не загрузился. Повтори';
  if(still(token))lockBlend(false);
});
byId('blend-check').addEventListener('click',async()=>{
  if(blendBusy)return;
  const token=roundEpoch,index=selectedBlend;lockBlend(true);
  const heard=await MeridianBlend.play([MeridianBlend.cue(wordKey(blendExamples[index].word),[...blendStage.children],"speaking",true)]);
  if(!still(token))return;
  if(heard)blendComplete.add(index);
  if(blendComplete.size===blendExamples.length)markDone('meet');
  lockBlend(false);
});
selectBlend(0);
leaveRound.meet=()=>lockBlend(false);

const pyramidArea=byId('pyramid-rows'),pyramidMenu=byId('pyramid-select'),pyramidHint=byId('pyramid-hints');
const pyramidPlay=byId('pyramid-listen'),pyramidRead=byId('pyramid-read'),pyramidExpression=byId('pyramid-expression');
const pyramidNext=byId('pyramid-next'),pyramidArt=byId('pyramid-art'),pyramidStatus=byId('pyramid-status');
const pyramidSound=button('Послушать долгий звук',playPyramidSound);
byId('pyramid-actions').append(pyramidSound);
let pyramidIndex=0,pyramidBusy=false;
const pyramidLine=[1,1,1,1],pyramidComplete=new Set((Array.isArray(saved.pyramids)?saved.pyramids:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<4));
for(const [index] of pyramids.entries())pyramidMenu.append(button('Пирамидка '+(index+1),()=>choosePyramid(index)));
function choosePyramid(index){
  if(pyramidBusy)return;
  pyramidIndex=index;drawPyramid();
}
function lockPyramid(locked){
  pyramidBusy=locked;
  for(const b of byId('pyramids').querySelectorAll('button,input'))b.disabled=locked;
}
function finalLine(){return pyramidLine[pyramidIndex]===pyramids[pyramidIndex].length;}
function drawPyramid(){
  const words=pyramids[pyramidIndex],n=pyramidComplete.has(pyramidIndex)?words.length:pyramidLine[pyramidIndex];
  pyramidLine[pyramidIndex]=n;
  const complete=pyramidComplete.has(pyramidIndex);
  for(const [i,node] of [...pyramidMenu.children].entries()){
    node.setAttribute('aria-pressed',String(i===pyramidIndex));
    node.textContent='Пирамидка '+(i+1)+(pyramidComplete.has(i)?' ✓':'');
  }
  pyramidArea.replaceChildren(...Array.from({length:n},(_,i)=>{
    const line=document.createElement('div');line.className='pyramid-row'+(i===n-1?' current':'');
    for(const text of words.slice(0,i+1)){
      const term=button(text,async()=>{
        if(pyramidBusy)return;
        const token=roundEpoch;lockPyramid(true);
        await markedSound(wordKey(text),[term]);
        if(still(token))lockPyramid(false);
      },'pyramid-token word-font');
      if(pyramidHint.checked)term.replaceChildren(...wordParts(text));
      line.append(term);
    }
    return line;
  }));
  pyramidArt.hidden=!complete;
  pyramidArt.replaceChildren(...(complete?[sceneImage(pyramidIndex)]:[]));
  pyramidExpression.hidden=!complete;
  pyramidRead.hidden=complete;
  pyramidRead.textContent=finalLine()?'Я прочитал предложение':'Прочитал →';
  pyramidNext.hidden=!complete||pyramidIndex===pyramids.length-1;
  pyramidPlay.hidden=complete;
  pyramidSound.hidden=!pyramidHint.checked||!pyramidArea.querySelector('.has-hint');
  pyramidStatus.textContent=complete?'Прочитано тобой · '+pyramidComplete.size+' / '+pyramids.length:'Строка '+n+' из '+words.length;
}
async function playPyramidSound(){
  if(pyramidBusy)return;
  const token=roundEpoch;lockPyramid(true);
  await markedSound('phoneme-i-long',[...pyramidArea.querySelectorAll('.current .has-hint')]);
  if(still(token))lockPyramid(false);
}
pyramidPlay.addEventListener('click',async()=>{
  if(pyramidBusy)return;
  const token=roundEpoch;lockPyramid(true);
  const terms=[...pyramidArea.querySelectorAll('.current button')];
  if(finalLine())await markedSound(sentenceKey(pyramidIndex),terms);
  else for(const term of terms){
    if(!still(token))return;
    if(!await markedSound(wordKey(term.textContent),[term]))break;
  }
  if(still(token))lockPyramid(false);
});
pyramidExpression.addEventListener('click',async()=>{
  if(pyramidBusy)return;
  const token=roundEpoch;lockPyramid(true);
  await markedSound(sentenceKey(pyramidIndex),[...pyramidArea.querySelectorAll('.current button')]);
  if(still(token))lockPyramid(false);
});
pyramidRead.addEventListener('click',async()=>{
  if(pyramidBusy)return;
  if(!finalLine()){pyramidLine[pyramidIndex]++;drawPyramid();return;}
  pyramidComplete.add(pyramidIndex);saved.pyramids=[...pyramidComplete];persist();drawPyramid();
  if(pyramidComplete.size===pyramids.length&&!saved.done.includes('pyramids')){
    const token=roundEpoch;markDone('pyramids');lockPyramid(true);
    await celebrateLesson();
    if(still(token))lockPyramid(false);
  }
});
pyramidHint.addEventListener('change',drawPyramid);
pyramidNext.addEventListener('click',()=>choosePyramid(pyramidIndex+1));
enterRound.pyramids=drawPyramid;
leaveRound.pyramids=()=>lockPyramid(false);
