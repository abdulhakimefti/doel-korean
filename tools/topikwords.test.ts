/** Counts the words of the TOPIK questions that the splitter cannot explain. */
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { PAPERS_T } from '../src/content/topik'
import { explain } from '../src/lib/parse'
it.skipIf(!process.env.REPORT)('topik', () => {
  const ws = PAPERS_T.flatMap(p => p.qs).flatMap(q => [q.text, ...q.talk.map(t => t.ko)]).flatMap(ko => explain({ ko, bn: '', en: '' })), bad = ws.filter(w => !w.ok)
  writeFileSync(process.env.REPORT!, `${ws.length} ${bad.length} ${[...new Set(bad.map(w => w.core))].join(' ')}`)
})
