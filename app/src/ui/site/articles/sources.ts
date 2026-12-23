import { SOURCES } from '../../history/sources'

/** Surse deschise pe 2026-12-23: afirmația din articol se regăsește în pagina de la adresă. La studiile de pe PubMed am citit rezumatul. Larkin și Simon: editura nu lasă programele să deschidă pagina, deci rezumatul e citit prin Crossref. Titlurile rămân cum au apărut; `where` scris în română vine ca pereche [ro, en]. */
const { bush, clark, risko, roediger, cepeda, gtd, code, karpathy } = SOURCES
export const CITED = {
  bush: { ...bush, url: 'https://www.w3.org/History/1945/vbush/vbush6.shtml' }, clark, risko, roediger, cepeda, gtd, code, karpathy,
  schmidt: { by: 'Johannes F.K. Schmidt', title: 'Niklas Luhmann’s Card Index: The Fabrication of Serendipity', where: 'Sociologica 12(1), 2018', url: 'https://doi.org/10.6092/issn.1971-8853/8350' },
  zettel: { by: 'zettelkasten.de', title: 'Introduction to the Zettelkasten Method', where: ['ghid semnat Sascha, 2020', 'guide by Sascha, 2020'], url: 'https://zettelkasten.de/introduction/' },
  murre: { by: 'Jaap M. J. Murre, Joeri Dros', title: 'Replication and Analysis of Ebbinghaus’ Forgetting Curve', where: 'PLOS ONE 10(7), 2015', url: 'https://doi.org/10.1371/journal.pone.0120644' },
  wammes: { by: 'Jeffrey D. Wammes, Melissa E. Meade, Myra A. Fernandes', title: 'The drawing effect: Evidence for reliable and robust memory benefits in free recall', where: 'Quarterly Journal of Experimental Psychology 69(9), 2016', url: 'https://pubmed.ncbi.nlm.nih.gov/26444654/' },
  waterloo: { by: 'University of Waterloo', title: 'Need to remember something? Better draw it, study finds', where: 'uwaterloo.ca', url: 'https://uwaterloo.ca/news/news/need-remember-something-better-draw-it-study-finds' },
  larkin: { by: 'Jill H. Larkin, Herbert A. Simon', title: 'Why a Diagram is (Sometimes) Worth Ten Thousand Words', where: 'Cognitive Science 11(1), 1987', url: 'https://doi.org/10.1111/j.1551-6708.1987.tb00863.x' },
  scullin: { by: 'Michael K. Scullin et al.', title: 'The effects of bedtime writing on difficulty falling asleep', where: 'Journal of Experimental Psychology: General 147(1), 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/29058942/' },
  masicampo: { by: 'E. J. Masicampo, Roy F. Baumeister', title: 'Consider it done! Plan making can eliminate the cognitive effects of unfulfilled goals', where: 'Journal of Personality and Social Psychology 101(4), 2011', url: 'https://pubmed.ncbi.nlm.nih.gov/21688924/' },
  bergman: { by: 'Ofer Bergman, Noa Gradovitch, Judit Bar-Ilan, Ruth Beyth-Marom', title: 'Folder versus tag preference in personal information management', where: 'JASIST 64(10), 2013', url: 'https://ideas.repec.org/a/bla/jamist/v64y2013i10p1995-2012.html' },
  ollama: { by: 'Ollama', title: 'FAQ', where: 'docs.ollama.com', url: 'https://docs.ollama.com/faq' },
  mcpintro: { by: 'Model Context Protocol', title: 'What is the Model Context Protocol (MCP)?', where: ['documentația oficială', 'official documentation'], url: 'https://modelcontextprotocol.io/docs/getting-started/intro' },
  mcparh: { by: 'Model Context Protocol', title: 'Architecture overview', where: ['documentația oficială, versiunea 2026-07-28', 'official documentation, version 2026-07-28'], url: 'https://modelcontextprotocol.io/docs/learn/architecture' },
  mcpspec: { by: 'Model Context Protocol', title: 'Specification', where: ['capitolul Security and Trust & Safety', 'section Security and Trust & Safety'], url: 'https://modelcontextprotocol.io/specification/latest' },
  anunt: { by: 'Anthropic', title: 'Introducing the Model Context Protocol', where: ['25 noiembrie 2024', 'November 25, 2024'], url: 'https://www.anthropic.com/news/model-context-protocol' },
  aaif: { by: 'Anthropic', title: 'Donating the Model Context Protocol and establishing the Agentic AI Foundation', where: ['9 decembrie 2025', 'December 9, 2025'], url: 'https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation' },
  obsidian: { by: 'Obsidian', title: 'How Obsidian stores data', where: ['ajutorul oficial', 'official help'], url: 'https://obsidian.md/help/data-storage' },
  notion: { by: 'Notion', title: 'Security', where: 'notion.com', url: 'https://www.notion.com/security' },
  localfirst: { by: 'Martin Kleppmann, Adam Wiggins, Peter van Hardenberg, Mark McGranaghan', title: 'Local-first software: You own your data, in spite of the cloud', where: ['Ink & Switch, aprilie 2019', 'Ink & Switch, April 2019'], url: 'https://www.inkandswitch.com/essay/local-first/' },
  filevault: { by: 'Apple', title: 'Protect data on your Mac with FileVault', where: ['ghidul macOS', 'macOS User Guide'], url: 'https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac' },
} as const
export type CitedId = keyof typeof CITED
