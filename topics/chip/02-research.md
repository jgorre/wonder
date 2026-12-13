# Step 2: Research (ai-chip)

Last checked: 2026-12-12. Confidence: ✅ solid (official or several agreeing sources) · ⚠️ verify again before script (single or weak source, or sources disagree).

## Ch 1: Where does the answer come from?
- ✅ NVIDIA's Blackwell GPU: 208 billion transistors, two dies working as one chip, made by TSMC. https://nvidia.com/blackwell , https://spectrum.ieee.org/nvidia-blackwell
- ✅ RESOLVED 2026-12-12: NVIDIA's Rubin GPU has 336 billion transistors on two dies, made on TSMC 3nm. Announced by NVIDIA at CES (Jan 2026) and detailed in July 2026; many outlets report the same figure from NVIDIA. Use it as the opening number. https://siliconangle.com/2026/01/05/nvidia-debuts-rubin-chip-336b-transistors-50-petaflops-ai-performance/ , https://www.techpowerup.com/350947/nvidia-shares-rubin-gpu-deep-dive-and-die-annotation
- ✅ Zoom-out number: one Vera Rubin NVL72 rack holds about 220 trillion transistors (NVIDIA figure, via SiliconANGLE above). Each Rubin GPU carries 288 GB of HBM4 memory (TechPowerUp above). https://www.digitalcitizen.life/nvidia-rubin-gpu-packs-336-billion-transistors-and-targets-10-times-higher-agentic-ai-efficiency/ , https://wccftech.com/nvidia-rubin-gpu-architecture/
- ✅ The previous generation (Hopper H100) had about 80 billion. Good for a "how fast it grows" beat. https://www.anandtech.com/show/21310

## Ch 2: The blueprint
- ✅ AI is mostly matrix multiplication, and each multiplication is independent of the others ("embarrassingly parallel"). That's why many simple cores beat a few smart ones. https://blogs.nvidia.com/blog/why-gpus-are-great-for-ai , https://blog.bytebytego.com/p/why-ai-needs-gpus-and-tpus-the-hardware
- ⚠️ Rough scale: a high-end CPU has tens of cores, an H100 GPU over 16,000 simpler ones. Weak source, re-verify. https://dev.to/snackiq_app/why-ai-actually-needs-your-gpu-34n1
- ✅ NVIDIA designs, TSMC manufactures (fabless model). Blackwell and Rubin are both TSMC processes. Sources above.

## Ch 3: The ingredients
- ✅ The most advanced chips combine more than 25 elements; early chips used about 8. https://www.appliedmaterials.com/us/en/blog/blog-posts/the-true-hero-of-energy-efficient-chip-performance.html
- ✅ Electronic-grade silicon is 9N to 11N pure (99.9999999% to 99.999999999%). Ordinary metallurgical silicon is about 98%. Claims of 12N exist but are disputed. https://icis.com/compliance/?p=481 , https://www.bernreuter.com/newsroom/polysilicon-news/article/a-silicon-purity-of-12n-only-exists-in-the-world-of-marketers/
- ✅ Copper wires connect the transistors, lined with thin barriers (e.g. tantalum nitride, cobalt) so the copper doesn't wander. https://spectrum.ieee.org/cobalt-could-untangle-chips-wiring-problems
- ✅ Hafnium (also used in nuclear reactor control rods) is used in transistors. Gold appears in small amounts as plating. https://www.engineering.com/story/what-raw-materials-are-used-to-make-hardware-in-computing-devices
- ✅ A leading-edge chip can hold more than 60 miles (~100 km) of wiring in a fingernail-sized area. (Applied Materials, above)

## Ch 4: The machine
- ✅ ASML is the only company that makes EUV lithography machines. https://Www.Wikipedia.org/wiki/EUVL
- ✅ Shorter wavelength = smaller features. Early machines used blue light (436 nm); EUV uses 13.5 nm. https://asml.com/technology/lithography-principles/light-and-lasers
- ✅ How the light is made: molten tin droplets fly at ~70 m/s, a laser flattens each one, a second stronger pulse vaporizes it into plasma at ~500,000 K (hotter than the Sun's surface), 50,000 times per second. https://www.asml.com/discover/hot-machines
- ✅ EUV light is absorbed by air and glass, so everything happens in a vacuum and uses mirrors instead of lenses. https://www.zeiss.com/semiconductor-manufacturing-technology/inspiring-technology/euv-lithography.html
- ✅ The mirrors (made by ZEISS): scaled up to the size of Germany, the biggest bump would be about 0.1 mm. Aimed at the Moon, one could hit a ping-pong ball there. (ZEISS pages above and https://www.zeiss.com/semiconductor-manufacturing-technology/c/2020-deutscher-zukunftspreis-euv-won-by-zeiss-smt.html)
- ✅ The machine is a coalition: ZEISS makes the optics, TRUMPF the laser, ASML integrates. https://www.trumpf.com/it_IT/rivista/behind-the-scenes-of-microchip-production/
- ✅ Size of a small bus, ~100,000 coordinated mechanisms, took ASML 17 years and $9B to develop; shipping one took four 747s (2021 figures). https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/
- ✅ Newest High-NA machine: ~150 tonnes, about $380M (€350M), 250 crates, six months and 250 engineers to install. https://www.tomshardware.com/tech-industry/manufacturing/asmls-high-na-chipmaking-tool-will-cost-dollar380-million-the-company-already-has-orders-for-10-to-20-machines-and-is-ramping-up-production , https://tomshardware.com/tech-industry/semiconductors/asml-lithograpy-roadmap-examined-from-duv-to-hyper-na

## Ch 5: The factory
- ✅ RESOLVED 2026-12-12 by wording: step counts depend on how a "step" is counted (500–1,000 vs ~1,900 for 3nm). The script says "hundreds of steps" and never gives an exact count. https://semiconductorx.com/semiconductor-manufacturing-steps.php , https://www.appliedmaterials.com/us/en/newsroom/blogs/the-true-hero-of-energy-efficient-chip-performance.html
- ✅ The core loop per layer: clean, deposit, print (lithography), etch, clean, measure. Script says "dozens of layers" only; the 80–120 figure is single-source.
- ✅ A wafer takes about 3–4 months to go through the fab. https://www.asml.com/technology/all-about-microchips/how-microchips-are-made , semiconductorx above
- ✅ Cleanrooms: the strictest class (ISO 1) allows at most 10 particles of 0.1 µm per cubic metre. City air has about 35 million particles of 0.5 µm or bigger per cubic metre. EUV areas need this class. https://EN.wikipedia.com/wiki/Cleanroom , https://tsi.com/electronics-manufacturing/learn/meeting-iso-14644-standards-in-cleanrooms-f01c7390dc768ff51d581c30b8740b64
- ✅ The key proof that machines aren't enough: Samsung reached 3nm production first (2022), months ahead of TSMC, yet struggled with yield (reports of 10–20% at times) and kept losing share. TSMC held ~62% of the foundry market in 2024, Samsung ~11.5%. https://www.techspot.com/news/104717-2nm-yields-10-20-samsung-delays-production-texas.html , https://www.phonearena.com/news/samsung-foundry-3nm-yield-is-horrendous_id139695
- ✅ RESOLVED 2026-12-12: the "90%" figure is widely repeated but no primary source was found, and Yole calls such figures only partly accurate. Dropped. Instead: the logic chips in AI data centers are essentially all made by TSMC (memory is the exception). https://semiengineering.com/tsmc-king-of-data-center-ai , https://www.yolegroup.com/strategy-insights/three-misconceptions-about-the-402b-semiconductor-foundry-industry/ . Primary-source context if ever needed: SIA/BCG found Taiwan made 69% of sub-10nm logic in 2022. https://www.aol.com/why-key-chip-technology-crucial-220003516.html

## Ch 6: Not just one chip
- ✅ AI chips are packaged with stacks of High Bandwidth Memory (HBM) placed right next to the processor on a silicon "bridge" (interposer). TSMC's version is called CoWoS. https://www.nextpcb.com/blog/cowos-packaging-h100-b200
- ✅ HBM is memory chips stacked on top of each other (8 or 12 high). Three companies make nearly all of it: SK hynix, Samsung, Micron. (Updated 2026-12-12 per fact-check: China's CXMT reportedly entered HBM3E mass production in Nov 2026, unconfirmed, about a generation behind.) https://www.tomshardware.com/tech-industry/semiconductors/hbm-roadmaps-for-micron-samsung-and-sk-hynix-to-hbm4-and-beyond , https://semiengineering.com/hbm-options-..
- ✅ Surprise: during the AI boom, TSMC said the bottleneck wasn't making the chips but packaging them. https://hothardware.com/news/why-tsmc-cant-keep-up
- ✅ Thousands of simple cores are useless if they wait for data, so memory speed is as important as compute ("the memory wall"). https://dev.to/ambarish_0221/why-gpus-beat-cpus-for-ai-training-and-why-you-cant-just-build-a-bigger-cpu-3dff , https://wing.vc/content/the-memory-triopoly

## Surprise per chapter (awe candidates)
1. Hundreds of billions of switches in something you could hold in your hand.
2. The company most associated with AI chips doesn't own a single chip factory.
3. Silicon purer than almost anything else humans make, and more than 25 elements.
4. Light made by vaporizing tin hotter than the Sun, bounced off the smoothest mirrors ever made.
5. Being first with the machines (Samsung) didn't win. The craft did.
6. The latest bottleneck wasn't the chip at all, it was gluing it to its memory.

## End-of-topic source candidates
- Book: *Chip War* by Chris Miller (2022). Readable history of the whole industry. Note: geopolitics-heavy, which suits "go deeper". https://en.wikipedia.org/wiki/Chip_War
- Video: Branch Education, "How are Microchips Made?" (~30 min animated tour of a fab). https://www.svconline.com/?p=154676
- Long read: MIT Technology Review, "Inside the machine that saved Moore's Law" (2021). https://www.technologyreview.com/2021/10/27/1037118/moores-law-computer-chips/
- Rabbit hole: ASML's own "How microchips are made" pages. https://www.asml.com/technology/all-about-microchips/how-microchips-are-made

## Added 2026-12-12 for script v1.3 (expert read)
- ✅ Lithography shrinks the pattern: the blueprint (mask) is about four times larger than the pattern on the chip; the optics shrink and focus it onto a photosensitive (light-sensitive) coating on the wafer. https://www.asml.com/ko-kr/technology , https://asml.com/en/technology/lithography-principles
- ✅ ASML is the only commercial maker of EUV machines, but not of all lithography machines: Nikon and Canon make other (DUV/older) kinds. https://www.positioniseverything.net/asml-alternatives-explained-where-nikon-and-canon-lithography-fit/ , https://www.tomshardware.com/tech-industry/nikon-plans-to-undercut-asml-on-price-to-win-back-chipmaking-lithography-customers
- ✅ Even on a 3nm chip, most patterning steps still run on older DUV machines; EUV is for the finest layers. Tom's Hardware (above).
- ✅ Terms named once in the script: transistor (the switch), wafer (the disc), die (one chip cut from the wafer), yield (share of working chips), packaging (joining chip and memory). Standard industry terms.
