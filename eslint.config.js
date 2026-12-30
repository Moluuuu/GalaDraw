import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  { rules: { 'no-irregular-whitespace': ['error', { skipTemplates: true }] } },
  { files: ['**/*.ts'], extends: [tseslint.configs.recommended] },
  { files: ['src/**/*.js', 'demo/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.mjs', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
  { files: ['tests/e2e/**/*.mjs'], languageOptions: { globals: globals.browser } },
)
