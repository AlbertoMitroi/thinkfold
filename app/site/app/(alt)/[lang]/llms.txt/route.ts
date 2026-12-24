import { llms } from '../../../../../src/ui/site/llms'
import { languages, ready } from '../../../../../src/ui/site/other'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = languages
export const GET = async (_: Request, { params }: { params: Promise<{ lang: string }> }) => llms(await ready((await params).lang))
