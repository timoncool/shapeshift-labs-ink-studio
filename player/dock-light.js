const grades=[[0,[0.39,0.48,0.71,0.69,0.013,1,0]],[7,[0.55,0.54,0.76,0.78,0.016,0.78,0]],[16,[0.96,0.81,0.8,0.89,0.032,0.28,0.2]],[27,[1.03,1.01,0.96,1,0.011,0.09,1]],[46,[1.03,1.01,0.96,1,0.011,0.09,1]],[61,[1.08,0.9,0.79,0.99,0.022,0.2,0.48]],[76,[0.96,0.7,0.65,0.91,0.031,0.35,0.04]],[89,[0.65,0.57,0.78,0.78,0.021,0.75,0]],[105,[0.39,0.48,0.71,0.69,0.013,1,0]],[120,[0.39,0.48,0.71,0.69,0.013,1,0]]];
    const DURATION=150;
    const STORY_SECONDS=120;
    const core={DURATION};
    const ease=(t,a,b)=>{
      const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
    const dayCycle={daylight:function daylight(seconds) {
  const t=(seconds%DURATION+DURATION)%DURATION*STORY_SECONDS/DURATION;
  const next=grades.findIndex(([time])=>t<time);
  const [from,a]=grades[next-1], [to,b]=grades[next];
  return lerp(a,b,ease(t,from,to));
}};
    export function dockLightUniform(view, seconds) {
  const [r,g,b,saturation,lift,strength,sky]=dayCycle.daylight(seconds);
  return {
    eye:view.eye, right:view.right, up:view.up, back:view.back,
    frame:[view.grid[0],view.grid[1],seconds,0],
    grade:[r,g,b,saturation], state:[lift,strength,sky,core.DURATION],
  };
};
    export function sunShaftOpacity(seconds) {
  const lampStrength=dayCycle.daylight(seconds)[5];
  return 1-ease(lampStrength,.31,.91);
};