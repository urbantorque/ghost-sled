import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type Plugin, defineConfig } from 'vite';
import { BOOT } from './src/ui/deck/boot';

/** Round 9, the truth lane, dev server only: `?debug&save=<name>` puts scripts/playtest/fixtures/<name>.json in the page
 *  as a JSON script element (#gs-fixture), which app.ts reads before the save is made (src/game/devsave.ts). A build
 *  never runs this, so no fixture reaches `dist`. */
function saveFixtures(): Plugin {
  let root = '.';
  return {
    name: 'ghost-sled-save-fixtures',
    apply: 'serve',
    configResolved(c) {
      root = c.root;
    },
    transformIndexHtml(html, ctx) {
      const name = new URL(ctx.originalUrl ?? '/', 'http://dev').searchParams.get('save');
      if (!name || !/^[a-z0-9-]{1,40}$/.test(name)) return html;
      const file = resolve(root, 'scripts/playtest/fixtures', `${name}.json`);
      if (!existsSync(file)) return html;
      const json = readFileSync(file, 'utf8').replace(/</g, '\\u003c');
      return [{ tag: 'script', attrs: { id: 'gs-fixture', type: 'application/json' }, children: json, injectTo: 'head-prepend' }];
    },
  };
}

/** Round 10, the deck2 lane: the page's own words (its title, description and boot screen) live in the copy deck
 *  (src/ui/deck/boot.ts) like every other word a player reads; index.html holds `%deck:<id>%` where each goes, and this
 *  writes them in, for the dev server and the build alike. An id the deck does not hold fails the build. */
function deckHtml(): Plugin {
  return {
    name: 'ghost-sled-deck-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        return html.replace(/%deck:([\w.]+)%/g, (_, id: string) => {
          const w = (BOOT as Readonly<Record<string, string>>)[id];
          if (w === undefined) throw new Error(`index.html: no deck entry ${id}`);
          return esc(w);
        });
      },
    },
  };
}

// Round 10, the load lane (P2): the game's shaders are GLSL in template strings (src/render), written to be read: two
// to eight spaces of indent on every line and a comment for every idea. A minifier leaves a template string's text as
// it is, so that was about 220 KiB of the first script's 3.2 MB (notes/r10-load.md). This build-only transform takes
// out what the GLSL compiler never reads, and nothing else:
//   - the indent at the start of each line (a preprocessor line still starts its line);
//   - a line that is only a `//` comment, unless it ends in a backslash (a spliced line) or runs into a `${}` (the
//     comment would swallow the value).
// Every newline is kept, so line numbers in a shader's log and the module's source map stay as they were. Text inside
// a line is never touched: the game's onBeforeCompile hooks find lines like `#include <begin_vertex>` or
// `vColor = color;` by their text, and still do. Only templates in src/render that read as GLSL (a uniform, a varying,
// gl_ or a vecN constructor) are touched, so no word a player reads can change. The dev server serves them as written.

const GLSL = /\bgl_[A-Z]\w+|#include\s*<|\buniform\s+\w|\bvarying\s+\w|\bvoid\s+main\s*\(|\bvec[234]\s*\(/;
const RENDER = /[\\/]src[\\/]render[\\/].*\.ts$/;

interface Quasi {
  start: number;
  end: number;
  value: { raw: string };
}
interface Node {
  type: string;
  [k: string]: unknown;
}

/** One quasi's raw text with its lines' indents and whole-line comments taken out. The first line follows the backtick
 *  or a `${}` on the same line, and the last runs into the next `${}` unless it is the template's end, so only the
 *  lines between are whole lines. */
export function trimQuasi(raw: string, last: boolean): string {
  const lines = raw.split('\n');
  for (let i = 1; i < lines.length; i++) {
    const t = lines[i].replace(/^[ \t]+/, '');
    const whole = i < lines.length - 1 || last;
    lines[i] = whole && t.startsWith('//') && !t.endsWith('\\') ? '' : t;
  }
  return lines.join('\n');
}

function walk(n: unknown, visit: (n: Node) => void): void {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) {
    for (const c of n) walk(c, visit);
    return;
  }
  const node = n as Node;
  if (typeof node.type === 'string') visit(node);
  for (const k in node) if (k !== 'type' && k !== 'start' && k !== 'end') walk(node[k], visit);
}

export function glslTrim(): Plugin {
  return {
    name: 'ghost-sled-glsl-trim',
    apply: 'build',
    transform(code, id) {
      if (!RENDER.test(id) || code.indexOf('`') < 0) return null;
      const edits: Array<{ start: number; end: number; text: string }> = [];
      walk(this.parse(code), (n) => {
        if (n.type !== 'TemplateLiteral') return;
        const quasis = n.quasis as Quasi[];
        if (!GLSL.test(quasis.map((q) => q.value.raw).join(''))) return;
        quasis.forEach((q, i) => {
          // (A quasi's start and end may or may not include its backtick and brace: read its own text off the code.)
          const text = code.slice(q.start, q.end);
          const at = text.indexOf(q.value.raw);
          if (at < 0) return;
          const out = trimQuasi(q.value.raw, i === quasis.length - 1);
          if (out !== q.value.raw) edits.push({ start: q.start + at, end: q.start + at + q.value.raw.length, text: out });
        });
      });
      if (edits.length === 0) return null;
      edits.sort((a, b) => b.start - a.start);
      let out = code;
      for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);
      // Lines are kept and only the inside of template strings moves, so the module's mappings stand.
      return { code: out, map: null };
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [deckHtml(), saveFixtures(), glslTrim()],
  build: {
    target: 'es2020',
    outDir: 'dist/game',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1400,
    reportCompressedSize: true,
  },
  worker: {
    format: 'es',
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    hmr: { overlay: false },
  },
});
