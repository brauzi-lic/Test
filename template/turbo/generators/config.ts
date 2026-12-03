import type { PlopTypes } from '@turbo/gen'

const LAYERS = [
  'layer:schemas',
  'layer:contract',
  'layer:domain',
  'layer:infra',
  'layer:services',
  'layer:client',
]

/**
 * `pnpm gen package`: a new workspace package that already typechecks, lints, tests,
 * has a boundary tag and an AGENTS.md. Run it rather than copying a package by hand.
 */
export default function generator(plop: PlopTypes.NodePlopAPI): void {
  plop.setGenerator('package', {
    description: 'New workspace package in packages/',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Package name (kebab-case, without @minda/):',
        validate: (value: string) => /^[a-z][a-z0-9-]*$/.test(value) || 'kebab-case only',
      },
      {
        type: 'list',
        name: 'layer',
        message: 'Layer (decides what it may depend on, see turbo.json boundaries):',
        choices: LAYERS,
      },
      { type: 'input', name: 'description', message: 'One line: what is it for?' },
    ],
    actions: [
      'package.json',
      'tsconfig.json',
      'turbo.json',
      'AGENTS.md',
      'src/index.ts',
      'src/index.test.ts',
    ].map((file) => ({
      type: 'add',
      path: `{{ turbo.paths.root }}/packages/{{ name }}/${file}`,
      templateFile: `templates/package/${file}.hbs`,
    })),
  })
}
