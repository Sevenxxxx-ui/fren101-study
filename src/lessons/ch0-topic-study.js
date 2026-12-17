/* Chapitre préliminaire: each slide deck is a standalone shared-engine lesson. */
(()=>{'use strict';
const G=globalThis.FrenGrade, FP=globalThis.FrenPractice, app=document.getElementById('app'), nav=document.getElementById('nav'), slug=document.body.dataset.studyId;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes={home:'学习首页',grammar:'语法与句型讲解',vocabulary:'完整词汇背诵表',trainer:'双向词汇训练',exam:'随机综合填空',specialist:'语法与句型专项',mock:'仿真综合试卷'};
const codes={A:'行政 / 过渡',C:'文化 / 背景',P:'课堂应用',T:'语言知识'};
const blurb={grammar:'English rules, complete tables, worked examples, common mistakes, and guided practice.',vocabulary:'French–English, topic search and two-way hiding.',trainer:'English → French / French → English. This lesson only.',exam:'Vocabulary and grammar, with the same study and grading controls as Chapitre 2.',specialist:'By skill, with selectable question counts, mistake review and export.',mock:'Reading, language in context and production · 27 points.'};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const good=r=>['exact','near','close'].includes(r);
let D, units;
const reasonFor=q=>{
 const topics=[
  [/^(articles|determiners|inventory|identification)$/i,'冠词、性数与辨认','articles'],
  [/^(negation)$/i,'否定与冠词','negative'],
  [/^(connectors)$/i,'连接词','connect'],
  [/^(Être)$/i,'动词变位','etre'],
  [/^(pronouns)$/i,'代词','subject'],
  [/possessive/i,'所有格与性数','possessives'],
  [/open and closed|questions|oui, non|register/i,'问句与语体','questions'],
  [/regular -er|avoir/i,'动词变位',/avoir/i.test(q.topic)?'avoir':'erverbs'],
  [/personality|states/i,'性数配合','adjectives'],
  [/classroom/i,'课堂用语','commands'],
  [/places/i,'地点介词','countries'],
 ];
 if(q.route)return {label:q.reason||'语法选择',href:q.route};
 const m=topics.find(([r])=>r.test(q.topic||''));
 const routes={articles:'ch0-topic-articles-inventaire',negative:'ch0-topic-articles-inventaire',connect:'ch0-topic-articles-inventaire',etre:'ch0-topic-etre-pronoms',subject:'ch0-topic-etre-pronoms',possessives:'ch1-family-avoir',questions:'ch1-questions-profiles',avoir:'ch1-family-avoir',erverbs:'ch1-describe-routines',adjectives:'ch1-describe-routines',commands:'ch0-topic-consignes-classe',countries:'ch0-topic-francophonie-pays'};
 return m?{label:m[1],href:'../'+routes[m[2]]+'/index.html#unit-'+m[2]}:null;
};
function lex(w,input,fr){const n=G.norm(input);if(fr&&/^(un|une|des|le|la|les|l) /.test(G.norm(w.fr))){const head=G.norm(w.fr).split(' ')[0];if(n.split(' ')[0]!==head)return n?'wrong':'blank';}
if(fr&&['ou','où'].includes(w.fr))return input.trim().toLowerCase()===w.fr?'exact':n?'wrong':'blank';
return G.lexical(w,input,fr,D.words);}
function mark(q,text){if(q.type==='vocab')return lex(q.raw||q,text,true);
 const accentFocus=typeof q.prompt==='string'&&(/asks? for a place:|speaker wants a place:|location question word|\bverb only: Elle ___ douze ans/i.test(q.prompt)||((q.answers||[]).some(a=>a==='où'||a==='ç')&&(q.answers||[]).length===1));
 if(accentFocus){const f=x=>String(x??'').trim().normalize('NFC').toLowerCase();return !f(text)?'blank':q.answers.some(a=>f(a)===f(text))?'exact':'wrong';}
 return G.assess(text,q.answers,'grammar-exact','fr');
}
function practiceConfig(mode){
 const vocabQuestions=D.words.map(w=>({id:'x'+w.id,raw:w,topic:w.topic,type:'vocab',prompt:'English → Français: '+w.en,answer:w.fr,explanation:w.en}));
 const wrap=q=>({...q,raw:q,family:q.family||q.id}); const words=D.words.map(w=>({...w,raw:w}));
 return {root:app,slug,mode,title:modes[mode]+(mode==='specialist'?' · 核心考点':''),words,questions:mode==='specialist'?D.grammar.filter(q=>!q.optional).map(wrap):[...D.grammar.filter(q=>!q.optional).map(wrap),...vocabQuestions],
 distinguishFamilies:true, feedback:(q,a,pass)=>{if(pass)return null;const f=reasonFor(q.raw||q);return f?{...f,next:q.raw?.next||null}:null;},
 prompt:(q,fr)=>mode==='trainer'?(fr?'English → Français: '+q.raw.en:'Français → English: '+q.raw.fr):q.prompt,
 answer:(q,fr)=>mode==='trainer'?(fr?q.raw.fr:q.raw.en):q.answer,
 grade:(q,a,fr)=>mode==='trainer'?lex(q.raw,a,fr):mark(q,a)};
}
function inlineCause(q,text){
 if(q.diagnosis!=='etre-adjective')return '';
 const got=G.norm(text).split(' '),want=G.norm(q.answer).split(' ');
 if(!G.norm(text))return 'Write the full sentence first.';
 if(got[0]!==want[0])return 'Subject: start with the subject named in the instruction.';
 if(got.length!==want.length)return 'Sentence incomplete or extra words: write just subject + être + describing word.';
 const verb=got[1]!==want[1],adj=got[2]!==want[2];
 if(verb&&adj)return 'Two changes are needed: match être to the subject, and the adjective to the people described.';
 if(verb)return 'Verb only: the adjective is right. Pick the form of être that goes with the new subject.';
 if(adj)return 'Adjective only: the verb is right. Check the adjective ending for the people described.';
 return '';
}
function mini(question,container){
 const k='fren101-'+slug+'-guide-'+question.id;const saved=load(k);const form=document.createElement('form');form.className='topic-practice';
 form.className='lesson-question';
 form.innerHTML='<label for="mini-'+esc(question.id)+'">'+esc(question.prompt)+'</label><div class="lesson-inputs"><input id="mini-'+esc(question.id)+'" autocomplete="off" value="'+esc(saved?.answer||'')+'"><button type="submit" class="primary">Check</button></div><p class="feedback" role="status"></p>';container.append(form);
 const inp=form.querySelector('input'),f=form.querySelector('.feedback');
 function show(){const clean=s=>s.trim().toLowerCase().normalize('NFC').replace(/\s+/g,' '), result=question.strict?(clean(inp.value)===clean(question.answer)?'exact':'wrong'):mark(question,inp.value);const cause=good(result)?'':inlineCause(question,inp.value);f.textContent=(good(result)?'Correct. ':(cause?cause+' ':'')+'Answer: '+question.answer+'. ') + (question.explanation||'');f.className='feedback '+(good(result)?'ok':'bad');}
 if(saved?.checked)show();
 inp.oninput=()=>{f.textContent='';save(k,{answer:inp.value,checked:false});};
 form.onsubmit=e=>{e.preventDefault();save(k,{answer:inp.value,checked:true});show();};
}
function guide(){
 const checksByUnit=[];
 const html=units.map((u,i)=>{
  checksByUnit[i]=u.checks.map(([prompt,answer,explanation],j)=>({id:'lesson-v2-'+u.id+'-'+j,prompt,answer,answers:[answer],explanation,diagnosis:u.checkFeedback?.[j],strict:(['ç','où'].includes(answer)&&['vowels','questions'].includes(u.id))||(u.id==='etre'&&['je suis','tu es'].includes(answer))||(u.id==='avoir'&&prompt.startsWith('Write the verb only:'))}));
  const heading=(i+1)+". "+u.title.replace(/^\d+\. /,"");
  const makeTable=(rows,headers=u.headers)=>'<div class="guide-table" tabindex="0" role="region" aria-label="'+esc(heading)+'"><table><thead><tr>'+headers.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((s,j)=>j===0?'<th scope="row">'+esc(s)+'</th>':'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const table=makeTable(u.rows);
  const more=u.contextTable;
  const examplesTable=more?'<h3>'+esc(more.title)+'</h3><div class="guide-table" role="region" aria-label="'+esc(more.title)+'"><table><thead><tr>'+more.headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+more.rows.map(row=>'<tr>'+row.map((x,i)=>i===0?'<th scope="row">'+esc(x)+'</th>':'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  const moreLink=u.seeAlso?'<p lang="zh-CN"><a class="course-mini-link" href="'+esc(u.seeAlso[1])+'">'+esc(u.seeAlso[0])+' →</a></p>':'';
  const extra=(u.extra?.length||u.optionalChecks?.length)?'<details class="course-optional"><summary lang="zh-CN">'+esc(u.extraTitle||'选读：发音原理与额外练习')+'</summary>'+(u.extra?.length?'<ul>'+u.extra.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+(u.extraTable?.length?makeTable(u.extraTable,u.extraHeaders||u.headers):'')+'<div class="optional-question-list"></div></details>':'';
  const scope=u.scope?'<p class="muted course-source" lang="zh-CN"><strong>本课范围：</strong>'+esc(u.scope)+'</p>':'';
  const context=(u.zh?'<p class="course-mini-notice" lang="zh-CN"><strong>先分清：</strong>'+esc(u.zh)+'</p>':'')+(u.taskLink?'<p lang="zh-CN"><a class="course-mini-link" href="'+esc(u.taskLink[1])+'">'+esc(u.taskLink[0])+' →</a></p>':'');
  const refs=u.sources?.length?'<p class="muted course-source" lang="zh-CN">课件：'+u.sources.map(([label,url])=>'<a class="course-mini-link" href="'+esc(url)+'">'+esc(label)+'</a>').join(' · ')+'</p>':'';

  const examples=u.examples.map(([fr,en,why])=>'<div class="guide-example"><strong lang="fr">'+esc(fr)+'</strong><div>'+esc(en)+'</div><p>'+esc(why)+'</p></div>').join('');
  const mistakes=u.mistakes.map(([bad,correct,why])=>'<div><p><strong>Instead of:</strong> '+esc(bad)+'</p><p><strong>Use:</strong> '+esc(correct)+'</p><p>'+esc(why)+'</p></div>').join('');
  return '<section class="panel guide-unit" lang="en" id="unit-'+u.id+'"><span class="lesson-old-anchor" id="unit-'+i+'" aria-hidden="true"></span><h2>'+esc(heading)+'</h2><p class="lesson-lead">'+esc(u.lead)+'</p>'+scope+context+'<h3>The rule</h3><ol>'+u.rules.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+table+examplesTable+moreLink+'<h3>Worked examples</h3><div class="guide-examples">'+examples+'</div><h3>Common mistakes</h3><div class="guide-mistakes">'+mistakes+'</div><section class="topic-practice lesson-checks" aria-label="Practice '+esc(heading)+'"><h3>Practice this topic · '+(u.checks.length-(u.optionalChecks?.length||0))+' questions</h3><div class="lesson-question-list"></div></section>'+extra+refs+'</section>';
 }).join('');
 app.innerHTML='<section class="panel guide-intro"><h2>语法与句型讲解</h2><p lang="en">Read the rule and the examples first, then check your understanding. The answers explain why each form works.</p><div class="guide-links lesson-toc">'+units.map((u,i)=>'<a href="#unit-'+u.id+'">'+esc(u.title.replace(/^\d+\. /,''))+'</a>').join('')+'</div></section>'+html;
 units.forEach((u,i)=>checksByUnit[i].forEach((q,j)=>mini(q,document.querySelector('#unit-'+u.id+(u.optionalChecks?.includes(j)?' .optional-question-list':' .lesson-question-list')))));
}

function listen(){
 const page='<section class="panel"><h2>发音示范 · 正常与慢速</h2><p><a class="course-mini-link" href="../../review/listening-skills.html#sounds">先听再选：带答案反馈的听辨练习 →</a></p><p>先听正常速度，再听慢速；自己跟读一遍，最后展开文字和要点。这里用内置法语音频，不需要设备自带语音包。</p>'+D.audio.map(([id,title,fr,why],i)=>'<article class="guide-unit" style="margin:22px 0;border-top:1px solid #e6e2ea;padding-top:12px"><h3>'+String(i+1)+'. '+esc(title)+'</h3><div class="toolbar"><button type="button" data-clip="'+esc(id)+'" data-rate="normal" aria-pressed="true">正常</button><button type="button" data-clip="'+esc(id)+'" data-rate="slow" aria-pressed="false">慢速</button></div><audio id="audio-'+esc(id)+'" controls preload="none" src="audio/'+esc(id)+'-normal.wav" aria-label="'+esc(title)+'" style="max-width:100%"></audio><p id="status-'+esc(id)+'" class="muted" aria-live="polite"></p><details><summary>展开原文与发音要点</summary><p lang="fr">'+esc(fr)+'</p><p>'+esc(why)+'</p></details></article>').join('')+'</section>';
 app.innerHTML=page;
 for(const b of app.querySelectorAll('[data-clip]'))b.onclick=()=>{
  const ident=b.dataset.clip, rate=b.dataset.rate, tag=document.getElementById('audio-'+ident), message=document.getElementById('status-'+ident);
  app.querySelectorAll('audio').forEach(a=>{if(a!==tag)a.pause();});
  for(const o of app.querySelectorAll('[data-clip="'+ident+'"]'))o.setAttribute('aria-pressed',String(o===b));
  const u='audio/'+ident+'-'+rate+'.wav';
  if(!tag.src.endsWith('/'+u))tag.src=u;
  message.textContent='';
  tag.play().catch(()=>{message.textContent='音频未能开始播放。可以点击播放器的播放键。';});
 };
}
function makeMock(old){
 const read=shuffle(D.reading),pool=FP.sample({mode:'specialist',questions:D.grammar.filter(q=>!q.optional),distinguishFamilies:true},{...FP.defaults,qty:'10'},old?.qs||[]);
 return {read,qs:pool.slice(0,10).map(x=>x.id),a:{},self:{},graded:false};
}
function mock(){
 const key='fren101-'+slug+'-mock27-v1';
 let s=load(key);if(!s||s?.qs?.length!==10||s.qs.some(id=>!D.grammar.some(x=>x.id===id)))s=makeMock();
 if(!s.graded&&s.qs.some(id=>D.grammar.find(q=>q.id===id)?.optional)){
  const used=new Set(s.qs),fresh=D.grammar.filter(q=>!q.optional&&!used.has(q.id));let p=0;
  s.qs=s.qs.map(id=>{
   if(!D.grammar.find(q=>q.id===id)?.optional||!fresh[p])return id;
   return fresh[p++].id;
  });
 }
 const use=q=>D.grammar.find(x=>x.id===q);
 const open=[
 ['readback',4,'English: Give two clues from the cards (from two different people), and explain in English what each clue tells you.', 'Choose details from different cards. Each gets 1 point for an accurate French phrase and 1 for explaining what the phrase means (4 total).'],
 ['productionA',4,D.writing[1],'Award 2 points for completing the requested message and 2 for appropriate forms and vocabulary. Sample: '+D.writing[0]],
 ['productionB',6,'Repeat the same task with a new person, place, object or situation. Use the model’s length and only the structures from this lesson.', 'Award 2 points for relevance, 2 for grammar and vocabulary, and 2 for clear complete sentences. Use the sample above as a pattern, not as the only correct answer.']
 ];
 const row=(id,prompt,answer,ok)=>'<div class="question"><label for="mock-'+id+'">'+esc(prompt)+'</label><input id="mock-'+id+'" autocomplete="off" value="'+esc(s.a[id]||'')+'">'+(s.graded?'<p class="feedback '+(ok?'ok':'bad')+'">'+(ok?'Correct. ':'Reference: ')+esc(answer)+'</p>':'')+'</div>';
 const chooseCardNames=()=>s.read.map(([n,fr,clue],i)=>{
  const prompt=clue??D.reading.find(c=>c[0]===n&&c[1]===fr)?.[2]??'Which card is '+n+'?';
  return ['card'+i,prompt+' (Enter 1, 2 or 3.)',String(i+1)];
 });
 const qIds=chooseCardNames();
 // Shuffle the cue order independently of the displayed profile cards.
 const cueOrder=s.cueOrder||(s.cueOrder=shuffle(qIds.map(x=>x[0])));
 const render=()=>{
 const totalAuto=qIds.filter(([id,,a])=>G.norm(s.a[id])===G.norm(a)).length+s.qs.filter(id=>good(mark(use(id),s.a[id]||''))).length;
 const countManual=open.reduce((p,[id])=>p+(Number(s.self[id])||0),0);
 const manualPending=open.reduce((p,[id,max])=>p+(s.self[id]===undefined?max:0),0);
 const cards=s.read.map(([n,f],i)=>'<div class="guide-example"><strong>Card '+(i+1)+' · '+esc(n)+'</strong><p lang="fr">'+esc(f)+'</p></div>').join('');
 const manualRow=([id,max,prompt,rubric])=>'<div class="question"><label for="mock-'+id+'">'+esc(prompt)+' ('+max+' points)</label><textarea id="mock-'+id+'" rows="3">'+esc(s.a[id]||'')+'</textarea>'+(s.graded?'<p class="muted">'+esc(rubric)+'</p><label>Self-score <select data-self="'+id+'"><option value="">Pending</option>'+Array.from({length:max+1},(_,v)=>'<option '+(s.self[id]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+'</div>';
 app.innerHTML='<section class="panel ch0-mock"><h2>Test blanc · 27 points</h2><p class="muted">Original practice, not the official exam. Reading 7 · language in context 10 · production 10. Written responses are self-scored.</p><div class="toolbar"><button id="mock-reset">重新生成试卷</button><button id="mock-submit" class="primary">提交批改</button></div><p id="mock-points" class="score" role="status">'+(s.graded?'Score '+(totalAuto+countManual)+'/27 · Auto '+totalAuto+'/13 · Self '+countManual+'/14'+(manualPending?' · '+manualPending+' points pending':''):'')+'</p><h3>Reading · 7 points</h3><div class="guide-examples">'+cards+'</div>'+cueOrder.map(id=>{const [key,p,a]=qIds.find(q=>q[0]===id);return row(key,p,a,G.norm(s.a[key])===G.norm(a));}).join('')+manualRow(open[0])+'<h3>Grammar and vocabulary · 10 points</h3>'+s.qs.map(id=>{const q=use(id);return row(id,q.prompt,q.answer,good(mark(q,s.a[id]||'')));}).join('')+'<h3>Written production · 10 points</h3>'+open.slice(1).map(manualRow).join('')+'</section>';
 for(const e of app.querySelectorAll('input,textarea'))e.oninput=()=>{const id=e.id.slice(5);s.a[id]=e.value;if(Object.hasOwn(s.self,id))delete s.self[id];if(s.graded){s.graded=false;document.getElementById('mock-points').textContent='请重新提交批改';app.querySelectorAll('.feedback').forEach(v=>v.hidden=true);}save(key,s);};
 for(const e of app.querySelectorAll('select[data-self]'))e.onchange=()=>{if(e.value==='')delete s.self[e.dataset.self];else s.self[e.dataset.self]=Number(e.value);save(key,s);render();};
 document.getElementById('mock-submit').onclick=()=>{s.graded=true;save(key,s);render();};
 document.getElementById('mock-reset').onclick=()=>{if(Object.values(s.a).some(Boolean)&&!window.confirm('生成新卷会替换当前卷。继续？'))return;s=makeMock(s);save(key,s);mock();};
 };
 save(key,s);render();
}
function render(){
 const hash=location.hash.slice(1), slide=hash.startsWith('slide-'),unit=hash.startsWith('unit-');const mode=slide||unit||!hash||hash==='slides'?'grammar':(modes[hash]?hash:'home');
 nav.innerHTML=Object.entries(modes).map(([k,v])=>'<a href="#'+k+'" '+(k===mode?'aria-current="page"':'')+'>'+v+'</a>').join('');
 if(mode==='grammar'){guide();if(unit)document.getElementById(hash)?.scrollIntoView({block:'start'});return;}

 if(mode==='audio'){listen();return;}
 if(mode==='mock'){mock();return;}
 if(mode==='home'){app.innerHTML='<div class="tool-grid">'+Object.entries(modes).filter(([k])=>k!=='home').map(([k,v])=>'<a class="tool-card" href="#'+k+'"><h3>'+v+'</h3><p>'+blurb[k]+'</p></a>').join('')+'</div>';return;}
 FP.mount(practiceConfig(mode));
}
Promise.all(['data.json','../ch0-curriculum-v2.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.json();}))).then(([d,c])=>{D=d;units=c.pages[slug].map(k=>c.units[k]);const coreCount=units.reduce((n,u)=>n+u.checks.length-(u.optionalChecks?.length||0),0);
 const optCount=units.reduce((n,u)=>n+(u.optionalChecks?.length||0),0);
 const badges=[...document.querySelectorAll('.tags > span')];
 if(badges.length){
  badges[0].textContent=units.length+' 组讲解 · '+coreCount+' 道核心随堂题'+(optCount?' · '+optCount+' 道选练':'');
  const bank=badges.find(b=>b.textContent.includes('道专项题'));
  if(bank)bank.textContent=D.grammar.filter(q=>!q.optional).length+' 道核心专项题';
 }
 if(!D||!G||!FP)throw Error('config');if(D.audio?.length){modes.audio='发音听辨';blurb.audio='内置正常和慢速音频，听辨后再看原文。';}window.addEventListener('hashchange',render);render();}).catch(()=>app.textContent='无法加载本课。请刷新或从目录重新打开。');
})();
