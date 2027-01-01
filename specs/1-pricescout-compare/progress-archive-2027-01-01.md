# Archive of progress.md, 2027-01-01 (not read at start)

## Open findings of merged tasks: reading specs and models from titles, still not fixed
- T002 not fixed (MEDIUM): "256GB + 20GB дата" → RAM 20 GB; "Tablet PC 16GB (4GB+12GB) 128GB" → RAM 16 GB; "8GB RAM, дээд тал нь 64GB" → storage 64 GB · lib/specs.ts:117-225
- T002 not fixed (MEDIUM): "T1000 4GB 512GB" → RAM 4 GB; "64GB RDIMM" → storage 64 GB; "8GB 2шт" → RAM 8 GB · lib/specs.ts:109-129
- T002 not fixed (LOW): other readable values left out; hostile field 12.6 ms on a Mac · lib/specs.ts:26
- T010 not fixed (MEDIUM): "M4 Pro 14, 20 core GPU" → 14-inch; "Pro 16 • 512 M1 Pro" reads RAM as size; "Air M2 13-15,000,000₮" → 13-inch · lib/spec-lists/macbook.ts:120
- T010 not fixed (MEDIUM): "Pro 14 M4 24GB 512GB" → plain M4, can be M4 Pro; "Air 13 M1 A2179" matches; "Pro M4 Pro 16 24GB" gives null · lib/spec-lists/macbook.ts:123-178
- T010 not fixed (LOW): other clear titles give null; "4K" read as a price · lib/spec-lists/macbook.ts:180
- T009 not fixed (MEDIUM): "iPhone 12/13 сая", "iPhone 12-13,000,000₮" → iPhone 12 · lib/spec-lists/iphone.ts:67
- T009 not fixed (MEDIUM): "iPhone SE 3/64GB" → 2022 model, can be the 2020 one · lib/spec-lists/iphone.ts:72
- T009 not fixed (MEDIUM): "iPhone 15 Pro Max 128 900" matches, a price hides a size that does not fit · lib/spec-lists/phone-title.ts:33
- T009 not fixed (MEDIUM): "iPhone 13 25,000₮" gives the phone; T004 checks accessories by url first · lib/spec-lists/phone-title.ts:33
- T009 not fixed (MEDIUM): "зарна" gives null · lib/spec-lists/phone-title.ts:20
- T009 not fixed (LOW): other clear titles give null; "iPhone 16 E/SIM" → 16e; "iPhone 17 Duo" → Duo · lib/spec-lists/iphone.ts:70
- T003 not fixed (MEDIUM): a spaced price takes the number before it, "iPad 2021 128 950 000₮" → iPad 9 · lib/spec-lists/ipad.ts:189
- T003 not fixed (MEDIUM): "iPad Air 5~6 сая", "iPad 64GB 650k, Air 5 64GB 950k", "iPad mini 5-600,000₮" match · lib/spec-lists/ipad.ts:191
- T003 not fixed (MEDIUM, unconfirmed): "iPad 11 inch 2025 256GB" → basic iPad; Air M3 and Pro M5 are also 2025 · lib/spec-lists/ipad.ts:303
- T003 not fixed (LOW): clear titles give null, "iPad 9 64 - 650k", "iPad 9 64GB 650 000₮" · lib/spec-lists/ipad.ts
