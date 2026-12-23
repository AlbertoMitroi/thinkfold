import type { ComponentProps, MouseEvent } from 'react'
import { full, go } from './navigation'

export default function Link({ href, onClick, ...rest }: ComponentProps<'a'> & { href: string }) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    // Cu o tastă apăsată omul vrea filă nouă, iar asta o face browserul.
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || href.startsWith('#')) return
    e.preventDefault()
    go(href)
  }
  return <a {...rest} href={full(href)} onClick={click} />
}
