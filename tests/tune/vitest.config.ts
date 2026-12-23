import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['tests/tune/*.tune.ts'], environment: 'node', testTimeout: 60000 } });
