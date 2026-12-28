<div align="center">

<img src="docs/banner.jpg" alt="Three Spider-Men pointing at each other" width="640">

# Stole That Shit

**See something you love on a website or app. Learn exactly how it works. Build your own version.**

</div>

A [Claude Code](https://claude.com/claude-code) skill. Give it a link and it numbers every section of the page, asks what caught your eye, measures that part down to the pixel, takes it apart, and helps you build your own.

![A record shop page with every section numbered, the exact size, spin and colors of its big record, and the same idea rebuilt as a pizza place.](docs/demo.png)

*Both pages are [made up for this example](demo).*

## Install

```bash
npx github:hd7777/stole-that-shit
```

It shows what it will add and asks before it does anything. Then open a **new** Claude Code session and type:

```text
/stole-that-shit https://linear.app
```

You need [Claude Code](https://claude.com/claude-code), git, and Node.js 22.23.4+, 24.22.1+ or 26.12.1+, on macOS or Linux. If your Node is older, `--dry-run` tells you whether that matters on your machine: only REA needs the newer one. A full install takes about 1 GB of disk, mostly a browser and npm packages.

| Command | What it does |
|---|---|
| `npx github:hd7777/stole-that-shit --dry-run` | shows the plan and changes nothing |
| `npx github:hd7777/stole-that-shit --yes` | installs without asking, for scripts |
| `npx github:hd7777/stole-that-shit` | run again to update the skill or retry a part that failed |
| `npx github:hd7777/stole-that-shit uninstall` | removes what this installer added, and leaves what you already had |

## Try it

```text
/stole-that-shit https://stripe.com I love one of these sections and want my own version
```

```text
/stole-that-shit https://linear.app Study only. How do the screenshots fade into the dark?
```

```text
/stole-that-shit ~/Desktop/screenshot.png Make my pricing page feel like this
```

## How it works

```mermaid
flowchart TD
  look["<b>Look</b><br>numbers every section"] --> ask["<b>Ask</b><br>what do you love about it?"]
  ask --> see["<b>See</b><br>exact sizes, colors, motion"]
  see --> apart["<b>Take apart</b><br>how it works underneath"]
  apart --> aim["<b>Aim</b><br>a target 10x past a copy"]
  aim -->|study only| sheet["The Sheet:<br>everything learned, on one page"]
  aim -->|your yes| build["<b>Build</b><br>your brand, fresh code"]
  build --> prove["<b>Prove</b><br>side by side with the original"]
  prove -->|fix the biggest gap| build
```

It needs you twice: to say what you love, and to approve the target before anything is built.

| Step | Powered by | What you get |
|---|---|---|
| Look | [`eyes.mjs`](skill/scripts/eyes.mjs), in this repository | a picture of the page with every section numbered |
| Ask | [superpowers](https://github.com/obra/superpowers) | one question at a time, until it knows what you mean |
| See | `eyes.mjs` + [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | measurements at desktop, tablet and phone size, hover changes, entrance frames, and why the design works |
| Take apart | [REA](https://github.com/morluto/rea) | the technique behind it, with each claim marked seen, inferred or unknown |
| Aim | [be-delusional](https://github.com/DannyMac180/skills/tree/main/be-delusional) | an ambitious target with a way to prove it |
| Build | [100x](https://github.com/DeadInternetStudios/100x-engineer-skill) | a fast version in about 15 minutes, or a full one with outside review that takes hours |
| Prove | `eyes.mjs` | original, copy and differences in one picture |

Those five skills were written to run alone, and they disagree: one keeps asking questions, another refuses to ask any. [`SKILL.md`](skill/SKILL.md) decides who wins at each step.

## Does it work?

- **On real websites:** 18 of 20 homepages could be numbered and measured. [Every result, including the failures](docs/results.md).
- **On a clean machine:** [an automatic check](.github/workflows/check.yml) installs everything on fresh Linux and macOS machines, gets a first result, runs the [tests](test), and uninstalls again, on every change.

### The measuring script on its own

It works without Claude:

```bash
node skill/scripts/eyes.mjs map  https://example.com --out out
node skill/scripts/eyes.mjs look https://example.com --select "h1" --out out
node skill/scripts/eyes.mjs diff original.png copy.png --out difference.png
```

## Limits

- Some sites block automated browsers. The skill then switches to a browser you control, a screenshot or a recording. It does not get around CAPTCHAs.
- From a screenshot alone, sizes and colors are estimates, and the skill marks them that way.
- It measures up to 400 elements and tries 12 hover effects at a time. It tells you when it left something out.
- The whole flow has been run from start to finish on a website with the fast build. The full build, native apps, videos and pages behind a login follow the same steps but have not been tested end to end.
- Windows is not tested.

## What it takes, and what it leaves

It takes the craft: layout, rhythm, motion, technique. It writes the code fresh and leaves logos, photos, words, paid fonts and source code with the people who made them. It is told not to build a page that could pass for the original company.

## Safety

- 100x and be-delusional are pinned to one version and checked against a SHA-256 before use. REA is pinned to one version. The two plugins come from their authors' own Claude Code marketplaces, at their latest version.
- The installer sends no data anywhere. It downloads from GitHub, npm and Playwright. Each skill it installs has its own privacy terms.
- [`install.mjs`](install.mjs) is one file with no dependencies. Read it first if you like.

## Credits

This project conducts the work of others and copies none of their code. All five are MIT licensed. If this helps you, star them too:
[obra/superpowers](https://github.com/obra/superpowers),
[nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill),
[morluto/rea](https://github.com/morluto/rea),
[DeadInternetStudios/100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill),
[DannyMac180/skills](https://github.com/DannyMac180/skills).

[MIT](LICENSE), except the Spider-Man meme at the top, which belongs to its owners.
