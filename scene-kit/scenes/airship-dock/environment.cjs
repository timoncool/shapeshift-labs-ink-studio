const { TAU, DURATION, view, clamp, mix, night } = require('./core.cjs');

function environment(B, rig) {
  const { P, n3, R, norm, dab, disc, iso } = B;
  // Far cards face the home camera; they move in world space when the camera drifts.
  // The sky covers the full frustum even when the camera looks across the dock diagonally.
  const {eye,forward,right,up}=view;
  const normal=forward.map(x=>-x);
  const screen=(d,sx,sy)=>eye.map((x,i)=>x+forward[i]*d+right[i]*sx*d*.612+up[i]*sy*d*.3443);
  const sky=[0,1,2,3,4,5,6,7,8];
  const q=.0087;
  // Keep the existing grid aligned while extending the boundary past the saved camera angles.
  for(let sy=-1.54-74*q*1.78;sy<1.67;sy+=q*1.78) for(let sx=-1.76;sx<2.43;sx+=q){
    const haze=clamp(.64-.235*sy+.13*clamp((.4-sx)/1.5));
    const vignette=.10*(sx+.08)**2;
    const grain=n3(sx*17,sy*15,17)-.5;
    const value=clamp(haze-vignette+.057*grain);
    const color=sky[Math.min(sky.length-1,Math.floor(value*sky.length))];
    const sample=screen(365,sx,sy);
    const reach=sample[1]<-90?(-90-eye[1])/(sample[1]-eye[1]):1;
    const position=sample.map((value,i)=>mix(eye[i],value,reach));
    dab(...position,normal,right,1.18*reach,1.12*reach,.047,P[color],3,night);
  }

  // This is a distinct upper cloud canopy. Smaller lobes erode broad horizontal silhouettes.
  for(const [i,d,shift] of [[0,348,.12],[1,324,.88]]) {
    rig.own('sky-cover'+i,()=>{
      for(let sy=-.39;sy<1.68;sy+=q*1.81)for(let sx=-1.77;sx<2.48;sx+=q){
        const u=sx+shift, v=sy;
        const billowY=v+.078*Math.sin(u*3.8+i*.74)+.075*(n3(u*2.1,v*1.9,8+i)-.5);
        const shape=.67*n3(u*3.4,billowY*5.2,15+i*3)
          +.21*n3(u*7.0+2,billowY*11.6,11+i)+.09*n3(u*15.3,billowY*21.2,8)+.03*n3(u*33,v*51,16+i);
        const fall=clamp((sy+.32)/1.31);
        const brokenLight=clamp((.12-sx)/1.2)*clamp((sy+.08)/.86)*
          (.48+.52*n3(u*4.9+1,billowY*5.7,32+i));
        const ceiling=(i?.550:.515)-.098*fall+.105*brokenLight;
        if(shape<ceiling)continue;
        const edge=clamp(1-(shape-ceiling)*6.8);
        const backlight=.29+.62*brokenLight;
        const mottled=.060*n3(sx*12+2,sy*19.4,19+i);
        const bright=clamp(.22+edge*(.19+.36*backlight)+mottled-i*.065);
        const colors=[1,2,2,3,4,5,6,7,8];
        const color=colors[Math.min(8,Math.floor(bright*9))];
        dab(...screen(d+4*(shape-.5),sx,sy),normal,right,.48*d/142,.47*d/142,.043,P[color],3,night);
      }
    });
  }

  // The river cuts through the valley. Fields sit on the floodplain, with
  // uninterrupted woodland breaking up the higher shoulders.
  const river = z => -36 + 6.4 * Math.sin((z + 93) * .08) + 2.6 * Math.sin((z+91) * .17);
  for (let row=0; row<=348; row++) for(let col=-126; col<=220; col++){
    const z=-150+row*.81, x=-53+col*.83;
    const bank = x-river(z);
    const distance = Math.abs(bank);
    const tributary = mix(river(z),-75+7*Math.sin((z+55)*.073),clamp((z+114)/35));
    const creek = Math.abs(x-tributary);
    const shoulder = clamp((distance-4)/33);
    const highland = n3(x*.035,z*.042,17);
    const relief = shoulder*(.68*highland+.32*n3(x*.076,z*.084,3));
    const y = -44 + relief*12.5 + .58*Math.sin(z*.052);
    const riverWidth = 2.75 + .75*n3(3,z*.1,9);
    const woodland = n3(x*.106,z*.138,25)+.25*highland;
    const rowSize=6.8;
    const fieldRow=Math.floor((z+.17*x)/rowSize);
    const fieldCol=Math.floor((x-.26*z)/9.4);
    const crop=n3(fieldCol*.91,fieldRow*.87,27);
    const hedgerow=((z+.17*x)%rowSize+rowSize)%rowSize < .65;
    let ix = woodland>.62 ? 17 : woodland>.53 ? 18 : highland>.51 ? 20 : 19;
    if(distance<19 && distance>riverWidth+1.2 && woodland<.61)
      ix=hedgerow?18:crop>.56?21:crop>.46?20:19;
    if(distance<riverWidth+1.2) ix=distance<riverWidth?22:21;
    if(distance<riverWidth*.60 && Math.sin(z*1.13+bank*.3)>.57) ix=23;
    if(z>-114&&creek<2.1) ix=creek<1.23?22:18;
    const lane=-62+4*Math.sin((z+34)*.085)+z*.08;
    if(z>-97&&distance>riverWidth+3&&creek>2.35&&Math.abs(x-lane)<.43) ix=21;
    // Two tiny crossings make the river width legible in moving gaps.
    if (distance<riverWidth+2.1 && Math.min(Math.abs(z+94),Math.abs(z+51))<.72) ix=28;
    disc(x, y, z, [0,1,0], .62, .09, P[ix], 3, night);
  }

  // Volumes use a roughened elliptical surface, with top light and a cool, thicker base.
  const skirtDensities=[.21,.58,1.16,1.97,3];
  function bank(cx, cy, cz, rx, ry, rz, kind, index, layer) {
    const accent = kind === 0 ? 0 : kind === 1 ? -1 : -2;
    const increments = Math.ceil(Math.PI * Math.max(ry, rz) / .45);
    for (let j = 1; j < increments; j++) {
      const v = Math.PI * j / increments;
      const count = Math.ceil(TAU * Math.max(rx, rz) * Math.sin(v) / .46);
      for (let i = 0; i < count; i++) {
        const u = TAU * (i + (j % 2) * .5) / count;
        const dx = Math.sin(v) * Math.cos(u);
        const dy = Math.cos(v);
        const dz = Math.sin(v) * Math.sin(u);
        const wave = n3(dx * 2.7 + index * 1.73, dy * 2.8 + 3, dz * 2.7 + 7);
        const fine = n3(dx * 7.9 + index * .7, dy * 7.3, dz * 8.1 + 18);
        const billow = n3(dx * 4.8 + index * .41, dy * 5.3 + 21, dz * 4.8 + 32);
        const bulge = .79 + .33 * wave + .13 * billow + .057 * fine;
        const x = cx + rx * dx * bulge, y = cy + ry * (dy<0?.63*dy:dy) * bulge, z = cz + rz * dz * bulge;
        const noon = clamp(.40 + .49 * dy - .22 * dx - .15 * dz + .25 * (wave - .45) + .22 * (billow - .48) + .07 * (fine - .48));
        const color = 9 + clamp(Math.floor(noon * 8) + accent, 1, 7);
        // Each opening is a slanted channel between billows. A vertical
        // cut reads closed through the depth of the bank at this altitude.
        const rise=y-layer.y;
        const edge=clearance(x-1.45*rise,z-2.8*rise,layer.breaks)+.17*(billow-.5)+.22*(fine-.5);
        if (edge<.77) continue;
        const skirt=clamp((edge-.77)/.45);
        const density=skirtDensities[Math.round(skirt*(skirtDensities.length-1))];
        const normal = norm([dx / rx, dy / ry, dz / rz]);
        disc(x, y, z, normal, .49, .115, P[color], density, night);
      }
    }
  }

  // Breaks belong to the moving banks in world coordinates. Layers occlude
  // one another until their openings line up along a view into the valley.
  function clearance(x,z,breaks) {
    let nearest=4;
    for (const gap of breaks) {
      const dx=x-gap.x,dz=z-gap.z;
      const cross=dx*.80-dz*.60;
      const along=dx*.60+dz*.80;
      const u=cross/gap.width;
      const v=along/gap.length;
      nearest=Math.min(nearest,u*u+v*v);
    }
    return Math.sqrt(nearest);
  }

  const layers = [
    { key:'cloud-near', y:-10, rows:[0,12,24], radius:[6,11], height:[2.4,5.1], stride:12,
      shift:8.8, turn:2, breaks:[{x:0,z:3,width:11.4,length:14},{x:-6,z:16,width:8.3,length:9.8}] },
    { key:'cloud-mid', y:-15.6, rows:[-6,-19,-35,-49], radius:[8,15], height:[2.9,5.7], stride:14,
      shift:5.3, turn:1, breaks:[{x:-8,z:-15,width:14.1,length:17},{x:-18,z:2,width:11,length:14}] },
    { key:'cloud-far', y:-21.5, rows:[-42,-58,-76,-98], radius:[10,18], height:[3.7,6.9], stride:17,
      shift:3.1, turn:1, breaks:[{x:-21,z:-31,width:17,length:22},{x:-29,z:-12,width:15,length:16}] },
  ];
  layers.forEach((layer, kind) => rig.own(layer.key, () => {
    let index = kind * 83;
    for (const z of layer.rows) {
      for (let x = -157; x < 86; x += layer.stride) {
        const cx = x + (R() - .5) * layer.stride * 1.0;
        if (clearance(cx,z,layer.breaks)<.74) continue;
        const rx = mix(...layer.radius, R()) * (.77+.45*R());
        const ry = mix(...layer.height, R());
        const rz = (.46 + R() * .34) * rx;
        bank(cx, layer.y+(R()-.50)*4, z+(R()-.5)*6, rx, ry, rz, kind, index++,layer);
        bank(cx-rx*(.18+.28*R()),layer.y+ry*(.23+.32*R()),z-rz*.21,rx*(.53+.23*R()),ry*(.54+.31*R()),rz*.73,kind,index++,layer);
      }
    }
  }));

  // Broken veils at two intermediate depths cross the valley independently.
  // Their irregular falloff leaves the river perceptible through thinner parts.
  const veils=[
    {key:'valley-veil-a', d:57, x:.70, y:-.735, sx:.31, sy:.055, shift:2.4},
    {key:'valley-veil-b', d:75, x:.76, y:-.87, sx:.25, sy:.038, shift:1.4},
  ];
  for (const [i,veil] of veils.entries()) rig.own(veil.key,()=>{
    for (let iy=-9;iy<=9;iy++) for (let ix=-35;ix<=35;ix++) {
      const u=ix/35,v=iy/9;
      const curl=.32*Math.sin(u*4.1+i*1.13);
      const outline=1-u*u-(v-curl)*(v-curl)*1.4;
      const opacity=clamp(outline)*n3(u*6,v*2,i+41)*.18;
      if (opacity<.028) continue;
      const px=veil.x+u*veil.sx,py=veil.y+v*veil.sy+u*.038;
      const density=opacity>.067?.060:.031;
      dab(...screen(veil.d,px,py),normal,right,.43,.12,.035,P[i?12:13],density,night);
    }
  });

  // Four staggered soft shafts are far behind the subject. Quantized density stays within the bake format.
  const rays=[];
  for(const [i,start,end,spread,intensity] of [
    [0,-.92,-.58,.19,.115],[1,-.81,-.15,.14,.14],[2,-.70,.19,.26,.121],[3,-.64,.55,.20,.089],
  ]){
    const key='ray-'+i, distance=305-i*.30;
    rig.own(key,()=>{
      for(let j=0;j<=78;j++){
        const v=j/78;
        const x=mix(start,end,v), y=mix(.91,-.98,v);
        const width=.021+spread*v;
        const keep=Math.sin(Math.PI*v)**.47*(1-v*.68);
        for(let k=-6;k<=6;k++){
          const u=k/6;
          const opacity=intensity*keep*(1-u*u)**1.4;
          if(opacity<.021)continue;
          const density=Math.round(opacity*38)/38;
          const p=screen(distance,x+u*width,y);
          if(p[1]<-90) continue;
          dab(...p,normal,right,width*distance*.612*.185,2.4,.04,
            P[i%2?8:7],density,night);
        }
      }
    });
    rays.push(key);
  }

  return (t, M) => {
    const angle = TAU * t / DURATION;
    for (const [i, layer] of layers.entries()) {
      const drift = layer.shift * (.85*Math.sin(angle*layer.turn+.62*i)+.27*Math.sin(angle*3+i*1.3));
      const crosswind = layer.shift*.40*Math.cos(angle*(i===0?2:1)+i*.9);
      rig.set(layer.key, M.id(), [0,0,0], [drift, .20 * Math.sin(angle * (i + 1)), crosswind]);
    }
    for (const [i,veil] of veils.entries())
      rig.set(veil.key,M.id(),[0,0,0],[veil.shift*Math.sin(angle+i*.9),.28*Math.sin(angle*2+i),.31*Math.cos(angle+i)]);
    rig.set('sky-cover0', M.id(), [0,0,0], [1.1 * Math.sin(angle), 0, 0]);
    rig.set('sky-cover1', M.id(), [0,0,0], [2.1 * Math.sin(angle + .85), .24 * Math.cos(angle), 0]);
    for(const [i,key] of rays.entries())
      rig.set(key,M.id(),[0,0,0],[.45*Math.sin(angle+i),0,0]);
  };
}

module.exports = environment;
