import { stat } from "node:fs/promises"

/** Accept only absolute local paths, never editor commands, network shares or server-relative paths. */
export function parseLink(href: string) {
  if (/[\\\x00-\x1f\x7f-\x9f]/.test(href)) return
  try {
    let path = href
    let hash = ""

    if (/^file:\/\//i.test(href)) {
      const url = new URL(href)
      if ((url.hostname && url.hostname !== "localhost") || url.search) return
      // File URL separators must stay literal; decoding an encoded slash would change path segments.
      if (/%2f/i.test(url.pathname)) return
      path = decodeURIComponent(url.pathname)
      hash = url.hash
    } else {
      // OpenCode already decoded the path; decoding it again would corrupt literal percent signs.
      const suffix = /#L[+-]?\d.*$/.exec(path)
      if (suffix) {
        hash = suffix[0]
        path = path.slice(0, -hash.length)
      }
    }

    const position = hash ? /^#L(\d+)(?:C(\d+))?$/.exec(hash) : undefined
    if (hash && !position) return
    const line = position ? Number(position[1]) : undefined
    const column = position?.[2] ? Number(position[2]) : undefined
    if ([line, column].some((value) => value !== undefined && (!Number.isSafeInteger(value) || value < 1))) return

    path = path.replace(/^\/([a-z]:\/)/i, "$1")
    if (
      !/^(?:\/|[a-z]:\/)/i.test(path) ||
      path.startsWith("//") ||
      /[\\\x00-\x1f\x7f-\x9f]/.test(path)
    ) return

    const encoded = path.split("/").map(encodeURIComponent).join("/").replace(/^([a-z])%3A\//i, "$1:/")
    const selection = line === undefined ? "" : `:${line}${column === undefined ? "" : `:${column}`}`
    return { path, line, uri: `vscode://file/${encoded.replace(/^\//, "")}${selection}` }
  } catch {
    return
  }
}

/** Resolve on the client only; a path on a remote OpenCode server may not exist here. */
export async function localTarget(href: string) {
  const target = parseLink(href)
  if (!target) throw new Error("Invalid absolute file link.")
  const info = await stat(target.path)
  if (!info.isFile() && !info.isDirectory()) throw new Error("The local target is not a file or directory.")
  if (info.isDirectory() && target.line !== undefined) throw new Error("A directory cannot have a line or column.")
  return target
}
