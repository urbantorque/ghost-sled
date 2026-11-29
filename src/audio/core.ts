import { Ambience } from './ambience';
import { Bank, type BankSamples, bankSteps, createBank } from './buffers';
import { type KitSamples, kitSteps } from './drums';
import { Graph } from './graph';
import { Music } from './music';
import { Prerender } from './prerender';
import { Soundscape } from './scape';
import { Sfx } from './sfx';
import { NodeReserve, VoicePool } from './voices';

/** Simultaneous one-shot sound effects; the oldest is stolen past this. */
export const SFX_VOICES = 24;
/** Music notes have their own pool so effects never steal the soundtrack (or the reverse). */
export const MUSIC_VOICES = 32;

/** Round 10, the load lane: the Core's samples made before any context (the bank's noise, room and bells, the band's
 *  drum kit), about two thirds of what a Core cost to make on the first tap. Made at a rate in steps of a few
 *  milliseconds, in the idle time once the title is up (engine.ts), and taken by the Core made on that tap if its
 *  context runs at the same rate (else it makes its own, as before). */
export interface Samples {
  bank: BankSamples;
  kit: KitSamples;
}

/** The samples a step at a time (each step a few milliseconds of work). */
export function* sampleSteps(sr: number): Generator<void, Samples> {
  const bank = yield* bankSteps(sr);
  const kit = yield* kitSteps(sr);
  return { bank, kit };
}

/** Everything that lives on one AudioContext. It holds no timers or globals, so the same code can
 *  be driven by the real-time scheduler or stepped through an OfflineAudioContext. */
export class Core {
  readonly bank: Bank;
  readonly graph: Graph;
  readonly sfxPool: VoicePool;
  readonly musicPool: VoicePool;
  /** Nodes made ahead in the scheduler pass for both pools' voices (voices.ts NodeReserve). */
  readonly reserve: NodeReserve;
  /** Fixed one-shots rendered once and played as one source (prerender.ts). */
  readonly renders: Prerender;
  readonly music: Music;
  readonly sfx: Sfx;
  readonly ambience: Ambience;
  /** The world heard: crowds, life, places and the mood's bed (scape.ts). */
  readonly scape: Soundscape;
  /** Grid pulses the scheduler keeps in time with the band: the fuse on a draining stake and the
   *  duel heartbeat (0..1 each; set every frame by the engine). */
  readonly pulse = { fuse: 0, duel: 0 };

  constructor(readonly ctx: BaseAudioContext, pre: Samples | null = null) {
    this.bank = createBank(ctx, pre?.bank ?? null);
    this.graph = new Graph(ctx, this.bank.impulse);
    this.reserve = new NodeReserve(ctx);
    this.renders = new Prerender(ctx, this.bank);
    this.sfxPool = new VoicePool(ctx, this.bank, SFX_VOICES, this.reserve);
    this.musicPool = new VoicePool(ctx, this.bank, MUSIC_VOICES, this.reserve);
    this.music = new Music(ctx, this.musicPool, this.graph.music, pre?.kit ?? null);
    this.sfx = new Sfx(ctx, this.sfxPool, this.graph.sfx, () => this.music.key(), this.graph.music);
    this.sfx.renders = this.renders;
    this.sfx.band = this.music;
    // Once the master chain is final, the sidechain does the everyday ducking.
    void this.graph.ready.then((ok) => {
      this.sfx.sidechained = ok;
    });
    this.ambience = new Ambience(ctx, this.bank, this.graph.sfx);
    this.sfx.bed = (t, hold, depth) => this.ambience.dip(t, hold, depth);
    this.scape = new Soundscape(ctx, this.bank, this.graph, this.ambience);
  }

  /** One scheduler pass: fill the music lookahead, place grid pulses, build deferred effect parts,
   *  free finished voices, settle idle ambience, start a take's render. */
  tick(now: number, lookahead: number): void {
    this.music.tick(now, now + lookahead);
    this.sfx.pulses(now, now + lookahead, this.music.grid(), this.pulse.fuse, this.pulse.duel);
    this.sfx.flush(now);
    this.sfxPool.sweep(now);
    this.musicPool.sweep(now);
    this.ambience.watch(now);
    // The world's ambient one-shots, and a slice of the takes still being made.
    this.scape.tick(now);
    // Between frames: the nodes the next frame's effects will take, and a take asked for meanwhile.
    this.reserve.refill();
    this.renders.pump();
  }

  dispose(): void {
    this.renders.dispose();
    this.music.dispose();
    this.scape.dispose();
    this.ambience.dispose();
    this.sfxPool.releaseAll();
    this.musicPool.releaseAll();
    this.graph.disconnect();
  }
}
