# Fact-check: topics/chip/03-script-v3.md (normal mode)

Checked 2026-12-13 against 02-research.md and 02b-research-gaps.md (02b wins), plus web sources for claims the fact sheets don't cover. Only wrong, unsupported or misleading items are flagged.

## Findings

| Location | Claim | Verdict | Evidence | Suggested fix |
|---|---|---|---|---|
| 4.12 Words + Screen (with 4.10) | "Its newest machine costs about $400 million." Screen: price tag swings onto *the machine* from 4.10 | Wording risk | $400M is the High-NA machine (CNBC, May 2025: "more than $400 million"; MIT TR, Jun 2026). The 4.10 machine (small bus, 100,000 parts, 17 yrs/$9B, 747s) is the standard EUV machine, which MIT TR 2021 put at up to $180M and CNBC 2025 at "starting at $220 million". High-NA is "bigger than a double-decker bus" (CNBC). Line plus screen put a $400M tag on the wrong machine. | Words: "One costs hundreds of millions of dollars." Or keep Words and change Screen: the tag lands on a newer, larger machine. |
| 4.10 Words/Say | "Shipping one takes four jumbo jets." | Wording risk (time-sensitive) | Single 2021 source (MIT TR: "It takes four 747s to ship one"). DHL (2018) said three Boeing cargo aircraft; CNBC (2025) says the newest High-NA takes seven partially loaded 747s. No current figure for today's standard machine. "Four" in present tense is not confirmed as still true. | "Shipping one takes several jumbo jets." |
| 6.3 Words + Screen | "Chip and memory sit side by side on a thin slice of silicon packed with wires." Screen: "a thin silicon plate" | Wording risk | True of H100 (CoWoS-S, full silicon interposer). Blackwell uses CoWoS-L: "local silicon interconnect (LSI) bridges and an organic interposer" (Tom's Hardware); TSMC describes CoWoS-L as "a molding-based interposer" with RDL layers and embedded LSI chips. Rubin was reported on CoWoS-L (Tom's Hardware, 2024). So the chip we follow likely sits on a mostly non-silicon base with small silicon bridges. | Words: "...side by side on a thin base packed with wires." Screen: "a thin wiring layer" for "a thin silicon plate". |
| 4.5 Words/Say | "It doesn't exist naturally on Earth." | Unsupported (minor) | Not in the fact sheets. ASML only says "EUV light occurs naturally in outer space" (light-and-lasers; hot-machines). Sunlight's EUV is absorbed high in Earth's atmosphere, so "on Earth" is loosely true at ground level but no source states it. | "Naturally, it's found only in space." |

## Requested checks that passed (no change needed)

| Location | Claim | Verdict | Evidence |
|---|---|---|---|
| 2.2 | Each word: "multiplies those numbers by billions of others and adds up the results" | OK | Standard estimate: a forward pass costs about 2 operations (one multiply, one add) per model parameter per token (Kaplan et al. scaling laws; widely cited), and current models have billions or more parameters. "Word" for token is a true simplification. |
| 2.5 | "Wired in the right pattern, switches can add, and adding is how you multiply." | OK | 02b §5 (Cornell CS3410; Berkeley BJC; binary multiplier = shifted copies added). |
| 4.1–4.2 | Mask per layer; light "bounces off the mask"; "shrunk four times smaller"; lit film "washes away" | OK | 02b §8, §10: at least one mask per layer; EUV masks are reflective (Mo/Si mirror plus absorber); mask pattern is 4x and shrunk by the optics; after exposure the changed resist is washed away in development (positive resist, ASML). (High-NA shrinks 4x one way and 8x the other; not needed at this level.) |
| 4.8 | Vacuum, mirror to mirror, off the mask, onto the wafer | OK | 02-research Ch4 (ZEISS); 02b §10. |
| 4.6–4.7 | 250 km/h, pancake then vaporise, hotter than the Sun's surface, 50,000/s | OK | ASML hot-machines: 70 m/s (= 252 km/h), "about 500,000 K", "hotter than the surface of the sun", 50,000 times per second. Still current for shipping machines (02b §16). |
| 4.9 | Most precise mirrors; Germany-size, biggest bump 0.1 mm | OK | ZEISS (Deutscher Zukunftspreis page): Germany scale, highest bump 0.1 mm; "most precise" is ZEISS's own claim. |
| 4.10 | Size of a bus, about 100,000 parts, 17 years, $9B | OK | MIT TR 2021: "size of a small bus", "100,000 parts", "$9 billion of R&D and 17 years". |
| 5.8 | "one in five of its newest chips ... or fewer" (Samsung) | OK | 02b §12: Samsung early 3 nm reported at 10–20% (PhoneArena via Business Post, Dec 2022); second-gen 3 nm ~20% (Nov 2024). "Reports said" and "at times" keep it fair. |
| 5.8 Screen | TSMC's wafer "mostly green", no numbers | OK | 02b §12 allows "early reports put TSMC's well above Samsung's" (60–70% early estimates, 55% in Jul 2023). |
| 6.2 | "Three companies make nearly all of this kind of memory." | OK | SK hynix, Samsung, Micron (02-research Ch6). CXMT reportedly began HBM3E mass production only in Nov 2026, at about 40% yield (TechPowerUp, 7 Dec 2026); not enough to break "nearly all". Recheck at final fact-check. |
| 6.3 | 2023: TSMC's chairman said the shortage wasn't the chips but packaging | OK | Mark Liu, chairman, Sep 2023: "It is not the shortage of AI chips, it is the shortage of our CoWoS capacity" (Tom's Hardware, 7 Sep 2023; 02b §2). |
| 3.4 hover | Hafnium "also used to control nuclear reactors" | OK | Hafnium is a neutron absorber used in reactor control rods (02-research Ch3; multiple US patents, e.g. US4882123 "Hafnium control rod for nuclear reactors"). |
| 3.4 hover | About 100 km of copper wire in a fingernail-sized area | OK | Applied Materials: "more than 60 miles of wiring in a chip the size of a fingernail" (60 mi ≈ 97 km). |
| 7.5 | Chip War link | OK | simonandschuster.com/books/9781982172008 is *Chip War* by Chris Miller. Branch Education YouTube ID still unconfirmed by us (02b §15): click once. |

All other Words, Say, Labels and hover lines match the fact sheets (1.4–1.6 numbers, 3.2 purity arithmetic, 3.5 hair arithmetic, 4.4 wavelengths, 4.11 ASML/ZEISS/TRUMPF, 5.3 layer order and EUV-for-finest-layers, 5.5 three months, 5.6 cleanroom counts, 5.7 Samsung first at 3 nm, 5.9 TSMC label).

## Summary
- Wrong: 0
- Wording risk: 3 (4.12 price on the wrong machine; 4.10 "four jumbo jets" in present tense; 6.3 "slice of silicon")
- Unsupported: 1 (4.5 "doesn't exist naturally on Earth", minor)
- Every fix is the same length as the original or shorter.

Sources opened for this check: MIT Technology Review (27 Oct 2021); CNBC via NBC Washington (22 May 2025); DHL Delivered (Apr 2018); Tom's Hardware (7 Sep 2023; CoWoS-L for Blackwell); TSMC 3DFabric CoWoS page; ASML light-and-lasers and hot-machines; ZEISS Deutscher Zukunftspreis page; Applied Materials blog; TechPowerUp (7 Dec 2026, CXMT); Simon & Schuster.
