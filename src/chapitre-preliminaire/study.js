'use strict';
const CPNormalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/œ/g,'oe').replace(/['’]/g,' ').replace(/[.,;:!?…“”"()]/g,' ').replace(/\s+/g,' ').trim();
function cpDistance(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){let n=[i+1];for(let j=0;j<b.length;j++)n.push(Math.min(n[j]+1,p[j+1]+1,p[j]+(a[i]===b[j]?0:1)));p=n;}return p[b.length];}
function cpCorrect(value,answers,mode){const a=CPNormalize(value);if(!a)return false;return answers.some(input=>{const b=CPNormalize(input);if(a===b)return true;if(mode!=='word')return false;const a1=a.split(' '),b1=b.split(' ');if(a1.length!==b1.length)return false;let changed=0;return a1.every((w,i)=>w===b1[i]||(!/^(un|une|des|de|d|le|la|les|l|au|aux|en|a|suis|es|est|etes|sont|sommes|pas|ne|n|et|ou|je|tu|il|elle|nous|vous|ils|elles|m|t|s|ai|as|ont)$/u.test(w)&&!/^(un|une|des|de|d|le|la|les|l|au|aux|en|a|suis|es|est|etes|sont|sommes|pas|ne|n|et|ou|je|tu|il|elle|nous|vous|ils|elles|m|t|s|ai|as|ont)$/u.test(b1[i])&&((!w.endsWith('s')&&!b1[i].endsWith('s'))||w.endsWith('s')===b1[i].endsWith('s'))&&((!w.endsWith('e')&&!b1[i].endsWith('e'))||w.endsWith('e')===b1[i].endsWith('e'))&&w.length>=5&&b1[i].length>=5&&![w+'e',w+'s',w+'x'].includes(b1[i])&&![b1[i]+'e',b1[i]+'s',b1[i]+'x'].includes(w)&&cpDistance(w,b1[i])===1&&++changed===1));});}
if(typeof module!=='undefined')module.exports={CPNormalize,cpCorrect};
if(typeof document!=='undefined')boot().catch(()=>{document.getElementById('overview').textContent='本章内容暂时没加载出来，请刷新重试。';});
async function boot(){
const $=id=>document.getElementById(id);
const r=await fetch('content.json');if(!r.ok)throw Error('content');
const data=await r.json(),base='fren101-cp-2026-v1:';
const el=(tag,txt,cl)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cl)e.className=cl;return e;};
function append(target,...children){target.append(...children);return target;}
function btn(txt,fn,cls){let b=el('button',txt,cls);b.type='button';b.addEventListener('click',fn);return b;}
const load=k=>{try{return JSON.parse(localStorage.getItem(base+k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(base+k,JSON.stringify(v))}catch{}};
const shuffle=x=>{const a=[...x];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const requestedWeek=new URLSearchParams(location.search).get('week');
let byWeek=/^[1-4]$/.test(requestedWeek||'')?Number(requestedWeek):(Number(load('week'))||1),active=null;
if(!data.weeks.some(w=>w.n===byWeek))byWeek=1;
function say(txt,rate=0.9){
const status=$('audioFeedback');
if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){status.textContent='此浏览器不支持朗读。请打开原文。';return}
const s=window.speechSynthesis;const voice=s.getVoices().find(v=>/^fr[-_]/i.test(v.lang));if(!voice&&s.getVoices().length){status.textContent='没有可用的法语语音。原文仍可查看。';return}
s.cancel();const u=new SpeechSynthesisUtterance(txt.replace(/…$/u,''));u.lang=voice?.lang||'fr-FR';if(voice)u.voice=voice;u.rate=rate;
u.onstart=()=>status.textContent='正在朗读…';u.onend=()=>status.textContent='朗读结束。';u.onerror=()=>status.textContent='未能播放。请检查浏览器是否有法语语音，或查看原文。';
status.textContent='等待浏览器开始朗读…';s.speak(u);}
function words(){
const needle=CPNormalize($('wordFilter').value),cover=$('cover').value,all=$('wordAll').getAttribute('aria-pressed')==='true';
const rows=data.vocab.filter(([w,f,e])=>(all||w===byWeek)&&(!needle||CPNormalize(f+' '+e).includes(needle)));
$('words').replaceChildren(...rows.map(([,f,e])=>{let h=el('strong',cover==='hide-fr'?'[显示法语]':f),m=el('p',cover==='hide-en'?'[显示英语]':e,'cp-muted');h.lang='fr';const card=append(el('article',undefined,'cp-card'),h,m);const controls=el('div',undefined,'cp-actions');
if(cover!=='both')controls.append(btn('显示答案',()=>{h.textContent=f;m.textContent=e;}));
controls.append(btn('发音',()=>say(f)),btn('慢速',()=>say(f,0.68)));return append(card,controls);}));
if(!rows.length)$('words').textContent='没有匹配的词汇。';}
function renderListen(w){
$('listens').replaceChildren(...w.listen.map(([script,prompt,a,b,c],i)=>{
const card=el('article',undefined,'cp-card'),status=el('p','','cp-muted');status.setAttribute('role','status'); const audio=el('audio');audio.preload='none';audio.controls=true;audio.style.maxWidth='100%';audio.setAttribute('aria-label','法语听力音频'); const play=rate=>{document.querySelectorAll('#listens audio').forEach(x=>{if(x!==audio)x.pause()}); const file='audio/w'+w.n+'-'+(i+1)+'-'+rate+'.wav'; if(!audio.src.endsWith('/'+file))audio.src=file;audio.play().catch(()=>{status.textContent='音频未能播放，仍可查看原文。';});};audio.src='audio/w'+w.n+'-'+(i+1)+'-normal.wav';
const d=append(el('details'),el('summary','查看原文'),el('p',script));d.lastChild.lang='fr';
const choices=append(el('div',undefined,'cp-actions'),...shuffle([a,b,c]).map(x=>btn(x,()=>{status.textContent=x===a?'正确。':'再听一次，注意关键词。';})));
return append(card,el('h3','Écoute '+(i+1)),append(el('div',undefined,'cp-actions'),btn('正常播放',()=>play('normal')),btn('慢速播放',()=>play('slow'))),audio,el('p',prompt),choices,status,d);
}));}
function refreshTopics(){const mode=$('mode').value,$t=$('topic');const keep=$t.value;
const names=['全部',...new Set(data.questions.filter(x=>x[0]===byWeek&&x[1]!=='Vocabulary').map(x=>x[1]))];
$t.replaceChildren(...names.map(n=>el('option',n)));if(names.includes(keep))$t.value=keep;
$t.disabled=['mock','en-fr','fr-en'].includes(mode);$('size').disabled=mode==='mock';}
function progress(){const last=load('summary-'+byWeek);$('progress').textContent=last?'本周上次自动批改：'+last[0]+' / '+last[1]+'；可恢复上一轮。':'请选择题型，然后生成练习。';}
function renderWeek(w){
byWeek=w.n;save('week',byWeek);$('weeks').replaceChildren(...data.weeks.map(n=>{const b=btn('Week '+n.n,()=>{if(active&&!active.graded&&hasAnswers()&&!window.confirm('切换会离开当前作答。进度已保存，继续？'))return;const u=new URL(location.href);u.searchParams.set('week',String(n.n));history.replaceState(history.state,'',u);renderWeek(n);});b.setAttribute('aria-pressed',String(n.n===byWeek));return b;}));
$('overview').replaceChildren(el('h2','Week '+w.n+' · '+w.title),el('p',w.subtitle,'cp-muted'));
const grammarByWeek={
 1:[['prononciation','alphabet','字母名称与拼读'],['saluer-presenter','register','问候与称呼'],['saluer-presenter','names','姓名与来源'],['saluer-presenter','farewell','告别与对话']],
 2:[['etre-pronoms','subject','主语代词：je、tu、vous、on'],['etre-pronoms','etre','Être：je suis、tu es、il est'],['etre-pronoms','stressed','重读代词：moi、toi、lui'],['etre-pronoms','state','状态：fatigué / fatiguée'],['consignes-classe','requests','礼貌请求和课堂短语'],['consignes-classe','commands','课堂指令'],['articles-inventaire','identify','存在与辨认：il y a vs. c’est']],
 3:[['prononciation','vowels','元音、重音和拼写'],['prononciation','rhythm','鼻音、连读和节奏'],['articles-inventaire','articles','定冠词与不定冠词'],['articles-inventaire','negative','否定里的 de / d’ 与例外'],['articles-inventaire','connect','mais、aussi、non plus'],['francophonie-pays','countries','城市、国家与介词'],['francophonie-pays','jobs','职业表达'],['francophonie-pays','francophonie','法语世界与人物理解']],
 4:[['articles-inventaire','identify','存在句与辨认'],['articles-inventaire','articles','冠词选择'],['articles-inventaire','negative','否定与 être 例外']]
};
$('points').replaceChildren(...grammarByWeek[w.n].map(([topic,anchor,label])=>{const a=el('a',label+' →');a.href='../lessons/ch0-topic-'+topic+'/index.html#unit-'+anchor;return append(el('article',undefined,'cp-card'),append(el('h3'),a),el('p','完整规则、例句和随堂题','cp-muted'));}));
$('wordFilter').value='';words();renderListen(w);refreshTopics();progress();$('quizFeedback').textContent='';active=load('round-'+byWeek);
if(active){$('mode').value=active.mode==='review-mock'?'mock':active.mode;refreshTopics();renderQuiz();}else $('quiz').hidden=true;}
function getItems(mode,topic){
if(mode==='fr-en'||mode==='en-fr'){
 return data.vocab.flatMap(([w,f,e],i)=>{if(w!==byWeek)return [];let fr=f.replace(/…$/u,''),eng=e.split(';').map(x=>x.trim().replace(/\s*\([^)]*\)\??$/u,m=>m.endsWith('?')?'?':'').trim()).filter(Boolean);return [{id:'v'+mode+i,p:mode==='en-fr'?e:f,a:mode==='en-fr'?[fr]:eng,o:[],why:f+' = '+e,check:mode==='en-fr'?'word':'exact'}]});}
return data.questions.flatMap(([w,tag,p,a,o,why],i)=>{
 if((mode!=='mock'&&w!==byWeek)||(mode!=='mock'&&topic!=='全部'&&tag!==topic)||(mode==='grammar'&&tag==='Vocabulary'))return [];
 return [{id:'q'+i,p,a,o:mode==='fill'?[]:o,why,check:tag==='Vocabulary'?'word':'exact'}];});}
function hasAnswers(){return Boolean(active?.answers?.some(a=>String(a||'').trim())||active?.writing?.some(v=>String(v||'').trim()));}
function choose(items,qty,old){const fresh=shuffle(items.filter(i=>!old.includes(i.id)));const previous=shuffle(items.filter(i=>old.includes(i.id)));return fresh.concat(previous).slice(0,qty);}
function exercise(retry=false){
 if(active&&!active.graded&&hasAnswers()&&!window.confirm('开始新一轮会替换未提交的这轮练习。继续？'))return;
 const mode=$('mode').value,topic=$('topic').value,qty=$('size').value==='all'?Infinity:Number($('size').value);
 const old=active?.items?.map(i=>i.id)||[];
 let items=[];
 if(retry){items=load('misses-'+byWeek)||[];if(!items.length){$('progress').textContent='目前没有可重做的错题。';return;}}
 else if(mode==='mock'){
  const bank=getItems(mode,topic),mc=choose(bank.filter(i=>i.o.length),3,old);
  const used=new Set(mc.map(i=>i.id));
  items=shuffle([...mc,...choose(bank.filter(i=>!used.has(i.id)),7,old).map(i=>({...i,o:[]}))]);
 }else{
  const bank=getItems(mode,topic);
  const n=Math.min(qty,bank.length);
  if(mode==='mixed'||mode==='grammar'){
   const mc=choose(bank.filter(i=>i.o.length),Math.floor(n*.3),old);
   const used=new Set(mc.map(i=>i.id));
   items=shuffle([...mc,...choose(bank.filter(i=>!used.has(i.id)),n-mc.length,old).map(i=>({...i,o:[]}))]);
  }else items=choose(bank,n,old);
 }
 if(!items.length){$('progress').textContent='这个筛选没有可用题目。';return;}
 active={mode:retry?(load('missmode-'+byWeek)==='mock'?'review-mock':(load('missmode-'+byWeek)||'mixed')):mode,items:items.map(i=>({...i,o:shuffle(i.o)})),answers:[],writing:[],graded:false};
 save('round-'+byWeek,active);renderQuiz();$('progress').textContent='本轮 '+items.length+' 道自动批改题，答题进度会自动保存。';}
function renderQuiz(){
 const form=$('quiz');form.hidden=false;$('grade').disabled=active.graded;const body=$('quizBody');body.replaceChildren();
 if(active.mode==='mock'){
 const reading=el('div',undefined,'cp-card');append(reading,el('h3','Lecture · Reading'),el('p','Bonjour ! Je m’appelle Iris. Je suis de Nantes. Dans ma salle de classe, il y a un écran et des tables. Il n’y a pas d’affiche.'));
 const prompts=['Read and answer in English: Where is Iris from? What is missing in her classroom?','Write 3–5 French sentences introducing yourself and describing what is and is not in your classroom.'];
 for(const [i,x] of prompts.entries()){const l=el('label',x),ta=el('textarea');ta.value=active.writing?.[i]||'';ta.disabled=active.graded;ta.addEventListener('input',()=>{active.writing[i]=ta.value;save('round-'+byWeek,active);});l.append(ta);reading.append(l);}
 if(active.graded){const d=append(el('details'),el('summary','阅读参考答案和写作自评'),el('p','Iris is from Nantes. There is no poster. Check: a greeting, a name, a city, a positive il y a sentence, and a negative with de or d’.'));reading.append(d);}
 body.append(reading);}
 for(const [i,x] of active.items.entries()){
  const field=append(el('fieldset'),el('legend',(i+1)+'. '+x.p));
  if(x.o.length){for(const opt of x.o){const a=el('input');a.type='radio';a.name='q'+i;a.value=opt;a.checked=active.answers[i]===opt;a.disabled=active.graded;
  a.addEventListener('change',()=>setAnswer(i,opt));field.append(append(el('label'),a,document.createTextNode(' '+opt)));}}
  else{const a=el('input');a.autocomplete='off';a.setAttribute('aria-label','第 '+(i+1)+' 题答案');a.value=active.answers[i]||'';a.disabled=active.graded;a.addEventListener('input',()=>setAnswer(i,a.value));field.append(a);}
  if(active.graded){const ok=cpCorrect(active.answers[i]||'',x.a,x.check);
   field.append(el('p',(ok?'正确。':'参考答案：'+x.a.join(' / ')+'。')+' '+x.why,'cp-answer'+(ok?'':' wrong')));}
  body.append(field);}
 if(active.graded){const score=active.items.filter((x,i)=>cpCorrect(active.answers[i]||'',x.a,x.check)).length;$('quizFeedback').textContent='自动批改 '+score+' / '+active.items.length+'。'+(active.mode==='mock'?'阅读和写作另行自评。':'');}
 else $('quizFeedback').textContent='';
}
function setAnswer(i,value){active.answers[i]=value;save('round-'+byWeek,active);}
$('quiz').addEventListener('submit',e=>{e.preventDefault();if(!active||active.graded)return;active.graded=true;const wrong=active.items.filter((x,i)=>!cpCorrect(active.answers[i]||'',x.a,x.check));
 save('misses-'+byWeek,wrong);save('missmode-'+byWeek,active.mode);save('summary-'+byWeek,[active.items.length-wrong.length,active.items.length]);save('round-'+byWeek,active);renderQuiz();progress();$('quizFeedback').focus();});
$('wordFilter').addEventListener('input',words);$('cover').addEventListener('change',words);$('wordAll').addEventListener('click',()=>{const b=$('wordAll');b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));words();});
$('mode').addEventListener('change',refreshTopics);$('start').addEventListener('click',()=>exercise());$('mistakes').addEventListener('click',()=>exercise(true));
renderWeek(data.weeks.find(w=>w.n===byWeek));
}
