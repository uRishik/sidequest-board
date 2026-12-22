/** Web addresses only: nothing a guest types can become a `javascript:` link. */
const ADDRESS = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?')\]]/g

export interface TextPart {
  text: string
  href?: string
}

/** Splits text into plain parts and links. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = []
  let end = 0
  for (const match of text.matchAll(ADDRESS)) {
    if (match.index > end) parts.push({ text: text.slice(end, match.index) })
    parts.push({ text: match[0], href: match[0] })
    end = match.index + match[0].length
  }
  if (end < text.length) parts.push({ text: text.slice(end) })
  return parts
}

/** Each address in the text once, in order. */
export const findLinks = (text: string): string[] => [...new Set(text.match(ADDRESS))]

/** "https://www.example.com/a/" reads better as "example.com/a". */
export const shortAddress = (href: string) => href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
