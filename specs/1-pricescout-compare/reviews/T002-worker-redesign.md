# T002 redesign pass (420b947) - what the worker reported, for the round 3 brief and the PR

Queue: 100 unit tests pass, TSC_OK, LINT_OK, exit 0 (gate label "T002 redesign").
Real samples: 303 readings, 0 values lost or changed (all four specs: tablets 16/40 listings, laptops 33/35, phones 19/39).

Rule: (1) "2x512GB" and "SSD x2" are written out as sums; a label reaches only the size directly beside it; parts that add up to the total beside them are dropped. (2) A size without its own label counts only when the words before and after it are on an allow-list; two sizes explain each other only when everything between them is known and the small one is 24 GB or less (64 GB or less for a computer). (3) A repeated size is a conflict unless the whole pair repeats.
lib/specs.ts: 565 → 641 lines. A short option-word list stays, only for sizes with their own label ("up to 32GB RAM").

Round 2 findings: 1-8 and 10 fixed; 2 gives nothing, not 64 GB; 9 fixed for listed part words (still a word list); 11 partly.
Changed expectations (2): "Galaxy A15 128GB microSD 1TB хүртэл" storage → nothing; "Lenovo laptop 8GB (up to 32GB) 512GB SSD" RAM 8 GB → none.

Can still be wrong (the worker's own list): "RAM 8GB (16GB болгосон)" and "RAM 8GB→16GB" give 8 GB; option wording not in the short list, on a labelled size; "16GB (8GB+8GB)" that counts virtual RAM, in a computer title or a shop field; part names not in the list.
Cost: an unknown word or colour beside the sizes ("Obsidian", "Lemon Green", "+ Pen", "глобал") gives no value, and with two sizes the storage conflict also blocks the shop's own storage field.
Speed: worst of 2,652 hostile patterns 4.9 ms on this Mac.
Not verified: CPU time on a real Cloudflare Worker · live shops (no request sent) · the Compare page with these values.

## After the worker: slow pattern fixed by the brain (ec3884a)
An automated security check found that KNOWN_BEFORE could take up to 0.8 s on one short title ("----1" repeated, then "% 8GB"). The worker's "4.9 ms worst" missed it. Now a loop (knownBefore). Old against new: 40,000 random titles and 303 real readings, 0 different. Slowest of 12,000 hostile units 3.4 ms on this Mac. Ask the reviewer to check knownBefore and the speed again.
