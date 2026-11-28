const { DURATION, STORY_SECONDS, ease, lerp } = require('./core.cjs');

// RGB gains, saturation, sky lift, lamp strength and clear daylight.
const night = [.39,.48,.71,.69,.013,1,0];
const day = [1.03,1.01,.96,1.00,.011,.09,1];
const grades = [
  [0,night],
  [7,[.55,.54,.76,.78,.016,.78,0]],
  [16,[.96,.81,.80,.89,.032,.28,.20]],
  [27,day],
  [46,day],
  [61,[1.08,.90,.79,.99,.022,.20,.48]],
  [76,[.96,.70,.65,.91,.031,.35,.04]],
  [89,[.65,.57,.78,.78,.021,.75,0]],
  [105,night],
  [STORY_SECONDS,night],
];

function daylight(seconds) {
  const t=(seconds%DURATION+DURATION)%DURATION*STORY_SECONDS/DURATION;
  const next=grades.findIndex(([time])=>t<time);
  const [from,a]=grades[next-1], [to,b]=grades[next];
  return lerp(a,b,ease(t,from,to));
}

module.exports = { daylight, grades };
