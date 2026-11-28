const { TAU, DOCK_Z, clamp, ease, lerp, mix, phase } = require('./core.cjs');
const { berth } = require('./dock.cjs');

function characters(B, rig, T, observe) {
  const { material, lit, box, globe, beam } = T;
  const cloth = {
    gold: material([48,49,50,29,30]),
    teal: material([17,18,39,40,41]),
    navy: material([38,39,40,41]),
    wine: material([56,57,58,59]),
    cream: material([42,43,44,45,46]),
    gray: material([56,24,25,26,27]),
  };
  const pants = material([56,24,25,26]);
  const leather = material([24,25,26,60,61]);
  const wood = material([25,27,28,29,30]);
  const rim = material([27,28,29,61,62]);
  const skin = material([28,60,61,62,63]);
  const white = material([43,44,46,47]);
  const eye = material([56,24]);
  const accent = material([27,48,49,50]);
  const faceTones=[
    material([28,60,61,62]),skin,material([29,61,62,63]),
  ];
  const cheek=[29,61,62,63];
  const eyeTone=[27,28,60];
  const hairTone=[25,27,28];
  const grayStubble=[27,42,43];
  const actors = [];
  const offscreen = [-200,0,150];

  function crate(p, r, id) {
    box(p,r,wood,id,.064);
    for (const z of [-1,1]) {
      const front = p[2]+z*(r[2]+.016);
      for (const y of [-1,1]) box([p[0],p[1]+y*(r[1]-.055),front],[r[0],.052,.035],rim,id,.045);
      for (const x of [-1,1]) box([p[0]+x*(r[0]-.049),p[1],front],[.047,r[1],.033],rim,id,.045);
      beam([p[0]-r[0]+.045,p[1]-r[1]+.061,front],
        [p[0]+r[0]-.045,p[1]+r[1]-.061,front],.044,.027,rim,id,.046);
      box([p[0]+.06,p[1]+.055,front+z*.038],[.125,.068,.018],white,id,.043);
    }
  }

  function person(spec) {
    const { id, type, outfit, facialHair } = spec;
    const attendant = type === 'attendant';
    const lady = type === 'lady'||attendant;
    const child = type === 'child';
    const load = type === 'crate' || type === 'cart' || type === 'parcel';
    const uniform = cloth[outfit];
    // Arcade figures keep the hat, luggage and carrying poses readable at stream size.
    const scale = (spec.size || 1) * 1.11;
    const point = (x,y,z) => [x*scale,y*scale,z*scale];
    const shape = (x,y,z,rx,ry,rz,m,key=id) => globe(point(x,y,z),point(rx,ry,rz),m,key,.054);
    const block = (x,y,z,rx,ry,rz,m,key=id,extra) => box(point(x,y,z),point(rx,ry,rz),m,key,.061,extra);
    const legY = .91 * scale;
    const footLength = .72 * scale;
    shape(-.015,1.39,0,.245,.50,.32,uniform);
    shape(-.05,1.02,0,.29,.23,lady?.35:.28,uniform);
    if (lady){
      block(-.075,.90,0,.32,.31,.33,uniform,id,{rd:.19});
      block(-.05,.663,0,.33,.104,.36,uniform,id,{rd:.085});
    }
    shape(.015,1.79,0,.20,.16,.20,uniform);
    const headY=child?1.99:2.035;
    const headSize=child?[.195,.198,.19]:lady?[.168,.178,.148]:[.178,.202,.167];
    const faceTone=faceTones[actors.length%faceTones.length];
    const eyesY=child?.006:.046;
    const eyesZ=child?.104:.092;
    const noseX=.057+headSize[0]-.008;
    const portrait=material(faceTone.r,{rf(x,y,z){
      const front=x/scale;
      const height=y/scale-headY;
      const side=Math.abs((z-DOCK_Z)/scale);

      if (front<-.012 && height>.033+Math.max(0,front+.09)*.65) return hairTone;
      if (front>.137 && ((height-eyesY)/.023)**2+((side-eyesZ)/.037)**2<1) return eyeTone;
      if (front>.145 && facialHair==='moustache' &&
          ((height+.065+side*.17)/.019)**2+((side-.04)/.044)**2<1) return eyeTone;
      if (front>.115 && facialHair==='beard' &&
          ((height+.145)/.060)**2+(side/.098)**2<1) return outfit==='gray'?grayStubble:hairTone;
      if ((child||lady) && front>.07 && height>-.039 && height<.018 && side>eyesZ) return cheek;
      return faceTone.r;
    }});
    globe(point(.057,headY,0),point(...headSize),portrait,id,.026);
    globe(point(noseX,headY-.022,0),point(child?.036:.049,.039,.046),faceTone,id,.026);
    shape(.042,headY-.194,0,.092,.084,.092,faceTone);
    if (type==='case'&&outfit==='navy'){
      for(const side of [-1,1])
        shape(.128,1.704,side*.077,.064,.043,.048,cloth.cream);
    } else if(type==='case'){
      shape(.197,1.645,.083,.027,.042,.036,accent);
    } else if(type==='lady'&&outfit==='wine'){
      shape(.195,1.654,.091,.034,.041,.030,accent);
    } else if(type==='lady'&&outfit==='cream'){
      shape(.132,1.724,0,.074,.035,.105,cloth.navy);
    }
    if (attendant) {
      shape(.090,1.679,0,.13,.046,.199,white);
      shape(.197,1.645,.041,.039,.064,.044,cloth.wine);
      for(const h of [1.19,1.35,1.50])
        shape(.19,h,.075,.031,.032,.026,lit(50));
      shape(.008,2.235,0,.205,.062,.213,cloth.navy);
      shape(-.009,2.306,0,.161,.075,.170,cloth.navy);
      shape(.145,2.286,0,.024,.043,.05,lit(50));
    } else if (lady){
      if(outfit==='wine') shape(-.186,headY+.093,0,.084,.11,.151,leather);
      shape(.005,2.21,0,.255,.087,.337,uniform);
      shape(.01,2.29,0,.167,.101,.194,uniform);
      shape(.006,2.247,0,.179,.029,.199,accent);
    } else if (child) {
      const cap=outfit==='teal'?cloth.wine:cloth.teal;
      shape(.00,2.21,0,.223,.098,.224,cap);
      block(.136,2.152,0,.149,.026,.163,cap,id,{rd:.055});
      if(outfit==='teal') {
        for(const side of [-1,1])
          shape(.179,1.535,side*.135,.04,.043,.034,cloth.gold);
      }
      block(-.263,1.46,0,.153,.278,.28,cloth.navy,id,{rd:.11});
      block(-.369,1.49,.077,.068,.11,.175,rim,id,{rd:.052});
    } else {
      shape(-.006,2.222,0,.224,.050,.238,leather);
      shape(.007,2.269,0,.166,type==='case'?.119:.073,.177,leather);
      if(type==='case') shape(.012,2.242,0,.177,.025,.183,accent);
      if(load) block(.141,2.208,0,.132,.021,.134,uniform,id,{rd:.05});
    }

    for(const side of [-1,1]){
      const arm=id+'-arm'+side;
      const shoulder=point(-.02,1.65,side*.263);
      if (load){
        beam(shoulder,point(.21,1.33,side*.36),.103,.093,uniform,arm,.060);
        beam(point(.21,1.33,side*.36),point(.52,1.16,side*.335),.091,.086,uniform,arm,.054);
        shape(.545,1.145,side*.333,.087,.073,.083,skin,arm);
      } else {
        beam(shoulder,point(.047,1.06,side*.33),.098,.089,uniform,arm,.057);
        shape(.065,1.017,side*.334,.076,.087,.073,skin,arm);
      }
      const leg=id+'-leg'+side;
      const shoe=id+'-shoe'+side;
      const z=side*.145;
      beam(point(0,.92,z),point(0,.17,z),.116,.115,lady?uniform:pants,leg,.064);
      block(.103,.095,z,.188,.092,.108,leather,shoe,{rd:.051});
      block(.119,.037,z,.188,.024,.109,eye,shoe);
      if (type==='case'&&side===-1){
        block(.105,.66,-.51,.36,.28,.133,spec.caseColor==='gold'?rim:leather,arm,{rd:.062});
        block(.105,.948,-.469,.092,.055,.043,rim,arm);
        for(const x of [-.11,.275])
          block(x,.66,-.654,.029,.272,.022,spec.caseColor==='gold'?leather:rim,arm);
        box(point(.105,.735,-.655),point(.065,.039,.022),white,arm,.032);
      }
      if(lady&&!attendant&&side===-1){
        block(.08,.80,-.445,.17,.17,.082,outfit==='cream'?cloth.wine:rim,arm,{rd:.056});
        block(.073,.961,-.399,.059,.071,.035,rim,arm);
      }
    }
    if (type==='crate') crate(point(.69,1.24,0),point(.36,.34,.46),id);
    if (type==='parcel') {
      block(.66,1.22,0,.33,.27,.42,cloth.teal,id,{rd:.089});
      for (const z of [-.26,.26])
        block(.69,1.24,z,.345,.271,.026,leather,id,{rd:.049});
      block(.91,1.20,.015,.028,.08,.21,rim);
    }
    if (type==='cart') {
      const cart=id+'-cart';
      block(.99,.30,0,.54,.082,.54,cloth.navy,cart);
      block(.99,.29,.504,.51,.045,.025,rim,cart);
      beam(point(.515,1.18,-.33),point(.754,.38,-.33),.043,.049,leather,cart,.055);
      beam(point(.515,1.18,.33),point(.754,.38,.33),.043,.049,leather,cart,.055);
      beam(point(.515,1.18,-.39),point(.515,1.18,.39),.041,.041,leather,cart,.046);
      crate(point(1.01,.61,0),point(.42,.235,.43),cart);
      crate(point(1.03,1.035,.11),point(.32,.199,.31),cart);
      for (const x of [.58,1.35]) for(const z of [-.43,.43]){
        const key=cart+'-wheel-'+x+'-'+z;
        shape(x,.181,z,.18,.18,.065,eye,key);
        shape(x,.181,z,.115,.115,.073,rim,key);
        for(const dy of [-.079,.079])block(x,.181+dy,z,.014,.031,.075,accent,key);
      }
    }

    const exitTime=spec.end+(attendant?0:spec.near?3.3:2.5);
    actors.push({ ...spec, end:exitTime, lady,load, scale, legY, footLength });
  }


  person({id:'freight-a',type:'crate',outfit:'gold',start:24.8,end:45.0,lane:-.58,pause:.48,facialHair:'moustache'});
  person({id:'freight-b',type:'cart',outfit:'navy',start:26.6,end:56.4,size:1.02,lane:.60,pause:.45,near:true,facialHair:'beard'});
  person({id:'freight-c',type:'parcel',outfit:'teal',start:31.8,end:51.6,size:.97,lane:-.66,pace:.74});
  person({id:'freight-d',type:'crate',outfit:'wine',start:33.3,end:54.7,size:1.10,lane:.59,pace:1});
  person({id:'liner-attendant',type:'attendant',outfit:'navy',start:76.6,end:104.7,post:82.4,back:98.8,
    size:.99,lane:-.57,pace:.88});
  person({id:'liner-a',type:'lady',outfit:'wine',start:80.9,end:102.3,lane:-.66,pause:.52});
  person({id:'liner-b',type:'case',outfit:'navy',start:82.4,end:109.0,size:1.07,lane:.62,caseColor:'gold',near:true,facialHair:'moustache'});
  person({id:'liner-c',type:'lady',outfit:'cream',start:84.0,end:105.7,size:.96,lane:.58,pace:.88});
  person({id:'liner-child',type:'child',outfit:'teal',start:84.8,end:111.2,size:.70,lane:-.53,pace:.66,near:true});
  person({id:'liner-d',type:'case',outfit:'gray',start:87.1,end:108.9,size:1.04,lane:.46,pace:.91,facialHair:'beard'});
  person({id:'liner-e',type:'lady',outfit:'teal',start:89.0,end:111.6,size:.92,lane:-.66,pace:1.04});
  person({id:'liner-child-b',type:'child',outfit:'cream',start:90.3,end:115.0,size:.66,lane:.56,pace:.78,near:true});

  function route(points) {
    const lengths = points.slice(1).map((p,i)=>Math.hypot(...p.map((x,k)=>x-points[i][k])));
    const max=lengths.reduce((a,b)=>a+b,0);
    function sample(distance){
      const d0=clamp(distance,0,max);
      let d=d0;
      let segment=0;
      while(segment<lengths.length-1 && d>lengths[segment]){d-=lengths[segment];segment++;}
      return lerp(points[segment],points[segment+1],d/lengths[segment]);
    }
    return {max,sample};
  }

  function crossing(lane=0, near=false, attendant=false) {
    const offset=([x,y,z])=>[x+lane,y,z];
    const [x,y]=berth.hatch;
    const cabin=[[x+3.30,y,1.21+lane*.26],[x+.82+lane*.35,y,1.31+lane*.17],[x+lane,y,2.52]];
    const ramp=[...cabin,offset(berth.hatch),offset(berth.toe)];
    if(attendant) return route([...ramp,[-11.64,.06,13.38],[-12.76,.06,14.88]]);
    ramp.push([-9.45+lane*1.2,.06,16.3-lane*.35],[-6.18+lane*.7,.06,19.95-lane*.25]);
    if (near) return route([...ramp,[-3.3,.06,20.8+lane*.57],[2,.06,21.44+lane*.76],
      [8.5,.06,21.25+lane*.70],[14.2,.06,21.27+lane*.74],[20.3,.06,22.05+lane*.62],
      [23.6,.06,23.3+lane*.63],[25.4+lane*.40,.06,31.6+lane*.5]]);
    return route([...ramp,
      [-7.18-lane*.65,.06,23.28+lane],[-12.1+lane,.06,29.8+1.8*lane],
      [-12.6+lane,.06,40.0+lane]]);
  }

  function distanceAt(t, actor) {
    const {start,end,pause,line,post,back}=actor;
    if(post) return line.max*(ease(t,start,post)-ease(t,back,end));
    const u=phase(t,start,end);
    if (!pause) return line.max*u;
    const halt=start+(end-start)*pause;
    const stop=ease(t,halt-.55,halt+.24)-ease(t,halt+.30,halt+1.09);
    const delay=.026*stop;
    return line.max*clamp(u-delay);
  }
  for (const actor of actors) actor.line=crossing(actor.lane,actor.near,Boolean(actor.post));

  function dog(id, size, coat, contrast, collar, start, end, lane) {
    const p=(x,y,z)=>[x*size,y*size,z*size];
    const oval=(x,y,z,rx,ry,rz,mat,key=id)=>globe(p(x,y,z),p(rx,ry,rz),mat,key,.044);
    const joint=p(.36,.58,0);
    const tail=p(-.50,.58,0);
    oval(-.06,.52,0,.52,.24,.216,coat);
    oval(.25,.53,0,.265,.251,.23,contrast);
    const head=id+'-head';
    const dogFace=material(coat.r,{rf(x,y,z){
      const front=x/size;
      const height=y/size;
      const side=Math.abs((z-DOCK_Z)/size);
      if (front>.50 && side>.086 && ((front-.574)/.051)**2+((height-.727)/.029)**2<1)
        return eyeTone;
      if (front>.575 && height<.69) return contrast.r;
      return coat.r;
    }});
    globe(p(.47,.681,0),p(.239,.202,.169),dogFace,head,.031);
    oval(.655,.620,0,.172,.115,.126,contrast,head);
    oval(.798,.654,0,.051,.043,.076,eye,head);
    for (const side of [-1,1]) {
      oval(.407,.758,side*.135,.106,.127,.073,coat,head);
    }
    oval(.305,.61,0,.065,.19,.177,collar);
    oval(.31,.525,.178,.036,.046,.025,lit(51));
    beam(tail,p(-.77,.78,0),.056,.052,coat,id+'-tail',.038);
    oval(-.80,.81,0,.11,.058,.065,contrast,id+'-tail');
    const legs=[];
    for(const x of [-.34,.30]) for(const side of [-1,1]){
      const z=side*.135;
      const key=id+'-leg-'+legs.length;
      const root=p(x,.48,z);
      beam(root,p(x-.051,.088,z),.065,.062,coat,key,.043);
      oval(x,.078,z,.102,.063,.067,contrast,key);
      legs.push({key,root,offset:(x<0)===(side<0)?0:Math.PI});
    }
    return {id,joint,tail,legs,start,end:end+3.3,line:crossing(lane,true)};
  }
  const dogs=[
    dog('liner-dog-a',1.0,rim,white,cloth.wine,86.0,111.6,.50),
    dog('liner-dog-b',.86,leather,skin,cloth.teal,91.0,115.7,-.74),
  ];
  function doorwayScale(position) {
    const scale=.90+.10*ease(position[2],berth.hatch[2]-.35,berth.hatch[2]+1.01);
    return [scale,0,0,0,scale,0,0,0,scale];
  }

  return (t,M) => {
    for(const [index,a] of actors.entries()){
      const {id,type,start,end,scale,lady,load,legY,footLength,post,back,line}=a;
      const shown=t>=start && t<=end;
      const walking=shown&&(!post||t<post||t>back);
      const returnTrip=back&&t>=back;
      const distance=distanceAt(t,a);
      const p=shown?line.sample(distance):offscreen;
      const ahead=line.sample(distance+.23), behind=line.sample(distance-.23);
      const direction=B.norm([ahead[0]-behind[0],0,ahead[2]-behind[2]]);
      const routeYaw=Math.atan2(-direction[2],direction[0]);
      const awaiting=post?ease(t,post-.79,post)-ease(t,back-.55,back+.32):0;
      const reverse=post?Math.PI*ease(t,back-.55,back+.32):0;
      const rot=M.rot([0,1,0],routeYaw+awaiting*1.45+reverse);
      const stride=(type==='crate'?1.42:type==='cart'?1.59:1.72)*scale*(a.pace||1);
      const travel=(returnTrip?line.max*2-distance:distance) / stride + .23*index;
      const speed=(distanceAt(t+.06,a)-distanceAt(t-.06,a))/.12;
      const weight=walking?clamp(Math.abs(speed)/.94)*ease(t,start,start+.4)*(1-ease(t,end-.55,end)):0;
      const bob=weight*(type==='child'?.075:.037)*scale*(1-Math.cos(TAU*2*travel));
      if (observe&&walking) observe(id,type,p,travel,weight);
      rig.set(id,M.mul(rot,doorwayScale(p)),[0,0,0],[p[0],p[1]+bob,p[2]]);
      for (const side of [-1,1]){
        const step=(travel+(side===1?.5:0))%1;
        const stance=.57;
        const shift=weight*stride*(step<stance?stance/2-step:mix(-stance/2,stance/2,(step-stance)/(1-stance)));
        const lift=weight*scale*(step<stance?0:.22*Math.sin(Math.PI*(step-stance)/(1-stance)));
        const cross=side*.145*scale;
        const foot=shown?line.sample(distance+(returnTrip?-shift:shift)):p;
        const footY=foot[1]-p[1]+lift-bob;
        const hip=[0,legY,cross];
        const legTilt=Math.atan2(shift,Math.max(.22,legY-footY-.17*scale));
        const legLength=Math.hypot(shift,legY-footY-.17*scale) / footLength;
        const stretch=[1,0,0,0,legLength,0,0,0,1];
        rig.child(id+'-leg'+side,id,M.mul(M.rot([0,0,1],legTilt),stretch),hip);
        rig.child(id+'-shoe'+side,id,M.rot([0,0,1],.06*weight*Math.sin(TAU*step)),
          [0,0,cross],[shift,footY,cross]);
        const hand=[-.02*scale,1.65*scale,side*.263*scale];
        const armTilt=load?0:weight*(side===-1&&type==='case'?.10:.43)*Math.sin(TAU*step+.21);
        rig.child(id+'-arm'+side,id,M.rot([0,0,1],armTilt),hand);
      }
      if(type==='cart'){
        const cart=id+'-cart';
        const grade=Math.atan2(ahead[1]-behind[1],Math.hypot(ahead[0]-behind[0],ahead[2]-behind[2]));
        rig.child(cart,id,M.rot([0,0,1],grade),[0,0,0],[0,-bob,0]);
        for(const x of [.58,1.35]) for(const z of [-.43,.43])
          rig.child(cart+'-wheel-'+x+'-'+z,cart,M.rot([0,0,1],-distance/(.18*scale)),[x*scale,.181*scale,z*scale]);
      }
    }
    for (const animal of dogs) {
      const {id,joint,tail,legs,line,start,end}=animal;
      const shown=t>=start&&t<=end;
      const u=phase(t,start,end);
      const distance=line.max*(u+.18*u*(1-u)*Math.sin(u*TAU*2));
      const p=shown?line.sample(distance):offscreen;
      const ahead=line.sample(distance+.20), behind=line.sample(distance-.20);
      const pitch=Math.atan2(ahead[1]-behind[1],Math.hypot(ahead[0]-behind[0],ahead[2]-behind[2]));
      const yaw=Math.atan2(behind[2]-ahead[2],ahead[0]-behind[0]);
      const step=distance*TAU/.74;
      const bob=shown?.019*(1-Math.cos(step*2)):0;
      if (observe&&shown) observe(id,'dog',p,step/TAU,1);
      const rotation=M.mul(M.rot([0,1,0],yaw),M.rot([0,0,1],pitch));
      rig.set(id,M.mul(rotation,doorwayScale(p)),[0,0,0],[p[0],p[1]+bob,p[2]]);
      for (const leg of legs) rig.child(leg.key,id,M.rot([0,0,1],.49*Math.sin(step+leg.offset)),leg.root);
      rig.child(id+'-head',id,M.rot([0,1,0],.19*Math.sin(step*.29)),joint);
      rig.child(id+'-tail',id,M.rot([0,1,0],.61*Math.sin((t-start)*13.7)),tail);
    }
  };
}

module.exports = characters;
