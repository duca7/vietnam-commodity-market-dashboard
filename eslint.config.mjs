import tseslint from 'typescript-eslint';
export default tseslint.config({ignores:['**/.next/**','**/dist/**','**/node_modules/**','**/next-env.d.ts']}, ...tseslint.configs.recommended, {files:['**/*.cjs','packages/db/index.js'],rules:{'@typescript-eslint/no-require-imports':'off'}});
