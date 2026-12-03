import { defineConfig } from 'tsdown'

// One self-contained bundle per runtime, so neither deploy needs node_modules:
//   dist/lambda.mjs  -> Lambda handler `lambda.handler`
//   dist/node.mjs    -> ECS container command `node node.mjs`
export default defineConfig({
  entry: { lambda: 'src/entry/lambda.ts', node: 'src/entry/node.ts' },
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outDir: 'dist',
  fixedExtension: true,
  sourcemap: true,
  dts: false,
  clean: true,
  deps: {
    // Bundle everything; `pg-native` is an optional native driver pg never loads here.
    alwaysBundle: [/.*/],
    neverBundle: ['pg-native'],
    onlyBundle: false,
  },
  // Bundled CommonJS dependencies (e.g. pg) still call require().
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
})
