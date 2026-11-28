/** Stable radix depth sort for this rigid-only scene. It uses the same projected depth
 * and far-to-near direction as the stock painter, with 32-bit depth keys. */
export function makeRigidOrder(scene, restCentre, frameAt, fallback, noDepth) {
  const {header,blocks}=scene;
  if (header.moving || header.cloth) return fallback(scene);
  const solid=[], blended=[];
  for (let n=0;n<header.splats;n++){
    const style=blocks.style[n];
    const sorted=blocks.styleDensity[style]<1 || (blocks.styleCode[style]&noDepth)!==0;
    (sorted?blended:solid).push(n);
  }
  const indices=Uint32Array.from(blended);
  const count=indices.length;
  const x=new Float64Array(count), y=new Float64Array(count), z=new Float64Array(count);
  const parts=new Uint16Array(count);
  for(let i=0;i<count;i++){
    const n=indices[i];
    [x[i],y[i],z[i]]=restCentre(scene,n);
    parts[i]=blocks.stylePart[blocks.style[n]]*4;
  }
  const projections=new Float64Array(header.parts*4);
  const keys=new Uint32Array(count);
  const depths=new Float32Array(keys.buffer);
  const bucketA=new Uint32Array(count), bucketB=new Uint32Array(count);
  const output=new Uint32Array(count);
  const bins0=new Uint32Array(2048),bins1=new Uint32Array(2048),bins2=new Uint32Array(1024);
  const {track}=blocks;
  function offsets(bins){
    let n=0;
    for(let i=0;i<bins.length;i++){
      const size=bins[i];
      bins[i]=n;
      n+=size;
    }
  }

  return {
    solid:Uint32Array.from(solid),
    farToNear(back,seconds){
      const frame=frameAt(header,seconds);
      const first=frame*header.parts*12;
      const next=((frame+1)%header.frames)*header.parts*12;
      const fraction=Math.max(0,Math.min(1,seconds*(header.frames/header.loop)-frame));
      const [a,b,c]=back;
      for(let k=0;k<header.parts;k++){
        const p=4*k,m=first+12*k,n=next+12*k;
        const dx=track[n+9]-track[m+9],dy=track[n+10]-track[m+10],dz=track[n+11]-track[m+11];
        const u=dx*dx+dy*dy+dz*dz>324?0:fraction;
        const dot=(offset,stride)=>
          a*(track[m+offset]+(track[n+offset]-track[m+offset])*u)+
          b*(track[m+offset+stride]+(track[n+offset+stride]-track[m+offset+stride])*u)+
          c*(track[m+offset+stride*2]+(track[n+offset+stride*2]-track[m+offset+stride*2])*u);
        for(let j=0;j<3;j++) projections[p+j]=dot(j,3);
        projections[p+3]=dot(9,1);
      }
      bins0.fill(0); bins1.fill(0); bins2.fill(0);
      for(let i=0;i<count;i++){
        const p=parts[i];
        depths[i]=projections[p]*x[i]+projections[p+1]*y[i]+projections[p+2]*z[i]+projections[p+3];
        const raw=keys[i];
        const ordered=(raw&0x80000000?~raw:raw^0x80000000)>>>0;
        keys[i]=ordered;
        bins0[ordered&2047]++;
        bins1[(ordered>>>11)&2047]++;
        bins2[ordered>>>22]++;
      }
      offsets(bins0); offsets(bins1); offsets(bins2);
      for(let i=0;i<count;i++) bucketA[bins0[keys[i]&2047]++]=i;
      for(let i=0;i<count;i++){
        const index=bucketA[i];
        bucketB[bins1[(keys[index]>>>11)&2047]++]=index;
      }
      for(let i=0;i<count;i++){
        const index=bucketB[i];
        output[bins2[keys[index]>>>22]++]=indices[index];
      }
      return output;
    },
  };
}
