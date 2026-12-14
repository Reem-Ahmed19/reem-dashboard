// Copies the portfolio's content (../reem-desk/src/data/seed.js) into src/demo-data.json
// so demo mode shows your real content.  →  npm run demo-data
import { writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const seedPath = process.argv[2] || '../reem-desk/src/data/seed.js'
const seed = await import(new URL(seedPath, `file://${process.cwd()}/`).href)
const withIds = (rows) => rows.map((r) => ({ id: randomUUID(), ...r }))

const data = {
  profile: [{ id: 1, ...seed.profile }],
  pages: seed.pages.map((p) => ({ script: null, ...p })),
  categories: withIds(seed.categories),
  projects: withIds(seed.projects),
  services: withIds(seed.services),
  skills: withIds(seed.skills),
  experience: withIds(seed.experience),
  education: withIds(seed.education),
  process_steps: withIds(seed.processSteps),
  contact_messages: [
    {
      id: randomUUID(),
      name: 'Sara (demo message)',
      email: 'sara@example.com',
      subject: 'Internship',
      message: 'Hi Reem! Loved the desk hero. We have a UI/UX internship opening this summer. Would you like to chat?',
      created_at: new Date(Date.now() - 3600e3 * 5).toISOString(),
      is_read: false,
    },
    {
      id: randomUUID(),
      name: 'Omar (demo message)',
      email: 'omar@example.com',
      subject: 'Freelance project',
      message: 'Can you design a logo and a small landing page for my coffee brand?',
      created_at: new Date(Date.now() - 3600e3 * 52).toISOString(),
      is_read: true,
    },
  ],
}
writeFileSync(new URL('../src/demo-data.json', import.meta.url), JSON.stringify(data, null, 2))
console.log('✓ src/demo-data.json written')
