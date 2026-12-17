import { expect, test } from 'claude-code/testing'

import { emptyDex } from './dex.ts'

for (const hallOfFame of [true, false]) {
  test(`/halloffame is ${hallOfFame ? '' : 'not '}registered when hallOfFame is ${hallOfFame}`, async ($, on) => {
    const names: string[] = []
    on('command.register', (_, e) => {
      names.push(e.name)
      return { value: { command: e.name } }
    })
    on('store.get', () => ({ value: { ...emptyDex(), hallOfFame } }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))

    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

    expect(names.includes('halloffame')).toBe(hallOfFame)
  })
}
