// The scene each presentation was last left on (0-based), so its library tile shows that scene and
// opening it picks up there. Kept in this browser only; a blocked storage just means scene 1.
const key = (slug: string) => `showcase:scene:${slug}`

export function readLastScene(slug: string): number {
  try {
    const n = Number(localStorage.getItem(key(slug)))
    return Number.isInteger(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

export function writeLastScene(slug: string, scene: number) {
  try {
    localStorage.setItem(key(slug), String(scene))
  } catch {
    // Not stored; nothing depends on it.
  }
}
