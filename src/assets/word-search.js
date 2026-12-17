(()=>{'use strict';
const pattern=/[\p{Script=Latin}\p{M}]+(?:['’\-‐‑][\p{Script=Latin}\p{M}]+)*/gu;
function tokenAt(text,offset){const s=String(text??'');if(!Number.isInteger(offset)||offset<0||offset>s.length)return '';for(const m of s.matchAll(pattern)){if(offset>=m.index&&offset<m.index+m[0].length)return m[0];if(offset===m.index+m[0].length&&(offset===s.length||/[^\p{Script=Latin}\p{M}]/u.test(s[offset])))return m[0];}return '';}
function validWord(text){const s=String(text??'').trim();return s.length<=100&&s.match(pattern)?.[0]===s?s:'';}
function searchUrl(word){return '/search/?q='+encodeURIComponent(word);}
globalThis.FrenWordSearch={tokenAt,validWord,searchUrl};if(typeof document==='undefined'||!document.addEventListener||document.documentElement.dataset.wordSearchInstalled)return;document.documentElement.dataset.wordSearchInstalled='1';
const doc=document;let lastOpen=0,lastTap=null,touchStart=null;
function element(node){return node?.nodeType===1?node:node?.parentElement;}
function blocked(el){if(!el||el.closest('input,textarea,select,option,[contenteditable]:not([contenteditable="false"]),a,script,style,[data-no-word-search],.word-pop,.word-popover'))return true;const control=el.closest('button,[role="button"]');return !!(control&&!control.matches('.vocab-word'));}
function wordAt(target,x,y,selection=false){const el=element(target);if(blocked(el))return '';const word=el.closest('.vocab-word[data-word]');if(word)return validWord(word.dataset.word);
let node=null,offset=0;try{if(doc.caretPositionFromPoint){const p=doc.caretPositionFromPoint(x,y);node=p?.offsetNode;offset=p?.offset;}if(!node&&doc.caretRangeFromPoint){const r=doc.caretRangeFromPoint(x,y);node=r?.startContainer;offset=r?.startOffset;}}catch{}
if(node?.nodeType===3&&!blocked(element(node))&&el.contains(node)){const value=tokenAt(node.nodeValue,offset);if(value)return value;}
if(selection){const sel=globalThis.getSelection?.();if(sel?.rangeCount&&sel.anchorNode&&el.contains(sel.anchorNode)&&!blocked(element(sel.anchorNode))){const value=validWord(sel.toString());if(value)return value;}}
if(el.childNodes?.length===1&&el.firstChild.nodeType===3)return validWord(el.textContent);return '';}
function open(word){if(!word||Date.now()-lastOpen<500)return false;lastOpen=Date.now();lastTap=null;const href=searchUrl(word);if(location.pathname.startsWith('/search/')){location.assign(href);return true;}const a=doc.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.hidden=true;doc.body.appendChild(a);a.click();a.remove();return true;}
doc.addEventListener('dblclick',e=>{const word=wordAt(e.target,e.clientX,e.clientY,true);if(word&&open(word)){e.preventDefault();globalThis.getSelection?.()?.removeAllRanges();}},true);
doc.addEventListener('touchstart',e=>{const t=e.changedTouches?.[0];touchStart=e.touches?.length===1&&t?{x:t.clientX,y:t.clientY,time:Date.now()}:null;},{passive:true,capture:true});
doc.addEventListener('touchmove',e=>{const t=e.changedTouches?.[0];if(touchStart&&t&&Math.hypot(t.clientX-touchStart.x,t.clientY-touchStart.y)>10){touchStart=null;lastTap=null;}},{passive:true,capture:true});
doc.addEventListener('touchcancel',()=>{touchStart=null;lastTap=null;},{passive:true,capture:true});
doc.addEventListener('touchend',e=>{const t=e.changedTouches?.[0],start=touchStart;touchStart=null;if(!start||!t||Date.now()-start.time>320||Math.hypot(t.clientX-start.x,t.clientY-start.y)>10){lastTap=null;return;}const word=wordAt(e.target,t.clientX,t.clientY);if(!word){lastTap=null;return;}const now=Date.now();if(lastTap&&lastTap.word===word&&lastTap.target===element(e.target)&&now-lastTap.time<=360&&Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<24){if(open(word)&&e.cancelable)e.preventDefault();lastTap=null;}else lastTap={word,target:element(e.target),time:now,x:t.clientX,y:t.clientY};},{passive:false,capture:true});
})();