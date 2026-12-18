(()=>{'use strict';
const normalize=(input,accent=false)=>{let s=String(input??'').trim().toLocaleLowerCase('fr').normalize('NFC').replace(/œ/g,'oe').replace(/[’‘']/g,' ').replace(/[-‐‑–—]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');return accent?s:s.normalize('NFD').replace(/\p{M}/gu,'');};
const valid=(q,s)=>{
 if(q.kind==='five'){
  const tokens=String(s??'').split(/[,;\n，；]/u).map(x=>normalize(x));
  const allowed=new Set(q.options.map(x=>normalize(x)));
  return tokens.length===5&&new Set(tokens).size===5&&tokens.every(x=>allowed.has(x));
 }
 if(!normalize(s,q.accent))return false;
 if(q.accent||!globalThis.FrenGrade)return q.answers.some(x=>normalize(x,q.accent)===normalize(s,q.accent));
 return ['exact','near'].includes(globalThis.FrenGrade.grammarAssess(s,q.answers));
};
const missing=(q,s)=>!normalize(s,q.accent);
const verbForms=Object.fromEntries(Object.entries({
 aller:['aller','vais','vas','va','allons','allez','vont'],
 faire:['faire','fais','fait','faisons','faites','font'],
 jouer:['jouer','joue','joues','jouons','jouez','jouent'],
 réviser:['réviser','révise','révises','révisons','révisez','révisent'],
 regarder:['regarder','regarde','regardes','regardons','regardez','regardent'],
 écouter:['écouter','écoute','écoutes','écoutons','écoutez','écoutent'],
 avoir:['avoir','ai','as','a','avons','avez','ont'],
 être:['être','suis','es','est','sommes','êtes','sont'],
}).map(([lemma,values])=>[lemma,new Set(values.map(x=>normalize(x)))]));
function getRetry(q,index){const n=index.get(q.next);return n&&n!==q&&q.goal&&n.goal===q.goal?n:null;}
function classify(q,raw){
 const n=normalize(raw),t=n.split(' '),a=normalize(q.answers[0]).split(' ');
 if(q.validOther&&n===normalize(q.validOther))return ['指定句型','这个说法口语成立；本题指定用 Qu’est-ce que 开头。'];
 if(q.kind==='five'){
  const items=String(raw??'').split(/[,;\n，；]/u).map(x=>normalize(x));
  const options=new Set(q.options.map(x=>normalize(x)));
  const invalid=items.filter(x=>x&&!options.has(x));
  if(invalid.length)return ['限定词与阴阳性','先检查这些形式：'+invalid.join('、')+'。'+(q.nounHint||'检查名词的性、数和开头的发音。')];
  if(new Set(items).size!==items.length)return ['限定词重复','同一个形式只能算一次。'];
  return ['答题数量','请用逗号分隔五个不同的限定词。'];
 }
 if(q.verb){
  if(verbForms[q.verb]?.has(n))return ['动词变位','动词选对了；现在把它变成与题目主语配合的现在时。'];
  if(q.choices.some(v=>v!==q.verb&&verbForms[v]?.has(n)))return ['动词选择','先按句意和搭配选择不定式，再处理变位。'];
  return ['选动词与变位','从括号里选一个动词，填空只写它变位后的一个词。'];
 }
 if(q.group==='rewrite'){
  const subj={elles:'Elles',nous:'Nous',elle:'Elle'};
  if(t[0]!==a[0])return ['主语','题目要求把主语改成 '+(subj[a[0]]||a[0])+'；先检查句首，再看后面的配合。','../lessons/ch0-topic-etre-pronoms/index.html#unit-subject'];
  const v=t[1]!==a[1],p=['rewriteone','rewritetwo','rewriteavoir'].includes(q.id)&&t[2]!==a[2];
  if(v&&p)return ['变位＋所有格','先让动词配合新主语，再按新所有者和名词的性数选所有格。'];
  if(v)return ['动词变位','先检查动词是否随新主语变化。'];
  if(p)return ['所有格','动词已对；重新核对拥有者，以及被拥有的名词是单数还是复数。'];
  if(q.id.startsWith('rewritegender'))return ['形容词性数配合','动词已对；两个形容词都要与 Elles 配合。'];
  return ['整句和名词性数','变位和所有格已对；检查名词与原句意思是否保留。'];
 }
 if(q.accent&&q.answers.some(x=>normalize(x)===n))return ['疑问词拼写','问地点的 où 有重音；ou 没有重音表示“或者”。'];
 if(q.group==='questions'&&q.id!=='si'&&/est ce que .* (vous|tu) /.test(n)&&!q.answers.some(x=>normalize(x)===n))return [q.category,q.why];
 if(q.negDet){
  const prefix=t.slice(0,5).join(' ');
  if(prefix!=='il n y a pas'){
   if(t.slice(0,4).join(' ')==='il y a pas')return ['书面否定缺 n’','de / d’ 不一定错；口语常略去 ne，但本题要求在 y 前补 n’：Il n’y a pas…'];
   if(t.slice(0,4).join(' ')==='il n y a')return ['书面否定缺 pas','n’ 已经写了；把 pas 放在 a 后面：Il n’y a pas…'];
   return ['否定结构','先把书面框架按顺序写成 Il n’y a pas…，再看后面的名词。'];
  }
  if(t[5]!==q.negDet)return ['否定冠词','框架完整。'+(q.negDet==='de'?'cahier 以辅音开头，用 de。':'affiche 以元音开头，把 de 写成 d’。')];
  if(t[6]===q.negItem+'s')return ['名词单复数','否定和冠词都对；本题指定名词用单数。'];
  return ['名词或整句','否定和冠词都对；最后核对题目要求的名词和完整句子。'];
 }
 if(q.id==='gender'&&n==='un carte')return ['名词阴阳性','名词写对了；carte 是阴性，所以用 une。'];
 if(q.id==='number'&&n==='des affiche')return ['名词复数词尾','限定词 des 已经是复数；affiche 本身也要变成 affiches。'];
 return [q.category,q.why];
}

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(typeof module!=='undefined'){module.exports={normalize,valid,classify,getRetry};return}
const app=document.getElementById('skill-app');if(!app)return;
const listening=Boolean(document.body.dataset.listening),oral=Boolean(document.body.dataset.oral);
const read=k=>{try{return JSON.parse(localStorage.getItem('fren-teacher-v1:'+k)||'null')}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem('fren-teacher-v1:'+k,JSON.stringify(v))}catch{}};
const button=(t,fn)=>{const b=document.createElement('button');b.className='skill-button';b.type='button';b.textContent=t;b.onclick=fn;return b;};
let D,by;
const url=oral?'../review/course-items.json':'course-items.json';
const audioBase=oral?'../review/course-audio/':'course-audio/';
const checkLink=(q,href)=>'<a href="'+esc(href||q.link)+'">回到规则 / 例句</a>';
function attachAudio(container,key,flags=[]){
 const a=document.createElement('audio'),row=document.createElement('div'),st=document.createElement('p');a.controls=true;a.preload='none';a.src=audioBase+key+'-normal.wav';a.setAttribute('aria-label','法语示范音频');row.className='skill-actions';st.setAttribute('role','status');st.className='skill-note';
 for(const speed of ['normal','slow'])row.append(button(speed==='normal'?'正常播放':'慢速播放',()=>{document.querySelectorAll('audio').forEach(x=>{if(x!==a)x.pause()});const uri=audioBase+key+'-'+speed+'.wav';if(a.getAttribute('src')!==uri)a.src=uri;st.textContent='';a.play().catch(()=>st.textContent='未开始播放，请点击播放器播放键。');}));
 a.addEventListener('playing',()=>{st.textContent='正在播放'});a.addEventListener('ended',()=>{st.textContent='播放结束'});a.addEventListener('error',()=>{st.textContent='音频未能加载，请重试。'});
 container.append(row,a,st);
}
function showFeedback(q,input,box,allowRetry=true){
 const ok=valid(q,input),blank=missing(q,input),[cause,why,ruleOverride]=(ok||blank)?[q.category,q.why]:classify(q,input);
 box.dataset.status=ok?'right':'wrong';box.className='skill-feedback';
 box.innerHTML='<p><strong>'+esc(ok?'正确':blank?'未答：'+cause:'需检查：'+cause)+'</strong></p><p>'+esc(why)+'</p><p lang="fr">'+(q.kind==='five'?'一组可行示例：':'参考：')+q.answers.map(esc).join(' / ')+'</p><p>'+checkLink(q,ruleOverride)+'</p>';
 if(!ok&&!blank&&why!==q.why){const e=document.createElement('p');e.textContent=q.why;box.insertBefore(e,box.lastChild);}

 const retry=getRetry(q,by);
 if(!ok&&allowRetry&&retry){
  const b=button('用另一道题验证',()=>{const nextHash='#retry-'+retry.id;if(location.hash===nextHash)renderPractice('single',retry);else location.hash=nextHash;});
  const label=document.createElement('p');label.className='skill-note';label.textContent='同考点：'+q.goal;box.append(label,b);
 }
 return ok;
}
const off=(id,prompt)=>'<label for="'+id+'">'+esc(prompt)+'</label><input type="text" id="'+id+'" autocomplete="off">';
function renderPractice(group,single){
 const unit=D.units[group]??{title:'换一道题，重新验证',lead:'不用看上一题答案，先作答。'};
 const items=single?[single]:D.questions.filter(q=>q.group===group&&!q.retryOnly);
 app.innerHTML='<section class="skill-panel"><h2>'+esc(unit.title)+'</h2><p>'+esc(unit.lead)+'</p>'+(unit.task?'<p lang="en">'+esc(unit.task)+'</p>':'')+(unit.note?'<p class="skill-note">'+esc(unit.note)+'</p>':'')+items.map(q=>'<form class="skill-card" data-item="'+q.id+'">'+off('skill-'+q.id,q.prompt)+'<div><button class="skill-button primary">核对</button></div><div role="status"></div></form>').join('')+(single?'<p><a href="#'+single.group+'">返回该组完整练习</a> · <a href="#diagnostic">返回期末诊断</a></p>':'')+'</section>';
 for(const f of app.querySelectorAll('form')){const q=by.get(f.dataset.item),inp=f.querySelector('input'),out=f.querySelector('[role=status]'),k='practice:'+q.id+(q.revision?':'+q.revision:'');
   let state=read(k);if(state){inp.value=state.value;if(state.checked&&!single)showFeedback(q,inp.value,out);}
   if(single){inp.value='';inp.focus();}
   inp.oninput=()=>{out.textContent='';out.className='';write(k,{value:inp.value,checked:false});};
   f.onsubmit=e=>{e.preventDefault();if(!inp.value.trim()){out.textContent='请先写答案。';return}write(k,{value:inp.value,checked:true});showFeedback(q,inp.value,out);};
 }
}
function renderDiagnostic(){
 const state=read('diag')??{answers:{},scored:false},ids=D.diagnostic.map(id=>by.get(id));
 app.innerHTML='<section class="skill-panel"><h2>10 道跨章诊断</h2><p>不显示考点、提示或参考答案。建议先整套做完，再按知识点订正。</p><form id="diag-form">'+ids.map((q,i)=>'<div class="skill-card" data-item="'+q.id+'">'+off('diag-'+q.id,(i+1)+'. '+q.prompt)+'<div class="diag-feedback"></div></div>').join('')+'<div class="skill-actions"><button class="skill-button primary" type="submit">提交诊断</button><button class="skill-button" type="button" id="diag-reset">重新作答</button></div><div id="diag-score" class="skill-feedback" aria-live="polite" tabindex="-1"></div></form><p>完成后再去 <a href="#writing">运动员短写作</a> 自评。短写作及音频不计入本页的 10 题分数。</p></section>';
 const form=document.getElementById('diag-form'),score=document.getElementById('diag-score');
 function scored(){let n=0,cats={};for(const elm of form.querySelectorAll('[data-item]')){const q=by.get(elm.dataset.item),val=state.answers[q.id]??'';if(showFeedback(q,val,elm.querySelector('.diag-feedback')))n++;else {const label=missing(q,val)?q.category:classify(q,val)[0];cats[label]=(cats[label]||0)+1;}}
  score.textContent='已答对 '+n+'/'+ids.length+(n===ids.length?'。':'。优先复习：'+Object.entries(cats).map(([x,c])=>x+'（'+c+'）').join('、')+'。');}
 form.querySelectorAll('input').forEach(el=>{const id=el.id.slice(5);el.value=state.answers[id]??'';el.oninput=()=>{state.answers[id]=el.value;if(state.scored){state.scored=false;form.querySelectorAll('.diag-feedback').forEach(d=>{d.textContent='';d.className='diag-feedback';});score.textContent='答案已更改，请重新提交。';}write('diag',state);};});
 if(state.scored)scored();
 form.onsubmit=e=>{e.preventDefault();state.scored=true;write('diag',state);scored();score.focus();};
 document.getElementById('diag-reset').onclick=()=>{if(Object.values(state.answers).some(Boolean)&&!confirm('清空本次诊断作答？'))return;write('diag',{answers:{},scored:false});renderDiagnostic();};
}
function writing(){
 app.innerHTML='<section class="skill-panel"><h2>写运动员短文 · Un portrait</h2><p>对应《L’impératif (suite)》pp. 14–15。先写三四句核心信息；需要完整练习时再扩成一小段。人物可以是虚构的。</p><p lang="en">Introduce a fictional athlete (name, sport and one fact), describe both an appearance and a personality trait, and say why you admire the athlete. Use your own wording.</p><label for="portrait"><strong>你的法语短文</strong></label><div class="skill-card"><textarea id="portrait" spellcheck="false"></textarea><button class="skill-button primary" type="button" id="show-portrait">我已写完 · 展开自评</button></div><div hidden id="portrait-feedback" class="skill-feedback"><p><strong>自评，不是机器评分</strong></p><div id="checks"></div><p lang="fr">Maya est une joueuse de tennis canadienne. Elle a les cheveux courts et elle est très calme. Elle s’entraîne le samedi. Je l’admire parce qu’elle est déterminée.</p><p>人物描述可回看 <a href="../lessons/ch2-l1-description-physique/grammar.html#agreement">avoir / être 与形容词配合</a>。</p></div></section>';
 const t=document.getElementById('portrait'), out=document.getElementById('portrait-feedback'), s=read('portrait')??{text:'',done:false,ticks:[]};t.value=s.text;out.hidden=!s.done;
 t.oninput=()=>{s.text=t.value;write('portrait',s)};
 document.getElementById('show-portrait').onclick=()=>{s.done=true;write('portrait',s);out.hidden=false;};
 ['交代人物身份、运动和一个事实','区分外貌与性格，动词和形容词配合正确','用 parce que 或清楚的句子说明欣赏的原因'].forEach((desc,i)=>{const l=document.createElement('label'),c=document.createElement('input'),div=document.createElement('div');c.type='checkbox';c.checked=Boolean(s.ticks[i]);div.className='skill-check';l.append(c,' '+desc);div.append(l);document.getElementById('checks').append(div);c.onchange=()=>{s.ticks[i]=c.checked;write('portrait',s);};});
}
function culture(){
 app.innerHTML='<section class="skill-panel"><h2>足球与归属感 · Le football comme phénomène social</h2><p class="skill-note">对应续篇 pp. 12–13 的阅读技能；下面是原创文本，不复刻教材数据。</p><p lang="fr">À Rivière-Claire, des supporters se retrouvent le samedi pour regarder le match de leur club. Ils portent la même écharpe et chantent ensemble, même quand leur équipe perd. Pendant un match de l’équipe nationale, la place du village se remplit aussi de nouveaux voisins. Lina dit : « Je ne connais pas tout le monde, mais ce soir, on partage quelque chose. »</p><ol><li>What two actions show that the club’s fans feel they belong?</li><li>How is the gathering for the national team different?</li><li>Does the text suggest winning is necessary for belonging? Give evidence.</li></ol><details><summary>作答后看参考</summary><p>Fans wear the same scarf and sing together. The national match also brings new neighbours into the village square. No: the fans sing even when their team loses (<span lang="fr">même quand leur équipe perd</span>).</p></details></section>';
}
function listenSection(key){
 const u=D.listening[key];app.innerHTML='<section class="skill-panel"><h2>'+esc(u.title)+'</h2><p>'+esc(u.lead)+'</p>'+(u.help?'<details><summary>需要提示？看规则与示例</summary><p>'+esc(u.help)+'</p></details>':'')+u.items.map(([id,prompt,,opts])=>'<form class="skill-card" data-id="'+id+'"><p><strong>'+esc(prompt)+'</strong></p><div class="audio-slot"></div><fieldset><legend>选择答案</legend><div class="skill-choices">'+opts.split('|').map((o,i)=>'<label><input type="radio" name="'+id+'" value="'+i+'"> '+esc(o)+'</label>').join('')+'</div></fieldset><button class="skill-button primary">核对听辨</button><div role="status"></div></form>').join('')+(key==='sounds'?'<details><summary>选读：音标、舌位和鼻音原理</summary><p>了解原理有帮助，但自练优先听出区别，能拼写、能说。<a href="../lessons/ch0-topic-prononciation/index.html#unit-vowels">回发音课的选读</a>。</p></details>':'')+'</section>';
 for(const f of app.querySelectorAll('form')){const [id,,script,choices,ans,why]=u.items.find(x=>x[0]===f.dataset.id);attachAudio(f.querySelector('.audio-slot'),id);const o=f.querySelector('div[role=status]:last-child')??f.lastElementChild;f.onsubmit=e=>{e.preventDefault();const index=new FormData(f).get(id);if(index===null){o.textContent='请先选择。';return}o.className='skill-feedback';o.innerHTML='<p>'+esc(choices.split('|')[Number(index)]===ans?'正确。':'再听一次。参考：'+ans+'。')+' '+esc(why)+'</p><p lang="fr">'+esc(script)+'</p>';};}
}
function oralSection(){
 const o=D.oral;app.innerHTML='<section class="skill-panel"><h2>不看稿：先答，再选追问</h2><p>不是老师的随机问答预测，也不录音、不自动给分。跟读只是热身；这里先听，留时间开口，再根据你自己的回答选择方向。</p><div id="oral-question" class="skill-card"></div><div id="branch"></div><div id="oral-final"></div></section>';
 const pane=(selector,rec)=>{const dst=document.getElementById(selector);dst.innerHTML='<p>'+esc(rec[2])+'</p>';attachAudio(dst,rec[0]);const d=document.createElement('details');d.innerHTML='<summary>答完再看原文</summary><p lang="fr">'+esc(rec[1])+'</p>';dst.append(d)};
 pane('oral-question',o[0]);const b=document.getElementById('branch'),f=document.getElementById('oral-final');
 const choices=['我说的是运动或游戏','我说的是听音乐','我说的是别的活动'];
 choices.forEach((title,i)=>b.append(button(title,()=>{pane('oral-final',o[i+1]);f.append(button('继续：回答周六的计划',()=>pane('oral-final',o[4])));})));
}
function render(){
 const def=oral?'oral':listening?'sounds':'diagnostic',h=location.hash.slice(1)||def;
 document.querySelectorAll('.skill-nav a').forEach(a=>{if(a.getAttribute('href')==='#'+h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(oral)return oralSection();if(listening)return listenSection(D.listening[h]?h:def);
 if(h.startsWith('retry-')&&by.has(h.slice(6)))return renderPractice('single',by.get(h.slice(6)));
 if(D.units[h])return renderPractice(h);
 if(h==='writing')return writing();if(h==='culture')return culture();return renderDiagnostic();
}
fetch(url).then(r=>{if(!r.ok)throw Error('load');return r.json();}).then(d=>{D=d;by=new Map(d.questions.map(q=>[q.id,q]));window.addEventListener('hashchange',render);render();}).catch(()=>{app.textContent='练习未能加载，请重试。';});
})();
