# reelsblocker

A tiny userscript that strips the doomscroll surfaces out of Instagram's mobile web, while keeping DMs, stories, and the social parts intact to still stay somewhat connected.

## What it does

- Hides the **Reels tab** in the bottom nav bar.
- Hides the **Explore trending grid** but keeps search fully working.

## What it leaves alone

- Direct messages.
- Stories (top of home feed).
- Reels friends send you in DMs (including the "swipe for related reels" feature *inside* that chat context. It's useful for sharing reels back and forth without doomscrolling).
- Search: type into the search bar, tap into profiles or hashtags, all normal.
- Likes, comments, profile, notifications.

## Why

I don't want to doomscroll anymore, but I dont mind **scrolling** to see whats going on in the world and also stay connected. I was feeling overwhelemed by information and content I was feeding myself. While building this project I realized how many areas are filled with reels in this one app. Theres reels on your home page, search page, reels page, and DM's... 4 functions meant to serve completely different purposes, all sneaking in reels. I don't mind reels, I just don't want to see them everywhere and have such easy access to them. So I kept them present in some areas only. 

Also I care about my data (sometimes), thats why I opted in to build a reelblocker myself, rather than paying for an app/ subscription doing the same exact thing. Nothing between me and Instagram except Safari, which is the same trust boundary I already accept, and the code is 200 lines you can read before installing.

I could go on and on about this topic and answering your "Why"...

## How it works

The script runs on `*.instagram.com/*` and injects a CSS stylesheet plus a bit of JavaScript. The CSS hides the Reels nav icon via `href` selectors that are robust against Instagram's randomized class names. The JS runs a `MutationObserver` that re-sweeps the DOM every time Instagram's single-page-app re-renders (which it does constantly) and tags containers that look like the Explore thumbnail grid.

## Install (iPhone)

1. Install the free **Userscripts** app (by Quoid) from the App Store.
2. Open **Settings > Apps > Safari > Extensions**, tap **Userscripts**, turn it on, and allow it on All Websites.
3. Open the Userscripts app. Note the current directory (default is `Userscripts App Documents`).
4. Download [`cleanig.user.js`](./cleanig.user.js) and save it into that directory using the Files app.
5. Open Safari, go to `instagram.com`. Tap the extensions icon (puzzle piece or `AA` button, depending on iOS version), find Userscripts, make sure **CleanIG** is toggled on.
6. Reload. Done.

## Install (desktop — Safari, Chrome, Firefox)

Any userscript manager works: Tampermonkey, Greasemonkey, Violentmonkey, or Userscripts for Safari. Install one, then install the script by opening the raw `.user.js` file — the manager should prompt you.

## Tweaking

Everything lives in `cleanig.user.js`. The patterns to know:

- **Hide a nav icon**: add `a[href="/path/"]` to the CSS block near the top.
- **Hide a text-labeled section**: add a matching string check inside `hideSuggestedPosts()`.
- **Block a URL path entirely**: add an `if (path.startsWith('/something'))` branch to the enforcement functions.

Reload the Instagram tab after editing. No build step.

## When Instagram changes things

Instagram ships web changes constantly. If a block stops working:

1. Open instagram.com in desktop Safari (or Chrome) with the dev tools / web inspector.
2. Inspect the element that leaked through. Note its `href` or its visible text.
3. Add a selector or text match to the script.

PRs welcome if you figure out a fix before I do.

## Status

- `v1.1` (current) — Reels hidden, Explore grid hidden, search working. Home-feed "Suggested Posts" section not yet handled (Instagram renders it in a sibling container from the "You're all caught up" marker — needs a more targeted selector).

## License

MIT — see [LICENSE](./LICENSE).
