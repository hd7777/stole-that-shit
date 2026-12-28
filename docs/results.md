# Results on real websites

18 of 20 passed on 2026-12-28 (darwin, 6 sites at a time). Run it yourself with `npm run bench`.

For each homepage, the script numbers the sections, then measures the middle one. A pass means: at least two sections found, at least one element measured on desktop, and a picture that is not blank. A pass does not mean a person checked the measurements.

| Site | Result | Sections found | Elements measured | Widths | Hover effects | Time |
|---|---|---|---|---|---|---|
| linear.app | pass | 12 | 20 | 1 of 3 | 3 | 20s |
| stripe.com | pass | 25 | 166 | 3 of 3 | 11 | 75s |
| vercel.com | pass | 10 | 1 | 2 of 3 | 0 | 17s |
| apple.com | pass | 12 | 15 | 3 of 3 | 2 | 18s |
| airbnb.com | pass | 3 | 93 | 1 of 3 | 10 | 36s |
| github.com | pass | 12 | 107 | 3 of 3 | 5 | 59s |
| notion.com | pass | 7 | 196 | 3 of 3 | 12 | 39s |
| figma.com | pass | 11 | 73 | 3 of 3 | 7 | 49s |
| framer.com | pass | 16 | 34 | 1 of 3 | 0 | 27s |
| shopify.com | pass | 16 | 42 | 3 of 3 | 0 | 40s |
| nytimes.com | **fail**: https://nytimes.com answered 403. The site may block automated browsers. | | | | | 2s |
| wikipedia.org | pass | 2 | 116 | 3 of 3 | 8 | 25s |
| tailwindcss.com | pass | 22 | 30 | 3 of 3 | 0 | 16s |
| spotify.com | pass | 7 | 400 | 3 of 3 | 10 | 33s |
| nike.com | pass | 26 | 24 | 2 of 3 | 2 | 28s |
| gov.uk | pass | 9 | 88 | 3 of 3 | 12 | 25s |
| arc.net | pass | 15 | 99 | 3 of 3 | 0 | 11s |
| superhuman.com | pass | 16 | 14 | 3 of 3 | 1 | 25s |
| awwwards.com | pass | 20 | 87 | 3 of 3 | 0 | 36s |
| amazon.com | **fail**: map found only 1 section | | | | | 2s |

The two failures: nytimes.com refuses automated browsers, and amazon.com showed a "Continue shopping" check instead of its homepage. The script does not click past such checks. In earlier runs Amazon passed once, and failed once because its page changed between the two steps.
