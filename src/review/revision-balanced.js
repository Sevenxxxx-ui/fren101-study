(()=>{'use strict';
function group(i,q){const p=q.prompt.toLowerCase(),a=String(q.answer).toLowerCase();
if(i===0)return /plural|singular of/.test(p)?'number':/feminine|masculine noun/.test(p)?'gender':'article';
if(i===5)return (p.match(/\(([^)]+)\)/)||[])[1]||'subject';
if(i===9)return (p.match(/\((être|avoir|faire|aller)\)/)||[])[1]||'other';
if(i===12)return (/negative|not to/.test(p)?'negative':'positive')+'-'+(/group|let.s|nous/.test(p)?'nous':/class|vous/.test(p)?'vous':'tu');
if(i===13)return /rewrite|make negative/.test(p)?'transformation':/va\s+___|vais\s+___/.test(p)?'infinitive':a;
return a;
}
function pickBalanced(pool,i,n,previous,shuffle){const groups=new Map(),prev=new Set(previous);for(const q of shuffle(pool)){const k=group(i,q);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q)}for(const arr of groups.values())arr.sort((a,b)=>Number(prev.has(a.prompt))-Number(prev.has(b.prompt)));let chosen=[];while(chosen.length<n){let keys=shuffle([...groups.keys()].filter(k=>groups.get(k).length));if(!keys.length)break;for(const k of keys){if(chosen.length===n)break;chosen.push(groups.get(k).shift())}}return shuffle(chosen)}
if(typeof module!=='undefined'){module.exports={group,pickBalanced};return}
if(typeof repeatStates==='undefined'||typeof repeatDraw!=='function')return;
repeatDraw=function(i){
 const st=repeatStates[i],pool=st.pool,n=Math.min(10,pool.length),chosen=pickBalanced(pool,i,n,st.previous,repeatShuffle);
 st.previous=chosen.map(q=>q.prompt);st.current=chosen;st.round++;
 st.ids.forEach(id=>{delete bank[id];delete results[id]});st.ids=[];
 const area=st.area;area.querySelector('.repeat-title').textContent='Balanced practice — Set '+st.round;
 area.querySelector('.repeat-result').textContent='';area.querySelector('.repeat-submit').disabled=false;
 const host=area.querySelector('.repeat-questions');host.innerHTML='';
 st.current.forEach((q,j)=>{const id='r'+i+'-'+j;st.ids.push(id);bank[id]=q;host.insertAdjacentHTML('beforeend',question(q,id))});
};
repeatStates.forEach((st,i)=>{const p=st.area.querySelector('p');p.textContent='Each set samples different subskills where possible and prioritizes questions not used in the previous round. Finite banks can repeat.';if(!st.ids.some(id=>document.getElementById(id)?.value.trim())){st.round=0;st.previous=[];repeatDraw(i)}});
})();