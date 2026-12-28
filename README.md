<div align="center">

<img src="docs/banner.jpg" alt="Three Spider-Men pointing at each other" width="640">

# Stole That Shit

**See something you love on the internet. Find out exactly how it works. Build your own.**

[![check](https://github.com/hd7777/stole-that-shit/actions/workflows/check.yml/badge.svg)](https://github.com/hd7777/stole-that-shit/actions/workflows/check.yml)

</div>

You know the feeling. You land on a page, one section stops you cold, and you think: *how did they do that?*

Point this [Claude Code](https://claude.com/claude-code) skill at it. It numbers every section, asks what got you, measures that part down to the pixel, and takes it apart until the trick is on the table. Then it helps you build your own: your brand, your words, fresh code.

**Five open-source skills. One command. You only say what you love.**

## Install

```bash
npx github:hd7777/stole-that-shit
```

You see the full plan before anything is touched, and nothing happens until you say yes. Then open a **new** Claude Code session and point at something:

```text
/stole-that-shit https://linear.app
```

You need [Claude Code](https://claude.com/claude-code), git, and Node.js 22.23.4+, 24.22.1+ or 26.12.1+, on macOS or Linux. On an older Node? Run `--dry-run` and it tells you whether that matters: only REA needs the newer one. A full install takes about 1 GB of disk, mostly a browser and npm packages.

| Command | What it does |
|---|---|
| `npx github:hd7777/stole-that-shit --dry-run` | shows the plan, touches nothing |
| `npx github:hd7777/stole-that-shit --yes` | installs without asking, for scripts |
| `npx github:hd7777/stole-that-shit` | run it again to update the skill or retry a part that failed |
| `npx github:hd7777/stole-that-shit uninstall` | removes everything it added and nothing you already had, except the shared Chromium download |

## Try it

You love something but can't say what:

```text
/stole-that-shit https://stripe.com I love one of these sections and want my own version
```

You only want the secret:

```text
/stole-that-shit https://linear.app Study only. How do the screenshots fade into the dark?
```

All you have is a screenshot:

```text
/stole-that-shit ~/Desktop/screenshot.png Make my pricing page feel like this
```

## How it works

Seven steps. It needs you for two things: to say what you love, and to approve the target before anything gets built.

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

| Step | Powered by | What you get |
|---|---|---|
| **Look** | [`eyes.mjs`](skill/scripts/eyes.mjs), built for this project | the whole page in one picture, every section numbered, so you can just say "number 4" |
| **Ask** | [superpowers](https://github.com/obra/superpowers) | one sharp question at a time, until it knows what you mean |
| **See** | `eyes.mjs` + [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | exact measurements on desktop, tablet and phone, every hover change and entrance frame it can catch, and why the design works |
| **Take apart** | [REA](https://github.com/morluto/rea) | the technique under the surface, with every claim marked seen, inferred or unknown |
| **Aim** | [be-delusional](https://github.com/DannyMac180/skills/tree/main/be-delusional) | a target far past a plain copy, and a way to prove you hit it |
| **Build** | [100x](https://github.com/DeadInternetStudios/100x-engineer-skill) | a fast version in about 15 minutes, or a full build with outside review that takes hours |
| **Prove** | `eyes.mjs` | the original, yours and every difference, in one picture |

### Why not just install the five yourself?

Because they fight. Each was written to run alone: one keeps asking questions, another refuses to ask any. [`SKILL.md`](skill/SKILL.md) is the conductor. It decides who leads at each step, so five strong opinions become one straight line from *"I love that"* to *"I made this"*.

## Does it work?

Don't take my word for it.

- **On real websites:** 18 of 20 well-known homepages numbered and measured. [Every result is published, failures included](docs/results.md).
- **On a clean machine:** every change to this repository triggers [an automatic check](.github/workflows/check.yml). Fresh Linux and macOS machines install everything, get a first result, run the [tests](test), and uninstall it all again.
- **With nobody helping:** a fresh Claude session was given only this README. It installed the skill, then finished a full study of a live website in under three minutes.

### Use the eyes on their own

The measuring script works without Claude:

```bash
node skill/scripts/eyes.mjs map  https://example.com --out out
node skill/scripts/eyes.mjs look https://example.com --select "h1" --out out
node skill/scripts/eyes.mjs diff original.png copy.png --out difference.png
```

## Take the craft, not the brand

Great artists steal. They don't photocopy.

This skill takes what anyone can learn from looking closely: layout, rhythm, motion, technique. It writes the code fresh, and leaves logos, photos, words, paid fonts and source code with the people who made them. It is told never to build a page that could pass for the original company.

## Honest limits

- **Some sites block automated browsers.** The skill then switches to a browser you control, a screenshot or a recording. It does not get around CAPTCHAs.
- **A screenshot only shows so much.** Sizes and colors taken from one are estimates, and are marked that way.
- **There is a ceiling.** It measures up to 400 elements and tries 12 hover effects at a time, and tells you when it left something out.
- **Not everything is proven yet.** The whole flow has been run from start to finish on a website with the fast build. The full build, native apps, videos and pages behind a login follow the same steps but have not been tested end to end.
- **Windows is not tested.**

## Safe to install

- **Nothing silent.** You see every part and where it comes from before you say yes.
- **Checked before use.** 100x and be-delusional are pinned to one version and verified against a SHA-256. REA is pinned to one version. The two plugins come from their authors' own Claude Code marketplaces, at their latest version.
- **No tracking.** The installer sends no data anywhere. It only downloads, from GitHub, npm and Playwright. Each skill it installs has its own privacy terms.
- **Readable.** [`install.mjs`](install.mjs) is one file with no dependencies. Read it first if you like.

## Standing on giants

This project conducts the work of others and copies none of their code. All five are MIT licensed. If this helps you, go and star them too:

- [obra/superpowers](https://github.com/obra/superpowers)
- [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- [morluto/rea](https://github.com/morluto/rea)
- [DeadInternetStudios/100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill)
- [DannyMac180/skills](https://github.com/DannyMac180/skills)

[MIT](LICENSE), except the Spider-Man meme at the top, which belongs to its owners.
