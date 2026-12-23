import { type ComponentType, Suspense, lazy } from 'react'

export default function dynamic<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, opts: { loading: ComponentType; ssr?: boolean }) {
  const Loaded = lazy(load) as unknown as ComponentType<P>
  return (props: P) => <Suspense fallback={<opts.loading />}><Loaded {...props} /></Suspense>
}
