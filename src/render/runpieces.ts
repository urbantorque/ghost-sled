// Round 10, the load3 lane (notes/r10-load3.md): what the world draws for a run, and the first script leaves out. The
// chaos events' visuals (chaos.ts), the landing aid (landing.ts), the lantern in the world (spirit.ts, with its sky gates,
// a ward's lantern and what breaks) and the charm gates (charmgates.ts) are a chunk of their own. world.ts
// loadRunWorlds fetches it once the title is up and builds each where its root stood in the scene, on the course and
// the tier as they stand then. A compile running behind the veil waits for them, so they are compiled before the title
// is drawn or a run starts.
export { ChaosVisuals } from './chaos';
export { CharmGates } from './charmgates';
export { HuntLight } from './huntlight';
export { LandingAid, stompWindowS } from './landing';
export { SpiritFx } from './spirit';
