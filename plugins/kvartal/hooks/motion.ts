// Animation offsets as stylesheet classes. Inline style attributes may not survive the
// app's sanitizer, so nothing in the scene depends on them: each distinct offset gets a
// class, and the scene's stylesheet lists them once the scene is built.

const offsets = new Map<number, string>()

/** A class that starts an element's animation this many seconds into its cycle. */
export function startAt(seconds: number): string {
  const tenths = Math.round(seconds * 10)
  const found = offsets.get(tenths)

  if (found !== undefined) {
    return found
  }

  const name = `o${offsets.size.toString(36)}`
  offsets.set(tenths, name)

  return name
}

export function offsetCss(): string {
  return [...offsets].map(([tenths, name]) => `.${name}{animation-delay:-${tenths / 10}s}`).join('')
}
