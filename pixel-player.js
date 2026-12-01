// Supply an audio URL and enhanced LRC here to make the track available to all visitors.
const track = {audioUrl: 'media/aurora-to-be-alright.mp3', lyricsUrl: 'media/aurora-to-be-alright.lrc'};
const timestamp = value => {
 const match=value.match(/^(\d+):(\d{2})(?:[.:](\d{1,3}))?$/);
 return match?Number(match[1])*60+Number(match[2])+Number('0.'+(match[3]||'0')):NaN;
};
export function parseLyrics(text){
 const lines=[];
 for(const source of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  const match=source.match(/^\[(\d+:\d{2}(?:[.:]\d{1,3})?)\](.*)$/);if(!match)continue;
  const start=timestamp(match[1]),body=match[2];if(!Number.isFinite(start))continue;
  const marks=[...body.matchAll(/<(\d+:\d{2}(?:[.:]\d{1,3})?)>([^<]*)/g)];
  const words=marks.map(mark=>({start:timestamp(mark[1]),text:mark[2]})).filter(word=>Number.isFinite(word.start)&&word.text.trim());
  if(words.length&&words.every((word,i)=>word.start>=start&&(!i||word.start>=words[i-1].start)))lines.push({start,words});
  else if(!marks.length)lines.push({start,words:body.trim()?[{start,text:body.trim()}]:[]});
 }
 return lines.sort((a,b)=>a.start-b.start);
}
function initialize(){
 const picture=document.querySelector('.about-image');if(!picture||document.querySelector('.pixel-player'))return;
 const companion=document.createElement('div');companion.className='about-companion';picture.before(companion);companion.append(picture);
 const panel=document.createElement('section');panel.className='pixel-player';panel.setAttribute('aria-label','Музыкальный плеер');
 panel.innerHTML=`<div class="pixel-header"><span>MY LITTLE RADIO</span><span class="pixel-heart" aria-hidden="true">♥</span></div>
 <div class="pixel-song"><span class="pixel-disc" aria-hidden="true"></span><div><h3 class="pixel-title">To Be Alright</h3><span class="pixel-artist">AURORA · a little comfort</span></div></div>
 <audio preload="metadata"></audio><input class="pixel-progress" aria-label="Перемотка песни" type="range" min="0" max="100" value="0" step="0.01" disabled>
 <div class="pixel-times"><span data-time>0:00</span><span data-duration>0:00</span></div>
 <div class="pixel-controls"><div class="pixel-buttons"><button type="button" class="pixel-button" data-restart aria-label="В начало песни" disabled>↺</button><button type="button" class="pixel-button pixel-play" data-play aria-label="Включить песню" disabled><span class="pixel-play-symbol" aria-hidden="true"></span></button></div><label aria-label="Громкость">♫ <input class="pixel-volume" type="range" aria-label="Громкость" min="0" max="1" step="0.05" value="0.7"></label></div>
 <div class="pixel-files"><label class="pixel-upload">+ Песня<input type="file" accept="audio/*" data-audio-file></label><label class="pixel-upload">+ Текст .lrc<input type="file" accept=".lrc,text/plain" data-lyrics-file></label></div>
 <p class="pixel-status" role="status">Выбери аудиофайл To Be Alright ♡ Файл останется на твоём устройстве.</p>
 <a class="pixel-source" href="https://genius.com/Aurora-to-be-alright-lyrics" target="_blank" rel="noopener noreferrer">Текст на Genius ↗</a>
 <div class="pixel-lyrics" hidden aria-label="Текст песни"></div>`;
 companion.append(panel);
 const q=selector=>panel.querySelector(selector),audio=q('audio'),play=q('[data-play]'),restart=q('[data-restart]'),progress=q('.pixel-progress'),lyrics=q('.pixel-lyrics'),status=q('.pixel-status');
 let lines=[],lineIndex=-1,objectUrl=null,frame=0;
 const format=time=>Number.isFinite(time)?Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'):'0:00';
 function sync(){
  q('[data-time]').textContent=format(audio.currentTime);q('[data-duration]').textContent=format(audio.duration);
  if(Number.isFinite(audio.duration)&&audio.duration>0){progress.value=audio.currentTime/audio.duration*100;progress.style.setProperty('--progress',progress.value+'%');}
  let index=-1;for(let i=0;i<lines.length;i++){if(lines[i].start>audio.currentTime)break;index=i;}
  if(index!==lineIndex){lineIndex=index;lyrics.replaceChildren();if(index>=0)for(const word of lines[index].words){const span=document.createElement('span');span.className='pixel-word';span.textContent=word.text;lyrics.append(span);}}
  if(index>=0){const words=lines[index].words;let active=-1;words.forEach((word,i)=>{if(word.start<=audio.currentTime)active=i;});[...lyrics.children].forEach((span,i)=>{span.classList.toggle('is-current',i===active);span.classList.toggle('is-sung',i<active);});}
  lyrics.hidden=audio.paused||audio.ended||index<0||!lines[index].words.length;
 }
 function tick(){sync();if(!audio.paused&&!audio.ended)frame=requestAnimationFrame(tick);}
 function playing(){const on=!audio.paused&&!audio.ended;panel.classList.toggle('is-playing',on);play.setAttribute('aria-label',on?'Приостановить песню':'Включить песню');cancelAnimationFrame(frame);if(on)tick();else sync();}
 function setSource(url){audio.pause();audio.src=url;audio.load();lineIndex=-1;lyrics.replaceChildren();sync();}
 play.onclick=async()=>{if(!audio.paused){audio.pause();return;}try{await audio.play();}catch{status.textContent='Не удалось включить аудио. Выбери доступный аудиофайл.';}};
 restart.onclick=()=>{audio.currentTime=0;sync();};progress.oninput=()=>{if(Number.isFinite(audio.duration)){audio.currentTime=Number(progress.value)/100*audio.duration;sync();}};
 q('.pixel-volume').oninput=event=>{audio.volume=Number(event.target.value);event.target.style.setProperty('--progress',audio.volume*100+'%');};audio.volume=.7;
 for(const event of ['play','pause','ended'])audio.addEventListener(event,playing);
 for(const event of ['timeupdate','seeked','loadedmetadata'])audio.addEventListener(event,sync);
 audio.addEventListener('loadedmetadata',()=>{play.disabled=false;restart.disabled=false;progress.disabled=!(audio.duration>0);});
 audio.addEventListener('error',()=>{play.disabled=true;progress.disabled=true;status.textContent='Не удалось загрузить песню. Попробуй обновить страницу.';});
 q('[data-audio-file]').onchange=event=>{const file=event.target.files[0];if(!file)return;if(file.size>100*1024*1024){status.textContent='Выбери аудиофайл до 100 МБ.';return;}if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(file);setSource(objectUrl);status.textContent='Песня выбрана. Нажми ▶, когда захочешь послушать ♡';};
 function loadLyrics(text){const parsed=parseLyrics(text);if(!parsed.length)throw Error('Нужен .lrc с временными метками строк или слов.');lines=parsed;lineIndex=-1;sync();status.textContent=track.audioUrl?'Нажми ▶ и побудь здесь немного ♡':parsed.some(line=>line.words.length>1)?'Текст готов. Слова засияют в такт песне ♡':'Текст готов. Подсветка будет построчной.';}
 q('[data-lyrics-file]').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>1024*1024)throw Error('Выбери текст до 1 МБ.');loadLyrics(await file.text());}catch(error){status.textContent=error.message;}};
 if(track.audioUrl){q('.pixel-files').hidden=true;status.textContent='Нажми ▶ и побудь здесь немного ♡';setSource(track.audioUrl);}
 if(track.lyricsUrl)fetch(track.lyricsUrl).then(r=>{if(!r.ok)throw Error();return r.text();}).then(loadLyrics).catch(()=>{status.textContent='Текст пока недоступен. Можно выбрать файл .lrc.';});
 window.addEventListener('pagehide',()=>{audio.pause();if(objectUrl)URL.revokeObjectURL(objectUrl);},{once:true});
}
if(document.querySelector('.about-image'))initialize();else{const observer=new MutationObserver(()=>{if(document.querySelector('.about-image')){observer.disconnect();initialize();}});observer.observe(document.body,{childList:true,subtree:true});}
