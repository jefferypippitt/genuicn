/**
The only sites the News card links to: established outlets with editors and corrections policies, plus government sites for official announcements. The search is limited to them and every headline is checked against them again, so a reader never lands on a content farm, a scraper or an unknown blog.

Edit the list to suit your app. A plain domain also covers its subdomains (bbc.com covers www.bbc.com and news.bbc.com), and an entry that starts with a period covers a whole ending (.gov). Parallel accepts at most 200 entries.
*/
export const NEWS_SOURCES = [
  // Wire services and general news
  "apnews.com",
  "reuters.com",
  "afp.com",
  "bbc.com",
  "bbc.co.uk",
  "npr.org",
  "pbs.org",
  "nytimes.com",
  "washingtonpost.com",
  "wsj.com",
  "usatoday.com",
  "latimes.com",
  "theguardian.com",
  "economist.com",
  "ft.com",
  "bloomberg.com",
  "cnn.com",
  "nbcnews.com",
  "cbsnews.com",
  "abcnews.go.com",
  "abcnews.com",
  "foxnews.com",
  "politico.com",
  "politico.eu",
  "axios.com",
  "thehill.com",
  "semafor.com",
  "propublica.org",
  "theatlantic.com",
  "newyorker.com",
  "time.com",
  "csmonitor.com",
  "aljazeera.com",
  "dw.com",
  "france24.com",
  "euronews.com",
  "independent.co.uk",
  "telegraph.co.uk",
  "thetimes.com",
  "news.sky.com",
  "cbc.ca",
  "theglobeandmail.com",
  "abc.net.au",
  "smh.com.au",
  "japantimes.co.jp",
  "scmp.com",
  "straitstimes.com",
  "thehindu.com",
  "lemonde.fr",
  "spiegel.de",

  // Business and markets
  "cnbc.com",
  "marketwatch.com",
  "barrons.com",
  "fortune.com",
  "forbes.com",
  "businessinsider.com",
  "morningstar.com",
  "qz.com",
  "theinformation.com",

  // Technology
  "techcrunch.com",
  "theverge.com",
  "wired.com",
  "arstechnica.com",
  "engadget.com",
  "technologyreview.com",
  "theregister.com",
  "zdnet.com",
  "cnet.com",
  "tomshardware.com",
  "venturebeat.com",
  "9to5mac.com",
  "macrumors.com",

  // Science, health and space
  "nature.com",
  "science.org",
  "scientificamerican.com",
  "newscientist.com",
  "nationalgeographic.com",
  "smithsonianmag.com",
  "statnews.com",
  "space.com",
  "spacenews.com",
  "nasaspaceflight.com",
  "esa.int",
  "who.int",

  // Sports
  "espn.com",
  "si.com",
  "cbssports.com",
  "skysports.com",
  "nba.com",
  "nfl.com",
  "mlb.com",
  "nhl.com",
  "fifa.com",
  "uefa.com",
  "olympics.com",
  "formula1.com",

  // Entertainment
  "variety.com",
  "hollywoodreporter.com",
  "deadline.com",
  "rollingstone.com",
  "billboard.com",

  // Official announcements
  ".gov",
] as const;

const TRAILING_DOT = /\.$/u;

/**
Whether a site is on the list: the domain itself, one of its subdomains, or a listed ending like .gov.
*/
export function isNewsSource(
  host: string,
  sources: readonly string[] = NEWS_SOURCES
): boolean {
  const name = host.toLowerCase().replace(TRAILING_DOT, "");
  return sources.some((source) =>
    source.startsWith(".")
      ? name.endsWith(source)
      : name === source || name.endsWith(`.${source}`)
  );
}
