// Five unique positions from the first manual recording, in capture order.
const cameraTarget=[-3.070818666075402,2.655715808065842,21.436969196724664];
const cameraDistance=36.091823383230775;
const shots=[
  [0,.8385976079724076,.0016605077447420101],
  [40,.4658152010041707,.01301425374701868],
  [96,.7212753118562998,.3952583062865892],
  [125,.9937661052349858,.026260481319113505],
  [136,.806428724489107,.03004506331987239],
];
const shotCycle=144;
const keys=[...shots,[shotCycle,...shots[0].slice(1)]];
const slopes=shots.map(([at,...angles],i)=>
  angles.map((angle,axis)=>(keys[i+1][axis+1]-angle)/(keys[i+1][0]-at)));
const tangents=shots.map((_,i)=>{
  const before=slopes[(i+shots.length-1)%shots.length];
  return slopes[i].map((after,axis)=>{
    const previous=before[axis];
    return previous*after>0?2*previous*after/(previous+after):0;
  });
});

export function sceneCamera(header, _home, time) {
  const seconds=time%header.loop;
  const t=(seconds<0?seconds+header.loop:seconds)*shotCycle/header.loop;
  const next=keys.findIndex(([at])=>t<at);
  const segment=(next<0?keys.length-1:next)-1;
  const [start,...from]=keys[segment], [end,...to]=keys[segment+1];
  const duration=end-start, u=(t-start)/duration;
  const u2=u*u,u3=u2*u;
  const forward=tangents[segment], backward=tangents[(segment+1)%shots.length];
  const [yaw,pitch]=from.map((value,axis)=>value+(to[axis]-value)*(3*u2-2*u3)+
    duration*(forward[axis]*(u3-2*u2+u)+backward[axis]*(u3-u2)));
  header.camDist=cameraDistance;
  header.camTarget.splice(0,3,...cameraTarget);
  return {yaw,pitch,seconds:time};
}

export function cameraListener(header,pose) {
  const {yaw,pitch}=pose;
  const {camDist:distance,camTarget:aim}=header;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const forward=[-cp*sy,-sp,-cp*cy];
  return {eye:aim.map((value,i)=>value-forward[i]*distance),forward,up:[-sp*sy,cp,-sp*cy]};
}

export function enableCameraControls(canvas, button, header, home, {manual=false, onModeChange=()=>{},autoCamera=sceneCamera}={}) {
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const keys={
    ArrowLeft:[-.04,0,0],ArrowRight:[.04,0,0],
    ArrowUp:[0,.04,0],ArrowDown:[0,-.04,0],
    '+':[0,0,-.12],'=':[0,0,-.12],'-':[0,0,.12],
  };
  let view, pointer;

  function setMode(enabled) {
    manual=enabled;
    if (pointer) {
      if (canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
      pointer=null;
    }
    canvas.tabIndex=enabled?0:-1;
    canvas.style.cursor=enabled?'grab':'default';
    canvas.style.touchAction=enabled?'none':'pan-y';
    button.textContent=enabled?'Автооблёт':'Управлять камерой';
    onModeChange(enabled);
  }

  function move(yaw,pitch,zoom) {
    if (!view) return;
    view.yaw=clamp(view.yaw+yaw,header.camYaw-.43,header.camYaw+.43);
    view.pitch=clamp(view.pitch+pitch,-.18,.92);
    view.distance=clamp(view.distance*Math.exp(zoom),home.distance*.30,home.distance*1.55);
  }

  button.addEventListener('click',()=>setMode(!manual));
  canvas.addEventListener('pointerdown',event=>{
    if (!manual||pointer||event.button!==0) return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(pointer.id);
    canvas.style.cursor='grabbing';
    canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('pointermove',event=>{
    if (event.pointerId!==pointer?.id) return;
    const sensitivity=2.4/Math.max(320,canvas.clientWidth);
    move((event.clientX-pointer.x)*sensitivity,(event.clientY-pointer.y)*sensitivity,0);
    pointer.x=event.clientX;
    pointer.y=event.clientY;
  });
  const release=event=>{
    if (event.pointerId!==pointer?.id) return;
    pointer=null;
    canvas.style.cursor=manual?'grab':'default';
  };
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(name,release);
  canvas.addEventListener('wheel',event=>{
    if (!manual||event.ctrlKey) return;
    event.preventDefault();
    const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1);
    move(0,0,clamp(pixels*.0013,-.25,.25));
  },{passive:false});
  canvas.addEventListener('keydown',event=>{
    if (!manual||!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    move(...keys[event.key]);
  });
  setMode(manual);

  return function cameraAt(time) {
    if (!manual||!view) {
      const pose=autoCamera(header,home,time);
      view={...pose,target:[...header.camTarget],distance:header.camDist};
      return pose;
    }
    header.camDist=view.distance;
    header.camTarget.splice(0,3,...view.target);
    return {yaw:view.yaw,pitch:view.pitch,seconds:time};
  };
}
