import { languages, ready } from '../../../../../../src/ui/site/other'
import { rss } from '../../../../../../src/ui/site/rss'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = languages
export const GET = async (_: Request, { params }: { params: Promise<{ lang: string }> }) => rss(await ready((await params).lang))
