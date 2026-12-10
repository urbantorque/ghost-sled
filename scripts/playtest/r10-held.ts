// Round 10, the deck2 lane: the words the game keeps in code but never shows, and the guard that holds it.
//
// The closed sim and the bot keep their names, lines and rules (the sim is never edited), and the Trial keeps the words
// `trialFor()` builds its name and rule from (tests/five.test.ts digests them). None of those is shown any more: the deck
// maps each thing's key to its words (src/ui/deck/names.ts). Two things hold that:
//   - `HELD_FIELDS`: the display fields of the closed data's types, and the closed functions and records that return
//     words. `heldReads()` reads the whole of src/ with the TypeScript checker and lists every read of one outside the
//     closed files and the deck's mapper. The test (tests/decknames.test.ts) asks for none.
//   - `heldString()`: which strings the inventory leaves out of the deck bar because they are held, not shown: every
//     string in a closed file but a person's name (r10-words.ts marks those `closed`), and the strings inside the
//     declarations `HELD_DECLS` names.
// A person's name is not a word: a ghost's handle (bot/names.ts composes them) and a signature rider's name are run
// records' names, shown as they are, like the player's own. They stay out of the deck; the main lane may decide
// otherwise.
//   npx tsx scripts/playtest/r10-held.ts    prints every held read (none when the deck holds every display word)
import { readdirSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { DEV_FILES } from './r10-words';

const HERE = resolve(fileURLToPath(new URL('.', import.meta.url)));
const ROOT = resolve(HERE, '../..');

/** Display fields of the closed data, by the file that declares them: `Type.field`, or a top-level name (a function or
 *  a record that returns or holds words). */
export const HELD_FIELDS: Readonly<Record<string, readonly string[]>> = {
  'src/sim/charms.ts': ['CharmDef.name', 'CharmDef.does', 'CharmDef.signal', 'Synergy.name', 'Synergy.adds'],
  'src/sim/moments.ts': ['MomentSpec.name', 'MomentSpec.line', 'MomentSpec.machine', 'MomentPlay.variantName', 'MomentPlay.say', 'LegendPlay.name', 'LegendPlay.line'],
  'src/sim/tricks.ts': ['TrickDef.name', 'TrickDef.how', 'TrickDef.pose', 'trickCall'],
  'src/sim/mountains.ts': ['MountainDef.name', 'MountainDef.tagline'],
  'src/sim/sleds.ts': ['SledDef.name', 'SledDef.trait'],
  'src/sim/chaos.ts': ['MoodInfo.name', 'MoodInfo.rule', 'EventInfo.name', 'EventInfo.warn'],
  'src/sim/course.ts': ['Stage.name'],
  'src/sim/scoring.ts': ['STYLE_LABEL'],
  'src/bot/roster.ts': ['Rider.bio', 'Rider.says'],
  'src/game/trial.ts': ['Trial.name', 'Trial.rule'],
  'src/render/palette.ts': ['AltHour.name', 'AltHour.phrase'],
};

/** Files that may read a held field: the closed data itself, and the deck's mapper, which reads a key where the data
 *  has no other (a stage's name) and never shows what it reads. */
export const HELD_READERS: readonly RegExp[] = [/^src\/(sim|bot|data)\//, /^src\/ui\/deck\/names\.ts$/];

/** Reads of a held field that are keys, not words, by the field and the text it is read through: the Daily's and the
 *  Cup's `tagline` is their date key ('2026-11-30', '2026-W48': sim/mountains.ts dailyMountain, game/cup.ts
 *  cupMountain), which seeds their pools and names their saves. A legend's name copied into the render's look state
 *  (render/legendworld.ts, lanternworld.ts LegendShot) is what the camera knows of it, and nothing draws it. Never shown. */
export const HELD_KEYS: ReadonlyArray<{ held: string; through: RegExp; file?: RegExp }> = [
  { held: 'src/sim/mountains.ts:MountainDef.tagline', through: /^(this\.)?(daily|cup|today|week)\.tagline$/ },
  { held: 'src/sim/moments.ts:LegendPlay.name', through: /^lg\.name$/, file: /^src\/render\/(legendworld|lanternworld)\.ts$/ },
];

/** Declarations outside the closed files whose strings are held, not shown: the words `trialFor()` digests (the five's
 *  fingerprint); the graveyards' names, which the five and every Daily hash a place's name from (graveyards.ts: frozen
 *  lists, shown through deck/names.ts graveName); and the palette's hours, the render's own (shown through hourWords). */
export const HELD_DECLS: Readonly<Record<string, readonly string[]>> = {
  'src/game/trial.ts': ['NAMES', 'HOURS', 'MOOD_WORDS', 'EVENT_WORDS', 'RULE_WORDS', 'trialFor'],
  'src/game/graveyards.ts': ['GRAVE_NAMES', 'GRAVE_MORE'],
  'src/render/palette.ts': ['ALT_HOURS'],
  // (Round 10, the load3 lane: each mountain's other hour moved with its light into light/<biome>light.ts, its rows in
  // the file's one declaration, LIGHT; the words are the same and still shown through hourWords.)
  ...Object.fromEntries(['alpine', 'blossom', 'glacier', 'volcanic', 'lantern', 'oldrun', 'gullhaven', 'gablefall'].map((b) => [`src/render/light/${b}light.ts`, ['LIGHT']])),
};

export interface HeldRead {
  file: string;
  line: number;
  held: string;
  text: string;
}

function walkTs(dir: string, out: string[]): void {
  for (const f of readdirSync(dir)) {
    const p = `${dir}/${f}`;
    if (statSync(p).isDirectory()) walkTs(p, out);
    else if (/\.ts$/.test(f) && !/\.d\.ts$/.test(f)) out.push(p);
  }
}

/** Every read of a held field outside `HELD_READERS`, by the TypeScript checker over src/. */
export function heldReads(root = ROOT): HeldRead[] {
  const files: string[] = [];
  walkTs(`${root}/src`, files);
  const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true, skipLibCheck: true, noEmit: true, types: [], lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'] });
  const checker = program.getTypeChecker();
  const rel = (f: string): string => relative(root, f).replace(/\\/g, '/');
  const out: HeldRead[] = [];
  /** The held name of a symbol, or null: `Type.field` for a property, the name for a top-level declaration. */
  const heldOf = (sym: ts.Symbol | undefined): string | null => {
    if (!sym) return null;
    if (sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
    for (const d of sym.declarations ?? []) {
      const f = rel(d.getSourceFile().fileName);
      const list = HELD_FIELDS[f];
      if (!list) continue;
      const parent = d.parent;
      let owner = '';
      if ((ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) && parent && (ts.isInterfaceDeclaration(parent) || ts.isClassDeclaration(parent) || ts.isTypeLiteralNode(parent))) {
        if (ts.isInterfaceDeclaration(parent) || ts.isClassDeclaration(parent)) owner = parent.name?.text ?? '';
        else if (ts.isTypeAliasDeclaration(parent.parent)) owner = parent.parent.name.text;
      }
      const name = sym.getName();
      const key = owner ? `${owner}.${name}` : name;
      if (list.includes(key)) return `${f}:${key}`;
    }
    return null;
  };
  for (const sf of program.getSourceFiles()) {
    const f = rel(sf.fileName);
    // (A surface no player's screen opens, the harness, the tools behind ?debug and `?fps`'s tester's card, is no
    // player's screen: r10-words.ts DEV_FILES.)
    if (!f.startsWith('src/') || DEV_FILES.has(f) || HELD_READERS.some((r) => r.test(f))) continue;
    const visit = (n: ts.Node): void => {
      let held: string | null = null;
      if (ts.isPropertyAccessExpression(n)) held = heldOf(checker.getSymbolAtLocation(n.name));
      else if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !ts.isImportSpecifier(n.parent) && !ts.isImportClause(n.parent)) {
        // (A top-level record or function read by name: STYLE_LABEL[kind], trickCall(...). A field is read through its
        // property access, above.)
        held = heldOf(checker.getSymbolAtLocation(n));
        if (held && held.slice(held.indexOf(':') + 1).includes('.')) held = null;
      } else if (ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent)) {
        const prop = n.propertyName ?? n.name;
        if (ts.isIdentifier(prop)) {
          const t = checker.getTypeAtLocation(n.parent);
          held = heldOf(t.getProperty(prop.text));
        }
      }
      if (held && HELD_KEYS.some((k) => k.held === held && k.through.test(n.getText()) && (!k.file || k.file.test(f)))) held = null;
      if (held) {
        const { line } = sf.getLineAndCharacterOfPosition(n.getStart());
        out.push({ file: f, line: line + 1, held, text: n.getText().slice(0, 80) });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

/** The string is held, not shown: in a closed file (not a person's name, which r10-words.ts marks apart), or inside one
 *  of `HELD_DECLS`. `decl` is the name of the top-level declaration the string sits in. */
export function heldString(file: string, decl: string): boolean {
  return (HELD_DECLS[file] ?? []).includes(decl);
}

if (process.argv[1] && /r10-held\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) {
  const t0 = Date.now();
  const reads = heldReads();
  const by = new Map<string, HeldRead[]>();
  for (const r of reads) by.set(r.file, [...(by.get(r.file) ?? []), r]);
  for (const [f, rs] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`\n${f} (${rs.length})`);
    for (const r of rs) console.log(`  ${r.line}\t${r.held.replace(/^src\/[a-z]+\//, '')}\t${r.text}`);
  }
  console.log(`\n${reads.length} held reads outside the closed data, in ${by.size} files (${Date.now() - t0} ms)`);
}
