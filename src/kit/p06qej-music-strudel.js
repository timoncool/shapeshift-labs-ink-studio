// Play trusted Strudel projects in the host's Web Audio graph.
((K)=>{
  const P=K.procedural;
  const runtimes=new WeakMap();

  async function open({runtime,context,destination=context?.destination,resources={},onMarker}={}){
    if(!runtime?.initStrudel||!runtime?.loadWorklets||!runtime?.getSuperdoughAudioController)
      throw new TypeError('Music Production requires a Bulka @strudel/web runtime');
    if(!context?.createGain||destination?.context!==context)
      throw new TypeError('The Strudel destination must belong to the host AudioContext');

    let shared=runtimes.get(runtime);
    if(shared?.busy)throw new Error('This Strudel runtime already has a Music Production session');
    if(shared&&shared.context!==context&&shared.context.state!=='closed')
      throw new Error('This Strudel runtime is bound to another AudioContext');
    if(!shared||shared.context!==context){
      if(shared)runtime.setSuperdoughAudioController(null);
      shared={context};
      runtimes.set(runtime,shared);
    }
    shared.busy=true;
    const bindings=new Map(Object.entries(resources));
    const controls=new Map(), markerTimers=new Set();
    let generation=0, closed=false, level=1, queue=Promise.resolve();
    function controlAt(name,fallback,time){
      const control=controls.get(name);
      if(!control)return fallback;
      if(time>=control.end)return control.value;
      const mix=Math.max(0,(time-control.start)/(control.end-control.start));
      return control.from+(control.value-control.from)*mix;
    }
    function emitMarker(name,hap,time){
      if(!onMarker)return;
      const request=generation;
      const timer=setTimeout(()=>{
        markerTimers.delete(timer);
        if(!closed&&request===generation)
          onMarker({name,time,cycle:hap.whole.begin.valueOf()});
      },Math.max(0,(time-context.currentTime)*1000));
      markerTimers.add(timer);
    }
    let gate;
    try{
      if(context.state!=='running')await context.resume();
      if(!shared.repl){
        shared.repl=await runtime.initStrudel({audioContext:context,miniAllStrings:false});
        shared.master=runtime.getSuperdoughAudioController().output.destinationGain;
        shared.master.disconnect(context.destination);
      }
      if(!shared.ready){
        await runtime.loadWorklets();
        shared.ready=true;
      }
      await runtime.evalScope({
        inkControl:(name,fallback=1)=>runtime.signal(()=>controlAt(name,fallback,context.currentTime)),
        inkMarker:name=>runtime.pure({}).onSchedule((hap,time)=>emitMarker(name,hap,time),true),
      });
      gate=context.createGain();
      gate.gain.value=0;
      shared.master.connect(gate).connect(destination);
    }catch(error){
      shared.busy=false;
      throw error;
    }

    const {repl,master}=shared;
    function setGate(value){
      const now=context.currentTime;
      gate.gain.cancelScheduledValues(now);
      gate.gain.setTargetAtTime(value,now,.012);
    }
    function play(source){
      if(closed)return Promise.reject(new Error('Strudel session is closed'));
      if(typeof source!=='string'||!source.trim())return Promise.reject(new TypeError('A Strudel source string is required'));
      const request=++generation;
      const task=queue.then(async()=>{
        if(request!==generation)return false;
        if(context.state!=='running')await context.resume();
        if(request!==generation)return false;
        const pattern=await repl.evaluate(source,false);
        if(!pattern)throw repl.state.evalError??new Error('Strudel evaluation produced no pattern');
        if(request!==generation)return false;
        if(!repl.state.started)await repl.start();
        if(request!==generation){repl.stop();return false;}
        setGate(level);
        return true;
      });
      queue=task.catch(()=>{});
      return task;
    }
    function stop(){
      if(closed)return;
      generation++;
      for(const timer of markerTimers)clearTimeout(timer);
      markerTimers.clear();
      if(repl.state.started)repl.stop();
      setGate(0);
    }
    function dispose(){
      if(closed)return;
      stop();
      closed=true;
      master.disconnect(gate);
      gate.disconnect();
      void queue.then(()=>{shared.busy=false;});
    }
    function setControl(name,value,ramp=0){
      if(closed)return;
      if(typeof name!=='string'||!Number.isFinite(value)||!Number.isFinite(ramp)||ramp<0)
        throw new TypeError('Invalid Strudel control');
      const start=context.currentTime;
      controls.set(name,{from:controlAt(name,1,start),value,start,end:start+ramp});
    }
    async function dispatch(intents){
      if(closed)return;
      // An update can include both a transition and a related cue. The last
      // bound score wins, while every layer update is applied in order.
      let source;
      for(const intent of intents){
        if(intent.kind==='music-layer'){
          setControl(intent.factor===undefined?intent.part:intent.part+'.'+intent.factor,intent.gain,intent.ramp);
        }else if(intent.kind==='music-cue'||intent.kind==='music-transition'){
          const binding=bindings.get(intent.resource);
          if(binding!==undefined)source=typeof binding==='function'?binding(intent):binding;
        }
      }
      if(source!==undefined)return play(source);
    }
    return Object.freeze({
      play,stop,dispose,dispatch,setControl,
      setVolume(value){
        if(!Number.isFinite(value))throw new TypeError('Strudel volume must be a finite number');
        level=Math.max(0,Math.min(1,value));
        if(!closed&&repl.state.started)setGate(level);
      },
      position:()=>closed||!repl.state.started?0:Math.max(0,repl.scheduler.now())/repl.scheduler.cps,
    });
  }

  // Strudel's evaluator and clock use globals. Separate browser realms give
  // each track its own scheduler while sharing the host audio graph.
  function mixer({url,context,document:doc=globalThis.document}={}){
    if(!url||!doc?.body)throw new TypeError('A Strudel module URL and a mounted document are required');
    const moduleURL=new URL(url,doc.baseURI).href;
    const tracks=new Map();
    let disposed=false;
    async function createTrack(track,options){
      const {frame}=track;
      await new Promise((resolve,reject)=>{
        frame.onload=resolve;
        frame.onerror=()=>reject(new Error('Could not initialize a Strudel track'));
        // Superdough checks node types when it returns voices to its pool.
        // Use the host's constructors for nodes in the host's AudioContext.
        frame.srcdoc='<script>for(const name of ['+
          '"AudioNode","AudioParam","AudioScheduledSourceNode","AudioWorkletNode",'+
          '"ChannelMergerNode","ChannelSplitterNode","ConstantSourceNode","DelayNode",'+
          '"DynamicsCompressorNode","GainNode","OfflineAudioContext","StereoPannerNode","WaveShaperNode"'+
          '])globalThis[name]=parent[name];globalThis.inkStrudelRuntime=import('+
          JSON.stringify(moduleURL).replace(/</g,'\\u003c')+')<\/script>';
        doc.body.append(frame);
      });
      const runtime=await frame.contentWindow.inkStrudelRuntime;
      if(track.closed)throw new Error('Strudel track is closed');
      const session=await open({...options,runtime,context});
      if(track.closed){session.dispose();throw new Error('Strudel track is closed');}
      return session;
    }
    function openTrack(id,options){
      if(disposed)return Promise.reject(new Error('Strudel mixer is closed'));
      if(typeof id!=='string'||!id)return Promise.reject(new TypeError('A Strudel track ID is required'));
      if(tracks.has(id))return Promise.reject(new Error('Duplicate Strudel track '+id));
      const frame=doc.createElement('iframe');
      frame.hidden=true;
      frame.tabIndex=-1;
      frame.title='Strudel '+id;
      const track={frame};
      tracks.set(id,track);
      track.opening=createTrack(track,options).then(session=>{
        track.session=session;
        return session;
      }).catch(error=>{
        frame.remove();
        if(tracks.get(id)===track)tracks.delete(id);
        throw error;
      });
      return track.opening;
    }
    function closeTrack(id){
      const track=tracks.get(id);
      if(!track)return;
      track.closed=true;
      tracks.delete(id);
      if(track.session){track.session.dispose();track.frame.remove();}
      else void track.opening.catch(()=>{});
    }
    return Object.freeze({
      openTrack,closeTrack,
      dispose(){
        disposed=true;
        for(const id of tracks.keys())closeTrack(id);
      },
    });
  }

  P.musicProduction=Object.freeze({...P.musicProduction,strudel:Object.freeze({open,mixer})});
})(KIT);
