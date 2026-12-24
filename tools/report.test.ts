/** Writes how each word of the texts is split, for checking by eye: REPORT=file npx vitest run tools/report.test.ts */
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { TEXTS } from '../src/content/texts'
import { explain } from '../src/lib/parse'
it.skipIf(!process.env.REPORT)('report', () => {
  const out: string[] = []
  for (const t of TEXTS) { out.push(`=${t.id} ${t.words}`); for (const l of t.lines) out.push(explain(l, undefined, t.fix).map(x => (x.ok ? `${x.core}(${x.parts.map(p => (p.kind === 'word' ? p.ko + ':' + p.en : p.ko)).join('+')})` : `??${x.core}`)).join(' ')) }
  writeFileSync(process.env.REPORT!, out.join('\n'))
})
