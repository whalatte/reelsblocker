// ==UserScript==
// @name         CleanIG
// @description  Hides Reels tab, Explore grid, and Suggested posts on Instagram. Search, DMs, stories, and reels-in-chat all still work.
// @match        *://*.instagram.com/*
// @run-at       document-end
// @version      1.1
// @author       Hala
// ==/UserScript==

(function () {
    'use strict';

    // -----------------------------------------------------------------
    // CSS: hide the Reels tab in the bottom nav bar. The Explore icon
    // is kept because Hala wants search to work, and search lives on
    // /explore/. We hide the explore GRID separately in JS below.
    // -----------------------------------------------------------------
    const css = `
        a[href="/reels/"],
        a[href^="/reels/"] {
            display: none !important;
            visibility: hidden !important;
            pointer-events: none !important;
        }

        /* When we've flagged a page as blocked, hide its main content. */
        body[data-cleanig-blocked="reels"] main {
            display: none !important;
        }

        /* Marker class we add to suggested posts so they stay hidden
           even if the DOM gets re-rendered. */
        .cleanig-hidden {
            display: none !important;
        }
    `;

    if (!document.getElementById('cleanig-style')) {
        const style = document.createElement('style');
        style.id = 'cleanig-style';
        style.textContent = css;
        document.head.appendChild(style);
    }

    // -----------------------------------------------------------------
    // Home feed: hide everything after "You're all caught up".
    // That marker is the ground truth — everything below it is
    // algorithmic suggestions.
    // -----------------------------------------------------------------
    function hideAfterCaughtUp() {
        // Only run on the home feed, not on profiles/search/etc.
        if (location.pathname !== '/' && location.pathname !== '') return;

        // Walk every element with short-ish text and look for the marker.
        const candidates = document.querySelectorAll('span, div, h1, h2, h3');
        let marker = null;
        for (const el of candidates) {
            const t = (el.textContent || '').trim().toLowerCase();
            if (t.length > 60) continue; // skip long captions
            if (
                t === "you're all caught up" ||
                t === 'you’re all caught up' || // curly apostrophe variant
                t.startsWith("you're all caught up") ||
                t.startsWith('you’re all caught up') ||
                t.startsWith("you're caught up") ||
                t.startsWith('you’re caught up')
            ) {
                marker = el;
                break;
            }
        }
        if (!marker) return;

        // Walk up to the article/section that contains the marker,
        // then hide every following sibling in the feed.
        let container = marker;
        while (
            container &&
            container.parentElement &&
            container.tagName !== 'ARTICLE' &&
            container.tagName !== 'SECTION'
        ) {
            container = container.parentElement;
            // Stop climbing if we hit the body — safety.
            if (container === document.body) return;
        }
        if (!container) return;

        let sibling = container.nextElementSibling;
        while (sibling) {
            sibling.classList.add('cleanig-hidden');
            sibling = sibling.nextElementSibling;
        }
    }

    // -----------------------------------------------------------------
    // Fallback: hide any post whose own content contains a "Suggested"
    // label, even if the caught-up marker is missing. We look at ALL
    // descendants of each <article>, not just headings, because
    // Instagram sometimes buries the label in a small span.
    // -----------------------------------------------------------------
    function hideSuggestedPosts() {
        const articles = document.querySelectorAll('article');
        for (const art of articles) {
            if (art.classList.contains('cleanig-hidden')) continue;

            // Check up to the first ~80 text nodes inside the article.
            // Any short label matching "Suggested..." triggers the hide.
            let count = 0;
            const walker = document.createTreeWalker(
                art,
                NodeFilter.SHOW_TEXT,
                null
            );
            let node;
            while ((node = walker.nextNode()) && count < 80) {
                count++;
                const t = (node.nodeValue || '').trim().toLowerCase();
                if (t.length === 0 || t.length > 40) continue;
                if (
                    t === 'suggested for you' ||
                    t === 'suggested post' ||
                    t === 'suggested posts' ||
                    t === 'suggested' ||
                    t.startsWith('suggested for you')
                ) {
                    art.classList.add('cleanig-hidden');
                    break;
                }
            }
        }
    }

    // -----------------------------------------------------------------
    // Explore page: hide the trending grid but leave the search bar
    // and search results working. Heuristic: find containers that look
    // like a grid of post thumbnails (many image-containing links as
    // direct children) and hide those specifically.
    // -----------------------------------------------------------------
    function hideExploreGrid() {
        if (!location.pathname.startsWith('/explore')) return;

        // Skip when the user is actively searching. Search URLs look
        // like /explore/search/... or /explore/tags/... etc.
        if (
            location.pathname.startsWith('/explore/search') ||
            location.pathname.startsWith('/explore/tags') ||
            location.pathname.startsWith('/explore/locations') ||
            location.pathname.startsWith('/explore/people')
        ) {
            return;
        }

        // Look for containers whose direct children are mostly links
        // wrapping images — that's a thumbnail grid.
        const containers = document.querySelectorAll('main div, main section');
        for (const c of containers) {
            if (c.classList.contains('cleanig-hidden')) continue;
            const kids = c.children;
            if (kids.length < 6) continue; // need a reasonably full grid

            let imageLinks = 0;
            for (const k of kids) {
                // A grid cell typically contains an <a> wrapping an <img>.
                if (k.querySelector && k.querySelector('a img, img')) {
                    imageLinks++;
                }
            }
            // If most kids are image-cells, this is the grid.
            if (imageLinks >= 6 && imageLinks / kids.length >= 0.7) {
                c.classList.add('cleanig-hidden');
            }
        }
    }

    // -----------------------------------------------------------------
    // Hard block: if you land on /reels/ directly, show a "this is off"
    // screen instead of letting the Reels viewer open.
    // -----------------------------------------------------------------
    function enforceReelsBlock() {
        if (location.pathname.startsWith('/reels')) {
            document.body.setAttribute('data-cleanig-blocked', 'reels');
            showBlockedMessage('Reels tab is off. Reels friends send in DMs still work.');
            return;
        }
        document.body.removeAttribute('data-cleanig-blocked');
        const banner = document.getElementById('cleanig-banner');
        if (banner) banner.remove();
    }

    function showBlockedMessage(msg) {
        if (document.getElementById('cleanig-banner')) return;
        const div = document.createElement('div');
        div.id = 'cleanig-banner';
        div.textContent = msg;
        div.style.cssText = `
            position: fixed; inset: 0; z-index: 99999;
            display: flex; align-items: center; justify-content: center;
            text-align: center; padding: 2rem;
            background: #fafafa; color: #262626;
            font: 500 17px/1.4 -apple-system, system-ui, sans-serif;
        `;
        document.body.appendChild(div);
    }

    // -----------------------------------------------------------------
    // Run the full sweep. Instagram is a single-page app so the DOM
    // keeps changing — we re-run on every mutation (debounced) and on
    // every SPA route change.
    // -----------------------------------------------------------------
    function sweep() {
        try {
            enforceReelsBlock();
            hideAfterCaughtUp();
            hideSuggestedPosts();
            hideExploreGrid();
        } catch (e) {
            // Never let an error here break the page.
        }
    }
    sweep();

    let mutationTimer = null;
    const observer = new MutationObserver(() => {
        if (mutationTimer) return;
        mutationTimer = setTimeout(() => {
            mutationTimer = null;
            sweep();
        }, 150);
    });
    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
    });

    const originalPushState = history.pushState;
    history.pushState = function () {
        const r = originalPushState.apply(this, arguments);
        setTimeout(sweep, 50);
        return r;
    };
    window.addEventListener('popstate', () => setTimeout(sweep, 50));
})();
