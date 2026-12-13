import { readFile, writeFile } from 'node:fs/promises'

// vue-tsc emits Foo.vue.d.ts. ESM TypeScript resolves it from Foo.vue.js in
// both NodeNext and Bundler; a bare Foo.vue specifier only works in Bundler.
const index = new URL('../dist/types/vue/src/index.d.ts', import.meta.url)
const declarations = await readFile(index, 'utf8')
await writeFile(index, declarations.replaceAll(/(from ['"]\.\/[^'"]+\.vue)(['"])/g, '$1.js$2'))
