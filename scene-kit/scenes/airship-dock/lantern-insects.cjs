const { TAU, DURATION, night, ease } = require('./core.cjs');
const { daylight } = require('./time-of-day.cjs');
const { lamps, lampHeight } = require('./dock.cjs');

function lanternInsects(B, rig) {
  const insects=[];
  lamps.forEach(([x,z], index)=>{
    for(let i=0;i<3;i++){
      const firefly=i===2;
      const id='lantern-insect-'+index+'-'+i;
      const position=[x,lampHeight,z];
      const color=B.P[firefly?54:51];
      rig.own(id,()=>B.iso(...position,firefly?.053:.040,color,3,night));
      const spread=((index*3+i)*.61803399)%1;
      insects.push({id,position,firefly,phase:index*2.067+i*2.4,i,index,
        threshold:.51+.27*spread});
    }
  });
  return t=>{
    const w=TAU*t/DURATION;
    const darkness=daylight(t)[5];
    for(const {id,position:p,firefly,phase,i,index,threshold} of insects){
      const activity=ease(darkness,threshold,threshold+.18);
      const cycle=(t*(6+index%4)/DURATION+index*.61803399)%1;
      const fade=ease(cycle,.08,.30)*(1-ease(cycle,.38,.72));
      const glint=firefly?fade:.54+.31*Math.sin(w*(37+i)+phase);
      const visibility=activity*glint;
      if (visibility===0){
        // The rasterizer can still show a tiny splat as one pixel. Park it after fading.
        rig.set(id,[.004,0,0,0,.004,0,0,0,.004],p,[p[0],-500,p[2]]);
        continue;
      }
      const angle=w*(firefly?10+i:29+i*7)+phase;
      const scale=.004+.996*visibility;
      const radius=firefly?1.03+.32*Math.cos(3*w+phase):.54+i*.13;
      const x=p[0]+radius*Math.sin(angle)+.24*Math.sin(2*angle+phase);
      const y=p[1]+(firefly?.20:.30)+.36*Math.sin(angle+phase)+.17*Math.cos(2*angle);
      const z=p[2]+radius*Math.cos(angle)+.18*Math.sin(3*angle);
      rig.set(id,[scale,0,0,0,scale,0,0,0,scale],p,[x,y,z]);
    }
  };
}

module.exports=lanternInsects;
