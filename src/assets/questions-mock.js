/* FREN 101 · source-bounded mock-exam engine.
 * The HTML/CSS/interaction is reusable; each lesson supplies its own data/mock-exam-bank.json.
 * Never pool words, prompts, or scores across lesson IDs.
 */
(()=>{'use strict';
const paper=document.getElementById('paper');
const summary=document.getElementById('summary');
const status=document.getElementById('status');
let bank, current, archive=[];
const rand=(a)=>Math.floor(Math.random()*a), shuffle=(a)=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=rand(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;};
const take=(a,n)=>shuffle(a).slice(0,n);
const esc=(x)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=(s)=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[!?.,;:]/g,' ').replace(/\s+/g,' ').trim();
function anyAnswer(g,a,kind){return ['exact','near'].includes(FrenGrade.assess(g,a,kind));}
function questionResult(i){const q=current.questions[i],answer=current.answers['q'+i]||'';
 if(current.version!==3) return {auto:0,review:true};
 if(FrenGrade.norm(answer).split(' ').filter(Boolean).length<3)return {auto:0,review:false};
 if(anyAnswer(answer,q.models,'structure'))return {auto:2,review:false};
 return {auto:0,review:true};
}
function randomProfileSet(){let arr=shuffle(bank.profiles),sel=[],eyes=new Set(),hairs=new Set();for(const p of arr){if(eyes.has(p.eyes)||hairs.has(p.hair))continue;sel.push({...p,format:sel.length});eyes.add(p.eyes);hairs.add(p.hair);if(sel.length===3)break;}if(sel.length!==3)throw Error('Three distinct profiles required');return shuffle(sel);}
function createReading(ps){
 const qs=ps.map((p,i)=>{const pool=[{text:`Which card describes someone with ${p.eyesEn} eyes?`,target:i+1,topic:'eyes'},{text:`Which card describes someone with ${p.hairEn} hair?`,target:i+1,topic:'hair'},{text:`Which card describes someone with ${p.eyesEn} eyes who is ${p.trait1En}?`,target:i+1,topic:'combined'}];return i===2?{text:`Which card describes someone with ${p.eyesEn} eyes and ${p.hairEn} hair?`,target:3,topic:'evidence'}:take(pool,1)[0];});
 const activities={'aime le chocolat.':'likes chocolate','regarde la télé le week-end.':'watches TV on the weekend','habite à Vancouver.':'lives in Vancouver','travaille le week-end.':'works on the weekend','écoute la professeure.':'listens to the teacher'};const activity=p=>(p.extra||'').replace(/^(Elle|Il) /,'');
 const extra=ps.flatMap((p,i)=>[{text:`Which card describes someone with ${p.hairEn} hair?`,target:i+1,topic:'hair'},{text:`Which card describes someone with ${p.eyesEn} eyes who is ${p.trait1En}?`,target:i+1,topic:'combined'},...(activities[activity(p)]&&ps.filter(x=>activity(x)===activity(p)).length===1?[{text:`Which card describes someone who ${activities[activity(p)]}?`,target:i+1,topic:'activity'}]:[]),...(p.skin&&ps.filter(x=>x.skin===p.skin).length===1?[{text:`Which card describes someone with ${ {claire:'light',mate:'medium / olive',foncée:'dark'}[p.skin]} skin?`,target:i+1,topic:'skin'}]:[])]).filter(q=>!qs.some(x=>x.text===q.text));const newClues=extra.filter(q=>q.topic==='skin'||q.topic==='activity');qs.push(take(newClues.length?newClues:extra,1)[0]);return shuffle(qs);
}
function chooseDistinct(pool,n,key){const out=[];for(const q of shuffle(pool)){if(out.some(x=>key(x)===key(q)))continue;out.push(q);if(out.length===n)break;}if(out.length!==n)throw Error('Insufficient distinct exam content');return out;}
function sampleGrammar(){
 // Every lesson can define its own exact coverage without modifying this shared engine.
 // Preserve the previous distribution for lesson banks that predate grammarBlueprint.
 const blueprint=bank.grammarBlueprint||[
  {pool:'avoir_etre',count:4},
  {pool:'sports_from_slide',count:1},
  {pool:'negation',count:2},
  {pool:'adverbs',count:2},
  {pool:'question_phrases',count:1}
 ];
 const selected=[];
 for(const spec of blueprint){
  let choices=bank.grammarPools[spec.pool];
  if(!Array.isArray(choices))throw Error('Unknown grammar pool: '+spec.pool);
  if(Array.isArray(spec.answers))choices=choices.filter(q=>(q.a||[]).some(a=>spec.answers.includes(a)));
  choices=choices.filter(q=>!selected.some(t=>t.p===q.p));
  const n=Number(spec.count);
  if(!Number.isInteger(n)||n<1||choices.length<n)throw Error('Insufficient grammar questions for '+spec.pool);
  if(spec.balanceByAnswer && n===1){
   const groups=[...new Set(choices.map(q=>q.a[0]))];
   const answer=take(groups,1)[0];
   selected.push(take(choices.filter(q=>q.a[0]===answer),1)[0]);
  }else if(spec.pool==='negation')selected.push(...['not','notatall'].map(t=>take(choices.filter(q=>q.subtype===t),1)[0]));
  else if(spec.pool==='question_words'){
   const used=selected.filter(q=>q.direction&&q.topic).map(q=>q.topic),core=['quoi','combien'].find(t=>!used.includes(t));
   const a=take(choices.filter(q=>q.topic===core),1)[0];const b=take(choices.filter(q=>q.topic!==core&&!used.includes(q.topic)&&!['quoi','combien'].includes(q.topic)),1)[0];selected.push(a,b);
   if(n>2){const left=choices.filter(q=>q&&q.topic!==a.topic&&q.topic!==b.topic&&!used.includes(q.topic)&&!['quoi','combien'].includes(q.topic));const remaining=choices.filter(q=>q&&q.p!==a.p&&q.p!==b.p&&q.topic!==a.topic&&q.topic!==b.topic);selected.push(...take(left.length>=n-2?left:remaining,n-2))}
  }
  else if(spec.pool==='closed'||spec.pool==='open_structure'){
   if(spec.pool==='open_structure'){
    const direction=rand(2)?'front':'end',a=take(choices.filter(q=>q.direction===direction&&['quoi','combien'].includes(q.topic)),1)[0],b=take(choices.filter(q=>q.direction!==direction&&!['quoi','combien'].includes(q.topic)),1)[0];selected.push(a,b);
    if(n>2){const rest=choices.filter(q=>q.topic!==a.topic&&q.topic!==b.topic&&!['quoi','combien'].includes(q.topic));selected.push(...chooseDistinct(rest,n-2,q=>q.topic))}
   }else{const a=take(choices.filter(q=>q.direction==='front'),1)[0];const b=take(choices.filter(q=>q.direction==='end'&&q.topic!==a.topic),1)[0];selected.push(a,b);}
  }else if(spec.pool==='adverbs')selected.push(...chooseDistinct(choices,n,q=>q.a[0]));
  else selected.push(...take(choices,n));
 }
 if(selected.length!==10)throw Error('Mock exam must contain exactly 10 grammar items');
 const isQuestion=q=>!!q.direction||q.kind==='question-word';return [...shuffle(selected.filter(q=>!isQuestion(q))), ...shuffle(selected.filter(isQuestion))];
}
function newRound(oldFingerprint){let round;for(let k=0;k<12;k++){
 const ps=randomProfileSet(),grammar=sampleGrammar(),opposites=chooseDistinct(bank.opposites,4,q=>q.concept||q.negative),questions=shuffle(['open','closed'].map(type=>take(bank.questionWriting.filter(q=>q.type===type&&!grammar.some(g=>g.a.some(a=>q.models.some(m=>norm(m)===norm(a)))||q.models.some(m=>norm(g.p).endsWith(norm(m))))),1)[0]));
 round={id:Date.now()+'-'+rand(10000000),lessonId:bank.lessonId,version:3,ps,reading:createReading(ps),grammar,opposites,questions,composition:take(bank.compositionPrompts,1)[0],answers:{},manual:{reason:null,q0:null,q1:null,essay:null},submitted:false};
 round.fingerprint=[ps.map(x=>x.name).join(':'),grammar.map(x=>x.p).join(':')].join('|');if(round.fingerprint!==oldFingerprint)break;
 }return round;
}
function storageName(){return `fren101_${bank.lessonId}_mock_exam_v1`;}
function save(){try{localStorage.setItem(storageName(),JSON.stringify({current,archive:archive.slice(0,5)}));}catch(e){status.textContent='本浏览器存储不可用，请勿关闭答题页';}}
function completed(){return Object.values(current.answers).filter(v=>String(v??'').trim()).length;}
function updateStatus(){status.textContent=`已填写 ${completed()} / 22 项${current.submitted?' · 已提交':''}`;}
function item(key,question,id,mode='short',subtitle=''){
 const value=current.answers[key]||'';const label=`<label for="${esc(key)}">${esc(question)}</label>`;
 const input=mode==='textarea'?`<textarea id="${esc(key)}" class="exam-input paragraph ${key==='essay'?'essay':''}" data-answer="${esc(key)}" placeholder="在这里直接用法语或英语作答（不显示答案）">${esc(value)}</textarea>`:`<input id="${esc(key)}" class="exam-input ${mode==='short'?'short':''}" type="text" data-answer="${esc(key)}" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入答案">`;
 return `<div class="exam-q"><div class="q-number">${esc(id)}</div><div>${label}${subtitle?`<div class="exam-help">${esc(subtitle)}</div>`:''}${input}<div id="feedback-${esc(key)}" class="feedback-holder"></div></div></div>`;
}
function cardMarkup(p,i){const traits=`${p.pronoun} est ${p.trait1} et ${p.trait2}.`,looks=`${p.pronoun} a les cheveux ${p.hair} et les yeux ${p.eyes}.`,skin=p.skin?` ${p.pronoun} a la peau ${p.skin}.`:'';
 let body=looks+' '+traits+skin+' '+p.extra;
 if(p.format===1)body=traits+' '+looks+skin+' '+p.extra;
 if(p.format===2){let extra=(p.extra||'').replace(/^(Elle|Il) aime /,'J’aime ').replace(/^(Elle|Il) habite /,'J’habite ').replace(/^(Elle|Il) écoute /,'J’écoute ').replace(/^(Elle|Il) regarde /,'Je regarde ').replace(/^(Elle|Il) travaille /,'Je travaille ').replace(/^(Elle|Il) est /,'Je suis ');body=`Je suis ${p.trait1} et ${p.trait2}. J’ai les yeux ${p.eyes} et les cheveux ${p.hair}.${p.skin?' J’ai la peau '+p.skin+'.':''} ${extra}`;}
 return `<article class="exam-card"><div class="card-title">Carte ${i+1}</div><p><strong>${esc(p.name)}</strong></p><p>${esc(body.trim())}</p></article>`;}
function render(){if(!current){paper.innerHTML='<div class="paper-section">无法创建试卷。</div>';return;}
 let html=`<section class="paper-section"><div class="section-tag">II. READING COMPREHENSION / COMPRÉHENSION DE L’ÉCRIT</div><h2>Lecture : Portraits de personnes <span class="exam-pill">7 points</span></h2><p class="exam-subtle">Read the three portrait cards and answer the questions. The format follows the sample test; portraits are new practice texts based on this lesson.</p><div class="exam-cards">${current.ps.map(cardMarkup).join('')}</div><h3>1. Write the number of the card (1, 2 or 3) that matches each English statement. <span class="exam-subtle">0.5 point per item</span></h3>`;
 current.reading.forEach((q,i)=>html+=item('r'+i,q.text,(i+1)+'.'));
 html+=`<h3>2. Explain how you identified Card 3. <span class="exam-subtle">5 points — self-review</span></h3>`;
 html+=item('reason',current.version===3?'Explain why Carte 3 matches this clue: '+current.reading.find(q=>q.topic==='evidence').text+' Identify two French clues, give their meanings in English, and explain your reasoning. Include a French–English cognate from the card.':'Identify two French expressions in Carte 3 that reveal appearance or personality. Explain briefly in English what they mean.','5.','textarea');
 html+='</section><section class="paper-section"><div class="section-tag">III. GRAMMAR & VOCABULARY / GRAMMAIRE ET VOCABULAIRE</div><h2>Descriptions et questions <span class="exam-pill">10 points</span></h2><p class="exam-subtle">Complete the sentences or write the full sentence when asked to rewrite or translate. Choose and conjugate the appropriate verb where indicated.</p>';
 current.grammar.forEach((q,i)=>{if(current.version===3&&(i===0||i===2))html+=`<h3>${i===0?'A. Choose and conjugate the appropriate verb':'B. Ask questions and transform question forms'} <span class="exam-subtle">${i===0?'2':'8'} points</span></h3>`;html+=item('g'+i,q.p,(i+1)+'.',q.kind==='sentence'?'wide':'short');});
 html+='</section><section class="paper-section"><div class="section-tag">IV. WRITING / PRODUCTION ÉCRITE</div><h2>Ils ne sont pas comme ça ! <span class="exam-pill">10 points</span></h2><p class="exam-subtle">Complete the contradiction using an adjective with the opposite meaning. Use the correct form of the opposite adjective. Pay attention to gender and number.</p>';
 current.opposites.forEach((o,i)=>html+=item('o'+i,`Ludo : ${o.subject}, ${o.pronoun} est ${o.negative} ? — Sandrine : Non, ${o.pronoun} est ___ .`,(i+1)+'.'));
 html+='<h3>Posez la question ! <span class="exam-subtle">2 points each</span></h3><p class="exam-subtle">Write an appropriate question in French for each answer, as in the sample test. Use a complete question.</p>';
 current.questions.forEach((q,i)=>html+=item('q'+i,`Ludo : ___ ? — Sandrine : ${q.answer}`,(i+5)+'.','wide',(q.ask||'').includes('Use tu')?'Use tu.':''));
 html+='<h3>Écriture courte <span class="exam-subtle">4 points — self-review</span></h3>';
 html+=item('essay',current.composition.p,'7.','textarea','Write 2–3 sentences. This open-ended response is reviewed with a checklist, not automatically declared correct.');
 html+='</section><div class="paper-section"><div class="exam-controls"><button class="exam-btn primary" id="submitExam" type="button">提交并批改本套试卷</button><button class="exam-btn" id="topAgain" type="button">再生成一套</button><span class="exam-subtle">提交后才显示标准答案；解释与短文需自评。</span></div></div>';
 paper.innerHTML=html;
 for(const el of paper.querySelectorAll('[data-answer]'))el.addEventListener('input',e=>{const key=e.target.dataset.answer;if(current.answers[key]!==e.target.value&&['reason','essay','q0','q1'].includes(key))current.manual[key]=null;current.answers[key]=e.target.value;if(current.submitted){current.submitted=false;paper.querySelectorAll('.feedback-holder').forEach(x=>x.replaceChildren());summary.hidden=true;}save();updateStatus();});
 document.getElementById('submitExam').addEventListener('click',grade);
 document.getElementById('topAgain').addEventListener('click',regenerate);
 if(current.submitted)drawGrades();else summary.hidden=true;
 updateStatus();
}
function feedback(key,ok,model,points,strict=false){const node=document.getElementById('feedback-'+key);if(!node)return;node.innerHTML=`<div class="graded ${ok?'good':'bad'}">${ok?'✓ 计分':'× 未识别为正确'}${points!==null?' · '+esc(points)+' 分':''}<span class="model-answer">参考答案：${esc(model)}</span>${strict?'<small>关键动词、冠词与句子性数须正确；重音与普通拼写可适度放宽。</small>':''}</div>`;}
function manualArea(key, max, model, checklist){const node=document.getElementById('feedback-'+key);if(!node)return;
 const selected=current.manual[key];let opts='<option value="">请选择自评得分</option>';for(let i=0;i<=max;i++)opts+=`<option value="${i}" ${selected===i?'selected':''}>${i} / ${max} 分</option>`;
 node.innerHTML=`<div class="graded review"><strong>开放题：仅提供参考，不自动给出正确/错误判定</strong><span class="model-answer">参考示例：${esc(model)}</span><small>${esc(checklist)}</small></div><div class="manual-score"><label for="self-${esc(key)}">看过示例后，自行按标准评分：</label><select id="self-${esc(key)}" data-manual="${esc(key)}">${opts}</select></div>`;
 node.querySelector('select').addEventListener('change',e=>{current.manual[key]=e.target.value===''?null:Number(e.target.value);save();renderSummary();});
}
function grade(){current.submitted=true;save();drawGrades();updateStatus();summary.scrollIntoView({behavior:'smooth',block:'start'});}
function getAuto(){let total=0;
 for(let i=0;i<4;i++)if(Number(norm(current.answers['r'+i]))===current.reading[i].target)total+=.5;
 for(let i=0;i<current.grammar.length;i++){const q=current.grammar[i],type=FrenGrade.grammarKind(q);if(anyAnswer(current.answers['g'+i]||'',q.a,type))total++;}
 for(let i=0;i<4;i++)if(anyAnswer(current.answers['o'+i]||'',current.opposites[i].answers,'grammar-exact'))total+=.5;
 for(let i=0;i<2;i++)total+=questionResult(i).auto;
 return total;
}
function drawGrades(){if(!current.submitted)return;
 current.reading.forEach((q,i)=>{const val=norm(current.answers['r'+i]);feedback('r'+i,Number(val)===q.target,String(q.target),Number(val)===q.target?.5:0);});
 const target=current.ps[2];manualArea('reason',5,`Carte 3 : « les yeux ${target.eyes} » = ${target.eyesEn} eyes ; « les cheveux ${target.hair} » = ${target.hairEn} hair.${target.cognate?' Cognate: '+target.cognate.fr+' / '+target.cognate.en+'.':''}`, current.version===3?'评分建议：两个准确法语线索（2分），英文含义（2分），一个正确的法英同源词（1分）。':'评分建议：两个法语线索（2分）、两项意思解释（2分）、与人物卡对应（1分）。');
 current.grammar.forEach((q,i)=>{const kind=FrenGrade.grammarKind(q),strict=kind==='verb';const success=anyAnswer(current.answers['g'+i],q.a,kind);feedback('g'+i,success,q.a.join(' / '),success?1:0,strict);});
 current.opposites.forEach((o,i)=>{const success=anyAnswer(current.answers['o'+i],o.answers,'grammar-exact');feedback('o'+i,success,o.answers.join(' / '),success?.5:0);});
 current.questions.forEach(drawQuestion);
 manualArea('essay',4,current.composition.model,'自评建议：2–3 句完整法语（1 分）；使用本课 avoir / être 描述句型（1 分）；至少一个疑问词或 est-ce que（1 分）；意思清楚（1 分）。轻微拼写可从宽；核对阴阳性及单复数。');
 renderSummary();
}
function drawQuestion(q,i){const r=questionResult(i);if(r.review)manualArea('q'+i,2,(q.models||[q.model]).join(' / '),'未能可靠自动识别：正确询问目标信息且完整、语义和关键动词正确（2分）；方向正确但句型有实质错误（1分）；仅关键词、错误疑问词、与答案不符或无完整问句（0分）。轻微拼写可从宽；核对语法形式。');else feedback('q'+i,r.auto===2,(q.models||[q.model]).join(' / '),r.auto);}
function renderSummary(){const earned=getAuto(),reviewQuestions=[0,1].filter(i=>questionResult(i).review),keys=['reason','essay',...reviewQuestions.map(i=>'q'+i)],max=9+2*reviewQuestions.length,checked=keys.every(k=>current.manual[k]!=null),manual=keys.reduce((n,k)=>n+Number(current.manual[k]||0),0);summary.hidden=false;
 summary.innerHTML=`<h2>本套练习结果</h2><div class="score-rail"><div><div class="score-main">${earned} / ${27-max}</div><div class="score-caption">自动评分（不含待自评问句）</div></div><div><div class="score-main">${checked?`${earned+manual} / 27`:`${max} 分待自评`}</div><div class="score-caption">阅读解释 5 分 + 短文 4 分${reviewQuestions.length?' + 未可靠识别问句 '+(2*reviewQuestions.length)+' 分':''}</div></div></div><p class="exam-help">标准与合理替代问句自动计分；其他表达由你按参考答案自评。分数是练习参考，不是正式考试成绩。</p><div class="exam-controls"><button class="exam-btn primary" id="repeatBottom" type="button">再出一套（换内容）</button><button class="exam-btn" id="backBottom" type="button">返回本课</button><button class="exam-btn" id="p021Export" type="button">导出错题</button><button class="exam-btn" id="p021Filter" type="button">只看错题 / 全部</button></div>`;
 summary.querySelector('#p021Export').addEventListener('click',()=>FrenGrade.downloadWrong([...current.reading.map((q,i)=>[{p:q.text},'r'+i,[String(q.target)]]),...current.grammar.map((q,i)=>[q,'g'+i,q.a]),...current.opposites.map((q,i)=>[{p:q.negative,kind:'grammar-exact'},'o'+i,q.answers]),...current.questions.map((q,i)=>[{p:q.answer},'q'+i,q.models||[q.model]])].filter(([q,k,a])=>k.startsWith('q')?questionResult(Number(k.slice(1))).auto!==2:!anyAnswer(current.answers[k],a,FrenGrade.grammarKind(q))).map(([q,k,a])=>[q.p,'你的答案：'+(current.answers[k]||'(未填)'),'参考：'+a.join(' / '),FrenGrade.explain(q)])));summary.querySelector('#p021Filter').addEventListener('click',()=>{let elements=[...paper.querySelectorAll('[data-answer]')].map(el=>[el,el.dataset.answer]).filter(([el,k])=>/^[rgo]\d+$/.test(k));let good=elements.map(([el,k])=>{let holder=document.getElementById('feedback-'+k),row=holder?.parentElement;return row&&holder.querySelector('.graded.good')?row:null}).filter(Boolean);let hide=!good.some(row=>row.hidden);good.forEach(row=>row.hidden=hide);});summary.querySelector('#repeatBottom').addEventListener('click',regenerate);summary.querySelector('#backBottom').addEventListener('click',()=>{location.href='index.html';});
}
function regenerate(){if(!FrenGrade.confirmReplace(current?.answers))return;if(current){archive.unshift(current);archive=archive.slice(0,5);}const previous=current;let best=newRound(previous?.fingerprint);if(previous){const keys=r=>[...r.grammar.map(x=>'g:'+x.p),...r.ps.map(x=>'p:'+x.name),...r.opposites.map(x=>'o:'+x.negative),...(r.questions||[]).map(x=>'q:'+(x.model||x.models?.[0]||'')), 'c:'+(r.composition?.p||'')],seen=new Set(keys(previous)),overlap=r=>keys(r).filter(k=>seen.has(k)).length;for(let i=0;i<5;i++){const candidate=newRound(previous.fingerprint);if(overlap(candidate)<overlap(best))best=candidate;}}current=best;save();render();window.scrollTo({top:0,behavior:'smooth'});}
function restore(){if(!FrenGrade.confirmReplace(current?.answers))return;if(!archive.length){status.textContent='暂无上一套练习';return;}if(current)archive.push(current);current=archive.shift();current.opposites=current.opposites.map(q=>bank.opposites.find(x=>x.negative===q.negative&&x.subject===q.subject&&x.pronoun===q.pronoun)||q);archive=archive.slice(0,5);save();render();window.scrollTo({top:0,behavior:'smooth'});}
function validSaved(r){if(!r||r.lessonId!==bank.lessonId||r.ps?.length!==3||r.grammar?.length!==10)return false;const all=Object.values(bank.grammarPools).flat();return r.grammar.every(q=>all.some(x=>x.p===q.p&&JSON.stringify(x.a)===JSON.stringify(q.a)))&&r.opposites?.every(q=>bank.opposites.some(x=>x.negative===q.negative&&x.subject===q.subject&&x.pronoun===q.pronoun))&&r.questions?.every(q=>bank.questionWriting.some(x=>JSON.stringify(x)===JSON.stringify(q)))}
async function boot(){try{const resp=await fetch('data/mock-exam-bank.json',{cache:'no-store'});if(!resp.ok)throw Error('本课题库请求失败 '+resp.status);bank=await resp.json();if(!bank.profiles?.length||!bank.lessonId||!bank.grammarPools||!bank.opposites?.length||!bank.compositionPrompts?.length)throw Error('本课题库字段不完整');
 let previous=null;try{previous=JSON.parse(localStorage.getItem(storageName()));}catch(e){}
 if(validSaved(previous?.current)){current=previous.current;current.opposites=current.opposites.map(q=>bank.opposites.find(x=>x.negative===q.negative&&x.subject===q.subject&&x.pronoun===q.pronoun)||q);archive=(previous.archive||[]).filter(validSaved).slice(0,5);}
 else{if(previous)try{localStorage.setItem(storageName()+'_p020_backup',JSON.stringify(previous))}catch{};current=newRound();}
 document.getElementById('regen').addEventListener('click',regenerate);document.getElementById('restore').addEventListener('click',restore);render();save();
 }catch(err){console.error(err);paper.innerHTML=`<div class="paper-section"><h2>试卷暂时无法加载</h2><p>请检查网络并刷新重试。错误：${esc(err.message)}</p><p>原有词汇与综合填空功能不受影响。</p></div>`;status.textContent='加载失败';}}
boot();
})();