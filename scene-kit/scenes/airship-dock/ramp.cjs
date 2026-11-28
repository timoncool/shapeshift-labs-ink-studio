const { ease, lerp, phase } = require('./core.cjs');

function buildRamp(B, T, parent, berth, halfWidth, materials) {
  const { box, beam, globe } = T;
  const { deck, seam, frame, rail, iron } = materials;
  const { hatch, toe } = berth;
  const along=B.norm(toe.map((value,i)=>value-hatch[i]));
  const up=[0,along[2],-along[1]];
  const axes=[[1,0,0],up,along];
  const span=Math.hypot(...toe.map((value,i)=>value-hatch[i]));
  const point=(u,x=0,y=0)=>lerp(hatch,toe,u).map((value,i)=>value+up[i]*y+(i===0?x:0));
  const overlap=.082;
  const length=(1+2*overlap)/3;
  const travel=length-overlap;
  const sections=Array.from({length:3},(_,i)=>({
    id:parent+'-ramp-'+i,
    start:travel*i,
    end:travel*i+length,
    stowed:-.055-.019*i,
    width:halfWidth-.12*i,
  }));

  // The fixed roller guides at the hatch carry the nested beams.
  for (const side of [-1,1]) {
    const x=side*(halfWidth-.10);
    box(point(-.022,x,-.112),[.21,.182,.36],frame,parent,.054,{ax:axes});
    box(point(.003,x,-.16),[.15,.118,.285],seam,parent,.053,{ax:axes});
    globe(point(.012,x+side*.19,-.065),.096,seam,parent,.046);
  }

  for (const [i,{id,start,end,width}] of sections.entries()) {
    const floor=-.027*(2-i);
    const middle=(start+end)*.5;
    box(point(middle,0,floor-.053),[width-.072,.053,length*span*.5],deck,id,.063,{ax:axes});
    for (const u of [start+.024,middle,end-.034])
      box(point(u,0,floor+.006),[width-.12,.012,.034],seam,id,.043,{ax:axes});
    for (const side of [-1,1]) {
      const x=width*side;
      const top=.80-i*.071;
      beam(point(start,x,-.13),point(end,x,-.13),.077,.107,frame,id,.060);
      beam(point(start+.016,x,top),point(end-.018,x,top),.043,.051,rail,id,.044);
      beam(point(start+.02,x,.34),point(end-.025,x,.34),.035,.043,iron,id,.045);
      for (const u of [start+.022,end-.031])
        beam(point(u,x,-.015),point(u,x,top),.039,.043,iron,id,.043);
    }
    const tip=i===sections.length-1;
    box(point(end-.018,0,tip?-.040:floor-.079),[width-.026,tip?.043:.062,tip?.23:.12],
      tip?seam:frame,id,.049,{ax:axes});
  }

  return (amount, rig, M)=>{
    // Each inner section starts as a passenger of its outer sleeve and adds
    // its own travel as the preceding sleeve reaches the end of its stroke.
    const strokes=[ease(amount,0,.46),ease(amount,.24,.80),ease(amount,.53,1)];
    let end=0;
    let previous=0;
    for (const [i,section] of sections.entries()) {
      end+= (section.end-section.stowed-previous)*strokes[i];
      previous=section.end-section.stowed;
      rig.child(section.id,parent,M.id(),point(section.end),point(section.stowed+end));
    }
  };
}

function rampCues(visit) {
  const release=visit.settle+.28;
  return {
    opening:[release,visit.settle+1.38],
    extending:[release,visit.ready-.24],
    retracting:[visit.close+.32,visit.leave-.39],
    closing:[visit.leave-1.78,visit.leave-.48],
  };
}

function rampTiming(t, visit) {
  const {opening,extending,retracting,closing}=rampCues(visit);
  const door=ease(t,...opening)*(1-ease(t,...closing));
  // Individual sleeves already ease their own stroke. A second opening ease
  // would keep the ramp nearly stationary until the hatch was fully raised.
  const slide=phase(t,...extending)*(1-ease(t,...retracting));
  return { door, slide };
}

module.exports={buildRamp,rampTiming,rampCues};
