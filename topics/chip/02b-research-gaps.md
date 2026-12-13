# Step 2b: Research gaps (ai-chip)

Last checked: 2026-12-13. Fills the gaps in 01-spine.md ("Research gaps") and the extra needs in checks/spine-story-edit.md. Same key as 02-research.md: ✅ solid (official or several agreeing sources) · ⚠️ verify again before script (single or weak source, or sources disagree). "Arithmetic" means our own sum from sourced numbers; the inputs are sourced, the result is not quoted from anyone.

Numbering below follows the brief's priority list. Spine gap numbers are in brackets.

---

## 1. (BLOCKING) How small are the switches? [spine gap 4]

What "3 nanometre" names
- ✅ "3 nm" is a generation name, not a measurement. Nothing on the transistor is 3 nm; the term is used mainly as a marketing label. The mismatch between node names and real sizes goes back to the mid-1990s. https://en.wikipedia.org/wiki/3_nm_process , https://spectrum.ieee.org/a-better-way-to-measure-progress-in-semiconductors (IEEE Spectrum, Jul 2020)
- Script-safe line: "the generation the industry calls 3 nanometre, a name, not a size." (Supports the story editor's advice to drop the label or call it a name.)

Real feature sizes on TSMC's 3 nm-class process (Rubin is made on TSMC 3 nm, N3P)
- ✅ Gate pitch (centre-to-centre distance between neighbouring transistor gates): about 45–48 nm (N3: 45 nm; N3E: 48 nm; N3P: 47 nm). https://en.wikipedia.org/wiki/3_nm_process , https://fuse.wikichip.org/?p=7375
- ✅ Tightest wiring pitch (centre-to-centre of the finest copper wires): 23 nm (N3E). Fin pitch: 26 nm. Same sources.
- ✅ Rubin is on TSMC 3 nm (N3P). https://wccftech.com/nvidia-rubin-gpu-architecture/ (Jul 2026)
- Note: no source gave fin width or gate length for TSMC 3 nm. Use pitches, which are honest "how closely packed" numbers.

Human-scale comparisons
- ✅ A human hair is about 80,000–100,000 nm wide (US National Nanotechnology Initiative; ASML says the same). https://www.nano.gov/about-nanotechnology/just-how-small-is-nano , https://www.asml.com/en/news/stories/2022/the-euv-pellicle-indistinguishable-from-magic
- ✅ A gold atom is about a third of a nanometre across; a DNA strand is 2.5 nm wide. (nano.gov, above)
- ✅ Silicon atoms: covalent radius about 0.11 nm, so roughly 0.2 nm per atom. https://en.wikipedia.org/wiki/Silicon
- ✅ The COVID virus (SARS-CoV-2) is about 100 nm across including its spikes (60–140 nm range). https://wwwnc.cdc.gov/eid/article/27/4/20-4337_article
- Arithmetic (safe to use): 80,000 nm ÷ 48 nm ≈ 1,700. **About 1,700 transistor gates fit side by side across the width of one hair.** With the finest wires (23 nm pitch): about 3,500 wires across one hair.
- Arithmetic: a coronavirus (~100 nm) is about two gate pitches wide; **you could line up two of the chip's switches across one virus.**
- Arithmetic: a finest wire is about half its 23 nm pitch, roughly 11–12 nm wide ≈ **about 50 silicon atoms across.** ⚠️ (wire width is inferred from pitch, not stated by a source; say "a few dozen atoms" to stay safe).
- ⚠️ Avoid the popular claim "3 nm wide, about 15 atoms" (seen on maketecheasier.com): it treats the node name as a size, which it is not.

Light wavelengths for the 3.1 / 3.2 zoom
- ✅ Visible light: about 380–700 nm (NASA). https://science.nasa.gov/ems/09_visiblelight
- ✅ ASML's ladder: blue mercury g-line 436 nm (visible) → i-line 365 nm (UV) → KrF 248 nm (DUV) → **ArF 193 nm (DUV, the "older" machines still used for most layers)** → EUV 13.5 nm. 193 nm machines reach features of about 38 nm. EUV light is more than 14 times shorter than DUV. https://www.asml.com/en/technology/lithography-principles/light-and-lasers
- Arithmetic for the zoom stops: 436 nm (blue, visible) → 193 nm (DUV, invisible) → 13.5 nm (EUV) → ~48 nm gate pitch shown as a marker. The 13.5 nm "brush" is finer than the 48 nm details it draws; 436 nm is about 9 times wider than them.

## 2. (BLOCKING) When and why TSMC said packaging was the bottleneck [spine gap 10]

- ✅ **20 July 2023** (TSMC Q2 2023 earnings call): CEO C.C. Wei said CoWoS capacity was very tight, that AI demand had recently increased, and that TSMC would roughly double CoWoS capacity in 2024 vs 2023 (TSMC corrected the transcript to say exactly that). Official primary source: https://investor.tsmc.com/english/encrypt/files/encrypt_file/reports/2023-07/7ec677062ca442e429b632ccd6d4f31ad53b1ce7/TSMC%202Q23%20Transcript.pdf
- ✅ **September 2023**: TSMC chairman Mark Liu said the shortage was not of AI chips but of CoWoS packaging capacity; TSMC could meet only about 80% of customers' needs, and expected it to ease in about a year and a half. Demand for CoWoS had tripled in a year. https://www.tomshardware.com/news/tsmc-shortage-of-nvidias-ai-gpus-to-persist-for-15-years (7 Sep 2023) , https://en.tmtpost.com/post/6704755 (15 Sep 2023)
- ✅ **October 2024**: TSMC said CoWoS capacity would double year on year in both 2024 and 2025 and still could not keep up with demand. https://www.techspot.com/news/105227-tsmc-admits-cant-produce-enough-ai-chips-demand.html (21 Oct 2024)
- Why (script-safe): demand for this one packaging method tripled in about a year, and new packaging capacity takes a year or more to add. Script line: "In 2023, TSMC's chairman said the shortage wasn't the chips. It was packaging them."
- Replace the existing hothardware.com source with the TSMC transcript + Tom's Hardware above.

## 3. (BLOCKING) What is unsolved, and who works on it [spine gap 12]

Open problems (pick one for 6.4)
- ✅ **Power.** Data centres used about 415 TWh of electricity in 2024 (about 1.5% of the world's). The IEA projects this more than doubles to about 945 TWh by 2030, slightly more than all of Japan uses today. AI is the main driver. https://www.iea.org/reports/energy-and-ai/executive-summary (IEA, 2025)
- ✅ **Switches that leak.** As transistors shrink, current leaks through them even when "off". TSMC's answer, from 2 nm on, is a new switch shape: gate-all-around (nanosheet) transistors, where the gate wraps around stacked thin silicon ribbons instead of one fin, gripping the current more tightly. TSMC started volume production of 2 nm in Q4 2025. https://www.techspot.com/news/110755-tsmc-2nm-n2-process-officially-enters-volume-production.html (30 Dec 2025) , https://spectrum.ieee.org/tsmc-n2 (Dec 2024)
- ✅ **Silicon itself runs out.** IEEE Spectrum: silicon nanosheets will eventually hit a limit; researchers are trying atom-thin "2D" materials such as molybdenum disulfide. On-chip memory (SRAM) had largely stopped shrinking at 3 nm. https://spectrum.ieee.org/tsmc-n2 , https://fuse.wikichip.org/?p=7375
- ✅ **The next machine, and the one after.** High-NA EUV (see 13) costs about $400M; Intel bought the first; TSMC says it will adopt it "when it is mature", possibly not in volume until the 2030s. ASML is studying "Hyper-NA" (about 6 nm resolution), perhaps on the market in 7–8 years. Startups try X-rays or helium atoms instead of light; experts doubt they will reach volume. https://www.technologyreview.com/2026/06/23/1138837/asml-400-million-dollar-machine-powering-future-of-chipmaking/ (MIT Technology Review, Jun 2026)
- ✅ **More light.** ASML has demonstrated a 1,000-watt EUV source (100,000 droplets/s) in the lab; it is expected in customer machines around 2030. https://www.tomshardware.com/tech-industry/semiconductors/asml-makes-breakthrough-in-euv-chipmaking-tech-plans-to-increase-speed-by-50-percent-by-2030-new-1-000-watt-light-source-fires-three-lasers-at-100-000-tin-droplets-every-second (Feb 2026)
- ✅ **Bigger packages.** TSMC plans silicon bases (interposers) about 5.5× the maximum printable chip size around 2026 and 8× or more in 2027. https://tech.yahoo.com/general/articles/tsmc-build-massive-chips-twice-125520646.html (Apr 2024)
- Script-safe 6.4 line: "Nobody knows exactly how much smaller silicon switches can go. Already the gate has to wrap all the way around the switch to stop it leaking, and the data centres that run AI may use as much electricity as Japan by 2030."

Jobs a 14-year-old could aim for
- ✅ Process engineer (improves one manufacturing step), yield engineer (detective work: uses data to find which step is losing chips), application development engineer (invents new tool recipes, e.g. deep narrow etched trenches). https://knightcampus.uoregon.edu/internship/semiconductors-career-paths
- ✅ The US industry alone expects to be about 67,000 workers short by 2030: roughly 39% technicians, 41% engineers, 20% computer scientists (SIA, Jul 2023). https://www.semiconductors.org/america-faces-significant-shortage-of-tech-workers-in-semiconductor-industry-and-throughout-u-s-economy/
- ⚠️ Optics (mirror makers, ZEISS), laser and plasma physics (the tin source, TRUMPF/ASML) and chip design (NVIDIA) are supported by the existing fact sheet's descriptions of who does what, not by a careers source. Safe to say as "people who…", not as job titles.

"May be the most complex thing humans make"
- ⚠️ No source found that ranks the **chip** as the most complex human-made thing. What sources do say: the **EUV machine** is called "the world's most complex machine" (The Economist headline, Mar 2025) and the machines "the world's most complex objects" (Works in Progress, Apr 2026). https://thenightly.com.au/business/the-economist-the-race-is-on-to-build-the-worlds-most-complex-machine-c-18063463 , https://worksinprogress.co/issue/the-worlds-most-complex-machine/
- Safe hedge: "The machine that prints it has been called the most complex machine in the world." Or drop the superlative and keep the countable fact: no single company can make it alone.

## 4. (BLOCKING) World population [spine gap 1]

- ✅ About 8.2–8.3 billion in 2026: US Census Bureau projects 8.2 billion in July 2026; IPS (citing the UN) gives 8.3 billion. https://cdn.www.census.gov/newsroom/stories/world-population-day.html , https://www.ipsnews.net/2026/03/planet-earths-increasing-population-of-8-billion/
- Arithmetic: 336 billion ÷ 8.3 billion ≈ 40.5 (÷ 8.2 ≈ 41). **"About forty switches for every person alive" holds.**
- Arithmetic for I.2: nine nines = 1 wrong in 10⁹; among 8.3 billion people that is about 8. **"Fewer than ten" holds.**
- Arithmetic for 1.7: 336 billion seconds ≈ 10,650 years. **"More than ten thousand years" holds.**

## 5. Switches do arithmetic [spine gap 2]

- ✅ Transistors act as switches; on/off is written 1/0. Switches combine into logic gates (AND, OR, NOT); gates combine into an adder: a half adder adds two binary digits (an XOR gate gives the sum, an AND gate the carry); chain adders and you can add numbers of any length. https://www.cs.cornell.edu/courses/cs3410/2026fa/notes/logic.html , https://bjc.berkeley.edu/bjc-r/cur/programming/6-computers/optional-projects/2-adder.html
- ✅ Multiplying is long multiplication in binary: shifted copies of a number added together by adders. https://en.wikipedia.org/wiki/Binary_multiplier
- Script-safe line (story editor's version): "Switches in the right pattern can add, and adding is how you multiply. How exactly is a topic of its own."

## 6. Core counts [spine gap 3]

- ✅ A normal high-end desktop processor: 16 cores (AMD Ryzen 9 9950X) or 24 (Intel Core Ultra 9 285K). https://www.tomshardware.com/pc-components/cpus/amd-ryzen-9-9950x-vs-intel-core-ultra-9-285k-faceoff-it-isnt-even-close (Aug 2025)
- ✅ Big server processors go higher: AMD EPYC 9005 has up to 192 cores (several outlets' headlines agree, e.g. https://www.tomshardware.com/pc-components/cpus/amd-launches-epyc-turin-9005-series-our-benchmarks-of-fifth-gen-zen-5-chips-with-up-to-192-cores-500w-tdp ). So "a few dozen" fits a normal computer chip, not every chip.
- ✅ NVIDIA H100: 16,896 "CUDA cores" in 132 larger units (SMs), plus 528 Tensor Cores (NVIDIA official). https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/ (Mar 2022)
- ⚠️ Caveat for the script: a GPU "CUDA core" is far simpler than a CPU core, so the comparison is not like for like. "A normal computer chip has a dozen or two powerful workers; an AI chip has thousands of simple ones" is safe.

## 7. Silicon, sand, purity, wafers [spine gap 5]

- ✅ Why silicon: it is a semiconductor, between a conductor and an insulator. Pure silicon barely conducts; adding tiny controlled amounts of other elements (doping) changes how well it conducts, which is what makes a switch possible. It also grows an excellent insulating layer of its own oxide. https://en.wikipedia.org/wiki/Silicon , https://matse1.matse.illinois.edu/sc/prin.html
- ✅ **Why purity matters (needed for I.2):** one added atom per 100 million silicon atoms is already enough to change silicon's conductivity. So stray atoms act like unwanted doping. https://en.wikipedia.org/wiki/Doping_(semiconductor)
- ✅ Where it comes from: silicon is about 28% of Earth's crust by mass, second only to oxygen, found as silica in sand and quartz. Quartz/sand is heated with carbon in an arc furnace to get ~96–99% silicon; for chips it is turned into a liquid chemical, purified by repeated distillation, turned back into silicon. https://en.wikipedia.org/wiki/Silicon
- ✅ From pure silicon to disc: a single crystal is pulled slowly from molten silicon (Czochralski method), giving a cylinder (ingot); it is sliced with a saw, etched and polished into wafers. Standard wafer: 300 mm across, about 0.775 mm thick, purity 9N or better. https://en.wikipedia.org/wiki/Wafer_(electronics) ; ASML describes the ingot as "salami-shaped": https://www.asml.com/en/company/stories/2021/semiconductor-manufacturing-process-steps
- ✅ 300 mm is the standard for modern fabs; 450 mm was tried and abandoned. (Wafer page above, https://siliconanalysts.com/guide/chips-per-wafer)
- ✅ Dies per wafer: about 72–80 H100-sized dies (814 mm²) fit on one 300 mm wafer, before counting failures. https://cerebras.ai/blog/100x-defect-tolerance-how-cerebras-solved-the-yield-problem , https://siliconanalysts.com/guide/chips-per-wafer
- ⚠️ Rubin's own die size is not published in anything we could read (only "reticle-limited", i.e. near the largest printable size). Arithmetic: if Rubin dies are similar to H100/Blackwell (~800 mm²), a wafer holds roughly 70 of them, i.e. **enough for about 35 Rubin chips** (two dies each) before yield. Say "a few dozen".

## 8. One line per loop step; masks; layer order [spine gaps 6, 7]

Source for most lines: ASML, "6 crucial steps in semiconductor manufacturing" https://www.asml.com/en/company/stories/2021/semiconductor-manufacturing-process-steps (✅ official)
- ✅ **Deposition:** a very thin film of material (conducting, insulating or semiconducting) is laid over the whole wafer.
- ✅ **Photoresist coating:** the wafer is coated with a light-sensitive layer (photoresist).
- ✅ **Exposure (lithography):** light carrying the mask's pattern is projected onto the resist; where light lands, the resist changes chemically.
- ✅ **Development:** the wafer is baked and developed: the changed resist is washed away, leaving the pattern as a stencil of resist.
- ✅ **Etch:** gas (dry) or chemicals (wet) remove the film wherever the resist stencil left it uncovered. The covered parts are kept; that is how the coating "protects what is kept". Then the leftover resist is removed.
- ✅ (Also in the loop on some layers) **ion implantation:** charged atoms are shot into the silicon to change how it conducts, forming the transistors.
- ✅ **Cleaning:** removes residues and particles between steps; at advanced nodes even cleaning has to be done carefully because harsh cleans can damage surfaces. https://semiengineering.com/when-cleaning-chips-isnt-clean-enough/ (2026)
- ✅ **Inspection/metrology:** measuring each layer, including that it lines up with the layers below to nanometre precision ("overlay"). Modern chips can have up to about 100 layers. https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made
- ✅ **Each layer has its own mask:** at least one mask per layer; a chip's full set of masks is used one after another. https://en.wikipedia.org/wiki/Photomask
- ✅ **Layer order:** transistors are made first, at the bottom (front end of line); then more than ten layers of metal wiring are built on top (back end of line), separated by insulator and joined by vertical links (vias). https://en.wikipedia.org/wiki/Back_end_of_line
- ✅ The lowest wiring layers have the thinnest, most tightly packed wires; the top layers are the thickest and widest (they carry power and clock signals). https://en.wikipedia.org/wiki/Interconnect_(integrated_circuits) , https://regantih.github.io/reports-lab/sand-to-superintelligence/chapters/10-interconnects.html (⚠️ second is an independent explainer)

Time in the fab (correction to 02-research.md)
- ⚠️ 02-research.md credits "3–4 months in the fab" to ASML's page, but ASML's pages actually say "up to four months from design to mass production" and "more than three months, design to production". A separate source supports the fab time itself: about 80–85 days at 7 nm, ~100 days projected at 5 nm, at about one day per layer (SemiEngineering, 2017). https://semiengineering.com/battling-fab-cycle-times . "About three months or more" is safe; "three to four months" is reasonable but rests on a 2017 estimate.

## 9. Why fine layers need EUV and coarse layers don't [spine gap 9 / story-edit finding 2]

- ✅ ASML: EUV machines are used for the most critical layers with the smallest features; DUV machines for less critical layers with larger features. https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made
- ✅ Combine with 8: the finest patterns are at the bottom (transistors and the first wiring layers); higher wiring layers are wider. The 193 nm DUV machines can print features down to about 38 nm (ASML light-and-lasers page above).
- Brush version for the script: "The tiniest layers, the switches and the first wires, need the finest brush. Higher up, the wires get wider, and an older, blunter brush is good enough, and cheaper."

## 10. EUV mask and step-and-scan [spine gap 9]

- ✅ EUV masks reflect light instead of letting it through: a mirror of about 40–50 alternating layers of molybdenum and silicon, with the pattern written on top in a light-absorbing layer (tantalum-based). Light bounces off the bare mirror parts and is swallowed where the absorber is. https://en.wikipedia.org/wiki/Extreme_ultraviolet_lithography , https://en.wikipedia.org/wiki/Photomask
- ✅ Each mirror in the light path swallows about 30–40% of the light; across the whole system the mirrors absorb about 96% of it (figure for earlier EUV systems). (Wikipedia EUVL above; ⚠️ older figure.) Possible awe line: only a few percent of the tin's light reaches the wafer.
- ✅ The wafer is exposed one field at a time: the largest field is 26 mm × 33 mm (ASML official; also Wikipedia EUVL), and the scanner steps across the wafer to the next field. https://www.asml.com/products/euv-lithography-systems/twinscan-nxe-3600d
- ✅ The pattern on the mask is four times bigger and is shrunk by the optics (02-research.md; also https://en.wikipedia.org/wiki/Photomask). Mask plates are 6 × 6 inches. https://semiengineering.com/are-larger-reticle-sizes-on-the-horizon
- ⚠️ "Scan" mechanics (mask and wafer slide past a thin slit of light in step) is described indirectly (arc-shaped slit in Wikipedia; mask stage accelerating at up to 22 g in MIT Technology Review 2026). Draw it as "flash a field, step, repeat"; avoid detailed scanning claims.
- Awe candidate: the High-NA mask table accelerates at up to 22 g. https://www.technologyreview.com/2026/06/23/1138837/asml-400-million-dollar-machine-powering-future-of-chipmaking/

## 11. Particles [spine gap 8]

- ⚠️ "One particle can ruin a die": sources support it in general terms. ASML: particles that land on the mask get printed onto the wafer and make the chip fail. SemiEngineering: a "killer defect" is one likely to cause failure (for example a broken or short-circuited wire); a particle in an unused area may do no harm. https://www.asml.com/en/news/stories/2022/the-euv-pellicle-indistinguishable-from-magic , https://semiengineering.com/when-cleaning-chips-isnt-clean-enough/
- ✅ Important nuance: big AI chips are designed to survive some defects. The H100 has 144 compute units built in but only 132 switched on, so a defect can just knock out a spare unit. https://cerebras.ai/blog/100x-defect-tolerance-how-cerebras-solved-the-yield-problem ; siliconanalysts: larger dies are more likely to contain a killer defect. https://siliconanalysts.com/guide/chips-per-wafer
- Safe script line for 4.5: "A single speck in the wrong place can break a wire or short two together, and ruin a die."
- Like-for-like particle counts:
  - ✅ City air: about 35 million particles of 0.5 µm or larger per m³ (ISO 9 level). https://en.wikipedia.org/wiki/Cleanroom
  - ✅ ISO 1 (strictest class): at most 10 particles of 0.1 µm or larger per m³; the standard table lists no allowance at all for 0.5 µm particles in ISO 1. https://en.wikipedia.org/wiki/Cleanroom , https://tsi.com/electronics-manufacturing/learn/meeting-iso-14644-standards-in-cleanrooms-f01c7390dc768ff51d581c30b8740b64
  - Safe like-for-like wording: "A cubic metre of city air holds about 35 million specks big enough to count at 0.5 µm. In the cleanest cleanrooms there are effectively none that size, and at most ten even a fifth that size."
  - ✅ Which classes fabs use: ISO 1 for EUV and the most advanced wafer areas, ISO 3 typical for the main fab, ISO 5 for support areas (TSI above). ⚠️ ASML says most chipmakers use ISO 1 cleanrooms, "about 10,000 times cleaner than outside air" (https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made); that ratio doesn't match the size-by-size numbers, so don't use it.

## 12. TSMC's 3 nm yield vs Samsung's; does yield explain market share? [spine gap 13 / story-edit finding 8]

- ⚠️ **Fix in 02-research.md:** the TechSpot link cited for Samsung's "10–20%" (104717) is about Samsung's gate-all-around / 2 nm-class yields in **September 2024**, not 3 nm in 2022. The 3 nm figure is supported by PhoneArena (via Business Post / Wccftech): https://www.phonearena.com/news/samsung-foundry-3nm-yield-is-horrendous_id139695
- ⚠️ At the same time (Dec 2022), analysts quoted via Tom's Hardware / Business Next estimated **TSMC's early 3 nm yield at 60–70%, possibly up to 75–80%**, while Samsung's early 3 nm (3GAE) was put at 10–20%. https://www.phonearena.com/news/tsmc-high-3nm-yields_id144542 (31 Dec 2022)
- ⚠️ Sources disagree over time: a July 2023 report (Wccftech, analyst Brett Simpson) put TSMC's 3 nm yield at 55%; in 2023 Samsung itself claimed 60–70% for its 3 nm. https://technode.com/2023/07/17/tsmcs-3nm-yield-rate-reportedly-just-55-with-apple-only-paying-for-qualified-circuits/ ; Nov 2024 reports put Samsung's second-gen 3 nm at ~20%. https://www.phonearena.com/news/samsung-foundry-losing-clients-thanks-to-putrid-yield_id164685
- Recommendation: **show Samsung's wafer only (as the spine already plans).** If a comparison is wanted: "Early reports put TSMC's well above Samsung's." Never light a specific TSMC percentage.
- ⚠️ Causation: only weak sources link yield to lost customers (PhoneArena, Nov 2024, based on a Korean blog post: some Korean chip designers moved orders to TSMC because of low yields). No strong source says market share is *caused* by yield. Keep the story editor's wording: Samsung's yield shows the machine alone isn't enough; market share = "who customers trust today".
- ✅ **Current market share (update):** in Q3 2026 TSMC had 74% of the foundry market and Samsung 5.4% (TrendForce, 10 Dec 2026). https://www.trendforce.com/presscenter/news/20261210-13349.html . The 62% / 11.5% (2024) figures in 02-research.md were not rechecked; consider using the newer pair with its date.

## 13. Release years; what High-NA adds [spine gap 11]

- ✅ H100: announced March 2022 (NVIDIA GTC). https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- ✅ Blackwell: announced March 2024, systems available later in 2024. Two dies of about 800 mm² each, 208 billion transistors, TSMC N4P. https://spectrum.ieee.org/nvidia-blackwell
- ✅ Rubin: announced January 2026 (CES); systems shipping from the second half of 2026; entering general availability by July 2026. https://siliconangle.com/2026/01/05/nvidia-debuts-rubin-chip-336b-transistors-50-petaflops-ai-performance/ , https://wccftech.com/nvidia-rubin-gpu-architecture/
- So the 6.3 bars: 80 billion (2022), 208 billion (2024), 336 billion (2026).
- ✅ High-NA in one line: a wider "lens opening" (numerical aperture 0.55 instead of 0.33) lets it print features about 1.7 times smaller (8 nm resolution vs 13 nm), packing about 2.9 times more transistors in the same area. https://www.asml.com/en/products/euv-lithography-systems/twinscan-exe-5200b , MIT Technology Review (Jun 2026, above)
- ⚠️ Price: 02-research.md has ~$380M (2024); MIT Technology Review (Jun 2026) says about $400M. Use "about 400 million dollars (2026)" or "hundreds of millions".

## 14. How big is Rubin? [spine gap 14]

- ✅ Rubin = two "reticle-limited" dies, i.e. each close to the largest area one exposure can print. https://www.guru3d.com/story/nvidia-details-rubin-gpu-architecture-with-hbm4-nvlink-6-and-336-billion-transistors/ , https://wccftech.com/nvidia-rubin-gpu-architecture/ (Jul 2026)
- ✅ That largest printable area is 26 mm × 33 mm (858 mm²). https://www.asml.com/products/euv-lithography-systems/twinscan-nxe-3600d
- Arithmetic: **one Rubin die is at most about 2.6 cm × 3.3 cm**. Blackwell's dies are about 800 mm² each (IEEE Spectrum above), so the same ballpark.
- ⚠️ Package: no published Rubin package size found. Blackwell-class packages sit on substrates up to about 80 × 80 mm (Apr 2024 report); a pre-launch rumour (Ming-Chi Kuo, May 2024) put Rubin's silicon base at about 4× the reticle (~3,400 mm², roughly 6 × 6 cm). https://tech.yahoo.com/general/articles/tsmc-build-massive-chips-twice-125520646.html , https://www.tomshardware.com/pc-components/gpus/nvidias-unannounced-r100-ai-gpus-reportedly-coming-in-late-2025-vera-rubin-multi-chip-designs-using-3nm-and-cowos-l
- Safe 1.3 line: "fits in the palm of your hand" (roughly 8–10 cm across). Avoid giving a precise package size.
- ✅ Each Rubin has eight HBM4 stacks, 12 high, 36 GB each = 288 GB. https://wccftech.com/nvidia-rubin-gpu-architecture/

## 15. URL housekeeping

| Old (02-research.md) | Status | Use instead |
|---|---|---|
| https://Www.Wikipedia.org/wiki/EUVL | malformed | ✅ https://en.wikipedia.org/wiki/Extreme_ultraviolet_lithography (also confirms ASML is the only EUV maker "as of 2025") |
| https://EN.wikipedia.com/wiki/Cleanroom | malformed (.com) | ✅ https://en.wikipedia.org/wiki/Cleanroom |
| https://www.svconline.com/?p=154676 | works, but is a trade-site article (SVC, 6 Dec 2024) that embeds the video | ✅ Branch Education video: https://youtu.be/dX9CGRZwD-w (ID taken from the SVC page's link and embed; the video is about 30 min). ⚠️ we could not open YouTube itself from here; click once to confirm. |
| https://icis.com/compliance/?p=481 | works; it is an ICIS methodology page for solar-grade polysilicon that states electronic grade is 9N–11N | ✅ keep, or use https://en.wikipedia.org/wiki/Wafer_(electronics) (9N or higher) |
| https://www.aol.com/why-key-chip-technology-crucial-220003516.html | could not be fetched | ✅ https://www.techspot.com/news/102941-more-than-quarter-advanced-chip-production-occur-us.html (May 2024: Taiwan made 69% of advanced logic chips, "newer than 10 nm", in 2022, per SIA) |
| https://www.anandtech.com/show/21310 (H100 80 billion) | AnandTech now redirects to its forums | ✅ https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/ (80 billion, official) |
| https://hothardware.com/news/why-tsmc-cant-keep-up (packaging) | not rechecked | ✅ TSMC Q2 2023 transcript + Tom's Hardware (see 2) |
| TechSpot 104717 (Samsung 10–20%) | wrong node/date (2 nm-class, 2024) | ⚠️ PhoneArena id139695 / id144542 (see 12) |

## 16. Is the EUV tin source still as described? (Dec 2026)

- ✅ Yes for machines in use today: tin droplets about 25 µm across, fired at 70 m/s, flattened by a weak laser pulse then vaporised by a strong one, 50,000 times per second. https://www.asml.com/en/technology/lithography-principles/light-and-lasers , https://www.asml.com/discover/hot-machines
- ✅ 70 m/s = 252 km/h → "about 250 km/h" is correct (arithmetic). Per the story editor, pick km/h and use it everywhere.
- ✅ Coming, not shipping: ASML's next source doubles to 100,000 droplets per second, hits each droplet three times, 1,000 W; demonstrated in 2025–26, expected in machines around 2030. Shipping machines are still about 50,000 droplets/s, each hit twice. https://www.tomshardware.com/tech-industry/semiconductors/asml-makes-breakthrough-in-euv-chipmaking-tech-plans-to-increase-speed-by-50-percent-by-2030-new-1-000-watt-light-source-fires-three-lasers-at-100-000-tin-droplets-every-second , https://heise.de/-11187649
- ⚠️ Disagreement: MIT Technology Review (Jun 2026) says High-NA machines hit each droplet three times; Tom's Hardware (Feb 2026) says the three-pulse method is not in any shipping machine yet. Stick with "twice" for today's machines.
- ⚠️ Plasma temperature: ASML says about 500,000 K (hotter than the Sun's surface); The Economist (Mar 2025) says nearly 220,000 °C. Both are far hotter than the Sun's surface (~5,500 °C, not rechecked here). Safest: "many times hotter than the surface of the Sun" without a number, or "around half a million degrees (ASML)".

## Extra needs from the story edit

- **Why NVIDIA matters (finding 3, for 1.3):** ✅ In October 2025 NVIDIA became the first company ever valued at more than $5 trillion; it holds an estimated ~90% of the market for high-performance AI chips (TechSpot estimate ⚠️). https://www.techspot.com/news/108558-nvidia-trillions-record.html (29 Oct 2025). Safe line: "NVIDIA, the company whose chips run most of the world's AI." Don't say "most valuable company today" without rechecking on the day.
- **Where the disc comes from (finding 9):** see 7 (sand/quartz → purified → one big crystal pulled from melt → sliced and polished).
- **Tin speed units (finding 12):** see 16.
- **Die count (finding 10):** see 14 (two dies; the 336 billion are on the two processor dies).

## Awe candidates found
1. About 1,700 of the chip's switches fit side by side across one human hair; two fit across one coronavirus.
2. One stray atom per 100 million is already enough to change how silicon conducts, which is why chip silicon is purified to one in a billion.
3. The EUV mask is a mirror, not a stencil: dozens of layers, each a few atoms thick, and the mirrors on the way swallow nearly all the light.
4. In 2023 TSMC's chairman said there was no shortage of AI chips, only of the step that glues them to their memory; demand for it had tripled in a year.
5. Even the switch shape is changing: from 2 nm, the gate wraps all the way around the channel because smaller switches leak.
6. AI chips are built with spare parts: H100 has 144 compute units, 132 switched on, so a speck of dust doesn't always kill the chip.
