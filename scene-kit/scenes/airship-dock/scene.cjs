const { DURATION, STORY_SECONDS, DOCK_Z, camera, colors, toolsFor } = require('./core.cjs');
const environment = require('./environment.cjs');
const { docks, buildShip, visits } = require('./dock.cjs');
const characters = require('./people.cjs');
const lanternInsects = require('./lantern-insects.cjs');

module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: 'neuro-stream-airship-dock',
  name: 'Airship dock above the clouds',
  seed: 12345,
  build(seed) {
    const B=makeBuilder(seed,colors);
    const S=K.sculpt(makeSculpt(B));
    const rig=K.rig(B,S);
    // The entire dock, ramp, aircraft and traffic are moved down together on the plan.
    // They share an origin so this layout adjustment cannot separate any contact points.
    const dockZ=DOCK_Z;
    const shift=([x,y,z])=>[x,y,z+dockZ];
    const brush={...B};
    for(const name of ['dab','disc','iso','stick'])
      brush[name]=(x,y,z,...rest)=>B[name](x,y,z+dockZ,...rest);
    const dockRig={
      own:(id,create)=>rig.own(id,create),
      set:(id,m,p,q)=>rig.set(id,m,shift(p),shift(q ?? p)),
      child:(id,parent,m,p,q)=>rig.child(id,parent,m,shift(p),shift(q ?? p)),
    };
    const T=toolsFor(B,S,shift);
    S.sun=B.norm([-0.67,0.65,0.24]);
    S.sunK=.87;
    S.amb=.37;
    S.sky=.21;
    docks(brush,dockRig,T);
    const ships=visits.map(visit=>buildShip(brush,S,dockRig,T,visit));
    const peoplePose=characters(brush,dockRig,T);
    const insectsPose=lanternInsects(brush,dockRig);
    S.bake();
    const cloudsPose=environment(B,rig);
    const world=B.finish({
      cam:{target:camera.target,dist:camera.dist,pitch:camera.pitch,yaw:camera.yaw},
      detail:13.1,
      radius:32,
      palName:'Neuro Stream | Airship Port',
      ao:{k:.23,range:.38},
      dither:.19,
    });
    const stage=K.stage(world);
    rig.bind(stage);
    stage.add({update(dt,seconds) {
      const t=seconds % DURATION;
      const story=t*STORY_SECONDS/DURATION;
      for(const pose of ships) pose(story,K.M);
      peoplePose(story,K.M);
      insectsPose(t);
      cloudsPose(t,K.M);
      rig.apply();
    }});
    return world;
  },
});
