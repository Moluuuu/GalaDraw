import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser }, globals: globals.browser },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'error',
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
  },
  {
    files: ['src/core/**/*.ts', 'src/engine/**/*.ts', 'src/shared/**/*.js', 'src/app/stage.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['**/scenes/**', '**/scenes', '**/services/**', '**/admin/**', '**/app/**'] },
      ],
    },
  },
  { rules: { 'no-irregular-whitespace': ['error', { skipTemplates: true }] } },
  { files: ['**/*.ts'], extends: [tseslint.configs.recommended] },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.mjs', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
  { files: ['tests/e2e/**/*.mjs'], languageOptions: { globals: globals.browser } },
)
