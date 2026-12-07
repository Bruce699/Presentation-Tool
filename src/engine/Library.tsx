import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { readLastScene } from './lastScene'
import { Miniature } from './Stage'
import type { Presentation } from './types'

const COLUMNS = 6
const COLUMN_GAP = 28 // .library-grid's column-gap in styles.css

interface Props {
  presentations: Presentation[]
  /** Hide this presentation's thumbnail: the player is zooming to or from its place. */
  hidden?: string | null
  onOpen: (slug: string) => void
  onCreate: (title: string) => Promise<void>
  onRename: (slug: string, title: string) => void
  onDelete: (slug: string, title: string) => Promise<void>
}

/** A white page of presentations, six to a row, with a tile at the end for starting a new one. */
export function Library({ presentations, hidden, onOpen, onCreate, onRename, onDelete }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const [tileWidth, setTileWidth] = useState(0)
  const [drafting, setDrafting] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ presentation: Presentation; x: number; y: number } | null>(null)
  const [deleting, setDeleting] = useState<Presentation | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  const openMenu = (presentation: Presentation, trigger: HTMLElement, x: number, y: number) => {
    triggerRef.current = trigger
    setMenu({ presentation, x: Math.max(8, Math.min(x, window.innerWidth - 184)), y: Math.max(8, Math.min(y, window.innerHeight - 56)) })
  }

  useEffect(() => {
    if (!menu) return
    const outside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [menu])

  useLayoutEffect(() => {
    const el = grid.current!
    const measure = () => setTileWidth((el.clientWidth - COLUMN_GAP * (COLUMNS - 1)) / COLUMNS)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    document.title = 'Showcase'
  }, [])

  return (
    <div className="library">
      <div className="library-grid" ref={grid}>
        {presentations.map((p) => {
          const scene = p.scenes[Math.min(readLastScene(p.slug), p.scenes.length - 1)]
          const Scene = scene?.component
          return (
            <div
              className="library-tile"
              key={p.slug}
              onContextMenu={(event) => {
                if ((event.target as HTMLElement).closest('input')) return
                const trigger = event.currentTarget.querySelector<HTMLElement>('.library-thumb')
                if (!trigger) return
                event.preventDefault()
                const bounds = trigger.getBoundingClientRect()
                openMenu(p, trigger, event.clientX || bounds.left, event.clientY || bounds.bottom)
              }}
            >
              {/* Not a <button>: scenes can have buttons of their own. */}
              <div
                className="library-thumb"
                role="button"
                tabIndex={0}
                data-thumb={p.slug}
                style={{ visibility: hidden === p.slug ? 'hidden' : undefined }}
                onClick={() => onOpen(p.slug)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') onOpen(p.slug)
                  if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                    event.preventDefault()
                    const bounds = event.currentTarget.getBoundingClientRect()
                    openMenu(p, event.currentTarget, bounds.left, bounds.bottom)
                  }
                }}
                aria-haspopup="menu"
                aria-expanded={menu?.presentation.slug === p.slug}
                aria-label={`Open ${p.title}`}
              >
                {Scene && tileWidth > 0 && (
                  <Miniature width={tileWidth}>
                    <div className="scene">
                      <Scene sceneId={scene.id} step={0} thumbnail />
                    </div>
                  </Miniature>
                )}
              </div>
              {renaming === p.slug ? (
                <NameField
                  initial={p.title}
                  onDone={(title) => {
                    setRenaming(null)
                    if (title && title !== p.title) onRename(p.slug, title)
                  }}
                />
              ) : (
                <div className="library-name" title="Rename" onClick={() => setRenaming(p.slug)}>
                  {p.title}
                </div>
              )}
            </div>
          )
        })}
        {drafting && (
          <div className="library-tile">
            <div className="library-thumb" />
            <NameField
              initial=""
              onDone={(title) => {
                if (!title) setDrafting(false)
                else onCreate(title).finally(() => setDrafting(false))
              }}
            />
          </div>
        )}
        {!drafting && (
          <div className="library-tile">
            <button className="library-thumb library-new" onClick={() => setDrafting(true)} aria-label="New presentation">
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <path d="M11 3v16M3 11h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {menu && (
        <div className="library-context-menu" role="menu" aria-label={menu.presentation.title} ref={menuRef} style={{ left: menu.x, top: menu.y }}>
          <button
            type="button"
            role="menuitem"
            autoFocus
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                setMenu(null)
                triggerRef.current?.focus()
              }
            }}
            onClick={() => {
              setDeleting(menu.presentation)
              setMenu(null)
            }}
          >Delete</button>
        </div>
      )}
      {deleting && (
        <DeleteDialog
          presentation={deleting}
          onClose={(deleted) => {
            setDeleting(null)
            if (!deleted) triggerRef.current?.focus()
          }}
          onDelete={() => onDelete(deleting.slug, deleting.title)}
        />
      )}
    </div>
  )
}

function DeleteDialog({ presentation, onClose, onDelete }: {
  presentation: Presentation
  onClose: (deleted: boolean) => void
  onDelete: () => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  useLayoutEffect(() => { dialog.current?.showModal() }, [])

  return (
    <dialog
      className="library-delete-dialog"
      ref={dialog}
      aria-labelledby="library-delete-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose(false)
      }}
    >
      <h2 id="library-delete-title">Delete “{presentation.title}”?</h2>
      <p>This removes the presentation from the library.</p>
      {failed && <p role="alert">The library couldn’t delete this presentation. Try again.</p>}
      <div className="library-delete-actions">
        <button type="button" autoFocus disabled={pending} onClick={() => onClose(false)}>Cancel</button>
        <button type="button" disabled={pending} onClick={async () => {
          setPending(true)
          setFailed(false)
          try {
            await onDelete()
            onClose(true)
          } catch {
            setFailed(true)
            setPending(false)
          }
        }}>{pending ? 'Deleting…' : 'Delete'}</button>
      </div>
    </dialog>
  )
}

/** The name tag, editable: Enter or clicking away keeps it, Escape leaves it as it was. */
function NameField({ initial, onDone }: { initial: string; onDone: (title: string) => void }) {
  const done = useRef(false)
  const finish = (title: string) => {
    if (done.current) return
    done.current = true
    onDone(title.trim())
  }
  return (
    <input
      className="library-name library-name-input"
      autoFocus
      defaultValue={initial}
      placeholder="Untitled"
      onFocus={(e) => e.currentTarget.select()}
      onBlur={(e) => finish(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(e.currentTarget.value)
        if (e.key === 'Escape') finish(initial)
      }}
    />
  )
}
