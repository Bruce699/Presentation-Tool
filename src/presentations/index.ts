import type { Presentation } from '../engine/types'

/** A presentation as the library lists it: its folder's name and its title. */
export type LibraryEntry = { slug: string; title: string; deleted?: boolean }

// Every folder here with an index.ts is a presentation; its default export has the scenes.
const modules = Object.values(
  import.meta.glob<Presentation>('./*/index.ts', { eager: true, import: 'default' }),
)

/** What the library shows before the dev server answers (or when there is none). */
export const builtInEntries: LibraryEntry[] = modules.map(({ slug, title }) => ({ slug, title }))

/** The library's entries as presentations. One with no folder yet is an empty canvas, ready for scenes. */
export function presentationsFor(entries: LibraryEntry[]): Presentation[] {
  const listed = entries.filter((entry) => !entry.deleted).map(
    ({ slug, title }) => ({ ...(modules.find((m) => m.slug === slug) ?? { scenes: [] }), slug, title }),
  )
  const unlisted = modules.filter((m) => !entries.some((e) => e.slug === m.slug))
  return [...listed, ...unlisted]
}

/** Loads the library's list from the dev server (src/presentations/library.json). */
export async function loadLibrary(): Promise<LibraryEntry[]> {
  try {
    const res = await fetch('/__library')
    if (res.ok) return await res.json()
  } catch {
    // No dev server: fall back to the presentations in the code.
  }
  return builtInEntries
}

async function post(path: string, data: object): Promise<LibraryEntry> {
  const res = await fetch(`/__library/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Library ${path} failed`)
  return res.json()
}

export const createPresentation = (title: string) => post('create', { title })
export const renamePresentation = (slug: string, title: string) => post('rename', { slug, title })
export const deletePresentation = (slug: string, title: string) => post('delete', { slug, title })
