import { ExternalLink } from 'lucide-react'
import { findLinks, shortAddress, splitLinks } from '@/lib/links'

const props = { target: '_blank', rel: 'noopener noreferrer nofollow' }

/** Text whose web addresses can be clicked. */
export function LinkedText({ children }: { children: string }) {
  return splitLinks(children).map(({ text, href }, i) =>
    href ? (
      <a key={i} href={href} {...props} className="text-link underline underline-offset-2">
        {text}
      </a>
    ) : (
      text
    ),
  )
}

/** The addresses in a text that is being shown in an edit field. */
export function LinkList({ text }: { text: string }) {
  const links = findLinks(text)
  if (links.length === 0) return null
  return (
    <ul aria-label="Links in the description" className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map((href) => (
        <li key={href} className="min-w-0">
          <a href={href} {...props} className="flex items-center gap-1.5 text-link hover:underline">
            <ExternalLink size={14} aria-hidden className="shrink-0" />{' '}
            <span className="truncate">{shortAddress(href)}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
