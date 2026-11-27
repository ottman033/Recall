const d = (days) => new Date(Date.now() + days * 864e5).toISOString()

export const CATEGORIES = ['Work', 'University', 'Personal', 'Ideas', 'Learning', 'Health']

export const sampleMemories = [
  { id: 'm1', title: 'Firebase AI Logic hybrid inference notes', content: 'Hybrid inference prefers the on-device model in Chrome when available and falls back to the cloud model. Check the inference source on the result before showing it to users.', category: 'Learning', tags: ['firebase', 'ai', 'hackathon'], summary: 'Hybrid inference uses on-device first, cloud as fallback.', isFavorite: true, isArchived: false, isPinned: true, createdAt: d(-6), updatedAt: d(-2) },
  { id: 'm2', title: 'University project plan: database optimization', content: 'Compare B-tree and hash indexes on the course dataset. Write the benchmark report and prepare slides. Meeting with Prof. Karim on Friday.', category: 'University', tags: ['database', 'project', 'indexes'], summary: 'Benchmark index types, write report, meet Prof. Karim on Friday.', isFavorite: false, isArchived: false, isPinned: false, createdAt: d(-4), updatedAt: d(-4) },
  { id: 'm3', title: 'Weekly sync with Ahmed', content: 'Ahmed will share the API spec by Wednesday. We agreed to ship the onboarding flow before the end of the month. Follow up on the design review.', category: 'Work', tags: ['meeting', 'ahmed'], summary: 'Ahmed shares API spec Wednesday; onboarding ships this month.', isFavorite: true, isArchived: false, isPinned: false, createdAt: d(-2), updatedAt: d(-1) },
  { id: 'm4', title: 'App idea: voice journal', content: 'A journal that transcribes voice notes on-device and tags them automatically. Needs offline support first.', category: 'Ideas', tags: ['idea', 'offline'], summary: '', isFavorite: false, isArchived: false, isPinned: false, createdAt: d(-1), updatedAt: d(-1) },
  { id: 'm5', title: 'Old gym routine', content: 'Three-day split, rotating push, pull and legs. Replaced by the new plan.', category: 'Health', tags: ['fitness'], summary: '', isFavorite: false, isArchived: true, isPinned: false, createdAt: d(-40), updatedAt: d(-30) },
]

export const sampleTasks = [
  { id: 't1', title: 'Write benchmark report', description: '', priority: 'high', dueDate: d(3), completed: false, sourceMemoryId: 'm2', createdAt: d(-3) },
  { id: 't2', title: 'Follow up on design review', description: '', priority: 'medium', dueDate: d(1), completed: false, sourceMemoryId: 'm3', createdAt: d(-1) },
  { id: 't3', title: 'Read Firebase App Check docs', description: '', priority: 'low', dueDate: d(-1), completed: true, sourceMemoryId: 'm1', createdAt: d(-5) },
]
