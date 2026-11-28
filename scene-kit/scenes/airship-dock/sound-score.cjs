const { DURATION, STORY_SECONDS, DOCK_Z, view, clamp }=require('./core.cjs');
const { flightPose, propellerDrive }=require('./flight.cjs');
const { rampCues }=require('./ramp.cjs');
const { berth, visits }=require('./dock.cjs');
const characters=require('./people.cjs');

const scale=DURATION/STORY_SECONDS;
const noop=()=>{};
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const spatial=([x,y,z])=>{
  const delta=[x-view.eye[0],y-view.eye[1],z+DOCK_Z-view.eye[2]];
  const distance=Math.hypot(...delta);
  const pan=clamp(dot(delta,view.right)/Math.max(4,distance*.60),-.92,.92);
  return { distance, pan };
};
const engines=visits.map((visit,i)=>{
  const frames=[];
  for(let t=visit.enter;t<=visit.exit+.001;t+=.10){
    const {offset:[x,y,z],yaw}=flightPose(t,visit);
    const arm=(i?-20.2:-17.55)+1.44+6.70;
    const source=[x-6.70+arm*Math.cos(yaw)+5.49*Math.sin(yaw),y+3.1,
      z+5.49*Math.cos(yaw)-arm*Math.sin(yaw)];
    const {distance,pan}=spatial(source);
    frames.push([t*scale,distance,pan,source[0],source[1],source[2]+DOCK_Z,propellerDrive(t,visit).rate]);
  }
  return {frames,i};
});

const steps=[];
const murmurs=[];
const baggage=[];
const heard=new Set();
const previous=new Map();
let moment=0;
const observe=(id,type,p,cycle,weight)=>{
  const foot=Math.floor(cycle*2);
  const prior=previous.get(id);
  previous.set(id,foot);
  if(prior===undefined||foot===prior||weight<.30||p[2]<=berth.hatch[2]) return;
  const {distance,pan}=spatial(p);
  const surface=p[2]<berth.toe[2]+.54?'steel':'wood';
  const gain=clamp(18/distance,.12,1.15)*weight;
  const position=[p[0],p[1]+.08,p[2]+DOCK_Z];
  steps.push({time:moment,pan,gain,weight,surface,type,position});
  if ((type==='case'||type==='cart'||type==='parcel')&&foot%(type==='cart'?3:7)===0) {
    baggage.push({time:moment+.055,pan,gain,type,surface,position:[position[0],position[1]+.66,position[2]]});
  }
  if(!heard.has(id)&&((type==='dog'&&distance<26)||(id.startsWith('liner')&&surface==='wood'&&distance<25))){
    heard.add(id);
    murmurs.push({time:moment,pan,gain,type,position:[position[0],position[1]+(type==='dog'?.65:1.7),position[2]]});
  }
};
const norm=v=>{const length=Math.hypot(...v);return length?v.map(x=>x/length):[1,0,0];};
const pose=characters({norm},{set:noop,child:noop},{box:noop,beam:noop,globe:noop,material:r=>({r}),lit:noop},observe);
for(let f=0;f<DURATION*60;f++){
  moment=f/60;
  pose(moment/scale,{rot:noop,mul:noop,id:noop});
}

const ramp=visits.map(v=>{
  const {opening,extending,retracting,closing}=rampCues(v);
  return {
    position:[berth.hatch[0],berth.hatch[1]-.1,berth.hatch[2]+DOCK_Z],
    receiver:[berth.toe[0],berth.toe[1],berth.toe[2]+DOCK_Z],
    latch:[opening[0],extending[1],retracting[1],closing[1]].map(t=>t*scale),
    rolls:[extending,retracting].map(span=>span.map(t=>t*scale)),
  };
});
process.stdout.write(JSON.stringify({duration:DURATION,engines,ramp,steps,murmurs,baggage}));
