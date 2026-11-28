export async function decodeTrack(ctx, path) {
  const response=await fetch(path,{cache:'no-cache'});
  if(!response.ok) throw new Error('Не загружается '+path);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

function point(node, values, at) {
  for (const [i,name] of ['positionX','positionY','positionZ'].entries())
    node[name].setValueAtTime(values[i],at);
}

function emitter(ctx,referenceDistance) {
  return new PannerNode(ctx,{panningModel:'HRTF',distanceModel:'inverse',
    refDistance:referenceDistance,rolloffFactor:1,maxDistance:280});
}

function engineAt(frames,time) {
  let a=0,b=frames.length-1;
  while(b-a>1){
    const m=Math.floor((a+b)/2);
    if(frames[m][0]<time) a=m;
    else b=m;
  }
  const start=frames[a], end=frames[b];
  const u=Math.max(0,Math.min(1,(time-start[0])/(end[0]-start[0])));
  return start.slice(3,6).map((n,i)=>n+(end[3+i]-n)*u);
}

export async function makeSpatialAudio(ctx,cycle,master) {
  const [score,bed,engineBank,foley]=await Promise.all([
    fetch('./audio-scene.json',{cache:'no-cache'}).then(r=>{if(!r.ok) throw new Error('Не загружается партитура'); return r.json();}),
    decodeTrack(ctx,'./audio-bed.wav'),
    decodeTrack(ctx,'./audio-engines.wav'),
    decodeTrack(ctx,'./audio-foley.wav'),
  ]);
  if(score.cycle!==cycle||Math.abs(bed.duration-cycle)>.001||Math.abs(engineBank.duration-cycle)>.001)
    throw new Error('Длительность звука не совпадает с циклом');
  const engineTracks=score.engines.map((frames,i)=>{
    const audio=ctx.createBuffer(1,engineBank.length,engineBank.sampleRate);
    audio.copyToChannel(engineBank.getChannelData(i),0);
    return {frames,audio};
  });
  const cues=score.cues;
  const playingCues=new Map();
  let engines=[],bedTrack;
  let index=0,lap=0,anchor,entered;
  const now=()=>ctx.currentTime;

  function loopTrack(audio) {
    const source=ctx.createBufferSource();
    source.buffer=audio;
    source.loop=true;
    return source;
  }

  function schedule(cue, when, seek=0) {
    const source=ctx.createBufferSource();
    source.buffer=foley;
    const pan=emitter(ctx,12);
    const volume=ctx.createGain();
    volume.gain.value=cue.gain??1;
    source.connect(volume).connect(pan).connect(master);
    const pos=cue.travel?cue.position.map((n,i)=>n+(cue.travel[i]-n)*seek/cue.length):cue.position;
    point(pan,pos,when);
    if(cue.travel)
      for(const [i,name] of ['positionX','positionY','positionZ'].entries())
        pan[name].linearRampToValueAtTime(cue.travel[i],when+cue.length-seek);
    playingCues.set(source,{volume,pan});
    source.onended=()=>{
      if (playingCues.delete(source)) {
        source.disconnect();
        volume.disconnect();
        pan.disconnect();
      }
    };
    source.start(when,cue.offset+seek,cue.length-seek);
  }

  function stop() {
    if (!bedTrack) return;
    bedTrack.stop();
    bedTrack.disconnect();
    bedTrack=null;
    for(const {source,filter,pan} of engines) {
      source.stop();
      source.disconnect();
      filter.disconnect();
      pan.disconnect();
    }
    engines=[];
    for(const [source,{volume,pan}] of playingCues) {
      source.onended=null;
      source.stop();
      source.disconnect();
      volume.disconnect();
      pan.disconnect();
    }
    playingCues.clear();
  }

  function start(when,offset) {
    stop();
    anchor=when;
    entered=offset;
    bedTrack=loopTrack(bed);
    bedTrack.connect(master);
    engines=engineTracks.map(({frames,audio})=>{
      const source=loopTrack(audio);
      const filter=new BiquadFilterNode(ctx,{type:'lowpass',Q:.18,frequency:600});
      const pan=emitter(ctx,27);
      source.connect(filter).connect(pan).connect(master);
      return {frames,source,filter,pan};
    });
    bedTrack.start(when,offset);
    for(const engine of engines) engine.source.start(when,offset);
    lap=0;
    index=cues.findIndex(cue=>cue.time>=offset);
    if(index<0) {index=0;lap=1;}
    for(const cue of cues) {
      const seek=offset-cue.time;
      if(seek>0&&seek<cue.length) schedule(cue,when,seek);
    }
  }

  function update(time, camera) {
    if (!bedTrack) return;
    const at=now();
    const listener=ctx.listener;
    point(listener,camera.eye,at);
    for(const [i,axis] of ['X','Y','Z'].entries()) {
      listener['forward'+axis].setValueAtTime(camera.forward[i],at);
      listener['up'+axis].setValueAtTime(camera.up[i],at);
    }
    for(const engine of engines) {
      const location=engineAt(engine.frames,time);
      point(engine.pan,location,at);
      const distance=Math.hypot(...location.map((value,i)=>value-camera.eye[i]));
      engine.filter.frequency.setTargetAtTime(Math.max(180,1250/(1+distance*.052)),at,.075);
    }
    while(cues[index]) {
      const cue=cues[index];
      const when=anchor+cue.time+cycle*lap-entered;
      if (when>at+.18) break;
      const seek=Math.max(0,at-when);
      if (seek<cue.length) schedule(cue,Math.max(at,when),seek);
      index=(index+1)%cues.length;
      if(index===0) lap++;
    }
  }

  return {start,stop,update};
}
