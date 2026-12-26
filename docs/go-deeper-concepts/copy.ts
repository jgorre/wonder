/**
 * Go deeper concepts: the words on the stills. Every fact here is from topics/bank/go-deeper.md
 * (the approved picks), shortened to fit a page. The wording is a draft for judging layouts, not
 * the page's final text.
 */
export interface Pick {
  rung: string;
  kind: string;
  title: string;
  by: string;
  why: string;
  time: string;
  price: string;
  /** What the link's button says, and where it goes. */
  verb: string;
  host: string;
  url: string;
}

export const PICKS: Pick[] = [
  {
    rung: 'Five more minutes',
    kind: 'Article',
    title: 'How is money created?',
    by: 'Bank of England',
    why: "The central bank itself confirms the film's biggest surprise, then adds the next layer: why banks can't create as much money as they like.",
    time: 'About 3 minutes',
    price: 'Free',
    verb: 'Read it',
    host: 'bankofengland.co.uk',
    url: 'https://www.bankofengland.co.uk/explainers/how-is-money-created',
  },
  {
    rung: 'An evening',
    kind: 'Book',
    title: 'Money: The True Story of a Made-Up Thing',
    by: 'Jacob Goldstein',
    why: "A funny, story-driven history of how money became promises, by a host of NPR's Planet Money.",
    time: '272 pages, or 5 h 37 min as an audiobook',
    price: 'US$18.99, or free from most libraries',
    verb: 'Find it',
    host: 'hachettebookgroup.com',
    url: 'https://www.hachettebookgroup.com/titles/jacob-goldstein/money/9780316417181/',
  },
  {
    rung: 'Try it',
    kind: 'Browser game',
    title: "In a banker's shoes!",
    by: 'Banque de France and Citéco',
    why: 'You run a bank: decide which loans to grant, set what you pay savers, and keep your risk inside the rules.',
    time: 'About 3 minutes a round',
    price: 'Free, no account',
    verb: 'Play it',
    host: 'citeco.fr',
    url: 'https://www.citeco.fr/en/banknotes-under-inspection',
  },
  {
    rung: 'Join',
    kind: 'Competition',
    title: 'International Economics Olympiad',
    by: '61 countries in 2026',
    why: "The world's gathering for young people fired up about economics and finance. Its OpenTrack is free, online and open to any age.",
    time: 'National rounds during the school year',
    price: 'Free to take part',
    verb: 'See how to join',
    host: 'ieo-official.org',
    url: 'https://ieo-official.org/',
  },
];

export interface Job {
  title: string;
  role: string;
  day: string;
  honest: string;
  host: string;
  url: string;
}

export const PATH = {
  rung: 'Make it your path',
  fields: ['Economics', 'Finance', 'Accounting', 'Mathematics and statistics'],
  also: 'Law and data science also lead into banking.',
  jobs: [
    {
      title: 'Credit risk analyst or loan officer',
      role: 'Decides whether a loan, and the money it creates, gets made.',
      day: "Checking a borrower's income, credit history and accounts, and judging whether they will pay back.",
      honest: 'Usually a degree in finance, economics or maths. Competition for risk-analyst jobs is “usually intense”.',
      host: 'bls.gov',
      url: 'https://www.bls.gov/ooh/business-and-financial/loan-officers.htm',
    },
    {
      title: 'Bank examiner',
      role: 'Checks that a bank can keep its promises.',
      day: "Going through a bank's balance sheet, loan files and board minutes, often on site, and reporting whether it is safe and sound.",
      honest: 'A degree with accounting or finance, then more than a year of training on the job.',
      host: 'bls.gov',
      url: 'https://www.bls.gov/ooh/business-and-financial/financial-examiners.htm',
    },
    {
      title: 'Central bank economist',
      role: 'The person behind “the bank for banks”.',
      day: 'Analysing data, building models to forecast the economy, and writing the briefings that help decide interest rates.',
      honest: "The longest road of the three: at least a master's, often a PhD, and few posts.",
      host: 'bls.gov',
      url: 'https://www.bls.gov/ooh/life-physical-and-social-science/economists.htm',
    },
  ] as Job[],
};

export const CHECKED = 'Last checked: December 2026';
