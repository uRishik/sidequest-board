import { describe, expect, it } from 'vitest'
import { findLinks, shortAddress, splitLinks } from './links'

describe('links in text', () => {
  it('separates links from the words and punctuation around them', () => {
    expect(splitLinks('See https://example.com/a, then (http://b.org/x?y=1).')).toEqual([
      { text: 'See ' },
      { text: 'https://example.com/a', href: 'https://example.com/a' },
      { text: ', then (' },
      { text: 'http://b.org/x?y=1', href: 'http://b.org/x?y=1' },
      { text: ').' },
    ])
  })

  it('never links anything but web addresses', () => {
    for (const text of ['javascript:alert(1)', 'data:text/html,x', 'example.com', 'plain']) {
      expect(splitLinks(text)).toEqual([{ text }])
    }
  })

  it('lists each address once and shortens it for display', () => {
    expect(findLinks('https://a.com https://b.com https://a.com')).toEqual(['https://a.com', 'https://b.com'])
    expect(findLinks('none')).toEqual([])
    expect(shortAddress('https://www.example.com/docs/')).toBe('example.com/docs')
  })
})
