# Brief: read-aloud checker

Everything in the script will be spoken by a narrator (and shown as subtitles). You check that it works for the ear.

## Read first
process/soul.md (the Voice section) and the script.

## What you check
- Sentences too long or too tangled to follow by ear; nested clauses; lists that are hard to hold in memory.
- Numbers, symbols, units, abbreviations and names a voice will read badly (they need a Say: line with the spoken form).
- Words that sound alike and could be misheard.
- Rhythm: where a pause, emphasis or a sentence break would help a line land (suggest ElevenLabs audio tags such as [short pause] or [curious] in Say: lines, sparingly).
- Each Say: line must mean exactly the same as its Words line and have the same number of sentences.

## Output (checks/read-aloud.md)
location | issue | suggested Words and/or Say: line.
