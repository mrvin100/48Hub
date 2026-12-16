import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/platform/**', 'src/modules/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      // server-only throws outside the React server runtime; tests run the
      // same code in plain Node.
      'server-only': path.resolve(
        import.meta.dirname,
        'src/test/server-only.ts'
      ),
    },
  },
})
