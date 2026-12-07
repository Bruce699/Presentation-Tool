import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// The library's list of presentations (order and names) lives in src/presentations/library.json.
// The dev server reads and writes it, so presentations made or renamed in the browser land in the project.
// Nothing imports the file, so writing it never reloads the page.
const FILE = resolve(import.meta.dirname, '../src/presentations/library.json')

const read = () => JSON.parse(readFileSync(FILE, 'utf8'))
const write = entries => writeFileSync(FILE, `${JSON.stringify(entries, null, 2)}\n`)

const slugify = title =>
  title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled'

function body(req) {
  return new Promise((done, fail) => {
    let text = ''
    req.on('data', chunk => (text += chunk))
    req.on('end', () => {
      try { done(text ? JSON.parse(text) : {}) } catch (error) { fail(error) }
    })
  })
}

/** GET lists the library. POST create, rename, and delete update its entries. */
export function library() {
  return {
    name: 'showcase-library',
    configureServer(server) {
      server.middlewares.use('/__library', async (req, res) => {
        const send = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        }
        try {
          if (req.method === 'GET') return send(200, read())
          const { slug, title = '' } = await body(req)
          const entries = read()
          const name = String(title).trim() || 'Untitled'
          if (req.method === 'POST' && req.url === '/create') {
            const base = slugify(name)
            let unique = base
            for (let n = 2; entries.some(e => e.slug === unique); n++) unique = `${base}-${n}`
            const entry = { slug: unique, title: name }
            write([...entries, entry])
            return send(200, entry)
          }
          if (req.method === 'POST' && req.url === '/rename') {
            if (!entries.some(e => e.slug === slug && !e.deleted)) return send(404, { error: 'No such presentation' })
            write(entries.map(e => (e.slug === slug ? { ...e, title: name } : e)))
            return send(200, { slug, title: name })
          }
          if (req.method === 'POST' && req.url === '/delete') {
            const existing = entries.find(entry => entry.slug === slug)
            if (existing?.deleted) return send(200, existing)
            const unlisted = typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
              && existsSync(resolve(dirname(FILE), slug, 'index.ts'))
            if (!existing && !unlisted) return send(404, { error: 'No such presentation' })
            // Keep a deleted entry so an existing scene folder cannot add the tile back.
            const entry = { ...(existing ?? { slug, title: name }), deleted: true }
            write(existing ? entries.map(item => item.slug === slug ? entry : item) : [...entries, entry])
            return send(200, entry)
          }
          send(404, { error: 'Unknown request' })
        } catch (error) {
          send(500, { error: String(error) })
        }
      })
    },
  }
}
