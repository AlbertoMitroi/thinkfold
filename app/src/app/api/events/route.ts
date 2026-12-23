import { api, onChange } from '../../../server/store'

export const dynamic = 'force-dynamic'
export const GET = api(async (req) => {
  const enc = new TextEncoder()
  let stop = () => {}
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (s: string) => { try { out.enqueue(enc.encode(s)) } catch { stop() } }
      const off = await onChange({ tell: () => send('data: change\n\n'), end: () => stop() })
      const beat = setInterval(() => send(': viu\n\n'), 25_000)
      stop = () => { clearInterval(beat); off(); stop = () => {}; try { out.close() } catch {} }
      req.signal.addEventListener('abort', () => stop())
      if (req.signal.aborted) return stop()
      send('data: ready\n\n')
    },
    cancel: () => stop(),
  })
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } })
})
