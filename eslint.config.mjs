import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'

const config = [{ ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] }, ...next, ...ts, prettier]
export default config
