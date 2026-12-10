"use strict";

const worksheetHost=byId('worksheet-content'), worksheetResult=byId('worksheet-result'), studentName=byId('student-name');
const highlightWords=['sheep','leaf','green','beach','feet','dream','tree','meat'];
const sortWords=['seed','tea','sleep','cream','week','beak','deep','clean'];
const rhymeLeft=['bee','feet','week','green'];
const rhymeRight=['clean','beak','pea','meat'];
const rhymeAnswers=[2,3,1,0];
const sentenceAnswers=[0,1,2,3];
const worksheetTitles=['Find EE and EA','Sort the Words','Find the Rhymes','Read and Match'];
const worksheetInstructions=[
  'Прочитай слова. Найди и выдели ee или ea.',
  'Прочитай слова и распредели их по домикам.',
  'Прочитай слова и соедини те, которые рифмуются.',
  'Прочитай предложения и соедини их с картинками.'
];
const validIndex=(v,max)=>Number.isInteger(v)&&v>=0&&v<max;
const arrayAt=(v,i)=>Array.isArray(v)?v[i]:undefined;
const oldSheet=saved.worksheet||{};
const worksheet={
  letters:highlightWords.map((word,i)=>{
    const a=arrayAt(oldSheet.letters,i);
    return Array.isArray(a)?[...new Set(a.filter(x=>validIndex(x,word.length)))].slice(0,2):[];
  }),
  houses:sortWords.map((_,i)=>['ee','ea'].includes(arrayAt(oldSheet.houses,i))?oldSheet.houses[i]:null),
  rhymes:[],pictures:[],
  checks:worksheetTitles.map((_,i)=>arrayAt(oldSheet.checks,i)===true),
  name:typeof oldSheet.name==='string'?oldSheet.name.slice(0,55):'',
  bank:[], pictureOrder:[],
  celebrated:oldSheet.celebrated===true
};
function readPairs(values){
  const used=new Set();
  return [...Array(4)].map((_,i)=>{
    const item=arrayAt(values,i);
    if(!validIndex(item,4)||used.has(item))return null;
    used.add(item);return item;
  });
}
function readOrder(values,size){
  return Array.isArray(values)&&values.length===size&&new Set(values).size===size&&values.every(v=>validIndex(v,size))
    ?[...values]:null;
}
worksheet.rhymes=readPairs(oldSheet.rhymes);
worksheet.pictures=readPairs(oldSheet.pictures);
worksheet.bank=readOrder(oldSheet.bank,8)||shuffled(sortWords.map((_,i)=>i));
const rightOrder=readOrder(oldSheet.pictureOrder,4);
worksheet.pictureOrder=rightOrder&&rightOrder.every((v,i)=>v!==i)?rightOrder:shuffled([0,1,2,3].map(shift=>[0,1,2,3].map(i=>(i+shift+1)%4)).slice(0,3))[0];
let housePick=null, leftPick=[null,null], worksheetCelebrating=false;
const taskNodes=[],matchDraw=new Map();
const svgNS='http://www.w3.org/2000/svg';
const glyphOf=word=>word.match(/ee|ea/);
const sheetTotal=highlightWords.length+sortWords.length+rhymeLeft.length+sentenceAnswers.length;
function persistWorksheet(){saved.worksheet=worksheet;persist();}
function results(){
  return [
    highlightWords.map((word,i)=>{
      const g=glyphOf(word), selection=worksheet.letters[i];
      return selection.length===2&&selection.includes(g.index)&&selection.includes(g.index+1);
    }),
    sortWords.map((word,i)=>worksheet.houses[i]===glyphOf(word)[0]),
    worksheet.rhymes.map((value,i)=>value===rhymeAnswers[i]),
    worksheet.pictures.map((value,i)=>value===sentenceAnswers[i])
  ];
}
function itemMark(task,answer){
  if(!worksheet.checks[task])return '';
  return answer?'good':'bad';
}
function changed(task){
  worksheet.checks[task]=false;persistWorksheet();renderTask(task);renderWorksheetResult();
}
function clickTask(task,focus,action){
  const b=button('',action);
  b.dataset.wsFocus=focus;
  return b;
}
function restoreFocus(task,id){
  taskNodes[task].body.querySelector('[data-ws-focus="'+id+'"]')?.focus({preventScroll:true});
}
function speaker(text,clip){
  const b=button('🔊',()=>void playDemo(clip,.85),'listen');
  b.setAttribute('aria-label','Прослушать: '+text);
  return b;
}
function makeWorksheet(){
  for(const [index,title] of worksheetTitles.entries()){
    const section=document.createElement('section');section.className='ws-task';
    const heading=document.createElement('h3');heading.textContent='Task '+(index+1)+'. '+title;
    const instruction=document.createElement('p');instruction.textContent=worksheetInstructions[index];
    const body=document.createElement('div'),controls=document.createElement('div');controls.className='controls';
    const output=document.createElement('output');output.setAttribute('aria-live','polite');
    controls.append(button('Проверить',()=>void checkWorksheet(index)));
    section.append(heading,instruction,body,controls,output);
    taskNodes.push({body,output});worksheetHost.append(section);
  }
  studentName.value=worksheet.name;
  studentName.addEventListener('input',()=>{worksheet.name=studentName.value;persistWorksheet();});
  for(let i=0;i<4;i++)renderTask(i);
  renderWorksheetResult();
}
function renderTask(index){
  const body=taskNodes[index].body;
  body.replaceChildren();
  if(index===0)renderLetters(body);
  else if(index===1)renderHouses(body);
  else renderMatch(body,index);
  const items=results()[index],score=items.filter(Boolean).length;
  taskNodes[index].output.textContent=worksheet.checks[index]?'Верно: '+score+' / '+items.length:'';
}
function toggleLetter(i,j){
  const a=worksheet.letters[i];
  if(a.includes(j))a.splice(a.indexOf(j),1);
  else {if(a.length===2)a.shift();a.push(j);}
  changed(0);restoreFocus(0,'letter-'+i+'-'+j);
}
function renderLetters(body){
  body.className='ws-letters';
  const right=results()[0];
  for(const [i,text] of highlightWords.entries()){
    const wrap=document.createElement('div');wrap.className='ws-word '+itemMark(0,right[i]);
    const letters=document.createElement('span');letters.className='letters';letters.setAttribute('aria-label',text);
    const selected=worksheet.letters[i];
    for(const [j,letter] of [...text].entries()){
      const key='letter-'+i+'-'+j;
      const b=clickTask(0,key,()=>toggleLetter(i,j));b.className='letter-cell';b.textContent=letter;
      b.setAttribute('aria-pressed',String(selected.includes(j)));
      if(worksheet.checks[0]&&right[i]&&j===glyphOf(text).index){
        b.classList.add('marked');
      }
      letters.append(b);
    }
    wrap.append(letters,speaker(text,wordKey(text)));
    if(worksheet.checks[0]&&right[i]){
      const mark=document.createElement('span');mark.textContent='✓';mark.setAttribute('aria-label','Верно');wrap.append(mark);
    }
    body.append(wrap);
  }
}
function selectHouseWord(i){
  housePick=i;renderTask(1);restoreFocus(1,'sort-'+i);void playDemo(wordKey(sortWords[i]),.85);
}
function placeWord(house){
  if(housePick===null)return;
  const i=housePick,body=taskNodes[1].body,selector='[data-ws-focus="sort-'+i+'"]';
  const before=body.querySelector(selector)?.getBoundingClientRect();
  worksheet.houses[i]=house;housePick=null;changed(1);
  const moved=body.querySelector(selector);
  if(before&&moved){
    const after=moved.getBoundingClientRect();
    void animate(moved,[{transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px)'},{transform:'none'}],280);
  }
  restoreFocus(1,'house-'+house);
}
function renderHouses(body){
  body.className='';
  const bank=document.createElement('div');bank.className='ws-bank';
  const houses=document.createElement('div');houses.className='ws-houses';
  const right=results()[1];
  function tile(i){
    const b=clickTask(1,'sort-'+i,()=>selectHouseWord(i));
    b.className='word-font '+itemMark(1,right[i]);b.textContent=sortWords[i];
    b.setAttribute('aria-pressed',String(housePick===i));return b;
  }
  for(const i of worksheet.bank)if(!worksheet.houses[i])bank.append(tile(i));
  for(const house of ['ee','ea']){
    const box=document.createElement('div');box.className='ws-house';
    const dest=clickTask(1,'house-'+house,()=>placeWord(house));dest.className='word-font';dest.textContent=house;dest.dataset.house=house;
    const placed=document.createElement('div');placed.className='placed';
    worksheet.houses.forEach((v,i)=>{if(v===house)placed.append(tile(i));});
    box.append(dest,placed);houses.append(box);
  }
  const back=button('Вернуть в общий список',()=>{if(housePick!==null)placeWord(null);});
  back.disabled=housePick===null||worksheet.houses[housePick]===null;
  body.append(bank,houses,back);
}
function matchClick(task,side,i){
  const slot=task-2;
  const key='match-'+side+'-'+i;
  if(task===2)void playDemo(wordKey((side==='left'?rhymeLeft:rhymeRight)[i]),.85);
  if(side==='left'){
    leftPick[slot]=leftPick[slot]===i?null:i;renderTask(task);restoreFocus(task,key);return;
  }
  const chosen=leftPick[slot];
  if(chosen===null)return;
  const pairs=task===2?worksheet.rhymes:worksheet.pictures;
  const occupied=pairs.indexOf(i);
  if(occupied!==-1)pairs[occupied]=null;
  pairs[chosen]=i;leftPick[slot]=null;changed(task);restoreFocus(task,key);
}
function renderMatch(body,task){
  body.className='match-board';
  const left=document.createElement('div'),right=document.createElement('div');
  left.className=right.className='match-col';
  const lines=document.createElementNS(svgNS,'svg');lines.classList.add('match-lines');lines.setAttribute('aria-hidden','true');
  const leftNodes=[],rightNodes={};
  const pairs=task===2?worksheet.rhymes:worksheet.pictures, correct=results()[task];
  for(let i=0;i<4;i++){
    const text=task===2?rhymeLeft[i]:pyramids[i].join(' ');
    const b=clickTask(task,'match-left-'+i,()=>matchClick(task,'left',i));
    b.textContent=text;b.className=(task===2?'word-font':'word-font sentence-choice')+' '+itemMark(task,correct[i]);b.setAttribute('aria-pressed',String(leftPick[task-2]===i));
    leftNodes.push(b);
    if(task===2)left.append(b);
    else {const group=document.createElement('div');group.className='audio-pair';group.append(b,speaker(text,sentenceKey(i)));left.append(group);}
  }
  for(const i of (task===2?[0,1,2,3]:worksheet.pictureOrder)){
    const b=clickTask(task,'match-right-'+i,()=>matchClick(task,'right',i));
    const paired=pairs.indexOf(i);
    b.className=(task===2?'word-font':'picture-choice')+' '+(paired>=0?itemMark(task,correct[paired]):'');
    if(task===2)b.textContent=rhymeRight[i];
    else b.append(sceneImage(i));
    rightNodes[i]=b;right.append(b);
  }
  body.append(lines,left,right);
  matchDraw.set(task,()=>{
    const root=body.getBoundingClientRect();
    const measured=new Map([...leftNodes,...Object.values(rightNodes)].map(node=>[node,node.getBoundingClientRect()]));
    lines.replaceChildren();
    for(const [i,j] of pairs.entries()){
      if(j===null)continue;
      const a=measured.get(leftNodes[i]),b=measured.get(rightNodes[j]);
      const line=document.createElementNS(svgNS,'line');
      line.setAttribute('x1',a.right-root.left);line.setAttribute('y1',a.top+a.height/2-root.top);
      line.setAttribute('x2',b.left-root.left);line.setAttribute('y2',b.top+b.height/2-root.top);
      line.setAttribute('stroke',worksheet.checks[task]?(correct[i]?'#469e65':'#c77d52'):'#9471c3');
      line.setAttribute('stroke-width','3');line.setAttribute('stroke-linecap','round');lines.append(line);
    }
  });
  if(!byId('worksheet').hidden)matchDraw.get(task)();
  refreshMatch();
}
let matchRefreshQueued=false;
function refreshMatch(){
  if(matchRefreshQueued)return;
  matchRefreshQueued=true;
  requestAnimationFrame(()=>{matchRefreshQueued=false;for(const draw of matchDraw.values())draw();});
}
window.addEventListener('resize',refreshMatch);
const matchObserver=new ResizeObserver(refreshMatch);
matchObserver.observe(worksheetHost);
function renderWorksheetResult(){
  const score=results().flatMap((values,i)=>worksheet.checks[i]?values:[]).filter(Boolean).length;
  worksheetResult.textContent=worksheet.checks.some(Boolean)?'Верно: '+score+' / '+sheetTotal:'';
}
async function checkWorksheet(index){
  if(worksheetCelebrating)return;
  const tasks=index===undefined?[0,1,2,3]:[index];
  for(const i of tasks){worksheet.checks[i]=true;renderTask(i);}
  persistWorksheet();renderWorksheetResult();
  if(worksheet.checks.every(Boolean)&&results().flat().every(Boolean)&&!worksheet.celebrated){
    worksheetCelebrating=true;worksheet.celebrated=true;persistWorksheet();markDone('worksheet');
    const token=roundEpoch;
    worksheetResult.textContent='YES! Верно: '+sheetTotal+' / '+sheetTotal;
    try{await playDemo('reaction-yes');if(still(token))await celebrateLesson();}
    finally{worksheetCelebrating=false;}
  }
}
byId('worksheet-check').addEventListener('click',()=>void checkWorksheet());
enterRound.worksheet=refreshMatch;
makeWorksheet();

function exportCanvas(images){
  const canvas=document.createElement('canvas');
  canvas.width=1500;canvas.height=2190;
  const g=canvas.getContext('2d');
  g.scale(1.5,1.5);
  const ink='#382552', muted='#62507e', paper='#fffdfa', pale='#f5edff';
  const assessed=results();
  const fill=(x,y,w,h,r,color)=>{
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
  };
  const text=(value,x,y,size=23,color=ink,font='system-ui',weight=700)=>{
    g.font=weight+' '+size+'px '+font;g.fillStyle=color;g.fillText(value,x,y);
  };
  const line=(x,y,xx,yy,color='#9271c0',width=3)=>{
    g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
  };
  const markColor=(task,i,base=pale)=>worksheet.checks[task]?(assessed[task][i]?'#e1f4d5':'#fff0dd'):base;
  const arrow=(x,y,w)=>{
    line(x,y,x+w,y,'#21897e',2);
    line(x,y,x+5,y-3,'#21897e',2);line(x,y,x+5,y+3,'#21897e',2);
    line(x+w,y,x+w-5,y-3,'#21897e',2);line(x+w,y,x+w-5,y+3,'#21897e',2);
  };
  function section(task,y,height){
    fill(42,y,916,height,18,paper);
    text('Task '+(task+1)+'. '+worksheetTitles[task],64,y+32,23);
    text(worksheetInstructions[task],64,y+62,18,muted,'system-ui',600);
  }
  function wrapped(value,x,y,width,size=25){
    g.font='700 '+size+'px "Factory Fredoka",system-ui';
    let lineText='',lineY=y;
    for(const word of value.split(' ')){
      const next=[lineText,word].filter(Boolean).join(' ');
      if(lineText&&g.measureText(next).width>width){
        text(lineText,x,lineY,size,ink,'"Factory Fredoka",system-ui');lineY+=size+3;lineText=word;
      }else lineText=next;
    }
    text(lineText,x,lineY,size,ink,'"Factory Fredoka",system-ui');
  }
  function pill(value,x,y,width,task,i){
    fill(x,y,width,41,9,markColor(task,i));
    text(value,x+10,y+28,25,ink,'"Factory Fredoka",system-ui');
  }
  fill(0,0,1000,1460,0,'#eaf6ff');
  fill(28,27,944,109,20,'#fff0c8');
  text('My Reading Worksheet — EE & EA',50,75,35,ink,'"Factory Fredoka",system-ui');
  text('Meridian · Урок 6',51,111,20,muted);
  g.save();g.beginPath();g.rect(320,86,625,32);g.clip();
  text('Ученик: '+(worksheet.name.trim()||'________________'),330,111,22);g.restore();

  section(0,151,257);
  highlightWords.forEach((word,i)=>{
    const x=64+(i%4)*222,y=228+Math.floor(i/4)*75;
    fill(x,y,209,59,12,markColor(0,i));
    g.font='700 31px "Factory Fredoka",system-ui';
    let cursor=x+14;
    const mark=glyphOf(word);
    const charX=[];
    [...word].forEach((letter,j)=>{
      const w=g.measureText(letter).width;
      charX.push(cursor);
      if(worksheet.letters[i].includes(j))fill(cursor,y+18,w,35,3,'#d7c0ff');
      text(letter,cursor,y+45,31,ink,'"Factory Fredoka",system-ui');
      cursor+=w;
    });
    if(worksheet.checks[0]&&assessed[0][i]){
      arrow(charX[mark.index],y+12,charX[mark.index+1]-charX[mark.index]+g.measureText(word[mark.index+1]).width);
      text('✓',x+174,y+39,19,'#348658');
    }
  });

  section(1,418,265);
  for(const [h,house] of ['ee','ea'].entries()){
    const x=64+h*442;
    fill(x,497,426,110,15,'#e0f6ee');
    text(house,x+13,530,29,ink,'"Factory Fredoka",system-ui');
    const contained=sortWords.map((word,i)=>({word,i})).filter(({i})=>worksheet.houses[i]===house);
    for(const [j,{word,i}] of contained.entries()){
      const xx=x+57+(j%4)*90,yy=507+Math.floor(j/4)*48;
      pill(word,xx,yy,85,1,i);
    }
  }
  const free=worksheet.bank.filter(i=>!worksheet.houses[i]);
  text('В общем списке: '+(free.map(i=>sortWords[i]).join(' · ')||'—'),67,650,19,muted);

  section(2,695,280);
  for(const [i,v] of worksheet.rhymes.entries()){
    if(v!==null)line(365,796+i*45,635,796+v*45,worksheet.checks[2]?(assessed[2][i]?'#4b9b66':'#bc7863'):'#9271c0',3);
  }
  for(const [i,word] of rhymeLeft.entries())pill(word,65,776+i*45,300,2,i);
  for(const [i,word] of rhymeRight.entries()){
    const from=worksheet.rhymes.indexOf(i);
    fill(635,776+i*45,298,41,9,from>=0?markColor(2,from):pale);
    text(word,648,804+i*45,25,ink,'"Factory Fredoka",system-ui');
  }

  section(3,986,365);
  for(const [i,v] of worksheet.pictures.entries()){
    const j=worksheet.pictureOrder.indexOf(v);
    if(j>=0)line(494,1091+i*64,755,1091+j*64,worksheet.checks[3]?(assessed[3][i]?'#4b9b66':'#bc7863'):'#9271c0',3);
  }
  for(const [i,words] of pyramids.entries()){
    fill(65,1064+i*64,429,55,9,markColor(3,i));
    wrapped(words.join(' '),76,1092+i*64,410,23);
  }
  for(const [j,i] of worksheet.pictureOrder.entries()){
    const image=images[i],from=worksheet.pictures.indexOf(i);
    fill(755,1063+j*64,178,58,9,from>=0?markColor(3,from):pale);
    const scale=Math.min(108/image.naturalWidth,54/image.naturalHeight);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    g.drawImage(image,840-w/2,1092+j*64-h/2,w,h);
  }
  const total=assessed.flatMap((values,i)=>worksheet.checks[i]?values:[]).filter(Boolean).length;
  fill(42,1366,916,57,15,'#fff0c8');
  text(worksheet.checks.some(Boolean)?'Результат: '+total+' / '+sheetTotal:'Результат: проверка не выполнена',63,1403,25);
  text('Meridian',812,1404,25,muted,'"Factory Fredoka",system-ui');
  return canvas;
}
const worksheetExport=byId('worksheet-export');
worksheetExport.addEventListener('click',async()=>{
  worksheetExport.disabled=true;
  try{
    await document.fonts.ready;
    const images=pictures.map((_,i)=>sceneImage(i));
    await Promise.all(images.map(image=>image.decode()));
    const canvas=exportCanvas(images);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG unavailable');
    const url=URL.createObjectURL(blob),download=document.createElement('a');
    download.href=url;
    download.download='Meridian_EE_EA_Worksheet.png';
    document.body.append(download);download.click();download.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch{
    worksheetResult.textContent='Не удалось сохранить PNG. Попробуй нажать ещё раз.';
  }finally{worksheetExport.disabled=false;}
});
