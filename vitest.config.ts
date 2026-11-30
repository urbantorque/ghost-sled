import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'scripts/playtest/**/*.test.ts'],
    testTimeout: 120000,
    // (Round 10, the load3 lane: every mountain's light, a chunk of its own in the game, loaded first.)
    setupFiles: ['tests/setup-light.ts'],
  },
});
