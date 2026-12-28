# Results on real websites

18 of 20 passed on 2026-12-28 (darwin, 6 sites at a time). Run it yourself with `npm run bench`.

For each homepage, the script numbers the sections, then measures the middle one. A pass means: at least two sections found, at least one element measured on desktop, and a picture that is not blank. A pass does not mean a person checked the measurements.

| Site | Result | Sections found | Elements measured | Widths | Hover effects | Time |
|---|---|---|---|---|---|---|
| linear.app | pass | 12 | 20 | 1 of 3 | 3 | 21s |
| stripe.com | pass | 25 | 166 | 3 of 3 | 11 | 92s |
| vercel.com | pass | 10 | 1 | 2 of 3 | 0 | 20s |
| apple.com | pass | 12 | 15 | 3 of 3 | 2 | 20s |
| airbnb.com | pass | 3 | 93 | 2 of 3 | 10 | 39s |
| github.com | pass | 12 | 107 | 3 of 3 | 5 | 76s |
| notion.com | pass | 7 | 196 | 3 of 3 | 5 | 47s |
| figma.com | pass | 11 | 73 | 3 of 3 | 7 | 56s |
| framer.com | pass | 16 | 34 | 1 of 3 | 0 | 36s |
| shopify.com | pass | 16 | 42 | 3 of 3 | 0 | 54s |
| nytimes.com | **fail**: https://nytimes.com answered 403. The site may block automated browsers. | | | | | 2s |
| wikipedia.org | pass | 2 | 116 | 3 of 3 | 8 | 23s |
| tailwindcss.com | pass | 22 | 30 | 3 of 3 | 0 | 16s |
| spotify.com | pass | 7 | 400 | 3 of 3 | 10 | 39s |
| nike.com | pass | 26 | 24 | 2 of 3 | 2 | 37s |
| gov.uk | pass | 9 | 88 | 3 of 3 | 12 | 33s |
| arc.net | pass | 15 | 99 | 3 of 3 | 0 | 14s |
| superhuman.com | pass | 16 | 14 | 3 of 3 | 1 | 27s |
| awwwards.com | pass | 20 | 87 | 3 of 3 | 0 | 40s |
| amazon.com | **fail**: Nothing matches #gwm-Deck-btf > div:nth-of-type(5) > div > div:nth-of-type(2) > div > div:nth-of-type(4) > div > ol at 1440px wide | | | | | 19s |

The two failures: nytimes.com refuses automated browsers, and amazon.com rearranged its homepage between numbering the sections and measuring one. Amazon passed in an earlier run.
