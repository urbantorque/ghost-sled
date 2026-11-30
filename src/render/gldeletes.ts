// Round 10 (the smooth2 lane): a program is never deleted while the browser is still compiling it.
//
// With KHR_parallel_shader_compile the GPU process links a program on a thread of its own after the page has moved
// on. A program deleted before that link is done (three releases a program when the last material using it goes: a
// tier change, a props rebuild between runs) left the link to finish on a program that no longer existed, and Chrome
// printed "GL_INVALID_VALUE: glGetProgramiv: Program object expected" for it, eight lines for each such program
// (24 on the round's laptop through three tier changes and three runs; scripts/playtest/smooth/warn-probe.js). Holding
// the delete until the link is done (its COMPLETION_STATUS_KHR) took them to none.

const COMPLETION_STATUS_KHR = 0x91b1;

/** Round 11 (the smooth1 lane): programs known to have finished linking (world.ts marks those three has found ready), so
 *  their delete needs no ask of the driver. Each ask is a round trip to the GPU process: a tier change that let go of
 *  eighty programs spent 126 to 160 ms of a frame on them (world.ts setQuality). */
const linked = new WeakSet<WebGLProgram>();

/** Round 11: `p` has finished linking (three's isReady said so). */
export function markLinked(p: WebGLProgram | undefined): void {
  if (p) linked.add(p);
}

/**
 * Wraps the context's deleteProgram so a program still linking is deleted once its link is done. Returns the pump to
 * call once a frame (it deletes those whose link has finished since); a context without the extension is left alone
 * (every link there is done by the time it is asked about) and its pump does nothing.
 */
export function deferProgramDeletes(gl: WebGL2RenderingContext | WebGLRenderingContext): () => void {
  if (!gl.getExtension('KHR_parallel_shader_compile')) return () => {};
  const del = gl.deleteProgram.bind(gl);
  const held: WebGLProgram[] = [];
  gl.deleteProgram = (p: WebGLProgram | null): void => {
    if (p && !linked.has(p) && gl.isProgram(p) && gl.getProgramParameter(p, COMPLETION_STATUS_KHR) === false) {
      held.push(p);
      return;
    }
    del(p);
  };
  return () => {
    for (let i = held.length - 1; i >= 0; i--) {
      if (gl.getProgramParameter(held[i], COMPLETION_STATUS_KHR) === false) continue;
      del(held[i]);
      held.splice(i, 1);
    }
  };
}
