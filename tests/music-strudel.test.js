const assert=require('node:assert/strict');
const test=require('node:test');
const {KIT}=require('..').load();

function fixture(){
  const writes=[], scores=[], routing=[];
  const context={state:'running',currentTime:0,createGain:()=>node('track')};
  function node(name){
    return {
      name,context,gain:{cancelScheduledValues(){},setTargetAtTime:value=>writes.push(value)},
      connect(target){routing.push([name,target.name]);return target;},
      disconnect(target){routing.push([name,'disconnect',target?.name]);},
    };
  }
  context.destination=node('speakers');
  const bus=node('music'), master=node('bulka');
  const state={started:false};
  const runtime={
    async initStrudel(options){
      assert.equal(options.audioContext,context);
      return {state,scheduler:{now:()=>4,cps:2},
        async evaluate(source,autostart){
          scores.push(source);
          assert.equal(autostart,false);
          return {};
        },
        async start(){state.started=true;},
        stop(){state.started=false;},
      };
    },
    async loadWorklets(){},
    getSuperdoughAudioController:()=>({output:{destinationGain:master}}),
    signal:sample=>sample,
    async evalScope(scope){this.scope=scope;},
  };
  return {context,bus,runtime,writes,scores,routing};
}

test('Strudel consumes scene cues and layer ramps on a host music bus',async()=>{
  const {context,bus,runtime,writes,scores,routing}=fixture();
  const production=KIT.music.production;
  assert.equal(typeof production.live.open,'function');
  const track=await production.strudel.open({runtime,context,destination:bus,resources:{
    menu:'menu source',race:intent=>intent.data.score,
  }});
  await track.dispatch([{kind:'music-cue',resource:'menu'}]);
  assert.equal(track.position(),2);
  assert.deepEqual(routing,[['bulka','disconnect','speakers'],['bulka','track'],['track','music']]);
  const layer=runtime.scope.inkControl('bass.traffic');
  await track.dispatch([{kind:'music-layer',part:'bass',factor:'traffic',gain:.2,ramp:4}]);
  context.currentTime=2;
  assert.equal(layer(),.6);
  context.currentTime=4;
  assert.equal(layer(),.2);
  await track.dispatch([{kind:'music-transition',resource:'race',data:{score:'race source'}}]);
  assert.deepEqual(scores,['menu source','race source']);
  track.stop();
  assert.equal(track.position(),0);
  assert.equal(writes.at(-1),0);
  track.dispose();
  await assert.rejects(track.play('closed'),/closed/);
});
