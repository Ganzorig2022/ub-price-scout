# T002 memory rebuild (8ff35f9) - what the worker reported. Claims, not checked facts.
- Memory part 229 → 147 lines, lib/specs.ts 655 → 584. Word lists stay for options, cards, graphics, multipliers, computers. ~10 lines outside that part: `explains`, the swapped-field check, `NEXT_LINE`.
- 104 unit tests, tsc, lint pass. Real data: 748 values kept, 0 lost, 0 changed; 5 changed source only (title/shop).
- Two additions beyond the spec: (a) sizes a title leaves open must match the shop's RAM and storage, apart from a size right after a card name, or both stay empty; (b) shop RAM equal to or above shop storage empties both.
- 126 review texts and 209 own texts: 0 wrong. Random runs (500,000 titles): only "M3 max 32GB" wrong.
- RAM only lost: "Redmi 13 8+ 256GB", "MacBook Pro 14 M3 16/1TB".
- Can still be wrong: "iPhone 15, Samsung T7 1TB" → 1 TB · "8GB RAM, 1TB зөөврийн диск" · "T600 4GB 512GB" → RAM 4 GB · "512GB SSD; нэмэлт 1TB HDD" · equal `ssd` and `hdd` fields read as one drive · borrowed memory in a computer title.
- Title chips now depend on whether memory was found: chip appears in 18 unusual titles, disappears in 1 ("HP Pavilion i5 GTX 1050 4GB DDR5 1TB"). Screen: 0 different.
- Speed on this Mac: memory texts under 5 ms; a 900,000-character description of only "Chipset" 12.1 ms (before 13.1).
- Not verified: CPU on a real Worker, live shops, the Compare page, `npm run build`, how often the "can still be wrong" texts occur.
