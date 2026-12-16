import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettierConfig from 'eslint-config-prettier'
import prettierPlugin from 'eslint-plugin-prettier'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,
  {
    plugins: {
      prettier: prettierPlugin,
    },
    rules: {
      'prettier/prettier': 'error',
    },
  },
  // Legacy screens and scripts from the first version of 48hub: the local
  // login, the admin and student areas, and the admin creation script.
  // Sprint S1 replaces them with sign-in through 48ID and deletes them, so
  // they are not linted until then.
  globalIgnores([
    'src/app/[[]locale]/admin/**',
    'src/app/[[]locale]/student/**',
    'src/app/[[]locale]/login/**',
    'src/app/api/auth/**',
    'src/app/api/admin/**',
    'src/components/ui/password-input.tsx',
    'src/lib/auth.ts',
    'src/lib/matricule-generator.ts',
    'scripts/**',
  ]),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'node_modules/**',
    'pnpm-lock.yaml',
  ]),
])

export default eslintConfig
