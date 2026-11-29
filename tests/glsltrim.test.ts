import { describe, expect, it } from 'vitest';
import { trimQuasi } from '../vite.config';

// Round 10, the load lane: the build's GLSL trim (vite.config.ts glslTrim) takes each shader line's indent and every
// whole-line comment out of the first script, and nothing a compiler or the game's onBeforeCompile hooks read.

describe('the GLSL trim', () => {
  it('takes out indents and whole-line comments, and keeps every newline', () => {
    const raw = '\n      uniform vec3 uSun;\n      // the sun\'s colour\n\n      void main() {\n        gl_FragColor = vec4(uSun, 1.0); // lit\n      }\n    ';
    const out = trimQuasi(raw, true);
    expect(out).toBe('\nuniform vec3 uSun;\n\n\nvoid main() {\ngl_FragColor = vec4(uSun, 1.0); // lit\n}\n');
    expect(out.split('\n').length).toBe(raw.split('\n').length);
  });

  it('keeps a preprocessor line at the start of its line, and a spliced comment', () => {
    expect(trimQuasi('\n  #ifdef TRACK\n    // a long \\\n  #endif\n', true)).toBe('\n#ifdef TRACK\n// a long \\\n#endif\n');
  });

  it('never touches the text before the first newline (it follows a backtick or a value on its line)', () => {
    expect(trimQuasi(', ', false)).toBe(', ');
    expect(trimQuasi('  vec3 a = ', false)).toBe('  vec3 a = ');
  });

  it('keeps a comment that runs into the next value, which it would otherwise swallow', () => {
    expect(trimQuasi('\n    float k = 1.0;\n    // k is ', false)).toBe('\nfloat k = 1.0;\n// k is ');
  });

  it('leaves the text inside a line as it was, so a hook still finds its line', () => {
    const raw = '\n        #include <begin_vertex>\n        vColor = color;\n';
    const out = trimQuasi(raw, true);
    expect(out).toContain('#include <begin_vertex>');
    expect(out).toContain('vColor = color;');
  });
});
