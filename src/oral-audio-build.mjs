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
for(const [id,fr] of courseSkills.oral){
 for(const [label,speed] of [['normal','145'],['slow','105']]){
  const e=await E({arguments:['-v','fr-fr','-s',speed,'-w','out.wav',fr]});
  const wav=e.FS.readFile('out.wav');
  if(wav.length<1000||Buffer.from(wav.slice(0,4)).toString()!=='RIFF')throw Error('Bad new audio '+id);
  fs.writeFileSync(skillDir+'/'+id+'-'+label+'.wav',wav);
 }
}

 // Generate the listening page's static tracks at build time, without sending
 // exercise text to a voice service or requiring voices on the learner's device.
import {execFileSync} from 'node:child_process';
const generate = String.raw`
from pathlib import Path
import hashlib, urllib.request, json, wave, tempfile
from piper import PiperVoice, SynthesisConfig
import numpy as np

base = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/siwis/medium/'
with tempfile.TemporaryDirectory() as tmp:
    model = Path(tmp)/'fr_FR-siwis-medium.onnx'
    for name in [model.name, model.name+'.json']:
        with urllib.request.urlopen(base+name, timeout=80) as response:
            (Path(tmp)/name).write_bytes(response.read())
    if hashlib.sha256(model.read_bytes()).hexdigest() != 'b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef':
        raise ValueError("Unexpected voice model")
    voice = PiperVoice.load(str(model))
    rate = voice.config.sample_rate
    units = json.loads(Path('review/course-items.json').read_text())['listening']
    for unit in units.values():
        for key, _, script, *_ in unit['items']:
            for label, length, pause in [('normal',1.06,.42), ('slow',1.32,.68)]:
                config = SynthesisConfig(length_scale=length, noise_scale=.45, noise_w_scale=.45)
                samples = [np.zeros(int(.1*rate))]
                for sentence in script.replace('’',"'").split('. '):
                    if not sentence.endswith(('.', '?', '!')):
                        sentence += '.'
                    chunks = list(voice.synthesize(sentence, syn_config=config))
                    speech = np.concatenate([c.audio_float_array for c in chunks])
                    if len(speech)<.12*rate or not np.isfinite(speech).all() or np.max(np.abs(speech))<.01:
                        raise ValueError(key)
                    samples.extend([speech,np.zeros(int(pause*rate))])
                data = np.concatenate(samples)
                data = (data * (29000/np.max(np.abs(data)))).astype('<i2')
                with wave.open(f'public/review/course-audio/{key}-{label}.wav','wb') as output:
                    output.setparams((1,2,rate,0,'NONE','NONE'))
                    output.writeframes(data.tobytes())
                print(key,label,rate,round(len(data)/rate,2))
`;
execFileSync('uv',['run','--no-project','--with','piper-tts==1.3.0','python','-c',generate],{stdio:'inherit',env:{...process.env,UV_PYTHON_DOWNLOADS:'automatic',UV_PYTHON:'>=3.10,<3.14'}});
const page='public/review/listening-skills.html';
fs.writeFileSync(page,fs.readFileSync(page,'utf8').replace('音频是自编合成示范。','法语 AI 女声 · <a href="https://huggingface.co/rhasspy/piper-voices/blob/main/fr/fr_FR/siwis/medium/MODEL_CARD">Piper / SIWIS</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）。').replace('course-skills.js"','course-skills.js?v=siwis1"'));
const player='public/review/course-skills.js';
fs.writeFileSync(player,fs.readFileSync(player,'utf8').replaceAll(".wav'",".wav?v=siwis1'"));
