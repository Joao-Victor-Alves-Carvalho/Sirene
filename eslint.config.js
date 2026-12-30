import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist/**', 'dist-android/**', 'android/**'] },
  tseslint.configs.recommended,
)
