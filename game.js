const motion = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function animate(node, frames, duration) {
  if (motion.matches) return Promise.resolve();
  return node.animate(frames, {duration, easing:'ease-out'}).finished;
}
async function feedback(section, value, target) {
  const badge=section.querySelector('.badge');
  badge.hidden=false;
  badge.textContent=value;
  badge.classList.toggle('negative',value==='NO');
  const sparks=[];
  if(value.startsWith('YES') && !motion.matches){
    const targets=Array.isArray(target)?target:[target];
    const scene=badge.parentElement.getBoundingClientRect();
    for(const node of targets)for(let i=0;i<7;i++){
      const bounds=node.getBoundingClientRect();
      const s=document.createElement('span');
      s.className='spark';
      s.textContent='✦';
      if(value.includes('Готово') && i%2){
        s.textContent='';
        Object.assign(s.style,{width:'7px',height:'12px',borderRadius:'3px',background:['#ff9997','#fdd367','#9dedc5','#c6a9ff'][i%4]});
      }
      s.style.left=bounds.left+bounds.width/2-scene.left+'px';
      s.style.top=bounds.top-scene.top+'px';
      badge.parentElement.append(s);
      const angle=Math.PI*i/6;
      sparks.push(animate(s,[{opacity:1},{opacity:0,transform:'translate('+Math.cos(angle)*62+'px,'+(-Math.sin(angle)*54-10)+'px) scale(.5)'}],340).finally(()=>s.remove()));
    }
  }
  await Promise.all([animate(badge,[{scale:.82},{scale:1.08,offset:.55},{scale:1}],280),wait(470),...sparks]);
  badge.hidden=true;
}
const byId=id=>document.getElementById(id);
const wordKey=text=>'word-'+text.toLowerCase().replace(/[^a-z]/g,'');
const sentenceKey=index=>'sentence-0'+(index+1);
const recordStorage='meridian-banana-game-3';
function readProgress(){
  try{return JSON.parse(localStorage.getItem(recordStorage))||{};}catch{return {};}
}
const saved=readProgress();
saved.done=Array.isArray(saved.done)?saved.done:[];
saved.effects=saved.effects!==false;
function persist(){
  try{localStorage.setItem(recordStorage,JSON.stringify(saved));}catch{}
}
const audioDemo=new Audio();
const waveEffects=new Set(['reaction-effect-climb-jump','reaction-effect-climb-slide','reaction-effect-climb-summit']);
let audioQueue=Promise.resolve(), cancelClip, soundEpoch=0, inAudioQueue=0;
function stopAudio(){
  MeridianBlend.cancel();
  soundEpoch++;
  audioDemo.pause();
  cancelClip?.(false);
  audioQueue=Promise.resolve();
  inAudioQueue=0;
}
function playDemo(file,volume=.72,optional=false,onPlaying){
  if(file.startsWith('reaction-effect') && !saved.effects)return Promise.resolve(false);
  if(optional && inAudioQueue)return Promise.resolve(false);
  const epoch=soundEpoch;
  inAudioQueue++;
  const current=audioQueue.then(()=>{
    if(epoch!==soundEpoch)return false;
    return new Promise(resolve=>{
      let settled=false;
      const finish=ok=>{
        if(settled)return;
        settled=true;
        clearTimeout(timeout);
        audioDemo.removeEventListener('ended',end);
        audioDemo.removeEventListener('error',error);
        audioDemo.removeEventListener('playing',playing);
        if(cancelClip===finish)cancelClip=null;
        resolve(ok);
      };
      const end=()=>finish(true), error=()=>finish(false);
      const timeout=setTimeout(()=>{audioDemo.pause();finish(false);},5000);
      const playing=()=>{clearTimeout(timeout);onPlaying?.();};
      cancelClip=finish;
      audioDemo.addEventListener('ended',end);
      audioDemo.addEventListener('error',error);
      audioDemo.addEventListener('playing',playing,{once:true});
      audioDemo.src='audio/'+file+(waveEffects.has(file)?'.wav':'.mp3');
      audioDemo.volume=volume;
      audioDemo.play().catch(error);
    });
  });
  audioQueue=current.finally(()=>{if(epoch===soundEpoch)inAudioQueue--;});
  return current;
}
let currentRound='home', roundEpoch=0;
const roundTitles={meet:'Meet EE & EA',hunt:'Banana Hunt',memory:'Memory Match',falling:'Falling Words',pyramids:'Reading Pyramids',worksheet:'Interactive Worksheet'};
const enterRound={}, leaveRound={};
const still=token=>token===roundEpoch;
const navButtons=[...document.querySelectorAll('.game-nav button[data-round]')];
const soundSetting=byId('effects');
soundSetting.checked=saved.effects;
soundSetting.addEventListener('change',()=>{saved.effects=soundSetting.checked;persist();});
function markDone(round){
  if(!saved.done.includes(round)){saved.done.push(round);persist();}
  drawMenu();
}
function drawMenu(){
  byId('home-grid').replaceChildren(...Object.entries(roundTitles).map(([id,title])=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='toy';
    button.textContent=title+(saved.done.includes(id)?' ✓':'');
    button.addEventListener('click',()=>showRound(id));
    return button;
  }));
}
function showRound(id){
  if(currentRound!==id){
    roundEpoch++;
    stopAudio();
    leaveRound[currentRound]?.();
    currentRound=id;
    for(const round of ['home',...Object.keys(roundTitles)])byId(round).hidden=round!==id;
    for(const button of navButtons)button.setAttribute('aria-current',String(button.dataset.round===id));
    enterRound[id]?.();
  }else if(id==='home')navButtons[0].setAttribute('aria-current','true');
  window.scrollTo(0,0);
}
for(const button of navButtons)button.addEventListener('click',()=>showRound(button.dataset.round));
drawMenu();
showRound('home');
function shuffled(values){
  const copy=[...values];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
const factory=document.querySelector('#falling');
const arena=factory.querySelector('.arena');
const stream=factory.querySelector('.stream');
const hint=factory.querySelector('.hint');
const progress=factory.querySelector('.progress');
const pipes=[...factory.querySelectorAll('.pipe')];
const start=factory.querySelector('.start-catch');
const difficulty=factory.querySelector('.difficulty');
const catchConfig={
  easy:{lanes:[50],duration:7500,distractorPercent:20},
  medium:{lanes:[27,73],duration:5500,distractorPercent:35},
  hard:{lanes:[17,50,83],duration:4500,distractorPercent:50}
};
const catchTargets={
  ee:'bee see tree green feet meet seed sheep sleep deep keep feel need week'.split(' '),
  ea:'pea sea tea leaf meat heat read beak beach peach cream dream team clean eat'.split(' ')
};
const catchFields={
  easy:['see','beach','feet','tea','tree','leaf'],
  medium:['bee','pea','seed','meat','sheep','heat','sleep','read','deep','beak','keep'],
  hard:['sea','green','week','peach','feel','cream','need','dream','meet','team','clean','eat']
};
const targetList=level=>catchFields[level].map(text=>({
  text,group:catchTargets.ee.includes(text)?'ee':'ea',audio:wordKey(text)
}));
let samples=targetList('easy');
const distractors=['moon','book','cube','hope','cook','big','frog'].map(text=>({text,audio:'word-'+text}));
const levelOrder=Object.keys(catchConfig);
const victoryFiles=['assets/victory-kids/star.jpg','assets/victory-kids/trophy.jpg'];
const victory=FallingComponents.victoryKids(arena,victoryFiles,animate,wait);
const lessonRewardHost=document.createElement('div');
lessonRewardHost.className='lesson-reward';document.body.append(lessonRewardHost);
const lessonVictory=FallingComponents.victoryKids(lessonRewardHost,victoryFiles,animate,wait);
async function celebrateLesson(){const token=roundEpoch;await lessonVictory.celebrate({effect:()=>playDemo('reaction-effectWin',.32),praise:()=>still(token)?playDemo('reaction-well-done'):Promise.resolve(),fallback:()=>Promise.resolve()});}
let queue, falling=[], config, frame=0, lastTime=0, elapsed=0, nextSpawn=0;
let state='idle', selected=null, score=0, streak=0;
function paint(item,height=stream.clientHeight){
  const inset=item.height;
  const y=-inset+(height+inset*2)*Math.min(item.time/config.duration,1);
  item.y=y;
  item.node.style.setProperty('--fall-y',y+'px');
}
function spawn(){
  if(falling.length>=config.lanes.length)return;
  const freeLanes=config.lanes.filter(x=>!falling.some(item=>item.lane===x));
  const lane=freeLanes[Math.floor(Math.random()*freeLanes.length)];
  const word=queue.take(falling);
  if(!word)return;
  const node=document.createElement('span');
  node.className='word';
  node.dataset.color=String(Math.floor(Math.random()*6));
  node.style.setProperty('--lane',lane+'%');
  node.style.setProperty('--angle','0deg');

  node.textContent=word.text;
  const item={word,node,lane,time:0,released:false};
  stream.append(node);
  item.height=node.offsetHeight;
  falling.push(item);
  paint(item);
  if(!motion.matches)node.animate([{rotate:'-3deg'},{rotate:'3deg'}],{duration:1300,iterations:Infinity,direction:'alternate'});
  void playDemo('reaction-effect-swoosh',.12,true);
}
function tick(time){
  if(state!=='falling'||currentRound!=='falling')return;
  const step=lastTime?Math.min(time-lastTime,100):0;
  lastTime=time;
  elapsed+=step;
  const height=stream.clientHeight;
  for(const item of falling)item.height=item.node.offsetHeight;
  for(const item of falling){
    item.time+=step;
    paint(item,height);
    if(item.time>=config.duration){
      item.node.remove();
      queue.miss(item.word);
      void playDemo('reaction-effect-swoosh',.10,true);
    }
  }
  falling=falling.filter(item=>item.time<config.duration);
  if(elapsed>=nextSpawn && falling.length<config.lanes.length){
    spawn();
    nextSpawn=elapsed+Math.min(1250,config.duration/4);
  }
  refreshActive();
  frame=requestAnimationFrame(tick);
}
const fallingInstruction='Распредели падающие слова по трубам ee и ea. Остальные слова пропускай!';
let activeWord=null;
function refreshActive(){
  const height=stream.clientHeight;
  let next=null;
  for(const item of falling){
    if(item.released||item.y<0||item.y-item.height/2>=height)continue;
    if(!next||item.y>next.y)next=item;
  }
  if(activeWord!==next){
    activeWord?.node.classList.remove('active-word');
    activeWord=next;
    activeWord?.node.classList.add('active-word');
  }
  setPipes(Boolean(next));
}
function resume(message=fallingInstruction){
  state='falling';
  selected=null;
  lastTime=0;
  arena.classList.remove('demo-active');
  for(const item of falling){
    for(const animation of item.node.getAnimations())if(!motion.matches)animation.play();
  }
  hint.textContent=message;
  refreshActive();
  frame=requestAnimationFrame(tick);
}
function setPipes(enabled){
  for(const pipe of pipes)pipe.disabled=!enabled;
}
async function sortWord(pipe){
  if(state!=='falling'||!activeWord)return;
  const token=roundEpoch;
  selected=activeWord;
  state='resolving';
  start.disabled=true;
  difficulty.disabled=true;
  setPipes(false);
  cancelAnimationFrame(frame);
  arena.classList.add('demo-active');
  for(const item of falling){
    for(const animation of item.node.getAnimations())animation.pause();
  }
  hint.textContent='Послушай слово.';
  await playDemo(selected.word.audio,.85);
  if(!still(token))return;
  if(pipe.dataset.grapheme!==selected.word.group){
    streak=0;
    await Promise.all([
      feedback(factory,'NO'),
      animate(pipe,[{rotate:'0deg'},{rotate:'-4deg'},{rotate:'3deg'},{rotate:'0deg'}],300),
      playDemo('reaction-no')
    ]);
    if(!still(token))return;
    if(!selected.word.group)selected.released=true;
    const message=selected.released?fallingInstruction:'Попробуй другую трубу.';
    start.disabled=false;
    difficulty.disabled=false;
    resume(message);
    return;
  }
  const combo=(streak+1)===3;
  await Promise.all([feedback(factory,combo?'YES · COMBO':'YES',pipe),playDemo('reaction-yes')]);
  if(!still(token))return;
  const item=selected, a=item.node.getBoundingClientRect(), b=pipe.getBoundingClientRect(), bounds=arena.getBoundingClientRect();
  const clone=item.node.cloneNode(true);
  clone.classList.remove('active-word');
  clone.classList.add('flight');
  clone.setAttribute('aria-hidden','true');
  Object.assign(clone.style,{left:a.left+a.width/2-bounds.left+'px',top:a.top+a.height/2-bounds.top+'px',width:a.width+'px',transform:'translate(-50%,-50%)'});
  arena.append(clone);
  item.node.remove();
  falling=falling.filter(word=>word!==item);
  const x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height*.03-a.top-a.height/2;
  await Promise.all([
    animate(clone,[{translate:'0 0',scale:1},{translate:x*.36+'px '+(y*.27-14)+'px',scale:.91,offset:.45},{translate:x+'px '+y+'px',opacity:0,scale:.16}],340),
    playDemo('reaction-effect-swoosh',.24)
  ]);
  clone.remove();
  if(!still(token))return;
  progress.textContent=++score+' / '+samples.length;
  streak=combo?0:streak+1;
  await Promise.all([
    animate(pipe,[{scale:1},{scale:'1.1 .84',offset:.28},{translate:'0 -13px',scale:'.96 1.09',offset:.60},{translate:'0 0',scale:1}],320),
    combo && score<samples.length?playDemo('reaction-wow'):Promise.resolve()
  ]);
  if(!still(token))return;
  if(score===samples.length){
    state='finished';
    hint.textContent='Все слова на месте! Отличная работа!';
    await victory.celebrate({
      effect:()=>playDemo('reaction-effectWin',.33),
      praise:()=>still(token)?playDemo('reaction-well-done'):Promise.resolve(),
      fallback:()=>feedback(factory,'YES · Готово!',pipe)
    });
    if(!still(token))return;
    const next=levelOrder[levelOrder.indexOf(difficulty.value)+1];
    if(next){
      difficulty.value=next;
      resetCatch();
      return;
    }
    markDone('falling');
  }else resume();
  start.disabled=false;
  difficulty.disabled=false;
}
function resetCatch(){
  cancelAnimationFrame(frame);
  config=catchConfig[difficulty.value];
  samples=targetList(difficulty.value);
  queue=FallingComponents.wordStream(samples,distractors,config.distractorPercent);
  start.disabled=false;
  difficulty.disabled=false;
  falling=[];
  score=streak=elapsed=nextSpawn=0;
  stream.replaceChildren();
  stream.classList.add('active');
  progress.textContent='0 / '+samples.length;
  start.textContent='Начать заново';
  setPipes(false);
  resume();
}
start.addEventListener('click',resetCatch);
difficulty.addEventListener('change',()=>{if(state!=='idle')resetCatch();});
for(const pipe of pipes)pipe.addEventListener('click',()=>sortWord(pipe));
document.addEventListener('visibilitychange',()=>{lastTime=0;});
leaveRound.falling=()=>{cancelAnimationFrame(frame);state='idle';selected=null;activeWord=null;falling=[];stream.replaceChildren();setPipes(false);start.disabled=false;difficulty.disabled=false;hint.textContent=fallingInstruction;};

const memorySection=byId('memory');
const memoryLevel=memorySection.querySelector('.memory-level');
const memoryStart=memorySection.querySelector('.memory-start');
const memoryDeck=memorySection.querySelector('.deck');
const memorySets=[
  [['bee','see','pea','sea'],['week','beak'],['deep','keep']],
  [['bee','tree','pea','sea'],['feet','meet','meat','heat'],['green','clean'],['cream','dream']],
  [['bee','see','pea','sea'],['feet','meet','meat','eat'],['week','beak'],['deep','keep'],['green','clean'],['beach','peach']]
];
let memoryCards=[], memoryOpen=[], memoryBusy=false, memoryScore=0, memoryStreak=0, memoryRun=0;
function resetMemory(){
  memoryRun++;
  memoryBusy=false;memoryCards=[];memoryOpen=[];memoryScore=memoryStreak=0;
  memoryDeck.replaceChildren();
  memorySection.querySelector('.progress').textContent='0 / '+[4,6,8][+memoryLevel.value];
  memoryStart.disabled=false;memoryLevel.disabled=false;
}
function startMemory(){
  resetMemory();
  const groups=memorySets[+memoryLevel.value];
  memoryCards=shuffled(groups.flatMap((words,rhyme)=>words.map(text=>({text,rhyme,matched:false}))));
  memoryDeck.dataset.count=String(memoryCards.length);
  for(const [index,card] of memoryCards.entries()){
    const b=document.createElement('button');b.type='button';b.className='card back';
    b.setAttribute('aria-label','Закрытая карточка '+(index+1));
    b.addEventListener('click',()=>openMemory(card));
    card.button=b;card.index=index;memoryDeck.append(b);
  }
  memoryStart.textContent='Начать заново';
}
async function flipMemory(card,open){
  await animate(card.button,[{transform:'rotateY(0)'},{transform:'rotateY(90deg)'}],120);
  card.button.classList.toggle('back',!open);
  card.button.classList.toggle('face',open);
  card.button.textContent=open?card.text:'';
  card.button.setAttribute('aria-label',open?card.text:'Закрытая карточка '+(card.index+1));
  await animate(card.button,[{transform:'rotateY(-90deg)'},{transform:'rotateY(0)'}],120);
}
async function openMemory(card){
  if(memoryBusy||card.matched||memoryOpen.includes(card))return;
  const token=roundEpoch, run=memoryRun;
  const live=()=>still(token)&&run===memoryRun;
  memoryBusy=true;memoryStart.disabled=true;memoryLevel.disabled=true;
  memoryOpen.push(card);
  await flipMemory(card,true);
  if(!live())return;
  await playDemo(wordKey(card.text),.85);
  if(!live())return;
  if(memoryOpen.length===2){
    const pair=[...memoryOpen];
    if(pair[0].rhyme===pair[1].rhyme){
      memoryScore++;memoryStreak++;
      const combo=memoryStreak%3===0;
      memorySection.querySelector('.progress').textContent=memoryScore+' / '+memoryCards.length/2;
      await Promise.all([
        feedback(memorySection,combo?'YES · COMBO':'YES',pair.map(x=>x.button)),
        playDemo('reaction-yes').then(()=>combo&&live()?playDemo('reaction-wow'):undefined),
        ...pair.map(x=>animate(x.button,[{translate:'0 0'},{translate:'0 -13px',offset:.42},{translate:'0 -8px',opacity:0}],320))
      ]);
      if(!live())return;
      for(const x of pair){x.matched=true;x.button.classList.add('matched');x.button.disabled=true;}
    }else{
      memoryStreak=0;
      await wait(850);
      if(!live())return;
      await Promise.all([feedback(memorySection,'NO'),playDemo('reaction-no')]);
      if(!live())return;
      await Promise.all(pair.map(x=>flipMemory(x,false)));
    }
    memoryOpen=[];
  }
  if(!live())return;
  if(memoryCards.every(x=>x.matched)){
    if(+memoryLevel.value===memorySets.length-1)markDone('memory');
    await celebrateLesson();
    if(!live())return;
    if(+memoryLevel.value<memorySets.length-1){
      memoryLevel.value=String(+memoryLevel.value+1);
      startMemory();
      return;
    }
  }
  memoryBusy=false;memoryStart.disabled=false;memoryLevel.disabled=false;
}
memoryStart.addEventListener('click',startMemory);
memoryLevel.addEventListener('change',startMemory);
leaveRound.memory=resetMemory;
enterRound.memory=resetMemory;

const huntBoards=[
  ['bee','green','feet','deep','seed','week'],
  ['pea','leaf','tea','dream','beach','clean'],
  ['cook','cube','hope','moon','frog','book']
];
// Each board is checked for isolated-word homophones before it is used.
const huntPronunciation={bee:'biː',see:'siː',sea:'siː',meet:'miːt',meat:'miːt',pea:'piː'};
for(const words of huntBoards){
  if(new Set(words.map(word=>huntPronunciation[word]||word)).size!==words.length)throw Error('Homophones in Banana Hunt');
}
const huntStart=byId('hunt-start'),huntRepeat=byId('hunt-repeat'),huntBoard=byId('hunt-board');
const huntVictory=MonkeyVictory.create();
const huntClimb=MonkeyClimb.create({
  panel:byId('hunt-palm'),monkey:byId('monkey'),rungs:byId('hunt-rungs'),steps:byId('hunt-progress'),sparks:byId('hunt-sparks'),
  pose:value=>bananaArt.pose(value),
  effect:name=>playDemo(name==='land'?'reaction-effect-pop':'reaction-effect-climb-'+name,.23),
  reducedMotion:motion
});
let huntLevel=0,huntRemaining=[],huntTarget='',huntHeight=0,huntStreak=0,huntBusy=false;
function huntStatus(text){byId('hunt-hint').textContent=text;}
function lockHunt(busy){
  huntBusy=busy;huntRepeat.disabled=busy||!huntTarget;huntStart.disabled=busy;
  for(const b of huntBoard.children)b.disabled=busy||b.classList.contains("caught");
}
async function promptHunt(){
  if(!huntTarget||huntBusy)return;
  const token=roundEpoch;
  lockHunt(true);
  await playDemo(wordKey(huntTarget),.86);
  if(still(token))lockHunt(false);
}
function startHunt(){
  const words=huntBoards[huntLevel];
  huntRemaining=shuffled(words);huntTarget=huntRemaining.shift();huntHeight=huntStreak=0;
  huntClimb.reset({height:0,goal:words.length});
  huntBoard.replaceChildren(...shuffled(words).map(text=>{
    const button=document.createElement('button');button.type='button';button.className='toy word-font';button.textContent=text;
    button.addEventListener('click',()=>chooseHunt(text));return button;
  }));
  huntStart.textContent='Начать заново';
  huntStatus('Поле '+(huntLevel+1)+' из '+huntBoards.length+'. Послушай и найди слово.');
  lockHunt(false);void promptHunt();
}
async function chooseHunt(text){
  if(huntBusy||!huntTarget)return;
  const token=roundEpoch, correct=text===huntTarget;
  const tile=[...huntBoard.children].find(node=>node.textContent===text);
  if(!tile||tile.classList.contains('caught'))return;
  lockHunt(true);
  await markedSound(wordKey(text),[tile]);
  if(!still(token))return;
  if(!correct){
    huntStreak=0;
    huntHeight=Math.max(0,huntHeight-1);
    await Promise.all([feedback(byId('hunt'),'NO'),playDemo('reaction-no'),huntClimb.move(huntHeight,'no',false)]);
    if(!still(token))return;
    lockHunt(false);return promptHunt();
  }
  tile.classList.add('caught');
  const summit=!huntRemaining.length;
  const combo=++huntStreak%3===0;
  huntHeight++;
  await Promise.all([
    feedback(byId('hunt'),combo?'YES · COMBO':'YES',byId('monkey')),
    playDemo('reaction-yes'),
    huntClimb.move(summit?huntBoards[huntLevel].length:huntHeight,summit?'win':combo?'combo':'yes',summit)
  ]);
  if(!still(token))return;
  if(summit){
    const last=huntLevel===huntBoards.length-1;
    await huntVictory.show({last,audio:async()=>{await playDemo('reaction-effectWin',.35);if(still(token))await playDemo(last?'reaction-fantastic-take-1':'reaction-well-done');}});
    if(!still(token))return;
    if(!last){huntLevel++;startHunt();return;}
    markDone('hunt');huntTarget='';huntStatus('Все бананы собраны!');lockHunt(false);
    for(const b of huntBoard.children)b.disabled=true;
    huntStart.textContent='Играть снова';
    return;
  }
  huntTarget=huntRemaining.shift();lockHunt(false);void promptHunt();
}
huntStart.addEventListener('click',()=>{huntLevel=0;startHunt();});
huntRepeat.addEventListener('click',promptHunt);
leaveRound.hunt=()=>{
  huntVictory.close();huntTarget='';huntRemaining=[];huntBoard.replaceChildren();huntClimb.reset();
  huntStart.textContent='Начать';huntStatus('Послушай слово и найди его. Макака поднимется за бананами.');lockHunt(false);
};

let huntArtReady=false;
enterRound.hunt=()=>{if(!huntArtReady){bananaArt.init();huntArtReady=true;}};
