import fs from 'node:fs';import path from 'node:path';import E from 'espeak-ng';const out='public';fs.mkdirSync(out,{recursive:true});for(const entry of ["assets","chapitre-preliminaire","chapter2-exam","exam.html","fill-in.html","grammar-practice","index.html","lessons.json","lessons","listening","mock-exam.html","oral-test","review","search","trainer.html","vocabulary.html"])fs.cpSync(entry,path.join(out,entry),{recursive:true});const tracks=JSON.parse(fs.readFileSync('oral-test/audio-manifest.json','utf8'));fs.mkdirSync(out+'/oral-test/audio',{recursive:true});for(const [id,fr] of tracks){const e=await E({arguments:['-v','fr-fr','-s','145','-w','out.wav',fr]});const data=e.FS.readFile('out.wav');if(data.length<1000||Buffer.from(data.slice(0,4)).toString()!=='RIFF')throw Error('Bad audio '+id);fs.writeFileSync(out+'/oral-test/audio/'+id+'.wav',data);}console.log('Generated '+tracks.length+' French audio files');
const cpDir='public/chapitre-preliminaire/audio';
fs.mkdirSync(cpDir,{recursive:true});
for(const week of JSON.parse(fs.readFileSync('chapitre-preliminaire/content.json','utf8')).weeks){
 for(const [i,[fr]] of week.listen.entries()){
  for(const [label,speed] of [['normal','145'],['slow','105']]){
   const e=await E({arguments:['-v','fr-fr','-s',speed,'-w','out.wav',fr]});
   const data=e.FS.readFile('out.wav');
   if(data.length<1000||Buffer.from(data.slice(0,4)).toString()!=='RIFF')throw Error('Bad introductory audio '+week.n+'-'+i);
   fs.writeFileSync(cpDir+'/w'+week.n+'-'+(i+1)+'-'+label+'.wav',data);
  }
 }
}

const pronunciationTopic=JSON.parse(fs.readFileSync('lessons/ch0-topic-prononciation/data.json','utf8'));
const pronunciationOut='public/lessons/ch0-topic-prononciation/audio';
fs.mkdirSync(pronunciationOut,{recursive:true});
for(const [id,,fr] of pronunciationTopic.audio){
 for(const [label,speed] of [['normal','145'],['slow','105']]){
  const e=await E({arguments:['-v','fr-fr','-s',speed,'-w','out.wav',fr]});
  const data=e.FS.readFile('out.wav');if(data.length<1000||Buffer.from(data.slice(0,4)).toString()!=='RIFF')throw Error('Bad pronunciation audio '+id);
  fs.writeFileSync(pronunciationOut+'/'+id+'-'+label+'.wav',data);
 }
}

const courseSkills=JSON.parse(fs.readFileSync('review/course-items.json','utf8'));
const skillDir='public/review/course-audio';
fs.mkdirSync(skillDir,{recursive:true});
const skillTracks=[...Object.values(courseSkills.listening).flatMap(u=>u.items.map(([id,,script])=>[id,script])),...courseSkills.oral.map(([id,script])=>[id,script])];
for(const [id,fr] of skillTracks){
 for(const [label,speed] of [['normal','145'],['slow','105']]){
  const e=await E({arguments:['-v','fr-fr','-s',speed,'-w','out.wav',fr]});
  const wav=e.FS.readFile('out.wav');
  if(wav.length<1000||Buffer.from(wav.slice(0,4)).toString()!=='RIFF')throw Error('Bad new audio '+id);
  fs.writeFileSync(skillDir+'/'+id+'-'+label+'.wav',wav);
 }
}
console.log('Generated '+(2*skillTracks.length)+' course listening and oral skills audio files');
