import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    maxWorkers: 2,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/opensourcecompanion_test',
      // Fresh per run so no signing secret lives in the repo; tests only need one that is >= 32 chars.
      JWT_SECRET: process.env.TEST_JWT_SECRET ?? randomBytes(32).toString('hex'),
      TOKEN_ENCRYPTION_KEY: '0000000000000000000000000000000000000000000000000000000000000000',
      GITHUB_TOKEN: '',
      REDIS_URL: '',
    },
  },
});
