const { TAU, clamp, ease, lerp, night, phase } = require('./core.cjs');
const { buildRamp, rampTiming } = require('./ramp.cjs');
const { flightPose, propellerDrive } = require('./flight.cjs');

// The red segment in the owner's plan is the ship's telescoping ramp.
// The fixed deck begins at its toe. The first black step widens the fixed deck.
const berth = {
  hatch: [-11.31, 2.50, 4.10],
  toe: [-11.31, 0.06, 12.15],
  turn: [-12.00, 0.06, 24.50],
  exit: [-12.00, 0.06, 61.00],
};
const rampHalfWidth=2.195;
const pier = {
  left: -13.6, inner: berth.toe[0]+rampHalfWidth+.22, shoulder: -4.05, outer: 28.10,
  step: 11.96, berthEdge: 19.45, broadEnd: 68.6, lower: 68.6,
};
const lamps = [
  [pier.inner+.17,pier.step+.35], [pier.left+.23,pier.step+.62],
  [pier.shoulder+.66,pier.berthEdge+.24], [pier.shoulder+7.13,pier.berthEdge+.24],
  [pier.shoulder+13.60,pier.berthEdge+.24], [pier.shoulder+20.25,pier.berthEdge+.24],
  [pier.outer-.25,pier.berthEdge+.50],
];
const lastSideLamp=62;
for (let z=pier.step+7.1; z<lastSideLamp; z+=6.9) lamps.push([pier.left+.24,z]);
for (let z=pier.berthEdge+7.2; z<lastSideLamp; z+=6.9) lamps.push([pier.outer-.24,z]);
for (let x=pier.left+.45; x<pier.outer; x+=7.15) lamps.push([x,pier.lower-.32]);
const lampHeight = 1.87;
const lampPeriods = [24,30,40,60,20];
const visits = [
  { id: 'freight', enter: 0, settle: 20, ready: 25, close: 45, leave: 50, exit: 64 },
  { id: 'liner', enter: 50, settle: 72, ready: 77, close: 105, leave: 109, exit: 119 },
];

const alphabet = {
  'Н': ['10001','10001','10001','11111','10001','10001','10001','10001','10001'],
  'Е': ['11111','10000','10000','10000','11110','10000','10000','10000','11111'],
  'Й': ['11011','01110','00000','10001','10011','10101','11001','10001','10001'],
  'Р': ['11110','10001','10001','10001','11110','10000','10000','10000','10000'],
  'О': ['01110','10001','10001','10001','10001','10001','10001','10001','01110'],
  'С': ['01111','11000','10000','10000','10000','10000','10000','11000','01111'],
  'Т': ['11111','00100','00100','00100','00100','00100','00100','00100','00100'],
  'И': ['10001','10001','10011','10011','10101','10101','11001','11001','10001'],
  'М': ['10001','11011','11011','10101','10101','10001','10001','10001','10001'],
};
const brand = 'НЕЙРОСТРИМ';

const signLayout = passenger=>({left:passenger?-21.5:-22.0,width:passenger?33.9:34.5});

function artwork(x, y, passenger) {
  const {left:x0,width}=signLayout(passenger);
  const bottom = passenger ? 8.22 : 7.61;
  const height = passenger ? 3.24 : 3.62;
  const top = bottom + height;
  if (x < x0 || x >= x0 + width || y <= bottom || y >= top) return false;
  const u = (x - x0) / width * (brand.length * 6 - 1);
  const letter = Math.floor(u / 6);
  const col = Math.floor(u % 6);
  const r = (top - y) / height * 9;
  const row = Math.min(8, Math.floor(r));
  const glyph = alphabet[brand[letter]];
  if (col === 5) return false;
  if (passenger && (row === 0 || row === 8) && 'НЙТИМ'.includes(brand[letter])) {
    return glyph[row][col] === '1' || glyph[row][Math.min(4, col + 1)] === '1' && u % 1 > .55;
  }
  if (glyph[row][col] === '1') return true;
  // Freight letters are heavyweight stencils with narrower internal counters.
  return !passenger && col > 0 && u % 1 < .19 && glyph[row][col - 1] === '1';
}

function docks(B, rig, T) {
  const { material, lit, box, beam, globe } = T;
  const iron = material([24,25,26,27,28], { mod: (x,y,z) => .24 * (B.n3(x*.9,y*.7,z*.6)-.5) });
  const dark = material([24,25,26,27]);
  const rust = material([25,26,27,28,29]);
  const brass = material([27,48,49,50,29]);
  const woods = [
    [25,27,28,29,30], [26,27,28,29,30], [26,28,29,30], [25,26,27,28,29],
  ].map(r=>material(r,{mod:(x,y,z)=>.43*(B.n3(x*.48,y*.93,z*5.3)-.5)}));
  const socketMetal=material([24,38,39,40,41]);
  const socketLip=material([27,40,41,43]);
  const root = berth.hatch[0];

  function planks(x0,x1,z0,z1,seed) {
    for(let j=0; z0+j*.46<z1; j++){
      const z=z0+(j+.5)*.46;
      let x=x0;
      while(x<x1-.035){
        const end=Math.min(x1,x+3.25+2.3*B.n3(x*.37,j*1.9,seed));
        const color=Math.min(3,Math.floor(B.n3(x*.41,j*.87,seed+6)*4));
        box([(x+end)/2,-.118,z],[(end-x)/2-.015,.119,.221],woods[color],undefined,.103);
        for(const xx of [x+.10,end-.10]){
          if(xx>x0+.04 && xx<x1-.04) {
            B.iso(xx,.015,z,.032,B.P[24],2.6);
            B.iso(xx,.014,z+(j%2?.11:-.11),.026,B.P[24],2.6);
          }
        }
        if((j+color)%3!==0 && end-x>1.9){
          const center=x+(.32+.36*B.n3(x*.76,z*.89,seed))* (end-x);
          B.dab(center,.012,z-.06,[0,1,0],[1,0,0],.19+color*.06,.025,.009,B.P[27],1.2,{em:true});
          B.dab(center+.21,.012,z+.075,[0,1,0],[1,0,0],.32+color*.04,.018,.008,B.P[29],1.05,{em:true});
        }
        x=end;
      }
    }
  }
  planks(pier.left,pier.shoulder,pier.step,pier.lower,4);
  planks(pier.shoulder,pier.outer,pier.berthEdge,pier.broadEnd,8);

  const railPosts=new Set();
  function rail(a,b){
    for(const he of [.51,1.18])
      beam([a[0],he,a[1]],[b[0],he,b[1]], .070,.082,dark,undefined,.071);
    const count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.55));
    for(let i=0;i<=count;i++){
      const [x,z]=i===0?a:i===count?b:lerp(a,b,i/count);
      const key=x+','+z;
      if (railPosts.has(key)) continue;
      railPosts.add(key);
      box([x,.595,z],[.115,.595,.122],rust,undefined,.064);
      box([x,.051,z],[.235,.050,.205],iron,undefined,.052);
      box([x,1.18,z],[.162,.054,.145],brass,undefined,.049);
    }
  }
  function rim(a,b) {
    beam([a[0],-.43,a[1]],[b[0],-.43,b[1]],.42,.24,rust);
    beam([a[0],-.93,a[1]],[b[0],-.93,b[1]],.10,.29,dark);
    const run=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.floor(run/2.85);
    const along=[(b[0]-a[0])/run,(b[1]-a[1])/run];
    for(let i=0;i<count;i++){
      const [x,z]=lerp(a,b,(i+.53)/count);
      const plateSize=Math.abs(along[0])>.5?[.16,.44,.27]:[.27,.44,.16];
      box([x,-.46,z],plateSize,iron,undefined,.07);
      for(const y of [-.71,-.25]) {
        globe([x+along[1]*.29,y,z+along[0]*.29],.073,brass,undefined,.041);
      }
    }
  }
  const edges=[
    [ [pier.left,pier.step], [pier.left,pier.lower] ],
    [ [pier.inner,pier.step], [pier.shoulder,pier.step] ],
    [ [pier.shoulder,pier.step], [pier.shoulder,pier.berthEdge] ],
    [ [pier.shoulder,pier.berthEdge], [pier.outer,pier.berthEdge] ],
    [ [pier.outer,pier.berthEdge], [pier.outer,pier.broadEnd] ],
    [ [pier.outer,pier.broadEnd], [pier.shoulder,pier.broadEnd] ],
  ];
  for(const [a,b] of edges){rim(a,b);rail(a,b);}
  rim([pier.left,pier.step],[pier.shoulder,pier.step]);

  // Two deep built-up girders, tied across the width at matching panel nodes.
  function girder(x,start,end,depth){
    const panel=5.20;
    const count=Math.max(1,Math.round((end-start)/panel));
    const nodes=Array.from({length:count+1},(_,i)=>{
      const z=start+(end-start)*i/count;
      const y=-3.1-depth*Math.min(1,i*.35);
      return {z,y};
    });
    for(const [i,v] of nodes.entries()){
      const up=[x,-.87,v.z], low=[x,v.y,v.z];
      beam(up,low,.235,.30,iron,undefined,.115);
      if(i<1)continue;
      const a=nodes[i-1];
      const back=[x,a.y,a.z];
      beam(back,low,.28,.26,dark,undefined,.105);
      beam([x,-.84,a.z], low,.23,.22,rust,undefined,.098);
      beam(back,up,.115,.134,iron,undefined,.100);
      for(const face of [-1,1]){
        const xx=x+face*.255;
        box([xx,-1.10,v.z],[.050,.41,.42],rust,undefined,.075,{rd:.075});
        box([xx,v.y+.09,v.z],[.053,.42,.47],rust,undefined,.075,{rd:.077});
        for(const offset of [-.25,.25]){
          globe([xx+face*.058,-1.08,v.z+offset],.082,brass,undefined,.055);
          globe([xx+face*.058,v.y+.11,v.z+offset],.080,iron,undefined,.054);
        }
      }
    }
    return nodes;
  }

  girder(pier.left+.45,pier.step+.15,pier.berthEdge+.16,5.5);
  girder(pier.shoulder-.39,pier.step+.15,pier.berthEdge+.16,5.5);
  const supportStart=pier.berthEdge+.22, supportEnd=pier.broadEnd-.23;
  const outside=pier.outer-.42, inside=pier.left+.43;
  const nodes=girder(outside,supportStart,supportEnd,10.6);
  girder(inside,supportStart,supportEnd,10.6);
  for(const [i,node] of nodes.entries()){
    const {z,y}=node;
    beam([inside,-.72,z],[outside,-.72,z],.30,.35,iron,undefined,.124);
    beam([inside,y,z],[outside,y,z],.18,.24,dark,undefined,.115);
    if(i===0)continue;
    const prev=nodes[i-1];
    beam([inside,prev.y,prev.z],[outside,y,z],.095,.10,iron,undefined,.125);
    beam([outside,prev.y,prev.z],[inside,y,z],.095,.10,iron,undefined,.125);
  }
  for(const x of [inside,outside]){
    for(const z of [30.5,40.7]){
      box([x,-11.6,z],[.34,10.7,.41],iron,undefined,.123);
      box([x,-5.7,z],[.43,.30,.49],rust,undefined,.084);
      box([x,-14.7,z],[.43,.28,.49],dark,undefined,.093);
    }
    beam([x,-5.7,30.5],[x,-16.1,40.7],.23,.26,rust,undefined,.123);
    beam([x,-15.5,30.5],[x,-6.2,40.7],.19,.21,iron,undefined,.123);
  }

  function lamp(x,z){
    const y=lampHeight;
    box([x,.67,z],[.11,.67,.11],dark);
    box([x,.08,z],[.25,.08,.25],iron);
    box([x,y-.39,z],[.26,.07,.24],brass,undefined,.043);
    box([x,y+.39,z],[.33,.11,.29],dark,undefined,.044);
    box([x,y+.54,z],[.19,.051,.16],brass,undefined,.044);
    box([x,y,z],[.206,.317,.218],lit(52),undefined,.045);
    for(const dx of [-.245,.245]) for(const dz of [-.24,.24])
      box([x+dx,y,z+dz],[.031,.36,.034],dark,undefined,.039);
    for(const dy of [-.14,.15])
      box([x,y+dy,z],[.25,.026,.253],dark,undefined,.038);
  }
  lamps.forEach(([x,z])=>lamp(x,z));

  const bollardX=pier.outer-.80, bollardZ=pier.berthEdge+.62;
  box([bollardX,.091,bollardZ],[.39,.09,.33],iron);
  globe([bollardX,.29,bollardZ],[.34,.20,.29],brass,undefined,.049);
  box([bollardX,.26,bollardZ],[.17,.19,.19],dark,undefined,.062);

  const [attachX,,attachZ]=berth.toe;
  // Fixed steel receiver. Top is level with the tip so a trolley can roll across.
  box([attachX,.021,attachZ+.29],[rampHalfWidth+.055,.035,.45],socketMetal,undefined,.066);
  box([attachX,.029,attachZ+.66],[rampHalfWidth+.06,.031,.092],socketLip,undefined,.053);
  for(const x of [attachX-rampHalfWidth-.035,attachX+rampHalfWidth+.035]){
    box([x,.121,attachZ+.20],[.117,.113,.277],socketMetal,undefined,.054);
    globe([x,.225,attachZ+.34],.064,socketLip,undefined,.039);
  }

}

function buildShip(B, S, rig, T, visit) {
  const { material, lit, box, beam, globe } = T;
  const id = visit.id;
  const passenger = id === 'liner';
  const hull = passenger ? [42,43,44,45,46] : [31,32,33,34,35,36,37];
  const iron = material(passenger ? [38,39,40,41] : [24,25,26,27,28]);
  const edge = material(passenger ? [27,48,49,50,51] : [31,32,34,35,36]);
  const roofRim = passenger ? material([48,49,50,51]) : edge;
  const wooden = material([25,27,28,29,30]);
  const gondola = material(passenger ? [38,39,40,41] : [31,31,32,33,33,34]);
  const light = lit(52);
  const runnerSteel = material([38,39,40,41]);
  const runnerRib = material([24,38,39,40]);
  const runnerLip = material([38,40,41,43]);
  const shipX = passenger ? -6.70 : -6.75;
  const shipY = passenger ? 9.21 : 9.22;
  const shipZ = 0;
  const rx = passenger ? 23.0 : 23.1, ry = passenger ? 4.05 : 4.31, rz = passenger ? 3.88 : 4.18;

  // Surface dabs carry broad fabric/metal panels. Separate dense ink dabs make
  // the lettering conform to that exact surface without picking up rust noise.
  const section=u=>Math.pow(Math.max(0,1-u*u),passenger?.55:.39)*(passenger?.94+.15*u:.98+.06*u);
  rig.own(id, () => {
    const xs=488;
    for(let j=1;j<xs;j++){
      const u=2*j/xs-1, x=shipX+rx*u, r=section(u);
      const count=Math.max(22,Math.ceil(TAU*rz*r/.096));
      for(let k=0;k<count;k++){
        const a=TAU*(k+.45*(j%2))/count;
        const v=Math.sin(a),w=Math.cos(a);
        const y=shipY+ry*r*v,z=shipZ+rz*r*w;
        const normal=B.norm([u/rx,v/ry,w/rz]);
        const crop=.74*(B.n3(x*.33,y*.52,z*.46)-.5)+.26*(B.n3(x*1.01,y*1.11,z*1.08)-.5);
        const rib=((j+8)%37)<1.7;
        const stripe=passenger&&v<-.355;
        const sun=clamp(.50+.39*v-.11*u+.14*w+crop*(passenger?.16:.36));
        const paint=stripe?[38,39,40,41]:hull;
        let c=paint[Math.min(paint.length-1,Math.floor(sun*paint.length))];
        if(rib)c=passenger?(stripe?41:44):(k%9<2?36:32);
        if(passenger&&(Math.abs(v+.355)<.019||Math.abs(v-.69)<.013))c=50;
        if(!passenger&&w>.20&&Math.abs(v+.54)<.017)c=v<-.54?32:35;
        B.disc(x,y,z,normal,.126,.044,B.P[c],3,{em:true});
      }
    }
    const {left,width}=signLayout(passenger);
    const right=left+width;
    const bottom=passenger?8.22:7.61;
    const top=bottom+(passenger?3.24:3.62);
    const step=.055;
    for(let x=left+.018;x<right;x+=step)for(let y=bottom+.018;y<top;y+=step){
      if(!artwork(x,y,passenger))continue;
      const u=(x-shipX)/rx, r=section(u);
      const v=(y-shipY)/(ry*r);
      if(Math.abs(v)>=.95)continue;
      const w=Math.sqrt(1-v*v),z=shipZ+rz*r*w+.135;
      const normal=B.norm([u/rx,v/ry,w/rz]);
      const c=passenger?(y>bottom+3.5?40:39):(y>bottom+2.7?46:45);
      B.disc(x,y,z,normal,.059,.014,B.P[c],3,{em:true});
    }
  });
  const bow=shipX+rx;
  globe([bow-.40,shipY,shipZ],[.52,.59,.59],iron,id,.064);
  globe([bow+.032,shipY,shipZ],[.21,.43,.43],edge,id,.048);
  beam([bow+.05,shipY,shipZ],[bow+.79,shipY,shipZ],.126,.126,iron,id,.046);
  globe([bow+.67,shipY,shipZ],[.20,.233,.233],edge,id,.045);
  globe([bow+.825,shipY,shipZ],[.148,.144,.144],lit(51),id,.037);
  globe([shipX - rx+.03,shipY,shipZ],[.14,.15,.15],iron,id,.048);
  for (const side of [-1,1]) {
    const wingY = shipY + side * 3.2;
    for(let strip=0;strip<16;strip++){
      const u=strip/15;
      const x=shipX-rx*(.91-.18*u);
      const h=(.65+u*2.95)*(passenger?.89:1);
      box([x,wingY+side*(h*.36),shipZ],[.205,h,.14],edge,id,.080,{ax:B.frame(0,0,side*.13),rd:.06});
    }
    beam([shipX-rx*.64,shipY,shipZ],[shipX-rx-1.25,shipY,shipZ+side*3.73],.10,.57,iron,id);
    globe([shipX-rx-1.18,shipY,shipZ+side*3.65], .115,iron,id,.047);
  }

  // The open door is a real opening made of separate surrounding beams.
  const hy = berth.hatch[1], zf = berth.hatch[2], doorTop=5.32;
  const openingHeight=doorTop-hy, openingCenter=(doorTop+hy)/2;
  const cleft = berth.hatch[0], hx0 = cleft-rampHalfWidth-.075, hx1 = cleft+rampHalfWidth+.075;
  const gx0 = passenger ? -20.2 : -17.55, gx1 = passenger ? 4.10 : -2.65;
  const cabinY = 3.48, back = .4;
  box([(gx0+gx1)/2,hy-.24,2.06],[(gx1-gx0)/2,.25,1.87],gondola,id);
  box([(gx0+hx0)/2,4.68,2.06],[(hx0-gx0)/2+.10,.20,1.95],edge,id);
  box([(gx1+hx1)/2,4.68,2.06],[(gx1-hx1)/2+.10,.20,1.95],edge,id);
  box([cleft,doorTop+.13,2.88],[rampHalfWidth+.21,.16,1.16],edge,id,.073);
  box([(gx0+gx1)/2,cabinY,back],[(gx1-gx0)/2,1.10,.12],gondola,id);
  box([(gx0+hx0)/2,cabinY,zf-.10],[(hx0-gx0)/2,1.08,.12],gondola,id);
  box([(hx1+gx1)/2,cabinY,zf-.10],[(gx1-hx1)/2,1.08,.12],gondola,id);
  for (const x of [gx0,gx1]) {
    if (x===gx0) box([x,cabinY,2.08],[.17,1.08,1.76],gondola,id);
    beam([x,4.73,1.70],[x+(x>4?-1.5:1.5),6.21,-.4],.09,.09,iron,id);
  }
  for (const x of [gx0+1.9,cleft+2.0,gx1-2.7]) {
    beam([x,4.73,1.87],[x+.45,5.65,1.1],.065,.075,iron,id);
    beam([x+.2,4.74,.55],[x-.45,5.55,-1.55],.065,.075,iron,id);
  }
  box([cleft+.55,openingCenter,.68],[rampHalfWidth+.84,openingHeight*.455,.06],lit(passenger?49:48),id,.072);
  for (const x of [cleft-1.40,cleft+.34,cleft+2.10])
    box([x,openingCenter,.79],[.046,openingHeight*.43,.054],lit(passenger?48:33),id,.051);
  box([cleft,2.56,3.15],[rampHalfWidth,.052,.84],wooden,id,.071);
  for(const x of [cleft-rampHalfWidth,cleft+rampHalfWidth]){
    box([x,openingCenter,3.25],[.07,openingHeight*.5,.64],gondola,id,.065);
    box([x,openingCenter,4.03],[.108,openingHeight*.5,.105],edge,id,.049);
  }
  if(!passenger){
    for(const [x,y,z] of [[cleft-1.39,2.86,3.11],[cleft-.71,2.86,2.87],[cleft-1.39,3.44,3.06]]){
      box([x,y,z],[.31,.29,.30],wooden,id,.057);
      beam([x-.25,y-.21,z+.312],[x+.25,y+.21,z+.312],.041,.026,edge,id,.047);
      box([x,y+.20,z+.329],[.24,.041,.023],runnerLip,id,.037);
    }
    for(const [x,z] of [[gx0+.28,3.64],[gx1-.22,3.64],[gx1-.22,.53]]){
      beam([x,4.71,z],[x+(x<cleft?-.91:.91),7.65,z-.91],.108,.11,iron,id,.083);
      beam([x,4.71,z],[x+(x<cleft?1.33:-1.33),7.41,z-.65],.083,.092,edge,id,.080);
    }
  }
  box([cleft,doorTop-.12,3.42],[.67,.055,.085],light,id,.041);
  for (const x of [hx0,hx1]) box([x,openingCenter,zf+.02],[.075,openingHeight*.5,.10],edge,id,.059);
  beam([hx0,doorTop+.02,zf],[hx1,doorTop+.02,zf],.10,.085,edge,id);
  const door = [cleft,doorTop,zf+.055];
  const doorId = id+'-door';
  box([cleft,openingCenter,zf+.057],[rampHalfWidth+.025,openingHeight*.498,.08],gondola,doorId,.073);
  for (const x of [cleft-rampHalfWidth*.7,cleft+rampHalfWidth*.7]) box([x,openingCenter,zf+.16],[.06,openingHeight*.456,.035],edge,doorId,.047);

  if(passenger){
    for (const x of [hx0+.24,hx1-.24]) {
      box([x,3.88,3.51],[.075,.95,.087],lit(42),id,.055,{rd:.055});
      box([x,4.77,3.63],[.11,.12,.07],lit(51),id,.041);
    }
    box([cleft,2.624,3.21],[1.05,.012,.67],lit(58),id,.067);
    for(const z of [4.055,.065])
      beam([gx0+.05,4.74,z],[gx1-.12,4.74,z],.061,.066,roofRim,id,.052);
    beam([gx0+.2,2.56,4.02],[gx1-.22,2.56,4.02],.062,.068,edge,id,.057);
    for(let k=0;k<6;k++){
      const u=k/6, smooth=Math.sqrt(1-u*u);
      box([gx0-k*.31,cabinY,2.07],[.17,1.06*smooth,1.77*smooth],gondola,id,.078,{rd:.27});
    }
  }
  // A forward control car, with a raised pane line and the helmsman visible
  // against the interior, based on archive control-car drawings of Norge.
  const bridge=gx1+1.46;
  const cap=[bridge-.37,passenger?4.23:4.03,2.80];
  const bridgeTrim=passenger?material([38,39,40,41,43]):gondola;
  const cabinZ=2.06;
  const bridgeFront=bridge+1.21;
  const taper=x=>phase(x,gx1,bridgeFront);
  const halfBeam=x=>1.92-1.01*taper(x)**2;
  const roofline=x=>4.68-.22*taper(x)**2;
  const sill=passenger?2.77:3.07;
  const glazingTop=x=>passenger?roofline(x)-.06:4.16-.13*taper(x)**2;
  // Carry the gondola's floor and roof through the glazed forward bay.
  // The nose tapers from the body's full section, with no separate pod.
  const roof=passenger?edge:gondola;
  for(let x=gx1-.42;x<bridgeFront+.055;x+=.135){
    const half=halfBeam(x);
    box([x,hy-.24,cabinZ],[.08,.25,half-.05],gondola,id,.065,{rd:.047});
    box([x,roofline(x),cabinZ],[.08,.20,half+.03],roof,id,.065,{rd:.049});
    if(!passenger) for(const side of [-1,1]){
      const z=cabinZ+side*(half-.081);
      const lower=(sill-(hy+.01))/2;
      const top=roofline(x)-.139;
      const upper=(top-glazingTop(x))/2;
      box([x,sill-lower,z],[.081,lower,.080],gondola,id,.066,{rd:.023});
      box([x,top-upper,z],[.081,upper,.082],gondola,id,.066,{rd:.022});
    }
  }
  box([gx1-.76,3.53,1.01],[.057,.85,.54],gondola,id,.068);
  if(!passenger){
    for(const y of [2.26,4.74])
      beam([hx1+.11,y,4.029],[gx1+.055,y,4.029],.027,.028,edge,id,.048);
  }
  box([bridge-.35,3.59,1.19],[.99,.73,.08],lit(49),id,.069);
  box([bridge-.60,4.39,2.42],[.84,.052,.61],lit(passenger?51:49),id,.062);
  box([bridge+.79,3.03,2.14],[.36,.24,1.11],passenger?iron:gondola,id,.067);
  const panes=[gx1-.12,bridge-.56,bridge+.18,bridge+.85,bridgeFront];
  for(const side of [-1,1]) {
    const high=x=>[x,glazingTop(x),cabinZ+side*halfBeam(x)];
    const low=x=>[x,sill,cabinZ+side*halfBeam(x)];
    for(const [index,p] of panes.entries()){
      beam(low(p),high(p),.050,.055,bridgeTrim,id,.049);
      if(index===0) continue;
      const last=panes[index-1];
      beam(low(last),low(p),.083,.079,bridgeTrim,id,.056);
      beam(high(last),high(p),.074,.064,passenger?roofRim:bridgeTrim,id,.056);
      const trim=x=>cabinZ+side*(halfBeam(x)+.049);
      const lower=passenger?2.56:2.26;
      beam([last,lower,trim(last)],[p,lower,trim(p)],.026,.028,edge,id,.048);
      const eave=x=>[x,roofline(x)+.06,trim(x)+(passenger?.026*side:0)];
      beam(eave(last),eave(p),passenger?.061:.026,passenger?.066:.027,roofRim,id,.048);
    }
  }
  const noseBeam=(x,y,half,mat)=>beam([x,y,cabinZ-half],[x,y,cabinZ+half],.066,.063,mat,id,.049);
  const noseWidth=halfBeam(bridgeFront);
  noseBeam(bridgeFront,sill,noseWidth,bridgeTrim);
  noseBeam(bridgeFront,glazingTop(bridgeFront),noseWidth,passenger?roofRim:bridgeTrim);
  if(passenger) noseBeam(bridgeFront+.065,roofline(bridgeFront)+.06,noseWidth+.075,roofRim);
  beam([bridgeFront,sill,cabinZ],[bridgeFront,glazingTop(bridgeFront),cabinZ],.044,.043,bridgeTrim,id,.049);
  const wheel=[bridge+.58,3.62,2.91], spokes=12;
  box([wheel[0]+.18,3.10,wheel[2]],[.21,.31,.16],iron,id,.063);
  globe(wheel,[.08,.091,.091],lit(50),id,.036);
  for(let i=0;i<spokes;i++){
    const petal=k=>[wheel[0],wheel[1]+.43*Math.cos(k*TAU/spokes),wheel[2]+.43*Math.sin(k*TAU/spokes)];
    beam(petal(i),petal(i+1),.044,.044,lit(i<4||i>9?51:27),id,.035);
    if(i%2===0) beam(wheel,petal(i),.028,.029,lit(48),id,.034);
  }
  const coat=material([24,38,39]), shade=lit(25);
  globe([cap[0]-.22,3.46,cap[2]],[.26,.41,.23],coat,id,.054);
  globe(cap,[.154,.171,.147],shade,id,.049);
  globe([cap[0]+.008,cap[1]+.13,cap[2]],[.217,.065,.172],coat,id,.044);
  for(const side of [-1,1]) {
    const elbow=[cap[0]-.17,3.63,cap[2]+side*.25];
    beam(elbow,[wheel[0]-.09,3.69,wheel[2]+side*.32],.065,.061,coat,id,.041);
  }
  // Narrow reflection accents leave the wheel and the silhouette legible.
  rig.own(id,()=>{
    for(const x of [bridge-.81,bridge-.01])
      B.dab(x,4.16,cabinZ+halfBeam(x),[0,0,1],[.87,.49,0],.315,.024,.014,B.P[passenger?46:36],.17,night);
  });
  const windows = passenger ? [-18.3,-16.17,-7.1,-4.95,-2.80,-.65,1.50] : [-7.5,-4.55];
  const glassWidth = passenger ? .76 : .94;
  const shadowWidth = passenger ? .22 : .24;
  for (const [j,x] of windows.entries()) {
    box([x,3.61,zf+.035],[glassWidth+.09,.54,.07],edge,id,.058,{rd:passenger?.16:.075});
    box([x,3.61,zf+.113],[glassWidth,.45,.04],lit(j%4===2 ? 49 : 50),id,.055);
    if (j !== windows.length-1)
      box([x,3.61,zf+.16],[glassWidth-.025,.405,.035],lit(j%3===1 ? 51 : 52),id+'-glass-'+j,.049);
    if (j % 2 === 0) {
      globe([x-.21,3.76,zf+.22],[.13,.16,.037],lit(48),id+'-shade-'+j,.042);
      box([x-.21,3.46,zf+.215],[shadowWidth,.185,.035],lit(48),id+'-shade-'+j,.047,{rd:.12});
    }
    box([x,3.61,zf+.259],[.038,.44,.024],gondola,id,.035);
  }

  const moveRamp=buildRamp(B,T,id,berth,rampHalfWidth,{
    deck:runnerSteel,seam:runnerLip,frame:runnerRib,rail:edge,iron,
  });
  // Outriggers take the shaft loads back to the gondola. The blade plane sits
  // in front of the bearing with a clear swept circle on either side.
  const engines=[-1,1].map(side=>{
    const wall=side===1?zf:back;
    const mx=gx0+1.44, gY=3.10, gZ=wall+side*1.39;
    const engine=id+'-prop'+side;
    const hub=[mx+1.00,gY,gZ];
    for(const [ax,ay] of [[mx-.85,3.78],[mx-.57,2.49],[mx+.45,2.55]]){
      const a=[ax,ay,wall+side*.04];
      globe(a,[.17,.164,.125],edge,id,.052);
      const strut=passenger&&ay>3?edge:iron;
      beam(a,[mx-.09,gY,gZ],.084,.086,strut,id,.055);
    }
    globe([mx-.12,gY,gZ],[.64,.303,.30],gondola,id,.067);
    globe([mx+.40,gY,gZ],[.20,.243,.244],edge,id,.052);
    beam([mx+.40,gY,gZ],hub,.079,.079,iron,id,.045);
    globe(hub,[.186,.157,.157],edge,id,.042);
    const navigation=[mx-.57,gY+.23,gZ+side*.205];
    globe(navigation,[.15,.135,.133],edge,id,.047);
    globe([navigation[0],navigation[1],navigation[2]+side*.08],.095,lit(side===1?54:53),id,.040);
    const bladeRadius=passenger?.82:.91;
    for(let k=0;k<3;k++){
      const a=TAU*k/3;
      const blade=(r,skew)=>[hub[0],hub[1]+Math.cos(a+skew)*r,hub[2]+Math.sin(a+skew)*r];
      beam(blade(.10,0),blade(bladeRadius*.64,.10),.069,.049,iron,engine,.048);
      beam(blade(bladeRadius*.59,.085),blade(bladeRadius,.18),.089,.052,edge,engine,.049);
    }
    return {engine,hub,side};
  });

  return (t,M) => {
    const {offset:[x,y,z],yaw,pitch}=flightPose(t,visit);
    const pivot = [shipX,shipY,shipZ];
    const translation = [shipX+x,shipY+y,shipZ+z];
    rig.set(id, M.mul(M.rot([0,1,0],yaw),M.rot([0,0,1],pitch)),pivot,translation);
    const { door:open,slide }=rampTiming(t,visit);
    rig.child(doorId,id,M.rot([1,0,0],-1.37*open),door);
    moveRamp(slide,rig,M);
    const angle = TAU*propellerDrive(t,visit).turns*1.40;
    for (const {engine,hub,side} of engines)
      rig.child(engine,id,M.rot([1,0,0],side*angle+(side===1?.47:0)),hub);
    for (const [j,xw] of windows.entries()) {
      const clock=(t+j*7.12) % 30;
      const dim=clock>17.1 && clock<17.38;
      if(j !== windows.length-1)
        rig.child(id+'-glass-'+j,id,M.id(),[xw,3.61,zf],[xw,3.61,zf-(dim ? 7 : 0)]);
      if(j%2===0){
        const shift=.29*Math.sin(TAU*t/20+j*2.3);
        rig.child(id+'-shade-'+j,id,M.id(),[xw,3.61,zf],[xw+shift,3.61,zf]);
      }
    }
  };
}
module.exports = { berth, visits, docks, buildShip, lamps, lampHeight, lampPeriods };
