import type { TopicContent } from '../../src/engine/types';

/**
 * bank: content. Pure data, mirrored from topics/bank/03-script.md (the approved script).
 *
 * Do not edit words here. Change the script first, then mirror it.
 * `npm run check:script bank` fails if this file and the script disagree.
 */
export const content: TopicContent = {
  slug: 'bank',
  title: 'How does a bank work?',
  question: "By the end, you'll understand how a bank works.",
  lastChecked: 'Last checked: December 2026.',
  // (the labels are drawn in the picture by each shot's scene)
  labels: 'picture',
  chapters: [
    {
      title: "Your money isn't in the bank",
      shots: [
        {
          id: "1.1",
          words: "Your paycheck just landed in your bank account. You can see the number right there in your app. So where is that money, actually?",
          say: "Your paycheck just landed in your bank account. You can see the number right there in your app. [curious] So where is that money, actually?",
          screen: "The small, familiar moment of money arriving, and then the question hanging over it: where is it, physically?",
        },
        {
          id: "1.2",
          words: "It isn't in a vault. Your bank doesn't keep a pile of cash with your name on it. What you have is a promise.",
          say: "It isn't in a vault. Your bank doesn't keep a pile of cash with your name on it. [short pause] What you have is a promise.",
          screen: "The expectation (a stack of your cash somewhere) dissolves. What's left is something far less solid.",
        },
        {
          id: "1.3",
          words: "Every bank keeps a ledger: on one side, what it owns; on the other, what it owes. Your money sits on the side of what it owes. The number in your app is the bank promising to pay you that much, whenever you ask.",
          say: "Every bank keeps a ledger: on one side, what it owns; [short pause] on the other, what it owes. Your money sits on the side of what it owes. The number in your app is the bank promising to pay you that much, whenever you ask.",
          screen: "The central picture is born: the ledger with its two sides, and your balance landing on the \"owes\" side.",
        },
        {
          id: "1.4",
          words: "Now picture all the money in a whole country: every account, every wallet. What share of it do you think is actual cash?",
          screen: "Zoom out from one balance to all the money there is.",
        },
        {
          id: "1.5",
          words: "Guess.",
          label: "0% · 100%",
          screen: "A plain linear slider from 0% to 100%. The viewer drags and locks in.",
          touch: { kind: 'guess-reveal', min: 0, max: 100, answer: 3, answerText: '≈ 3%' },
        },
        {
          id: "1.6",
          words: "In Britain, for example, only about 3% of all money is cash you can hold. Everything else is just numbers in banks' ledgers.",
          say: "In Britain, for example, only about three percent of all money is cash you can hold. [short pause] Everything else is just numbers in banks' ledgers.",
          label: "≈ 3%",
          screen: "The reveal lands: a tiny sliver of physical money against everything else. The viewer's guess stays marked.",
        },
        {
          id: "1.7",
          words: "Only that tiny sliver was ever printed. So where did all the rest come from?",
          say: "Only that tiny sliver was ever printed. [curious] So where did all the rest come from?",
          screen: "The question carries straight into Chapter 2.",
        },
      ],
    },
    {
      title: "The loan that creates money",
      shots: [
        {
          id: "2.1",
          words: "Mostly, banks made it. And they make it every time they lend.",
          screen: "The answer lands: the bank itself is the one writing the numbers.",
        },
        {
          id: "2.2",
          words: "You might think a bank lends out the savings that other people have put in. That's not really how it works.",
          screen: "The common picture (your savings handed on to a borrower) appears, and is set aside.",
        },
        {
          id: "2.3",
          words: "When a bank lends you money, say for a car, it simply types that amount into your account. On the side of what it owns, it writes down your promise to pay it back. Both sides grow at once, and new money exists that didn't exist before.",
          say: "When a bank lends you money, say for a car, it simply types that amount into your account. On the side of what it owns, it writes down your promise to pay it back. Both sides grow at once, [short pause] and new money exists that didn't exist before.",
          screen: "The ledger from Chapter 1 grows on both sides at the same moment. The viewer should feel that money just appeared out of nowhere.",
        },
        {
          id: "2.4",
          words: "Drag to follow one loan.",
          label: "LOAN · SPENT · REPAID",
          screen: "The viewer drags through a loan's life: granted, spent, paid back. The ledger grows, then shrinks back.",
          touch: { kind: 'scrubber' },
        },
        {
          id: "2.5",
          words: "When the loan is paid back, the opposite happens. Both sides shrink, and that much money disappears again.",
          say: "When the loan is paid back, the opposite happens. Both sides shrink, [short pause] and that much money disappears again.",
          screen: "The money that was created is gone. The ledger is back where it started.",
        },
        {
          id: "2.6",
          words: "So can a bank create as much money as it likes? No. When you spend the loan at a shop that banks somewhere else, your bank has to pay the shop's bank with its own money at the central bank: the bank for banks. That money it can't create. Lend too much, or to people who can't repay, and it runs short.",
          say: "So can a bank create as much money as it likes? [short pause] No. When you spend the loan at a shop that banks somewhere else, your bank has to pay the shop's bank with its own money at the central bank: the bank for banks. That money it can't create. Lend too much, or to people who can't repay, and it runs short.",
          screen: "The limits on lending, felt as weight against the ledger growing.",
        },
        {
          id: "2.7",
          words: "But that new money belongs to the borrower, not the bank. So how does a bank actually make a profit?",
          say: "But that new money belongs to the borrower, not the bank. [curious] So how does a bank actually make a profit?",
          screen: "The ledger, waiting for its next question.",
        },
      ],
    },
    {
      title: "How a bank earns its living",
      shots: [
        {
          id: "3.1",
          words: "It starts with interest. Interest is the price of borrowing money: on top of what you borrowed, you pay back a little extra each year.",
          screen: "Interest made simple and visible: what you borrowed, plus a little more.",
        },
        {
          id: "3.2",
          words: "A bank pays a little interest on the money in its accounts, to keep it there, and charges its borrowers more. That gap is where most of its income comes from. Fees for cards and transfers add the rest.",
          screen: "Two flows of interest side by side, one small and one larger. The difference between them is what the bank keeps.",
        },
        {
          id: "3.3",
          words: "The gap is small, often just a few percent. But a few percent of enormous amounts adds up. In three months of 2026, American banks together made about 85 billion dollars in profit.",
          say: "The gap is small, often just a few percent. But a few percent of enormous amounts adds up. [short pause] In three months of twenty twenty-six, American banks together made about eighty-five billion dollars in profit.",
          label: "≈ $85 BILLION · 3 MONTHS",
          screen: "A small gap, multiplied by something enormous, becomes something enormous.",
        },
        {
          id: "3.4",
          words: "But this way of earning money has a weak spot.",
          screen: "Something in the picture is quietly off balance.",
        },
      ],
    },
    {
      title: "Everyone at once",
      shots: [
        {
          id: "4.1",
          words: "The weak spot is time. You can take your money out whenever you like. But the bank's loans last for years: a home loan can run for 30.",
          say: "The weak spot is time. You can take your money out whenever you like. But the bank's loans last for years: [short pause] a home loan can run for thirty.",
          screen: "The mismatch: money that can leave at any second, against loans that take decades to come back.",
        },
        {
          id: "4.2",
          words: "Normally, that's fine. On any given day, only a few people take their money out, and the bank keeps enough ready for them.",
          screen: "A calm, ordinary day at the bank.",
        },
        {
          id: "4.3",
          words: "What if everyone calls in their promise on the same day? The bank can't pay them all: most of what it owns is loans that won't be paid back for years.",
          screen: "Everyone arrives at once, and the bank has nothing like enough.",
        },
        {
          id: "4.4",
          words: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, even a healthy one. It's called a bank run.",
          say: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, [short pause] even a healthy one. It's called a bank run.",
          label: "BANK RUN",
          screen: "Fear spreading faster than anything else in the picture, and becoming true.",
        },
        {
          id: "4.5",
          words: "In 2023, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than 40 billion dollars, with a few taps on their phones.",
          say: "In twenty twenty-three, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than forty billion dollars, [short pause] with a few taps on their phones.",
          label: "SILICON VALLEY BANK · 2023 · $40 BILLION IN ONE DAY",
          screen: "The speed of a modern run: no queues, just money draining away in hours.",
        },
        {
          id: "4.6",
          words: "The next morning, the bank was shut down.",
          screen: "Stillness after the rush.",
        },
        {
          id: "4.7",
          words: "So if a bank can fall that fast, is the money in your account safe?",
          say: "[curious] So if a bank can fall that fast, is the money in your account safe?",
          screen: "Back to the viewer's own number, from Chapter 1.",
        },
      ],
    },
    {
      title: "What holds it up",
      shots: [
        {
          id: "5.1",
          words: "Usually, yes, because of a few safety nets.",
          screen: "The viewer's balance, and something appearing underneath it.",
        },
        {
          id: "5.2",
          words: "The first is deposit insurance. If your bank fails, your money is guaranteed up to a limit: in the EU, 100,000 euros. So most people have no reason to rush. At Silicon Valley Bank, almost all the money was above that kind of limit, so its customers had every reason to run.",
          say: "The first is deposit insurance. If your bank fails, your money is guaranteed up to a limit: [short pause] in the EU, a hundred thousand euros. So most people have no reason to rush. At Silicon Valley Bank, almost all the money was above that kind of limit, so its customers had every reason to run.",
          label: "DEPOSIT INSURANCE",
          screen: "A guarantee under the viewer's money, and the SVB story making sense in its light.",
        },
        {
          id: "5.3",
          words: "The second is the owners' cushion. A bank's owners put in money of their own. When loans go bad, they lose theirs before any saver does.",
          label: "CAPITAL",
          screen: "A cushion between losses and the savers' money.",
        },
        {
          id: "5.4",
          words: "The third is the central bank: the bank for banks. If a healthy bank can't pay out fast enough, the central bank can lend it what it needs.",
          label: "CENTRAL BANK",
          screen: "A larger bank standing behind the banks.",
        },
        {
          id: "5.5",
          words: "Banks still fail. But in America, since the government began insuring deposits in the 1930s, nobody has lost a cent of their insured money.",
          say: "Banks still fail. But in America, since the government began insuring deposits in the nineteen thirties, [short pause] nobody has lost a cent of their insured money.",
          screen: "Decades of failures, and the insured money untouched through all of them.",
        },
        {
          id: "5.6",
          words: "So the number in your app is a promise. It's backed by these safety nets, and by something simpler: trust. And those safety nets are what make that trust well placed.",
          say: "So the number in your app is a promise. It's backed by these safety nets, and by something simpler: [short pause] trust. And those safety nets are what make that trust well placed.",
          screen: "Back to the paycheck from 1.1, now understood.",
        },
        {
          id: "5.7",
          heading: "Go deeper",
          words: "",
          screen: "",
          sources: [
            "📖 **Book: Anat Admati & Martin Hellwig, *The Bankers' New Clothes*** (https://press.princeton.edu/node/50505). The clearest plain-language case for why a bank's own cushion matters.",
            "🎬 **Video: Deutsche Bundesbank, *The Origin of Money, Part II: Book Money*** (https://www.bundesbank.de/en/service/school-service/animation-videos/the-origin-of-money-part-ii-book-money-860048). An animated film from Germany's central bank showing a loan creating money.",
            "📰 **Long read: Bank of England, *Money creation in the modern economy*** (https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-creation-in-the-modern-economy). The central bank's own explanation of Chapter 2.",
            "🕳️ **Rabbit hole: Patrick McKenzie, *Banking in very uncertain times*** (https://www.bitsaboutmoney.com/archive/banking-in-very-uncertain-times/). Written days after Silicon Valley Bank fell, by someone who spent years building payment systems alongside banks.",
          ],
        },
      ],
    },
  ],
};
