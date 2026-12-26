// The labs that ride the game's own managers (ghosts.ts, voice.ts), which read Vite's import.meta.env, so tsx cannot run them:
// PACES=138,121 npx vitest run --config scripts/tracks/lab.config.ts first
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['scripts/tracks/**/*.lab.ts'], testTimeout: 900_000, setupFiles: ['tests/setup-light.ts'], disableConsoleIntercept: true } });
