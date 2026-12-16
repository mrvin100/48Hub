import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettierConfig from 'eslint-config-prettier'
import prettierPlugin from 'eslint-plugin-prettier'
import boundaries from 'eslint-plugin-boundaries'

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
  // Module boundaries: see src/modules/README.md.
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        {
          type: 'module',
          pattern: 'src/modules/*',
          capture: ['name'],
        },
        { type: 'platform', pattern: 'src/platform' },
        {
          type: 'shared',
          pattern: ['src/components', 'src/lib', 'src/i18n', 'src/types'],
        },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            // Any file may import files of its own element.
            { allow: { dependency: { relationship: { to: 'internal' } } } },
            // Pages and route handlers use platform and shared code.
            {
              from: { element: { type: 'app' } },
              allow: { to: { element: { types: ['platform', 'shared'] } } },
            },
            // Modules use platform and shared code.
            {
              from: { element: { type: 'module' } },
              allow: { to: { element: { types: ['platform', 'shared'] } } },
            },
            // Platform and shared code never depend on app or modules.
            {
              from: { element: { types: ['platform', 'shared'] } },
              allow: { to: { element: { types: ['platform', 'shared'] } } },
            },
            // Other modules are reached only through their index.ts.
            {
              from: { element: { types: ['app', 'module'] } },
              allow: {
                to: {
                  element: { type: 'module' },
                  file: { path: 'src/modules/*/index.ts' },
                },
              },
            },
          ],
        },
      ],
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
