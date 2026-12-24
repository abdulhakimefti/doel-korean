/** Lists the words taken from each job lesson: REPORT=file npx vitest run tools/jobs.test.ts */
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { JOBS } from '../src/content'
import { explain } from '../src/lib/parse'
import { jobWords } from '../src/lib/jobwords'
it.skipIf(!process.env.REPORT)('jobs', () => {
  writeFileSync(process.env.REPORT!, JOBS.map(l => { const w = jobWords(l), bad = l.items.flatMap(i => explain(i, l.id)).filter(x => !x.ok).map(x => x.core); return (bad.length ? 'LOST ' + bad.join(' ') + ' ' : '') + `${l.id} ${w.length}: ${l.items.map(i => i.ko).join(' / ')}\n   ${w.map(i => `${i.id.includes('~') ? '' : '*'}${i.ko}=${i.bn}=${i.en}`).join('; ')}` }).join('\n'))
})
