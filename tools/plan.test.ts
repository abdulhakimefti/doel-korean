/** Prints how long lessons are and how often each word comes up. */
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { JOBS, MAIN } from '../src/content'
import { isGraded, lessonPlan, wordPlan } from '../src/lib/exercises'
it.skipIf(!process.env.REPORT)('plan', () => {
  const row = (n: string, ps: ReturnType<typeof lessonPlan>[]) => `${n}: steps avg ${(ps.reduce((a, p) => a + p.length, 0) / ps.length).toFixed(1)} max ${Math.max(...ps.map(p => p.length))} graded ${(ps.reduce((a, p) => a + p.filter(isGraded).length, 0) / ps.length).toFixed(1)}`
  writeFileSync(process.env.REPORT!, [row('main 1-30', MAIN.slice(0, 30).map(l => lessonPlan(l))), row('main 31+', MAIN.slice(30).map(l => lessonPlan(l))), row('job words', JOBS.map(l => wordPlan(l))), row('job sentences', JOBS.map(l => lessonPlan(l))), 'items ' + MAIN.map(l => l.items.length).join(' '), 'jobs ' + JOBS.map(l => `${l.id}@${l.at}:${l.items.length}`).join(' ')].join('\n'))
})
