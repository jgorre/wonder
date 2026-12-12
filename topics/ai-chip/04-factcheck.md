# Step 6: Fact-check (ai-chip)

Date: 2026-12-12. Checked by a fresh agent that did not write the script. Report only: nothing else was changed.

## What was checked

- Every shot's **Words**, and any text quoted in a **Screen** line, in `03-script.md` (v1.1).
- Every string the scenes draw: `content.ts`, `parts.ts`, `scenes/ch1.ts` to `ch7.ts`, `moments/shrink-light.ts`, and the shared kit's default prompts.
- The four end-of-topic sources and the "last checked" line.
- The style-spike labels for shots 1.3, 4.5 and 5.3 (`src/spike/shots.ts`, `src/spike/{lumen,riso,diorama}/`).

Each claim was checked against `02-research.md` and then, where the page could be opened, against the source itself. `content.ts` matches the script word for word, so one row covers both.

## Verdict counts

| Verdict | Script (Words and Screen quotes) | Labels, sources list, spike labels | Total |
|---|---|---|---|
| ok | 64 | 34 | 98 |
| wrong | 1 | 0 | 1 |
| unsupported | 1 | 0 | 1 |
| wording risk | 13 | 2 | 15 |
| **Total rows** | 79 | 36 | 115 |

The 17 rows that are not "ok" make 16 items in the list below (the 5.5 Words and the 5.5 label are one issue).

## Sources: reached and not reached

**Opened and read (2026-12-12):**
SiliconANGLE (Rubin) · WCCFtech (Rubin architecture) · ASML "Light & lasers" · ASML "How microchips are made" · ZEISS EUV lithography page · ZEISS Deutscher Zukunftspreis page · MIT Technology Review (2021) · IEEE Spectrum (cobalt) · Bernreuter (12N) · Semiconductor Engineering ("TSMC: King of Data Center AI") · SemiconductorX (manufacturing steps) · TSI (ISO 14644) · TRUMPF · NextPCB (CoWoS) · NVIDIA blog (why GPUs) · ByteByteGo · both dev.to articles · Wing VC (memory triopoly) · Tom's Hardware (HBM roadmaps) · Wikipedia: Cleanroom, Extreme ultraviolet lithography (opened at en.wikipedia.org, not the research's `Www.Wikipedia.org/wiki/EUVL` form) · svconline · YouTube (oEmbed record for the Branch Education video).

**Opened, but the article body was cut off:** Tom's Hardware High-NA ($380M) article: only the headline was readable. Tom's Hardware ASML roadmap: no High-NA weight or price in the readable part.

**Source not reachable:**
- `asml.com/discover/hot-machines`: HTTP 404 (also 404 at `/en/` and the German path). This is the research's only cited source for the tin-plasma numbers.
- TechPowerUp (Rubin deep dive): 403.
- Applied Materials blog, both URLs given in the research: 403.
- TechSpot (Samsung yields): 403.
- PhoneArena (Samsung 3nm yield): 403.
- HotHardware (TSMC packaging): 403.
- engineering.com (raw materials): 403.
- Yole Group (three misconceptions): 403.
- Digital Citizen (Rubin): 403.
- Simon & Schuster (Chip War page): 403.
- `icis.com/compliance/?p=481`: loads an empty page, no content.
- `aol.com/why-key-chip-technology-crucial-220003516.html`: 404.

Where a page was blocked, the claim was tested through web-search excerpts of the same page or through another reputable source. Those rows say "search excerpt" or name the other source.

**Not attempted (their claims are not on screen):** nvidia.com/blackwell, IEEE Spectrum (Blackwell), AnandTech 21310, the truncated `semiengineering.com/hbm-options-..` link, Wikipedia (Chip War).

**Extra sources consulted:** NASA Space Place (blue sky) · Wikipedia: Hafnium, Silicon, Wafer (electronics), 3 nm process · Worldometer (population) · NVIDIA Vera Rubin NVL72 product page · Korea Herald business site (CXMT, 7 Dec 2026) · Tom's Hardware (CXMT, 21 Jan 2026) · search excerpts from TrendForce, Reuters coverage, phys.org, IEA, Publishers Weekly, The Register.

---

## Needs attention

Most serious first. Every item that is not "ok" is here.

1. **6.3 "Only three companies on Earth make this kind of memory."** Verdict: **wrong** (out of date). A Morgan Stanley note of 5 Dec 2026, reported by the Korea Herald on 7 Dec 2026, says China's CXMT "entered mass production of HBM3E in November, with yields understood to be around 40 percent". Reuters reported on 28 Oct 2026 that CXMT planned to start limited production within two months. CXMT has not confirmed it and its product is about a generation behind, but "only three on Earth" no longer holds. Fix: "Three companies make nearly all of this kind of memory."
2. **1.4 "It's about the size of your palm."** Verdict: **unsupported**. The research has no size for the chip, and no source I opened gives package dimensions for Rubin. Fix: add a sourced package size to the research, or say "You could hold it in one hand."
3. **5.8 label "today makes nearly all of the world's AI processors"** (and the Screen line "Nearly every AI chip in the world"). Verdict: **wording risk**. The research line is narrower: "logic chips in AI data centers", from one opinion column (June 2025). "The world's AI processors" also takes in Huawei's Ascend chips made at SMIC (about 805,000 shipped in 2025 per SemiAnalysis, some from TSMC-made stock) and chips in phones and PCs. Fix: "and today makes nearly all of the most advanced AI chips."
4. **4.10 "one Dutch company that nobody has managed to copy."** Verdict: **wording risk**. ASML is still the only company that makes and sells EUV machines (Wikipedia, as of Nov 2026). But Reuters reported in Dec 2025 that China completed a prototype in Shenzhen that generates EUV light, with no working chips yet. A careful reader could call that a copy in progress. Fix: "one Dutch company, still the only one in the world that sells them."
5. **5.5 "The cleanest chip rooms allow none of that size, and only about ten that are far tinier."** (and the scene label "the cleanest chip rooms"). Verdict: **wording risk**. The numbers are the ISO Class 1 limit. Whether chip rooms run at Class 1 is disputed: TSI (an equipment vendor) says Class 1 is "required for EUV lithography", but Wikipedia says "Semiconductor facilities often get by with level 7 or 5, while level 1 facilities are exceedingly rare." Also, the limit is "at most 10", and the standard sets no figure at the larger size (it says classification there is "inappropriate"). Fix: "The strictest cleanroom standard allows almost none of that size, and at most ten that are far tinier."
6. **4.9 "about 100,000 moving parts."** Verdict: **wording risk**. MIT Technology Review says "fully 100,000 parts, 3,000 cables, 40,000 bolts". It does not say the parts move. Fix: "about 100,000 parts."
7. **3.2 "purified to as much as 99.999999999%: about one stray atom for every hundred billion."** Verdict: **wording risk**. Bernreuter (the research's own source) says the nines "only refer to the purity regarding the concentration of dopants" and that "other impurities (carbon, oxygen, hydrogen and metals) are not taken into account". So "one stray atom" overstates it. The other cited source (ICIS) loads an empty page. Fix: "as much as 99.999999999% pure, by the industry's own measure: about one unwanted atom for every hundred billion."
8. **7.5 ASML source: "Start here if the tin plasma blew your mind."** Verdict: **wording risk**. The linked page ("How microchips are made") does not mention tin or plasma. The tin story is on ASML's "Light & lasers" page (https://www.asml.com/technology/lithography-principles/light-and-lasers). Fix: link that page instead, or change the line to "Start here if you want every step in the maker's own words."
9. **4.8 "The smoothest mirrors ever made."** Verdict: **wording risk**. ZEISS says "the most precise mirrors in the world" and "among the most precise optical surfaces ever manufactured". No source says "smoothest ever made". Fix: "The most precise mirrors in the world."
10. **4.2 "shine light through the pattern."** Verdict: **wording risk** (low). True for older machines. In the EUV machine this chapter is about, the light bounces off the pattern ("EUV photomasks work by reflecting light", Wikipedia), which is the very point 4.7 makes about mirrors. Fix: "shine light onto the pattern, and its image lands on the disc."
11. **1.4 to 1.6 "This is an AI chip … 336 billion."** Verdict: **wording risk** (low). 336 billion is one specific chip, NVIDIA's Rubin GPU, the newest and largest. The previous generations had 208 billion and about 80 billion. Read cold, the line says AI chips in general have 336 billion. Fix for 1.4: "This is one of the newest AI chips."
12. **5.1 "So anyone with enough money can buy one of these machines …? No."** Verdict: **wording risk** (low). The "No" is about making chips, but the question implies anyone may buy. Export rules have barred sales of these machines to China since 2019. Fix: "So can anyone who buys one of these machines make AI chips? No."
13. **7.4 "Light can only get so small."** Verdict: **wording risk** (low). Not in the research, and loose: light with shorter waves exists; the hard part is printing with it. Fix: "Printing with ever-smaller light keeps getting harder."
14. **3.4 "Gold: a thin plating where the chip meets the outside world."** Verdict: **wording risk** (low). The research says only "small amounts as plating", from a page I could not open. Gold finishes on package contacts are common, but nothing shows this for AI chips specifically. Fix: "Gold: a thin plating on some of the contacts."
15. **2.3 "They can all happen at the same time."** Verdict: **wording risk** (low). True inside one step of the model. Each layer still waits for the one before it. Fix: "Huge batches of them can happen at the same time."
16. **2.4 "a handful of geniuses" / four figures on screen.** Verdict: **wording risk** (low). The research says a high-end CPU has "tens of cores"; ByteByteGo says "16 to 64". Four understates it. "Thousands" for the AI chip is fine (NVIDIA: "GPUs pack thousands of cores"). Fix: draw a dozen or so figures, or say "a few dozen geniuses".

### Fact-sheet gaps

The script header says "Every fact here comes from 02-research.md (✅ items only)." These on-screen claims have no line in the research. All but the first checked out elsewhere, so they are "ok" below, but the fact sheet should gain a line and a source for each:

- 1.4 chip is palm-sized (not verified anywhere: see item 2).
- 1.1 the blue-sky answer.
- 1.6 world population (for "forty per person").
- 3.1 silicon comes from sand.
- 3.3 single crystal, sliced into polished discs.
- 4.4 EUV light does not occur naturally on Earth.
- 5.4 a speck of dust can ruin a chip.
- 7.3 no single company or country can make the chip alone.
- 7.4 chips use enormous amounts of power.

### Problems in the research file itself (not on screen)

- The tin-plasma source `asml.com/discover/hot-machines` is a dead link. The same facts are on ASML's "Light & lasers" page, except the temperature. "~500,000 K" is from MIT Technology Review. ZEISS says "nearly 220,000 degrees Celsius". The sources disagree; the script's "hotter than the surface of the Sun" is safe either way.
- "~100,000 coordinated mechanisms": the text I could read says "100,000 parts".
- "EUV areas need this class [ISO 1]" rests on a vendor page and is contradicted by Wikipedia.
- "Only three companies make [HBM]" is out of date (item 1).
- Dead or empty links: ICIS, AOL. Truncated link: `semiengineering.com/hbm-options-..`. Two different URLs are given for the same Applied Materials post.
- The TechSpot link cited for Samsung's 3nm yield is, by its own address, about 2nm yields.
- The end-of-topic source URLs in the research (Wikipedia, svconline) are not the ones the script uses (Simon & Schuster, YouTube). The script's are better; the research should match.
- The ping-pong ball comes from ZEISS's 2020 Zukunftspreis page. ZEISS's current EUV page says "golf ball".
- "Four 747s" is MIT Technology Review's figure. Other outlets, citing ASML, say three cargo planes.

---

## Full table

"Source: verified" means I opened the page and read the passage. "Research only" means the page could not be opened.

### Chapter 1: Where does the answer come from?

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 1.1 | "You just asked an AI a question. A second later, it answered. But where did the thinking actually happen?" | ok | Framing, no checkable fact. "A second" matches 7.2. | none |
| 1.1 (Screen) | "Why is the sky blue?" / "Sunlight contains every color. Air scatters blue light far more than red, so blue reaches your eyes from every direction." | ok | Not in research. Source: verified at NASA Space Place: sunlight "is really made up of all the colors of the rainbow"; "Blue light is scattered more than the other colors because it travels as shorter, smaller waves." | none (add to fact sheet) |
| 1.2 | "Not in your phone. Your question flew to a building full of machines, somewhere far away." | ok | General. Consistent with research Ch 1 (data-centre racks). | none |
| 1.3 | "Inside: row after row of computers. In each one, a few slabs of silicon doing the actual work." | ok | Source: verified at NVIDIA's NVL72 page: "72 Rubin GPUs, 36 Vera CPUs" per rack. "A few" per computer is fair. | none |
| 1.4 | "This is an AI chip. It's about the size of your palm." | unsupported | Nothing in the research. No opened source gives Rubin's package size (SiliconANGLE, WCCFtech, NVIDIA page: none). | "You could hold it in one hand." or add a sourced size |
| 1.4 | "Inside it are billions of tiny switches, flicking on and off." | ok | Research Ch 1. Source: verified (below). | none |
| 1.5 | Slider "one thousand" to "one trillion"; reveal "336,000,000,000." | ok | Research Ch 1 line 2. Source: verified at SiliconANGLE (5 Jan 2026): "Rubin includes 336 billion transistors". WCCFtech (21 Jul 2026): "The chip packs a total of 336 billion transistors". TechPowerUp not reachable. | none |
| 1.4 to 1.6 | "This is an AI chip" … "336 billion." | wording risk | The figure is NVIDIA's Rubin GPU only, two dies in one package (WCCFtech: "two reticle-limited dies"). Research: Blackwell 208 billion, H100 about 80 billion. The script presents it as "an AI chip" in general. | 1.4: "This is one of the newest AI chips." |
| 1.6 | "That's about forty switches for every person on Earth, on one chip." | ok | Arithmetic: 336 billion / 8.33 billion = 40.3. Population not in research; Worldometer shows 8.33 billion (Nov 2026). | none (add population to fact sheet) |
| 1.6 | "And one rack of these machines holds over 200 trillion." | ok | Research Ch 1 line 3 ("about 220 trillion"). Source: verified at SiliconANGLE: the NVL72 rack "Nvidia says ships with 220 trillion transistors". Not on NVIDIA's own product page. Note: most of these are memory cells (20.7 TB of HBM4 per rack is about 166 trillion bits); the 72 GPUs hold about 24 trillion. | none |
| 1.7 | "Nobody builds something like this alone. Making it takes a handful of companies, each doing something almost no one else on Earth can." | ok | Follows from research Ch 2, 4, 5, 6 (NVIDIA, ASML, ZEISS, TRUMPF, TSMC, memory makers). Hedged with "almost". | none |

### Chapter 2: The blueprint

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 2.1 | "Why does AI need a special chip at all? Because of the kind of work it does." | ok | Framing. | none |
| 2.2 | "An AI model is mostly one simple operation, repeated an absurd number of times: multiply two numbers, add up the results." | ok | Research Ch 2 line 1. Source: verified at ByteByteGo: "every neural network performs one fundamental operation billions of times: matrix multiplication." | none |
| 2.3 | "The trick is that almost none of these calculations depend on each other. They can all happen at the same time." | wording risk | Source: verified at ByteByteGo: "Each multiplication in a matrix operation is completely independent." That is true within one operation. Across a model, each layer needs the previous layer's result, so not "all" at once. | "Huge batches of them can happen at the same time." |
| 2.4 | "A normal computer chip is like a handful of geniuses: brilliant, but few. An AI chip is like an army of thousands of simple clerks, all working at once." (Screen: four figures) | wording risk | "Thousands": source verified at NVIDIA blog: "GPUs pack thousands of cores, tiny calculators working in parallel". "Handful"/four: research says "tens of cores" (a ⚠️ item); ByteByteGo says "16 to 64 complex cores"; dev.to says "between 8 and 64". | Draw a dozen or more figures, or "a few dozen geniuses" |
| 2.5 | "Someone has to design that army: billions of switches, arranged into a plan so detailed it would take a lifetime to look at." | ok | Arithmetic: 336 billion at one per second is over 10,000 years. "A lifetime" understates, which is safe. | none |
| 2.6 | "The company most famous for designing these chips doesn't own a single chip factory." | ok | Research Ch 2 line 3 (fabless). Source: verified at WCCFtech: Rubin "is made on TSMC's 3nm (N3P) process node". | none |
| 2.6 (Label) | "This is what NVIDIA does: designs the chip, then hands the blueprint to someone else to build." | ok | As above. | none |
| 2.7 | "A blueprint is just information. To become real, it has to be printed onto something." | ok | Framing. | none |

### Chapter 3: The ingredients

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 3.1 | "It starts with something you've walked on: sand." | ok | Not in research. Source: verified at Wikipedia (Silicon): "made by carbothermically reducing quartzite or sand". Industry mostly uses quartz rock, so "sand" is a simplification, not an error. | none (add to fact sheet) |
| 3.2 | "Sand is rich in silicon." | ok | Sand is mostly silicon dioxide (Wikipedia, Silicon). | none |
| 3.2 | "It gets purified to as much as 99.999999999%: about one stray atom for every hundred billion." (Screen digits: eleven nines) | wording risk | Research Ch 3 line 2 (9N to 11N). Source: verified at Bernreuter: "more realistic is a level of 11N", but the nines "only refer to the purity regarding the concentration of dopants"; "other impurities (carbon, oxygen, hydrogen and metals) are not taken into account". Arithmetic is right (eleven nines = 1 in 100 billion). ICIS link is empty. | "…99.999999999% pure, by the industry's own measure: about one unwanted atom for every hundred billion." |
| 3.3 | "That silicon is grown into a single perfect crystal and sliced into thin, mirror-smooth discs. These discs are the canvas." | ok | Not in research. Source: verified at Wikipedia (Wafer): "a cylindrical ingot of high purity monocrystalline semiconductor"; "The boule is then sliced with a wafer saw"; "Atomically specular polish". | none (add to fact sheet) |
| 3.4 | "A modern chip mixes more than 25 different elements." | ok | Research Ch 3 line 1. Applied Materials page not reachable (403). Search excerpt of the same post: the most advanced chips combine more than 25 elements; early chips used about eight. | none |
| 3.4 | "Silicon: the canvas, and the switches themselves." | ok | Consistent with 3.3 and research. | none |
| 3.4 | "Copper: the wires. One chip can hold close to 100 km of them." | ok | Research Ch 3 line 5 ("more than 60 miles (~100 km)"). 60 miles = 96.6 km. Applied Materials page not reachable; search excerpt (VentureBeat on the same announcement): "more than 60 miles of microscopic copper wiring". | none |
| 3.4 | "Cobalt and tantalum: ultra-thin liners that stop the copper from wandering." | ok | Research Ch 3 line 3. Source: verified at IEEE Spectrum: wires "are lined with other materials, such as tantalum nitride or even cobalt"; "Copper moves easily, and you need a 1- to 2-nm barrier to contain it". (The tantalum is used as tantalum nitride.) | none |
| 3.4 | "Hafnium: helps the tiniest switches work. Also used to control nuclear reactors." | ok | Research Ch 3 line 4 (engineering.com, not reachable). Source: verified at Wikipedia (Hafnium): "a good material for nuclear reactors' control rods"; "Hafnium-based compounds are employed in gates of transistors as insulators". | none |
| 3.4 | "Gold: a thin plating where the chip meets the outside world." | wording risk | Research says only "Gold appears in small amounts as plating" (engineering.com, not reachable). "Where the chip meets the outside world" is an inference. Gold finishes on package contacts are common (search excerpts), but nothing ties it to AI chips. | "Gold: a thin plating on some of the contacts." |
| 3.4 | "Tin: remember this one." | ok | No claim. Tin is not said to be in the chip, though it sits in a table headed "A modern chip mixes…". Tin is in fact used in chip solder, so no harm. | none |

### Chapter 4: The machine

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 4.1 | "Now the blueprint has to be printed onto the silicon. And the details are so small that light itself becomes the problem." | ok | Research Ch 4 line 2. | none |
| 4.2 | "Printing a chip works a bit like a projector: shine light through the pattern, and it lands on the disc." | wording risk | Older machines do shine through the pattern. EUV does not: "EUV photomasks work by reflecting light" (Wikipedia, verified). Hedged by "a bit like", but it sits oddly with 4.7. | "shine light onto the pattern, and its image lands on the disc." |
| 4.2 | "The smaller the wave of light, the smaller the details you can print." | ok | Research Ch 4 line 2. Source: verified at ASML "Light & lasers" (wavelength steps from 436 nm to 13.5 nm). | none |
| 4.3 (Screen) | "visible blue (436 nm)" … "13.5 nm" … "Extreme ultraviolet." | ok | Source: verified at ASML: "blue light with a wavelength of 436 nanometers"; "uses light with a wavelength of 13.5 nanometers". | none |
| 4.4 | "Extreme ultraviolet light doesn't occur naturally on Earth. So the machine has to make it." | ok | Not in research. ASML (verified): "EUV light occurs naturally in outer space." Search excerpt, phys.org on ARCNL research: EUV light "does not naturally occur on Earth, but it can be produced". | none (add to fact sheet) |
| 4.5 | "Tiny drops of molten tin fly through a chamber at 250 km/h." | ok | Research Ch 4 line 3 (70 m/s = 252 km/h). Research's link is dead. Source: verified at ASML "Light & lasers": "molten tin droplets of around 25 microns in diameter are ejected from a generator at 70 meters per second." | none |
| 4.5 | "A laser flattens each one into a pancake." | ok | Source: verified at ASML: "a low-intensity laser pulse that flattens them into a pancake shape." | none |
| 4.5 | "A second, stronger blast vaporizes it into a plasma hotter than the surface of the Sun." | ok | Source: verified at ASML: "a more powerful laser pulse vaporizes the flattened droplet to create a plasma". Temperature: MIT Technology Review "about 500,000 K"; ZEISS "nearly 220,000 degrees Celsius … almost 40 times hotter than the average surface temperature of the sun". The two disagree, but both are far hotter than the Sun's surface. | none |
| 4.5 | "That flash is the light." | ok | ASML: the plasma "emits EUV light". | none |
| 4.6 | "It does this 50,000 times every second." | ok | Source: verified at ASML: "repeated 50,000 times every second". Also MIT Technology Review and TRUMPF. | none |
| 4.7 | "This light is swallowed by almost everything, even air, even glass. So the whole machine runs in a vacuum, and instead of lenses, it uses mirrors." | ok | Research Ch 4 line 4. Source: verified at ZEISS: "EUV light is absorbed by all materials including air and glass, EUV systems must operate in a vacuum using only mirrors for the optical path". Strictly it is the light's path that is in vacuum, not every part of the machine. | none |
| 4.8 | "The smoothest mirrors ever made." | wording risk | ZEISS (verified): "The most precise mirrors in the world"; "among the most precise optical surfaces ever manufactured". MIT Technology Review: "mind-bendingly smooth". No source says "smoothest ever made". | "The most precise mirrors in the world." |
| 4.8 | "If one were blown up to the size of Germany, its biggest bump would be a tenth of a millimetre high." | ok | Research Ch 4 line 5. Source: verified at ZEISS: "If a ZEISS EUV mirror were scaled to the size of Germany, its largest surface deviation … would measure only around 0.1 millimeters." (MIT Technology Review says "less than a millimeter".) | none |
| 4.8 | "Aimed at the Moon, it could hit a ping-pong ball." | ok | Source: verified at ZEISS Zukunftspreis page: "If one of these EUV mirrors were to redirect a laser beam and aim it at the Moon, it would be able to hit a ping pong ball on the Moon's surface". ZEISS's current EUV page says "golf ball". | none |
| 4.9 | "All of this sits inside a machine the size of a bus, with about 100,000 moving parts." | wording risk | Source: verified at MIT Technology Review: "the size of a small bus"; "fully 100,000 parts, 3,000 cables, 40,000 bolts". The source does not say the parts move. | "with about 100,000 parts." |
| 4.9 | "It took 17 years and $9 billion to develop." | ok | Source: verified at MIT Technology Review: "it took ASML $9 billion of R&D and 17 years of research". | none |
| 4.9 | "Shipping one took four jumbo jets." | ok | Source: verified at MIT Technology Review: "It takes four 747s to ship one to a customer." Other outlets, citing ASML, say three cargo planes (search excerpts). Past tense fits a 2021 figure. | none |
| 4.10 | "And even this machine is a team effort: German optics, a German laser, all brought together by one Dutch company" | ok | Research Ch 4 line 6. Source: verified at TRUMPF: TRUMPF "develops and produces the EUV-light-generating laser", ZEISS "the high-precision optics", ASML "integrates all of these components". MIT Technology Review: "the German optics firm", "the German laser firm Trumpf". | none |
| 4.10 | "…that nobody has managed to copy." | wording risk | Wikipedia (verified, Nov 2026): ASML "is the only company that produces and sells EUV systems". But Reuters (Dec 2025, via Wikipedia and search excerpts): China "had secretly completed a prototype EUV machine in Shenzhen"; it "generates EUV light" and "has not yet produced working chips". Likely to change. | "…one Dutch company, still the only one in the world that sells them." |
| 4.10 (Label) | "This is what ASML does: builds the machines that print chips, with optics from ZEISS and lasers from TRUMPF." | ok | As above. | none |
| 4.11 | "Their newest machine weighs about 150 tonnes and costs around $380 million." | ok | Research Ch 4 line 8. Tom's Hardware: headline verified ("will cost $380 million"); body not readable. Search excerpts of Tom's Hardware: "weighs 150,000 kilograms, requires 250 shipping crates"; "approximately $380 million (€350 million)". The price is an early-2024 estimate; Intel's then-CEO said "400-ish million". "Around" covers it. | none |
| 4.11 | "And here's the thing: they sell it." (Screen: "SOLD") | ok | Tom's Hardware headline: ASML "already has orders for 10 to 20 machines". | none |

### Chapter 5: The factory

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 5.1 | "So anyone with enough money can buy one of these machines and make AI chips? No." | wording risk | The "No" is about making chips. But not everyone may buy: US-led rules "have barred the company from selling those machines to China since 2019" (search excerpt, SCMP). The research has no line on this. | "So can anyone who buys one of these machines make AI chips? No." |
| 5.2 | "A chip is built up layer by layer, and printing is just one step in each layer." | ok | Research Ch 5 line 2. Source: verified at SemiconductorX ("80 to 120 such layers") and ASML ("up to 100 layers"). | none |
| 5.3 (Screen) | "deposit" → "print" → "etch" → "clean" → repeat. "Dozens of layers". "three to four months". | ok | Research Ch 5 lines 2 and 3 (the loop, simplified). Source: verified at SemiconductorX: "500 to 1,000 process steps and about 90 mask layers over three to four months". | none |
| 5.4 | "Hundreds of steps over three to four months" | ok | Source: verified at SemiconductorX (above) and ASML: "hundreds of steps and can take up to four months". | none |
| 5.4 | "every one must be nearly perfect, because a single speck of dust can ruin a chip." | ok | Not in research. Source: verified at ASML: "If even the smallest speck of dust … ends up on the wafer, it can ruin the microchip." | none (add to fact sheet) |
| 5.5 | "So chips are made in the cleanest rooms on Earth." | ok | ISO Class 1 is the strictest class in the standard (Wikipedia, TSI, both verified). See next row but one for the limit. | none |
| 5.5 | "City air holds tens of millions of dust specks in every cubic metre." | ok | Research Ch 5 line 4. Source: verified at Wikipedia (Cleanroom): "The ambient outdoor air in a typical urban area contains 35,000,000 particles for each cubic meter" of 0.5 μm and bigger. | none |
| 5.5 | "The cleanest chip rooms allow none of that size, and only about ten that are far tinier." | wording risk | ISO Class 1 = 10 particles of 0.1 μm or bigger per cubic metre (Wikipedia table and TSI, verified); no figure is set at 0.5 μm. Do chip rooms run at Class 1? TSI: "Required for extreme ultraviolet (EUV) lithography". Wikipedia: "Semiconductor facilities often get by with level 7 or 5, while level 1 facilities are exceedingly rare." Sources disagree. "About ten" should be "at most ten". | "The strictest cleanroom standard allows almost none of that size, and at most ten that are far tinier." |
| 5.6 | "A few years ago, a rival with the same machines raced ahead and reached the newest generation of chips first." | ok | Research Ch 5 line 5. Source: verified at Wikipedia (3 nm process): Samsung "started 'initial' production" in June 2022; "On 29 December 2022, TSMC announced that volume production … was underway". "Same machines": both buy EUV machines from the only maker. | none |
| 5.7 | "Reports said that at times only one in five of its newest chips, or fewer, came out working." | ok | Research Ch 5 line 5 ("10–20% at times"). TechSpot and PhoneArena not reachable. Search excerpts: TrendForce (24 Jun 2024) "Samsung's 3nm yield reportedly below 20%"; Notebookcheck "stuck at 20%". Properly hedged with "Reports said". | none |
| 5.7 | "Customers kept choosing the other factory." | ok | Research Ch 5 line 5. Search excerpt (PhoneArena/SamMobile): major clients including Qualcomm "have all opted for TSMC". Semiconductor Engineering (verified): TSMC "67% share of the global foundry market" in Q4 2024; "Samsung was 11%". | none |
| 5.8 | "The secret isn't the machine. It's decades of know-how in getting hundreds of steps right, again and again, at enormous scale." | ok | Follows from 5.4 to 5.7. | none |
| 5.8 (Label) | "This is what TSMC does: manufactures chips for others, and today makes nearly all of the world's AI processors." (Screen: "Nearly every AI chip in the world") | wording risk | Research Ch 5 line 6 is narrower. Source: verified at Semiconductor Engineering (opinion column, 16 Jun 2025): "TSMC has essentially 100% market share in AI data center logic semiconductors." Not covered: Huawei Ascend chips made at SMIC (SemiAnalysis: 805k Ascend units shipped in 2025, part TSMC-made stock), and AI chips in phones and PCs. Single source, dated, and the wording widens it. | "…and today makes nearly all of the most advanced AI chips." |

### Chapter 6: Not just one chip

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 6.1 | "A finished chip is cut from the disc. Now it needs a partner." | ok | Standard step; consistent with research Ch 6. | none |
| 6.2 | "They're useless if they sit around waiting for paperwork. An AI chip needs a flood of data, fast." | ok | Research Ch 6 line 4. Source: verified at dev.to: "thousands of parallel cores are useless if they're sitting idle waiting on data." | none |
| 6.3 | "So the chip is placed right next to towers of memory: memory chips stacked on top of each other, like floors of a building." | ok | Research Ch 6 lines 1 and 2. Source: verified at NextPCB: "the HBM is situated physically millimeters away from the GPU logic". Tom's Hardware: "8-Hi" and "12-Hi" stacks. | none |
| 6.3 | "Only three companies on Earth make this kind of memory." | wrong | Was true when researched (Wing VC, May 2026: "Three companies — SK Hynix, Samsung, and Micron"). Now out of date. Source: verified at Korea Herald business site (7 Dec 2026), quoting a Morgan Stanley note of 5 Dec: "CXMT entered mass production of HBM3E in November, with yields understood to be around 40 percent". Search excerpt: Reuters, 28 Oct 2026, CXMT to begin limited production within two months. Not confirmed by CXMT; about a generation behind. | "Three companies make nearly all of this kind of memory." |
| 6.4 | "Chip and memory sit together on a silicon bridge that wires them up." | ok | Research Ch 6 line 1. Source: verified at NextPCB: "This interposer acts as an ultra-fast communication bridge between the logic die and the memory." | none |
| 6.4 | "During the AI boom, this step, not the chip itself, was the hardest part to keep up with." | ok | Research Ch 6 line 3. HotHardware not reachable. Search excerpts (The Register, AnandTech, Sept 2023): TSMC chairman Mark Liu: "It is not the shortage of AI chips, it is the shortage of our CoWoS capacity." | none |
| 6.5 | "Now zoom back out." | ok | No claim. | none |

### Chapter 7: The turn

| Shot | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 7.1 | "A blueprint for an army of switches. Sand, purified beyond belief. Light from exploding tin. Hundreds of perfect steps. Towers of memory." | ok | Recap of earlier shots. ("Perfect" here, "nearly perfect" in 5.4: harmless.) | none |
| 7.2 | "All of that, so you could ask a question and get an answer in a second." | ok | Matches 1.1. | none |
| 7.3 | "No single company, and no single country, can make this chip alone." | ok | Not a research line, but follows from the chain the research documents: US design, Dutch machine with German optics and laser, Taiwanese factory, Korean and US memory. | none (add to fact sheet) |
| 7.3 | "That makes it a miracle of cooperation, and also why the world argues so much about who controls each step." | ok | Opinion. Consistent with export rules noted under 5.1. | none |
| 7.4 | "Light can only get so small." | wording risk | Not in research. Loose: shorter-wave light exists; the limit is on printing with it. | "Printing with ever-smaller light keeps getting harder." |
| 7.4 | "Chips use enormous amounts of power." | ok | Not in research. Search excerpt of the IEA "Energy and AI" report: data centres used about 415 TWh in 2024, about 1.5% of the world's electricity. | none (add to fact sheet) |
| 7.4 | "The next breakthroughs haven't been invented yet. Someone will invent them." | ok | Opinion. | none |

---

## On-screen labels, the sources list and the style-spike labels

### Labels drawn by the scenes

| Where | Text on screen | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 1.5 slider ticks | "one thousand", "one million", "one billion", "one trillion"; prompts "Drag to guess", "Lock in", "your guess" | ok | Match the script's range. Prompts are neutral. | none |
| 1.6 counter | counts up to "336,000,000,000" | ok | Same figure as 1.5. | none |
| 2.2 | "running sum", products such as "0.4 × 0.7" and a total | ok | Illustrative sums, no claim. | none |
| 2.4, 2.6, 2.7 | "normal computer chip", "AI chip", "designer's desk", "chip factory", "next station" | ok | Neutral. (The grid draws 1,320 clerks for "thousands": fine for an animatic, worth raising in production.) | none |
| 3.2 | "silicon"; digits up to "99.999999999%" | ok | Eleven nines, same as the Words. The wording risk on 3.2 applies to the Words, not the digits. | none |
| 3.3 | "crystal", "discs" | ok | Neutral. | none |
| 3.4 table | "Si", "Co", "Cu", "Sn", "Hf", "Ta", "Au"; hint "Point at a lit element" | ok | Symbols are right and each sits in its true place (Si 3/14, Co 4/9, Cu 4/11, Sn 5/14, Hf 6/4, Ta 6/5, Au 6/11). | none |
| 4.1, 4.2 | "light", "the disc", "blueprint", "pattern", "one wave" | ok | Neutral. | none |
| 4.3 moment | "the light", "what it prints on the disc", "436 nm", "13.5 nm", a live "N nm" readout, "visible light", "ultraviolet: invisible", "Extreme ultraviolet." | ok | 436 and 13.5: ASML, verified. The switch to "invisible" at 400 nm matches ZEISS: visible light is "between roughly 400 and 800 nanometers". | none |
| 4.5 | "tin drop", "laser", "second, stronger blast", "plasma" | ok | From the 4.5 Words; ASML, verified. | none |
| 4.7 | "air", "vacuum", "mirrors" | ok | From the 4.7 Words. | none |
| 4.8 | "Germany", "a mirror", "its biggest bump:", "a tenth of a millimetre", "Earth", "Moon", "ping-pong ball" | ok | From the 4.8 Words; ZEISS, verified. | none |
| 4.9, 4.10 | "the machine", "laser", "optics", "everything else"; four aircraft drawn | ok | Matches the Words and the TRUMPF/ZEISS/ASML split. | none |
| 4.11 | "$380 million", "SOLD" | ok | In the script. The tag drops the Words' "around"; acceptable for a price tag, since the Words carry it. | none |
| 5.1, 5.2 | "empty hall", "$", "switches", "wires" | ok | Neutral. | none |
| 5.3 | "deposit", "print", "etch", "clean", "repeat", "→"; "week 1" up to "week 16"; "three to four months"; 24 layers drawn | ok | Loop and total are in the script. 16 weeks is 3.7 months, inside "three to four months"; SemiconductorX's table gives 16+ weeks for the newest chips. 24 layers fits "dozens". | none |
| 5.4 | "a speck of dust" | ok | From the Words. | none |
| 5.5 | "city air", "the cleanest chip rooms", "one cubic metre" (ten dots in the clean cube) | wording risk | Same issue as the 5.5 Words: the limit is the standard's strictest class, and sources disagree on whether chip rooms run at it. | If the Words change, relabel to "the strictest cleanroom" |
| 5.6, 5.7 | "a rival", "the rival", "the other factory", "(same machines)"; rival wafer about 17% green, other wafer about 90% green | ok | 17% fits "one in five … or fewer". The 90% has no source but no number is shown; "mostly green" is what the script asks for. | none |
| 5.8 | "the leading factory" | ok | Neutral. | none |
| 6.1 to 6.4 | "one finished chip", "the army of clerks, waiting", "the chip", "memory", "chip", "silicon bridge, on a sturdier base", "chips waiting to be packaged" | ok | From the Words and Screen lines. | none |
| 6.5 and 1.3 zoom | "globe", "building", "aisle", "rack", "computer", "board", "one chip"; hint "Scroll or drag" | ok | Neutral. (The script calls 6.5 "the reverse of 1.3" but lists different levels: 1.3 has "aisle", 6.5 has "computer". Not a fact issue.) | none |
| Station titles, chapter cards, home page | The seven chapter titles; "The Chip That Thinks"; "By the end, you'll understand how the chip that powers AI gets made." | ok | Titles, not claims. "Thinks" is a figure of speech. | none |

### The sources list (7.5)

| Source | Text on screen | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| Book | "Book: *Chip War* by Chris Miller" (https://www.simonandschuster.com/books/9781982172008). "The story of how chips became the world's most important technology, and the people and countries who fought over them. Read it for the drama this topic left out." | ok | Page not reachable (403 to automated fetch), but it is indexed at that address. ISBN 9781982172008 is the 2022 hardcover of *Chip War: The Fight for the World's Most Critical Technology* by Chris Miller (Publishers Weekly listing, search excerpt). | none (open the link by hand once) |
| Video | "Video: Branch Education, "How are Microchips Made?"" (https://www.youtube.com/watch?v=dX9CGRZwD-w). "A beautifully animated half-hour tour through a chip factory, step by step. Watch it to see the layers in real detail." | ok | Source: verified through YouTube's own record for that address: title "How are Microchips Made? 🖥️🛠️ CPU Manufacturing Process Steps", channel "Branch Education". Length: svconline (verified) calls it a "30-minute video"; chapter marks run past 27 minutes. | none |
| Long read | "Long read: MIT Technology Review, "Inside the machine that saved Moore's Law"" (https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/). "A visit to the light machine and the 17-year bet behind it. Read it for the people who refused to give up." | ok | Source: verified. Headline exact; Clive Thompson, 27 Oct 2021; "17 years of research". | none |
| Rabbit hole | "Rabbit hole: ASML's "How microchips are made"" (https://www.asml.com/technology/all-about-microchips/how-microchips-are-made). "The machine-maker's own explainers. Start here if the tin plasma blew your mind." | wording risk | Source: verified, link works. But this page does not mention tin or plasma. It covers the factory steps. The tin story is on ASML's "Light & lasers" page. | Link https://www.asml.com/technology/lithography-principles/light-and-lasers, or: "Start here if you want every step in the maker's own words." |
| Footer | "Last checked: December 2026." | ok | Matches the research date (2026-12-12). After fixing 6.3 it will be true of the content as well. | none |

### Style-spike labels (shots 1.3, 4.5, 5.3)

The spike also shows the topic title, the chapter title and each shot's Words, all read from `content.ts`, so the rows above cover them. Shot 1.3 draws no labels of its own in any of the three directions.

| Shot | Label | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 4.5 | "tin drop" | ok | Script 4.5: "Tiny drops of molten tin". ASML, verified. | none |
| 4.5 | "laser" | ok | Script 4.5: "A laser flattens each one". ASML: "a low-intensity laser pulse". | none |
| 4.5 | "second, stronger blast" | ok | Script 4.5, same words. ASML: "a more powerful laser pulse". | none |
| 4.5 | "plasma" | ok | Script 4.5. ASML: "to create a plasma that emits EUV light". | none |
| 5.3 | "deposit", "print", "etch", "clean", "repeat" | ok | Script 5.3 Screen line, same words. Research Ch 5 line 2 (simplified from clean, deposit, print, etch, clean, measure). | none |
| 5.3 | "week" / "WEEK" with a number from 1 to 16 | ok | Script 5.3: "A counter shows weeks passing". 16 weeks is 3.7 months, inside "three to four months". SemiconductorX: three to four months; 16+ weeks for the newest chips. | none |
| 5.3 | "three to four months" | ok | Script 5.3 and 5.4. SemiconductorX, verified; ASML says "up to four months". | none |
| 5.3 | hint "Drag to build" | ok | Neutral prompt (script: "Drag to build a chip."). | none |
