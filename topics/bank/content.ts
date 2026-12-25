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
  lastChecked: "Last checked: December 2026.",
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
          words: "The number in your app is your bank promising to pay you that much, whenever you ask. To the bank, your money is something it owes you.",
          screen: "The central picture is born: your balance as a promise from the bank to you.",
        },
        {
          id: "1.4",
          words: "But surely, somewhere, there's a big pile of real cash behind all those promises. Let's check. Of all the money in a country, every account and every wallet, what share do you think is actual cash?",
          say: "But surely, somewhere, there's a big pile of real cash behind all those promises. Let's check. [curious] Of all the money in a country, every account and every wallet, what share do you think is actual cash?",
          screen: "From one person's promise to all the promises in a country, and the belief that cash must stand behind them.",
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
          words: "In Britain, for example, only about 3% of all money is cash you can hold. Everything else is just numbers in bank accounts.",
          say: "In Britain, for example, only about three percent of all money is cash you can hold. [short pause] Everything else is just numbers in bank accounts.",
          label: "≈ 3%",
          screen: "The reveal lands: a tiny sliver of physical money against everything else. The viewer's guess stays marked.",
        },
        {
          id: "1.7",
          words: "Only that tiny sliver was ever printed. So where did all the rest of the money come from?",
          say: "Only that tiny sliver was ever printed. [curious] So where did all the rest of the money come from?",
          screen: "The question carries straight into Chapter 2.",
        },
      ],
    },
    {
      title: "The loan that creates money",
      shots: [
        {
          id: "2.1",
          words: "It came from loans. Banks don't print money. They create it, by making a promise, every time they lend.",
          screen: "The answer lands: money is made by lending, not by a printing press.",
        },
        {
          id: "2.2",
          words: "You might think a bank lends out the savings that other people have put in. That's not really how it works.",
          screen: "The common picture (your savings handed on to a borrower) appears, and is set aside.",
        },
        {
          id: "2.3",
          words: "Say you borrow 10,000 for a car. Two promises are made. The bank promises you 10,000: that's the new number in your app, and you can spend it. And you promise to pay the bank 10,000 back, almost always with interest.",
          say: "Say you borrow ten thousand for a car. Two promises are made. The bank promises you ten thousand: that's the new number in your app, and you can spend it. [short pause] And you promise to pay the bank ten thousand back, almost always with interest.",
          screen: "Two promises, going in opposite directions, made at the same moment. The viewer must be able to tell them apart.",
        },
        {
          id: "2.4",
          words: "So 10,000 dollars of new money now exists. Nobody printed it. The bank simply typed it into your account.",
          say: "So ten thousand dollars of new money now exists. [short pause] Nobody printed it. The bank simply typed it into your account.",
          screen: "One promise lights up as money; the other stays a promise. New money appears from nothing, once, not twice.",
        },
        {
          id: "2.5",
          words: "You spend the 10,000 on the car. Now the seller has it, and it keeps moving around like any other money.",
          say: "You spend the ten thousand on the car. Now the seller has it, and it keeps moving around like any other money.",
          screen: "The new money leaves you and joins all the other money in circulation.",
        },
        {
          id: "2.6",
          words: "Over the years, you pay the bank back, plus the interest: a little extra on top. The 10,000 disappears again. The extra stays with the bank.",
          say: "Over the years, you pay the bank back, plus the interest: a little extra on top. The ten thousand disappears again. [short pause] The extra stays with the bank.",
          screen: "Your promise is kept and the money it created vanishes; only the small extra remains, with the bank.",
        },
        {
          id: "2.7",
          words: "So could a bank type new money into existence as much as it likes, and lend it all out? No. Rules limit how much it can lend, and a loan only pays off if the borrower actually pays it back. But when they do, that little extra that they earn in interest adds up to more than you'd think.",
          say: "So could a bank type new money into existence as much as it likes, and lend it all out? [short pause] No. Rules limit how much it can lend, and a loan only pays off if the borrower actually pays it back. But when they do, that little extra that they earn in interest adds up to more than you'd think.",
          screen: "The limits on lending felt as weight; then the small extra, waiting to be multiplied in Chapter 3.",
        },
      ],
    },
    {
      title: "How a bank earns its living",
      shots: [
        {
          id: "3.1",
          words: "But banks don't only charge interest. They pay it too: a little, on the money in your account, so you keep your money with them instead of moving it to another bank.",
          screen: "Interest flowing the other way: a small amount from the bank to the people who keep money there.",
        },
        {
          id: "3.2",
          words: "So a bank pays a little interest on the money in people's accounts, and charges more interest on its loans. The difference between the two is how banks make most of their money. Fees for cards and transfers add the rest.",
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
          words: "The weak spot is time. You can take all your money out whenever you like. But the loans the bank has made won't be paid back for years: a home loan can take 30.",
          say: "The weak spot is time. You can take all your money out whenever you like. But the loans the bank has made won't be paid back for years: [short pause] a home loan can take thirty.",
          screen: "The mismatch: money that can leave at any second, against loans that take decades to come back.",
        },
        {
          id: "4.2",
          words: "What if everyone calls in their promise on the same day? The bank can't pay them all: most of what it owns is loans that won't be paid back for years.",
          screen: "Everyone arrives at once, and the bank has nothing like enough.",
        },
        {
          id: "4.3",
          words: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, even a healthy one. It's called a bank run.",
          say: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, [short pause] even a healthy one. It's called a bank run.",
          label: "BANK RUN",
          screen: "Fear spreading faster than anything else in the picture, and becoming true.",
        },
        {
          id: "4.4",
          words: "In 2023, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than 40 billion dollars, with a few taps on their phones.",
          say: "In twenty twenty-three, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than forty billion dollars, [short pause] with a few taps on their phones.",
          label: "SILICON VALLEY BANK · 2023 · $40 BILLION IN ONE DAY",
          screen: "The speed of a modern run: no queues, just money draining away in hours.",
        },
        {
          id: "4.5",
          words: "The next morning, the bank was shut down.",
          screen: "Stillness after the rush.",
        },
        {
          id: "4.6",
          words: "So if a bank can fall that fast, is the money in your account really safe?",
          say: "[curious] So if a bank can fall that fast, is the money in your account really safe?",
          screen: "Back to the viewer's own number, from Chapter 1.",
        },
      ],
    },
    {
      title: "Promises behind promises",
      shots: [
        {
          id: "5.1",
          words: "Usually, yes. Because your bank's promise doesn't stand alone. Behind it, there are more promises.",
          screen: "Your bank's promise to you, alone; then something waiting behind it.",
        },
        {
          id: "5.2",
          words: "The first is deposit insurance: a promise that if your bank fails, you still get your money back, up to a limit: in the EU, 100,000 euros. So most people have no reason to rush. At Silicon Valley Bank, almost all the money was above that kind of limit, so its customers had every reason to run.",
          say: "The first is deposit insurance: a promise that if your bank fails, you still get your money back, up to a limit: [short pause] in the EU, a hundred thousand euros. So most people have no reason to rush. At Silicon Valley Bank, almost all the money was above that kind of limit, so its customers had every reason to run.",
          label: "DEPOSIT INSURANCE",
          screen: "A second promise stands behind the bank's, covering you up to a limit; the SVB story making sense in its light.",
        },
        {
          id: "5.3",
          words: "And behind all the banks stands the central bank: the bank for banks. If a healthy bank can't pay out fast enough, the central bank stands ready to lend it what it needs.",
          label: "CENTRAL BANK",
          screen: "The last and widest layer, behind every bank at once.",
        },
        {
          id: "5.4",
          words: "Banks still fail. But in America, since the government began insuring deposits in the 1930s, nobody has lost a cent of their insured money.",
          say: "Banks still fail. But in America, since the government began insuring deposits in the nineteen thirties, [short pause] nobody has lost a cent of their insured money.",
          screen: "The layers holding, decade after decade: failures, and the insured money untouched through all of them.",
        },
        {
          id: "5.5",
          words: "So the next time your paycheck lands, remember what that number really is: your bank's promise, with more promises standing behind it. Most of the money in the world started as someone's loan, and disappears again when it's paid back. All of it together is a vast web of promises, made and kept, every single day.",
          say: "So the next time your paycheck lands, remember what that number really is: [short pause] your bank's promise, with more promises standing behind it. Most of the money in the world started as someone's loan, and disappears again when it's paid back. [short pause] All of it together is a vast web of promises, made and kept, every single day.",
          screen: "Back to the paycheck from 1.1, the promises stacked behind it; then out to all the money in the world as a web of promises.",
        },
        {
          id: "5.6",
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
