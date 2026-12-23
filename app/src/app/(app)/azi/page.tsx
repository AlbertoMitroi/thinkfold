'use client'
import { useEffect, useState } from 'react'
import { FOLDERS } from '../../../core/doc'
import { NotePage } from '../../../ui/doc-page'
import { today } from '../../../ui/vault'

export default function Page() {
  const [day, setDay] = useState('')
  // Ziua se ia din browser și se schimbă după miezul nopții, când revii în fereastră.
  useEffect(() => {
    const now = () => setDay(today())
    now()
    window.addEventListener('focus', now)
    return () => window.removeEventListener('focus', now)
  }, [])
  const path = `${FOLDERS.day}/${day}.md`
  return day ? <NotePage key={path} path={path} /> : null
}
