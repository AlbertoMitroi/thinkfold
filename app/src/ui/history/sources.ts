/** Sursele istoriei, aceleași în ambele limbi. Titlurile rămân în limba în care au apărut. */
export const SOURCES = {
  moss: { by: 'Ann Moss', title: 'Printed Commonplace-Books and the Structuring of Renaissance Thought', where: 'Oxford University Press, 1996', url: 'https://doi.org/10.1093/acprof:oso/9780198159087.001.0001' },
  locke: { by: 'John Locke', title: 'A New Method of Making Common-Place-Books', where: 'London, 1706. Public Domain Review', url: 'https://publicdomainreview.org/collection/john-lockes-method-for-common-place-books-1685/' },
  yeo: { by: 'Richard Yeo', title: 'John Locke’s Note-Taking in France, 1675-1679', where: 'Studi Lockiani 4, 2023', url: 'https://www.journal.edizioniets.eu/index.php/studilockiani/article/view/639' },
  luhmann: { by: 'Niklas Luhmann-Archiv', title: 'Zettelkasten', where: 'Universität Bielefeld', url: 'https://niklas-luhmann-archiv.de/nachlass/zettelkasten' },
  bush: { by: 'Vannevar Bush', title: 'As We May Think', where: 'The Atlantic Monthly, July 1945. W3C copy', url: 'https://www.w3.org/History/1945/vbush/vbush.shtml' },
  licklider: { by: 'J. C. R. Licklider', title: 'Man-Computer Symbiosis', where: 'IRE Transactions on Human Factors in Electronics, March 1960', url: 'https://groups.csail.mit.edu/medg/people/psz/Licklider.html' },
  engelbart: { by: 'Douglas C. Engelbart', title: 'Augmenting Human Intellect: A Conceptual Framework', where: 'SRI Summary Report, October 1962', url: 'https://www.dougengelbart.org/content/view/138/' },
  demo: { by: 'Doug Engelbart Institute', title: 'The 1968 Demo', where: 'Fall Joint Computer Conference, December 9, 1968', url: 'https://www.dougengelbart.org/content/view/209/' },
  clark: { by: 'Andy Clark, David J. Chalmers', title: 'The Extended Mind', where: 'Analysis 58(1), 1998', url: 'https://consc.net/papers/extended.html' },
  risko: { by: 'Evan F. Risko, Sam J. Gilbert', title: 'Cognitive Offloading', where: 'Trends in Cognitive Sciences 20(9), 2016', url: 'https://pubmed.ncbi.nlm.nih.gov/27542527/' },
  roediger: { by: 'Henry L. Roediger, Jeffrey D. Karpicke', title: 'Test-Enhanced Learning', where: 'Psychological Science 17(3), 2006', url: 'https://pubmed.ncbi.nlm.nih.gov/16507066/' },
  cepeda: { by: 'Nicholas J. Cepeda et al.', title: 'Distributed Practice in Verbal Recall Tasks', where: 'Psychological Bulletin 132(3), 2006', url: 'https://pubmed.ncbi.nlm.nih.gov/16719566/' },
  allen: { by: 'David Allen', title: 'Getting Things Done', where: '2001. GTD timeline', url: 'https://gettingthingsdone.com/about/' },
  gtd: { by: 'David Allen Company', title: 'What is GTD?', where: 'gettingthingsdone.com', url: 'https://gettingthingsdone.com/what-is-gtd/' },
  course: { by: 'Jay Clouse, Tiago Forte', title: 'How Building a Second Brain went from public rant to thriving cohort-based course', where: 'Creator Science podcast', url: 'https://creatorscience.com/podcast/tiago-forte/' },
  forte: { by: 'Tiago Forte', title: 'Building a Second Brain', where: 'Simon & Schuster, 2022', url: 'https://www.simonandschuster.com/books/Building-a-Second-Brain/Tiago-Forte/9781982167387' },
  code: { by: 'Tiago Forte', title: 'Building a Second Brain: overview', where: 'Forte Labs, 2023', url: 'https://fortelabs.com/blog/basboverview/' },
  para: { by: 'Tiago Forte', title: 'The PARA Method', where: 'Forte Labs, 2023', url: 'https://fortelabs.com/blog/para/' },
  karpathy: { by: 'Andrej Karpathy', title: 'LLM Wiki', where: 'GitHub Gist, April 4, 2026', url: 'https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f' },
  gershon: { by: 'Michael D. Gershon', title: 'The Second Brain', where: 'HarperCollins, 1998', url: 'https://www.harpercollins.ca/9780060182526/the-second-brain' },
} as const
export type SourceId = keyof typeof SOURCES
