import { frame, init, surface } from 'vgpu';

import { loadScene } from './scene.js';
import { enableCameraControls, cameraListener, sceneCamera } from './camera-motion.mjs';
import { makeSpatialAudio, decodeTrack } from './spatial-audio.mjs';

const box=document.querySelector('.stage');
const canvas=box.querySelector('canvas');
const note=document.querySelector('.note');
const airship=box.dataset.profile==='airship';
const train=box.dataset.profile==='train';
const soundButton=document.querySelector('#sound');

function cameraRecorder() {
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Записать ракурс';
  button.hidden=true;
  const status=document.createElement('span');
  status.setAttribute('role','status');
  status.hidden=true;
  let visiblePose;

  button.addEventListener('click',async ()=>{
    if (!visiblePose) return;
    button.disabled=true;
    status.hidden=false;
    status.textContent='Запись…';
    try {
      if(box.dataset.record==='download') {
        const url=URL.createObjectURL(new Blob([JSON.stringify(visiblePose)+'\n'],{type:'application/json'}));
        const link=document.createElement('a');
        link.href=url;
        link.download='camera-view.jsonl';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        status.textContent='Ракурс скачан';
        return;
      }
      const response=await fetch('./camera-views',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(visiblePose),
      });
      if (!response.ok) throw new Error('Camera save failed: '+response.status);
      status.textContent='Ракурс записан';
    } catch(error) {
      status.textContent='Не удалось записать ракурс';
      console.error(error);
    } finally {
      button.disabled=false;
    }
  });
  return {
    button,status,
    setManual(manual) {
      button.hidden=!manual;
      status.hidden=true;
    },
    present(pose) {visiblePose=pose;},
  };
}

function enableSound(cycle, onReady) {
  if (!soundButton) return;
  soundButton.disabled=false;
  let audio, gain, muted=true;
  soundButton.addEventListener('click',async ()=>{
    soundButton.disabled=true;
    try {
      if (!audio) {
        audio=new AudioContext();
        await audio.resume();
        gain=audio.createGain();
        gain.gain.value=0;
        gain.connect(audio.destination);
        let sound;
        if (soundButton.dataset.spatial==='true') {
          sound=await makeSpatialAudio(audio,cycle,gain);
        } else {
          const track=await decodeTrack(audio,'./ambience.wav');
          if(Math.abs(track.duration-cycle)>.001) throw new Error('Длительность звука не совпадает с циклом');
          let source;
          sound={
            start(when,offset) {
              source=audio.createBufferSource();
              source.buffer=track;
              source.loop=true;
              source.connect(gain);
              source.start(when,offset);
            },
            stop() {
              if (!source) return;
              source.stop();
              source.disconnect();
              source=null;
            },
          };
        }
        onReady({
          start(offset) {
            const begins=audio.currentTime+.022;
            sound.start(begins,offset);
            return ()=>offset+Math.max(0,audio.currentTime-begins);
          },
          stop:sound.stop,
          update:sound.update,
        });

      }
      muted=!muted;
      gain.gain.setTargetAtTime(muted?0:1,audio.currentTime,.018);
      soundButton.setAttribute('aria-pressed',String(!muted));
      soundButton.textContent=muted?'Включить звук':'Выключить звук';
    } catch (error) {
      if (audio) await audio.close();
      audio=null;
      soundButton.textContent='Повторить загрузку звука';
      console.error(error);
    } finally {
      soundButton.disabled=false;
    }
  });
}

function playbackTimeline(cycle,start,began) {
  const panel=document.createElement('div');
  panel.className='timeline';
  const button=document.createElement('button');
  button.type='button';
  const range=document.createElement('input');
  range.type='range';
  range.min='0';
  range.max=String(cycle);
  range.step='0.01';
  range.setAttribute('aria-label','Позиция в сцене');
  const timeText=document.createElement('span');
  timeText.className='timeline-time';
  panel.append(button,range,timeText);

  const wrap=t=>(t%cycle+cycle)%cycle;
  const label=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  let position=wrap(start), anchor=began, paused=false, pointer=null, sound, audioClock;
  const playing=()=>!paused&&pointer===null;
  const time=now=>playing()?wrap(audioClock?audioClock():position+(now-anchor)/1000):position;
  function stop() {
    sound?.stop();
    audioClock=null;
  }
  function resume(now) {
    anchor=now;
    position=wrap(position);
    if (sound) audioClock=sound.start(position);
  }
  function display(t) {
    if (pointer===null) range.value=String(t);
    timeText.textContent=label(t)+' / '+label(cycle);
    range.setAttribute('aria-valuetext',label(t));
  }
  function toggleLabel() {
    button.textContent=paused?'Воспроизвести':'Пауза';
  }
  button.addEventListener('click',()=>{
    const now=performance.now();
    position=time(now);
    paused=!paused;
    if (playing()) resume(now);
    else stop();
    toggleLabel();
  });
  function seek(t,now) {
    stop();
    position=t;
    if (playing()) resume(now);
    display(position);
  }
  range.addEventListener('pointerdown',event=>{
    if (pointer!==null||event.button!==0) return;
    position=time(performance.now());
    pointer=event.pointerId;
    stop();
  });
  const finishScrub=event=>{
    if (event.pointerId!==pointer) return;
    pointer=null;
    if (playing()) resume(performance.now());
  };
  for(const name of ['pointerup','pointercancel'])
    window.addEventListener(name,finishScrub);
  range.addEventListener('input',()=>seek(Number(range.value),performance.now()));
  toggleLabel();
  display(position);
  return {
    panel,time,display,
    setSound(next) {
      const now=performance.now();
      position=time(now);
      sound=next;
      if (playing()) resume(now);
    },
    updateAudio(t,camera) {sound?.update?.(t,camera);},
  };
}

async function play() {
  const [gpu,scene,{createPainter}]=await Promise.all([
    init(),loadScene(box.dataset.model),import(airship?'./airship-painter.js':'./painter.js'),
  ]);
  const {header}=scene;
  const home={target:[...header.camTarget],distance:header.camDist};
  if (train) header.camDist=home.distance+5;
  const stage=surface(gpu,canvas,{autoResize:false,alphaMode:'opaque'});
  const painter=createPainter(gpu,scene);
  stage.resize([1920,1080]);
  painter.resize(1920,1080);
  await painter.compile(stage);
  const params=new URLSearchParams(location.search);
  const requestedStart=Number(params.get('t'));
  const start=Number.isFinite(requestedStart)?requestedStart:0;
  const began=performance.now();
  const cycle=header.loop;
  const timeline=playbackTimeline(cycle,start,began);
  enableSound(cycle,timeline.setSound);
  const cameraButton=document.createElement('button');
  cameraButton.type='button';
  cameraButton.disabled=true;
  const recorder=cameraRecorder();
  function previewCamera(header,home,seconds) {
    const a=2*Math.PI*seconds/header.loop;
    if (!train) return {yaw:header.camYaw+.12*Math.sin(a),pitch:header.camPitch,seconds};
    header.camDist=home.distance+5-1.15*Math.sin(a-.3);
    return {
      yaw:header.camYaw+.132*Math.sin(a)+.036*Math.sin(2*a+.4),
      pitch:header.camPitch+.026*Math.sin(a-.47)-.012*Math.cos(2*a),
      seconds,
    };
  }
  const automatic=airship?sceneCamera:previewCamera;
  const cameraAt=enableCameraControls(canvas,cameraButton,header,home,{
    manual:params.get('camera')==='manual',
    autoCamera:automatic,
    onModeChange(manual) {
      recorder.setManual(manual);
      note.textContent=manual?'Мышь или стрелки · поворот. Колесо или + / − · приближение.':
        'Живая 3D-сцена · петля '+cycle+' секунд';
    },
  });
  function draw(now) {
    const time=timeline.time(now);
    let frameTime=time;
    if (train) {
      const signed=time>cycle/2?time-cycle:time;
      if(Math.abs(signed)<.72) frameTime=time-.49*signed*(1-(signed/.72)**2)**2;
    }
    const pose=cameraAt(frameTime);
    timeline.display(time);
    timeline.updateAudio(time,cameraListener(header,pose));
    frame(gpu,f=>painter.encode(f,pose,stage));
    return {yaw:pose.yaw,pitch:pose.pitch,distance:header.camDist,target:[...header.camTarget]};
  }
  const firstPose=draw(began);
  await gpu.settled();
  recorder.present(firstPose);
  box.dataset.ready='true';
  canvas.setAttribute('aria-label',document.title);
  box.after(timeline.panel);
  note.after(cameraButton,recorder.button,recorder.status);
  cameraButton.disabled=false;

  let lastSlot=0;
  let inFlight=false;
  function tick(now) {
    const slot=Math.floor((now-began+1)*.030);
    if (!inFlight&&slot>lastSlot) {
      lastSlot=slot;
      inFlight=true;
      const drawnPose=draw(now);
      gpu.settled().then(()=>{
        recorder.present(drawnPose);
        inFlight=false;
      },error=>{
        note.textContent='WebGPU · '+error.message;
      });
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

play().catch(error=>{
  note.textContent='Не удалось запустить WebGPU · '+error.message;
  console.error(error);
});
