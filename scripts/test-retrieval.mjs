import assert from 'node:assert/strict'
import { retrieve, queryTerms, wantsTasks, snippet } from '../src/services/retrieval.js'
import { bucket, todayKey } from '../src/services/taskService.js'
import { sampleMemories } from '../src/utils/sampleData.js'

const top = (q) => retrieve(q, sampleMemories).map((r) => r.memory.id)
assert.deepEqual(queryTerms('Find my notes about Firebase.'), ['firebase'])
assert.equal(top('Find my notes about Firebase.')[0], 'm1')
assert.equal(top('What did I plan for my university project?')[0], 'm2')
assert.equal(top('Show me everything related to database optimization.')[0], 'm2')
assert.equal(top('What did I discuss with Ahmed?')[0], 'm3')
assert.ok(top('what tasks did I mention in my previous meetings?').includes('m3'))
assert.deepEqual(top('gym routine'), []) // m5 is archived, so it is excluded
assert.deepEqual(top('zzzz quantum'), [])
assert.ok(retrieve('gym routine', sampleMemories, { includeArchived: true }).length === 1)
assert.ok(wantsTasks('What deadlines do I have this month?') && !wantsTasks('Summarize my projects'))
assert.ok(snippet(sampleMemories[0], ['fallback']).includes('cloud'))
const t = (dueDate, completed = false) => ({ dueDate, completed })
assert.equal(bucket(t('2000-01-01')), 'overdue'); assert.equal(bucket(t(todayKey())), 'today')
assert.equal(bucket(t('2999-01-01')), 'upcoming'); assert.equal(bucket(t(null)), 'nodate'); assert.equal(bucket(t('2000-01-01', true)), 'done')
console.log('retrieval and task helper tests passed')
