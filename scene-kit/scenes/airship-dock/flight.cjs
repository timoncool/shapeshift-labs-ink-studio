const { lerp, ease, mix, phase, STORY_SECONDS, view, DOCK_Z } = require('./core.cjs');

// Departure and approach connect on an arc entirely outside the frame.
const inbound=[-192,4,20], outbound=[150,24,-200], docked=[0,0,0];
const roofWest=[-210,170,30], roofEast=[110,186,-235];

function cubic(a,b,c,d,u) {
  return lerp(lerp(lerp(a,b,u),lerp(b,c,u),u),lerp(lerp(b,c,u),lerp(c,d,u),u),u);
}

const approach=u=>cubic(inbound,[-126,9,-22],[-38,1.7,-15],docked,u);
const departureGuide=[23,0,0], turnGuide=[86,9,-38];
function departurePose(u) {
  const a=lerp(docked,departureGuide,u), b=lerp(departureGuide,turnGuide,u);
  const c=lerp(turnGuide,outbound,u);
  const behind=lerp(a,b,u), ahead=lerp(b,c,u);
  const [x,y,z]=ahead.map((value,i)=>value-behind[i]);
  return {offset:lerp(behind,ahead,u),yaw:Math.atan2(-z,x),pitch:Math.atan2(y,Math.hypot(x,z))};
}
const exitPose=departurePose(1);
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function projectedEnd([x,y,z],yaw,end) {
  const delta=[x-6.70+end*Math.cos(yaw)-view.eye[0],y+9.22-view.eye[1],z+DOCK_Z-end*Math.sin(yaw)-view.eye[2]];
  return dot(delta,view.right)/dot(delta,view.forward);
}
const sampleCount=96;
const track=end=>Array.from({length:sampleCount+1},(_,index)=>end(index/sampleCount));
const bowTrack=track(u=>projectedEnd(approach(u),.27*(1-u),23));

// Acceleration and braking occupy only the ends of the shot. Inverting the
// projected curve keeps perspective from causing a surge halfway across.
function traverse(u,start,stop) {
  const integrated=u<start ? u*u/(2*start) :
    u<=1-stop ? u-start/2 :
    1-(start+stop)/2-(1-u)**2/(2*stop);
  return integrated/(1-(start+stop)/2);
}

function curveAt(track,target) {
  let a=0,b=sampleCount;
  while(b-a>1) {
    const m=Math.floor((a+b)/2);
    if (track[m]<target) a=m;
    else b=m;
  }
  return (a+phase(target,track[a],track[b]))/sampleCount;
}

function flightPose(t,visit) {
  if(t>=visit.enter && t<visit.settle) {
    const progress=traverse(phase(t,visit.enter,visit.settle),.10,.22);
    const u=curveAt(bowTrack,mix(bowTrack[0],bowTrack[sampleCount],progress));
    return {
      offset:approach(u),
      yaw:mix(.27,0,u), pitch:mix(.036,0,u),
    };
  }
  if(t>=visit.settle && t<visit.leave) return {offset:docked,yaw:0,pitch:0};
  if(t>=visit.leave && t<=visit.exit) {
    return departurePose(traverse(phase(t,visit.leave,visit.exit),.35,.16));
  }
  const elapsed=(t-visit.exit+STORY_SECONDS)%STORY_SECONDS;
  const window=(visit.enter-visit.exit+STORY_SECONDS)%STORY_SECONDS;
  const u=phase(elapsed,0,window);
  const offset=u<.25?lerp(outbound,roofEast,ease(u,0,.25)):
    u<.72?lerp(roofEast,roofWest,ease(u,.25,.72)):lerp(roofWest,inbound,ease(u,.72,1));
  return {offset,yaw:mix(exitPose.yaw,.27,u),pitch:mix(exitPose.pitch,.036,u)};
}

function propellerDrive(t,visit) {
  const brake=3.2, spool=2.6;
  const run=Math.max(0,Math.min(t,visit.settle)-visit.enter);
  const braking=phase(t,visit.settle-brake,visit.settle);
  const starting=phase(t,visit.leave,visit.leave+spool);
  const smoothIntegral=u=>u*u*u*(1-.5*u);
  const turns=run-brake*smoothIntegral(braking)+spool*smoothIntegral(starting)+Math.max(0,t-visit.leave-spool);
  const flying=t>=visit.enter&&t<=visit.exit;
  const rate=flying?(t<visit.settle?1-ease(braking,0,1):ease(starting,0,1)):0;
  return {turns,rate};
}

module.exports={flightPose,propellerDrive};
