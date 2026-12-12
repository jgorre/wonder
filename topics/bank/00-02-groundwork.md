# Topic groundwork: How does a bank actually work? (slug: bank)

Status: steps 0–2 drafted by a research agent, 2026-12-12. Step 0 awaits Jordan's gate. Last checked: 2026-12-12.
Confidence: ✅ official or several agreeing sources · ⚠️ single/weak source or disagreement.

## Step 0: Draft question
**By the end you'll understand** what really happens to the number in your bank account: where that money comes from, how the bank makes a profit from it, why every bank is in some sense always "unable" to pay everyone back at once, and what keeps the system standing anyway.

**Awe hook:** most of the world's money was never printed. It appeared when a bank typed a number into a borrower's account. Your balance is a promise, not a pile of cash, and the system runs on trust. When trust cracks it can unravel in hours: one US bank lost more than $40 billion in a single day in 2023.

**Scope:** commercial/retail banks (deposits, loans, spread, fees, runs, deposit insurance, capital), light touch on the central bank as "bank for banks." Out: investment banking, crypto/stablecoins, detailed monetary policy, mortgage-market plumbing, CBDCs, Islamic/cooperative banking.

## Step 1: Rough storyboard (5 chapters)
Spine: follow Maya, who deposits 1,000 and later Leo, who takes a loan, through one bank's balance sheet.

**Ch 1: Your money isn't in the bank.** Maya's balance is an IOU, the bank's promise. Three kinds of money: notes and coins, bank deposits, central-bank reserves; almost all money people use is deposits. Assets vs liabilities; her deposit is a liability. 🖐 Guess-then-reveal: what share of money is physical cash? (about 3%)

**Ch 2: The loan that creates money.** The textbook "lends out your savings" story is mostly wrong (Bank of England). Lending 10,000 to Leo creates a new 10,000 deposit; both sides of the balance sheet grow. Repayment destroys money. Limits: profitable loans and repaying borrowers, settling with other banks in reserves, regulation and the central bank's interest rate. 🖐 Scrubber: loan granted → Leo spends → Leo repays, balance sheet grows and shrinks.

**Ch 3: How a bank makes money.** The spread (pay depositors less than borrowers pay) is most income; fees the rest. US banks: net interest margin about 3.4%, tens of billions in profit per quarter. 🖐 Two sliders: deposit rate vs loan rate, yearly profit, what happens when the spread goes negative.

**Ch 4: Borrow short, lend long.** Maturity transformation: instant-access deposits fund 30-year loans. Useful (2022 economics Nobel) and fragile: if everyone asks at once even a healthy bank can't pay, so rumours become self-fulfilling. Northern Rock 2007 (queues on the street); SVB 2023 (a run by phone: $40B+ in a day, ~94% of deposits uninsured, rising rates had cut the value of its long bonds). 🖐 Optional hover-to-inspect on SVB's balance sheet.

**Ch 5: The safety nets.** Deposit insurance (US $250,000; Sweden SEK 1,150,000; EU €100,000; UK £120,000). Capital: the owners' cushion that absorbs losses first (not cash in a vault). Lender of last resort. Since the FDIC was created, nobody has lost a penny of insured deposits, yet banks still fail. Close: Maya's 1,000 is a promise backed by trust, a cushion and a guarantee.

## Step 2: Fact sheet

### Ch 1
- ✅ Modern money is a form of IOU; the three main types are currency, bank deposits and central-bank reserves. https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-in-the-modern-economy-an-introduction
- ✅ Most money is bank deposits. Same source; https://bundesbank.de/en/tasks/topics/how-money-is-created-667392
- ✅ (dated) UK: deposits about 97% of broad money in Dec 2013. https://www.bankofengland.co.uk/-/media/boe/files/quarterly-bulletin/2014/money-creation-in-the-modern-economy
- ✅ Current BoE explainer, counted differently: deposits 79%, reserves 18%, notes and coins 3% of money in the economy. https://www.bankofengland.co.uk/explainers/how-is-money-created
- ✅ Sweden: 5% paid cash for their last in-store purchase in 2025 (10% in 2023, about 40% roughly 15 years earlier). https://www.riksbank.se/en-gb/payments--cash/payments-in-sweden/payments-report-2026/developments-in-the-payments-market/payment-habits-in-sweden/
- ✅ Riksbank: most payments use private money held in bank accounts. https://www.riksbank.se/en-gb/payments--cash/payments-in-sweden/payments-report-2026/article--money-in-transition--traditional-and-new-forms/money-in-bank-accounts-is-the-most-common-form-of-money/

### Ch 2
- ✅ Most money is created by commercial banks making loans; banks don't simply lend out savers' deposits. BoE QB 2014; Bundesbank (calls the opposite a popular misconception); Riksbank Payments Report 2026.
- ✅ A new loan credits the borrower with a new deposit; both sides of the balance sheet expand. BoE QB 2014 (Figure 1).
- ✅ Repaying a loan destroys the matching deposit. BoE QB 2014.
- ✅ The "money multiplier" is an inaccurate description; reserves are supplied on demand. BoE QB 2014; Bundesbank.
- ✅ Limits: profitability, competition and risk; repayment; regulation (capital); the central bank's interest rate. BoE QB 2014; BoE explainer.
- ✅ Payments to other banks settle in central-bank reserves; a bank that over-lends can run short. BoE explainer; Bundesbank.
- ✅ US reserve requirements 0% since 26 March 2020. https://www.federalreserve.gov/monetarypolicy/reservereq.htm

### Ch 3
- ⚠️ (one strong source) The spread is most of a bank's income in most countries; fees and trading add the rest. https://www.imf.org/en/Publications/fandd/issues/Series/Back-to-Basics/Banks
- ✅ US banks Q3 2026: NIM 3.39%, net income $84.8B in the quarter, ROA 1.28%, 4,205 insured institutions. https://content.govdelivery.com/accounts/USFDIC/bulletins/4333b7d
- ✅ Q1 2026: NIM 3.31%, 4,278 institutions. https://www.fdic.gov/news/press-releases/2026/fdic-insured-institutions-reported-return-assets-126-percent-and-net
- ✅/⚠️ Policy rates as of 12 Dec 2026: Fed 4–4.25% after a 0.25-point hike on 9 Dec; Riksbank 2% after a raise around 4 Nov, next decision 16 Dec. Avoid rate levels in the script. https://federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm , https://www.riksbank.se/en-gb/press-and-published/notices-and-press-releases/press-releases/2026/policy-rate-raised-to-2-per-cent/

### Ch 4
- ✅ Maturity transformation: long loans (e.g. 30-year mortgages) funded by deposits withdrawable any time. IMF (above); https://www.nobelprize.org/prizes/economic-sciences/2022/press-release/
- ✅ Banks resolve savers' wish for instant access and borrowers' wish for long loans, which makes them vulnerable to self-fulfilling runs. Nobel 2022 press release (Bernanke, Diamond, Dybvig).
- ✅ A run can topple a solvent bank, because forced sales turn into real losses. IMF; https://www.bitsaboutmoney.com/archive/banking-in-very-uncertain-times/
- ✅ SVB lost more than $40B of deposits on 9 March 2023, expected over $100B more the next day, closed 10 March 2023, about $212B in assets. https://www.federalreserve.gov/publications/2023-april-svb-executive-summary.htm , https://www.federalreserve.gov/publications/2023-april-svb-key-takeaways.htm
- ✅ About 94% of SVB deposits uninsured at end-2022 (peers 41%); securities 55% of assets. https://federalreserve.gov/publications/2023-April-SVB-Evolution-of-Silicon-Valley-Bank.htm
- ✅ SVB causes: rising rates cut the value of long bonds, poor risk management, withdrawals coordinated via social media. Fed executive summary.
- ⚠️ (Wikipedia only) Northern Rock: run after news of BoE emergency support on 14 Sep 2007; nationalised 22 Feb 2008; often called the UK's first bank run in about 150 years. https://en.wikipedia.org/wiki/Northern_rock
- ⚠️ "About 85% of deposits" SVB figure: may mix actual and expected outflows; check the Fed's wording before use.

### Ch 5
- ✅ FDIC standard maximum $250,000 (temporary in 2008, now standard); $2,500 in 1934. https://www.fdic.gov/deposit/diguidebankers/insurance-basics.html
- ✅ (FDIC's own claim) No one has lost a penny of insured deposits since 1933. https://www.fdic.gov/90years
- ✅ About 9,000 US banks suspended 1930–33. FDIC 90 years; https://www.pewresearch.org/short-reads/2023/04/11/most-u-s-bank-failures-have-come-in-a-few-big-waves/
- ✅ Sweden SEK 1,150,000 per person per institution from 1 Jan 2026 (was 1,050,000), recalculated every 5 years to track the euro. https://www.riksgalden.se/en/press-and-publications/press-releases-and-news/press-releases/2025/maximum-deposit-guarantee-amount-changed-to-sek-1150000/
- ✅ EU €100,000 per depositor. https://www.ecb.europa.eu/explainers/tell-me-more/html/deposit_guarantee.en.html
- ✅ UK £120,000 from 1 Dec 2025 (was £85,000). https://www.bankofengland.co.uk/news/2025/november/pra-confirms-fscs-deposit-limit-to-be-increased-to-120000-from-1-december
- ✅ Capital is a loss-absorbing cushion, not cash in a vault; built from retained profits or selling shares. https://www.bankofengland.co.uk/explainers/what-is-capital
- ✅ Basel III minimums: CET1 4.5%, Tier 1 6%, total 8% of risk-weighted assets, plus 2.5% conservation buffer and 0–2.5% countercyclical buffer. https://www.bis.org/press-releases/20100912-group-governors-and-heads-supervision-announces-higher-global-minimum-capital-standards
- ✅ Deposit insurance and a lender of last resort can stop runs; Bernanke showed bank failures deepened the Great Depression. Nobel 2022 press release.
- ⚠️ Sweden's 1990s crisis: state guaranteed and took over Nordbanken; bad loans moved to Securum and Retrieva. https://cepr.org/voxeu/columns/sweden-useful-model-successful-financial-crisis-resolution
- ⚠️ United Fidelity (Indiana) closed late Nov 2026, $5.9B assets, deposits to First Citizens, estimated $1.83B cost to the insurance fund. Failure counts for 2026 conflict between sources; don't state a count. https://www.opb.org/article/2026/11/29/federal-regulators-close-united-fidelity-in-biggest-u-s-bank-closure-since-2024/

## Surprise per chapter
1. Notes and coins are about 3% of money in the UK; only 5% of Swedes paid cash for their last shop purchase in 2025.
2. Paying off a loan makes money vanish.
3. US banks earned $84.8B in one quarter, mostly from a gap of about 3.4 percentage points.
4. SVB lost $40B+ in one day; ~94% of its deposits were above the insurance limit.
5. About 9,000 US banks failed in 1930–33; since the FDIC, no one has lost a penny of insured deposits.

## Candidate end sources
- Book: Admati & Hellwig, *The Bankers' New Clothes*. The clearest plain-language case for why bank capital matters. https://press.princeton.edu/node/50505
- Video: Bundesbank animated school film, *The Origin of Money – Part II: Book Money*. Short, made by a central bank, shows lending creating money (length unconfirmed). https://www.bundesbank.de/en/service/school-service/animation-videos/the-origin-of-money-part-ii-book-money-860048
- Long read: Bank of England, *Money creation in the modern economy* (QB 2014 Q1). The primary source for the core surprise. https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-creation-in-the-modern-economy
- Rabbit hole: Patrick McKenzie, *Banking in very uncertain times* (Bits about Money, 14 Mar 2023). https://www.bitsaboutmoney.com/archive/banking-in-very-uncertain-times/

## Open questions and risks
- 97% vs 79% deposits: different measures, not a contradiction. Use "about 3% is notes and coins," which both agree on.
- Keep the limits beat in Ch 2 so "banks create money" isn't misread as "banks can print unlimited money."
- Regional differences: insurance limits differ by country; consider neutral wording ("about 100,000 in local money") or picking one region. Euro-area reserve rules not verified.
- Likely to go stale: policy rates, FDIC quarterly figures, 2026 failure counts. Keep them out of the script or date them.
- Weak items to re-verify: Northern Rock details, the SVB 85% figure, the IMF-only spread claim.
- Not covered yet: how deposit insurance is funded (bank premiums); Swedish mortgage specifics if localised.
