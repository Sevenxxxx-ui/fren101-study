/* PPT 02 only: balanced question sampling. No scoring changes. */
(function(g){'use strict';
 const shuffle=(a,rng)=>{const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
 function diverse(pool,n,field,rng,order=xs=>shuffle(xs,rng)){const shuffled=order(pool),out=[],seen=new Set(),rest=[];for(const q of shuffled){if(out.length<n&&!seen.has(q[field])){out.push(q);seen.add(q[field]);}else rest.push(q);}return out.concat(rest.slice(0,n-out.length));}
 function takeConversion(pool,n,rng,order=xs=>shuffle(xs,rng)){const closed=pool.filter(q=>q.conversion==='closed'),open=pool.filter(q=>q.conversion==='open');let a=Math.min(closed.length,Math.floor(n/2)),b=Math.min(open.length,n-a);a=Math.min(closed.length,n-b);return [...diverse(closed,a,'pair',rng,order),...diverse(open,b,'pair',rng,order)];}
 function sample(pool,n,scope='all',all=false,rng=Math.random,previous=[]){n=Math.min(n,pool.length);const seen=new Set(previous),prefer=a=>[...shuffle(a.filter(q=>!seen.has(q.id)),rng),...shuffle(a.filter(q=>seen.has(q.id)),rng)];if(all)return prefer(pool).slice(0,n);if(scope==='vocab')return [...prefer(pool.filter(q=>q.priority==='new')),...prefer(pool.filter(q=>q.priority!=='new'))].slice(0,n);
 const weights=scope==='grammar'?{interrogative:25,conversion:35,production:25,review:15}:{vocab:25,interrogative:25,conversion:30,production:20};
 const types=Object.keys(weights),groups=Object.fromEntries(types.map(k=>[k,pool.filter(q=>q.bucket===k)]));
 const counts=Object.fromEntries(types.map(k=>[k,Math.min(groups[k].length,Math.floor(n*weights[k]/100))]));
 const order=[...types].sort((a,b)=>(n*weights[b]/100-Math.floor(n*weights[b]/100))-(n*weights[a]/100-Math.floor(n*weights[a]/100)));
 while(Object.values(counts).reduce((a,b)=>a+b,0)<n){let changed=false;for(const k of order){if(counts[k]<groups[k].length&&Object.values(counts).reduce((a,b)=>a+b,0)<n){counts[k]++;changed=true;}}if(!changed)break;}
 const selected=[];const normAnswer=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 for(const k of types){const used=new Set(selected.filter(q=>q.bucket==='conversion'||q.bucket==='production').flatMap(q=>q.a.map(normAnswer)));const order=xs=>{const arr=prefer(xs);return [...arr.filter(q=>!q.a.some(a=>used.has(normAnswer(a)))),...arr.filter(q=>q.a.some(a=>used.has(normAnswer(a))))];};selected.push(...(k==='conversion'?takeConversion(groups[k],counts[k],rng,order):['interrogative','production'].includes(k)?diverse(groups[k],counts[k],'family',rng,order):(k==='vocab'?[...prefer(groups[k].filter(q=>q.priority==='new')),...prefer(groups[k].filter(q=>q.priority!=='new'))]:prefer(groups[k])).slice(0,counts[k])));}
 // Defensive fallback if a later bank contains fewer available questions.
 const ids=new Set(selected.map(q=>q.id));return shuffle([...selected,...shuffle(pool.filter(q=>!ids.has(q.id)),rng).slice(0,n-selected.length)],rng);
 }
 g.FrenQuestionSampling=Object.freeze({sample});
})(typeof globalThis!=='undefined'?globalThis:window);