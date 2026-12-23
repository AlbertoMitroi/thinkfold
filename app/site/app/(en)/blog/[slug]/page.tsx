import { posts } from '../../../../../src/ui/site/pagini/articol'

export const dynamicParams = false
export const { generateStaticParams, generateMetadata, Page } = posts('en')
export default Page
