import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 30000,
    hookTimeout: 120000,
  },
  resolve: {
    alias: {
      '@wicket-royale/shared-types': path.resolve(__dirname, 'packages/shared-types/src/index.ts'),
      '@wicket-royale/game-config': path.resolve(__dirname, 'packages/game-config/src/index.ts'),
      '@wicket-royale/validation': path.resolve(__dirname, 'packages/validation/src/index.ts'),
      '@wicket-royale/game-engine': path.resolve(__dirname, 'packages/game-engine/src/index.ts'),
    },
  },
});

