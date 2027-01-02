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
          words: "Mostly, it came from loans. Banks don't print money. They create it, by making a promise, every time they lend.",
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
          words: "Over the years, you pay the bank back, plus the interest: a little extra on top. That much money disappears. The extra stays with the bank.",
          say: "Over the years, you pay the bank back, plus the interest: a little extra on top. That much money disappears. [short pause] The extra stays with the bank.",
          screen: "Your promise is kept and the money it created vanishes; only the small extra remains, with the bank.",
        },
        {
          id: "2.7",
          words: "So could a bank type new money into existence as much as it likes, and lend it all out? No. Rules limit how much it can lend, and a loan only earns the bank anything if the borrower pays it back. But when they do, the little extra the bank earns in interest adds up to more than you'd think.",
          say: "So could a bank type new money into existence as much as it likes, and lend it all out? [short pause] No. Rules limit how much it can lend, and a loan only earns the bank anything if the borrower pays it back. But when they do, the little extra the bank earns in interest adds up to more than you'd think.",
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
          words: "So a bank pays a little interest on the money in people's accounts, and charges more interest on its loans. The difference between the two is how banks make most of their money. Fees, like those for cards and transfers, add most of the rest.",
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
      title: "The money banks can't make",
      shots: [
        {
          id: "4.1",
          words: "To find it, follow your money one step further. Say you send 500 to a friend who uses a different bank.",
          say: "To find it, follow your money one step further. Say you send five hundred to a friend who uses a different bank.",
          screen: "Your phone and your friend's phone, each under its own bank.",
        },
        {
          id: "4.2",
          words: "Your number goes down by 500. Your friend's goes up by 500. But your bank's promise is no good at your friend's bank. So what actually moves between them?",
          say: "Your number goes down by five hundred. Your friend's goes up by five hundred. But your bank's promise is no good at your friend's bank. [curious] So what actually moves between them?",
          screen: "Your bank's promise reaches the other bank and isn't accepted.",
        },
        {
          id: "4.3",
          words: "Every bank has its own account at the central bank: the bank for banks. When you pay your friend, your bank's balance there goes down by 500, and your friend's bank's goes up by 500.",
          say: "Every bank has its own account at the central bank: the bank for banks. When you pay your friend, your bank's balance there goes down by five hundred, and your friend's bank's goes up by five hundred.",
          label: "CENTRAL BANK",
          screen: "The central bank above, two balances, 500 moving from one to the other. The chapter's core picture.",
        },
        {
          id: "4.4",
          words: "That's the money banks really pay each other with. And a bank can't type it. Only the central bank can make it. Cash comes from there too.",
          screen: "Your bank tries to type central-bank money, and nothing happens.",
        },
        {
          id: "4.5",
          words: "Every day, millions of payments flow between banks, both ways. Most of them cancel out, so a bank only needs enough central-bank money to cover the difference. The rules say how much it must keep.",
          screen: "A busy flow between many banks, settling into small movements.",
        },
        {
          id: "4.6",
          words: "And banks keep far less of it than they owe. In 2026, American banks held about 3 trillion dollars at the central bank, while their customers had about 19 trillion in their accounts.",
          say: "And banks keep far less of it than they owe. In twenty twenty-six, American banks held about three trillion dollars at the central bank, [short pause] while their customers had about nineteen trillion in their accounts.",
          screen: "The small pile next to the big one, to scale.",
        },
        {
          id: "4.7",
          words: "On a normal day, that's plenty. But money lent out comes back slowly: a home loan can take 30 years. So what happens if everyone's money leaves on the same day?",
          say: "On a normal day, that's plenty. But money lent out comes back slowly: [short pause] a home loan can take thirty years. So what happens if everyone's money leaves on the same day?",
          screen: "The small balance, and the loans far off, coming back one slow drop at a time.",
        },
      ],
    },
    {
      title: "Everyone at once",
      shots: [
        {
          id: "5.1",
          words: "Then the bank's balance at the central bank drains away. It can't type more, and it can't make its borrowers pay back today.",
          screen: "The small balance draining; the loans still far off.",
        },
        {
          id: "5.2",
          words: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, even a healthy one. It's called a bank run.",
          say: "If people even believe their bank is in trouble, they rush to get their money out first. That rush alone can bring down a bank, [short pause] even a healthy one. It's called a bank run.",
          label: "BANK RUN",
          screen: "Fear spreading faster than anything else in the picture, and becoming true.",
        },
        {
          id: "5.3",
          words: "In 2023, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than 40 billion dollars, with a few taps on their phones.",
          say: "In twenty twenty-three, it happened to Silicon Valley Bank in California. News of big losses spread quickly among its customers. In a single day, they tried to take out more than forty billion dollars, [short pause] with a few taps on their phones.",
          label: "SILICON VALLEY BANK · 2023 · $40 BILLION IN ONE DAY",
          screen: "The speed of a modern run: no queues, just money draining away in hours.",
        },
        {
          id: "5.4",
          words: "The next morning, the bank was shut down.",
          screen: "Stillness after the rush.",
        },
        {
          id: "5.5",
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
          id: "6.1",
          words: "Usually, yes. Because your bank's promise doesn't stand alone. Behind it, there are more promises.",
          screen: "Your bank's promise to you, alone; then something waiting behind it.",
        },
        {
          id: "6.2",
          words: "The first is deposit insurance: the government's promise that if your bank fails, you still get your money back, up to a limit. In America, that's 250,000 dollars. So most people have no reason to rush.",
          say: "The first is deposit insurance: the government's promise that if your bank fails, you still get your money back, up to a limit. In America, that's two hundred and fifty thousand dollars. So most people have no reason to rush.",
          label: "DEPOSIT INSURANCE",
          screen: "A second promise stands behind the bank's, covering you up to a limit.",
        },
        {
          id: "6.3",
          words: "And behind all the banks stands the central bank. If a healthy bank runs short of central-bank money, the central bank can lend it some right away. It's the only one that can make it.",
          label: "CENTRAL BANK",
          screen: "The last and widest layer, behind every bank at once.",
        },
        {
          id: "6.4",
          words: "Banks still fail. But since nationwide deposit insurance began in America in the 1930s, nobody has lost a cent of insured money.",
          say: "Banks still fail. But since nationwide deposit insurance began in America in the nineteen thirties, [short pause] nobody has lost a cent of insured money.",
          screen: "The layers holding, decade after decade: failures, and the insured money untouched through all of them.",
        },
        {
          id: "6.5",
          words: "So the next time your paycheck lands, remember what that number really is: your bank's promise, with more promises standing behind it. Most of the money in the world started as someone's loan, and disappears again when it's paid back. All of it together is a vast web of promises, made and kept, every single day.",
          say: "So the next time your paycheck lands, remember what that number really is: [short pause] your bank's promise, with more promises standing behind it. Most of the money in the world started as someone's loan, and disappears again when it's paid back. [short pause] All of it together is a vast web of promises, made and kept, every single day.",
          screen: "Back to the paycheck from 1.1, the promises stacked behind it; then out to all the money in the world as a web of promises.",
        },
        {
          id: "6.6",
          heading: "Go deeper",
          words: "",
          screen: "",
          // (the page is the film's own: scenes/deeper.ts, with its words in go-deeper-page.md)
          sources: [],
        },
      ],
    },
  ],
};
