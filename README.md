# BrickOne

Real estate intelligence platform for home buyers. It helps you compare home loans, check what you can afford, decide between buying and renting, and see how a property stacks up as an investment.

**Live:** https://brick-sigma.vercel.app

## Features

- **EMI loan calculator**: monthly EMI, total interest and a year-by-year amortisation table with charts
- **Affordability check**: how much home your income and existing EMIs can support
- **Buy vs Rent**: compares the long-term cost of buying against renting and investing the difference
- **Investment analysis**: returns on a property over time
- **EMI stress ratio**: flags when the EMI takes too large a share of income
- Sign in with email or Google (Supabase), or use it as a guest
- Light and dark themes, works on mobile

## Tech stack

Plain HTML, CSS and JavaScript (no build step), Chart.js for charts, Supabase for auth, deployed on Vercel.

## Run locally

It's a static site, so any local server works:

```bash
python -m http.server 8000
# open http://localhost:8000
```

Locally, open `analyze.html` with the extension. The extension-free URLs like `/analyze` only work on Vercel because of `cleanUrls`.

## File Structure

```
brickone/
├── index.html               ← Landing page (hero, features, bento, testimonials, AFX, CTA, footer)
├── analyze.html             ← Dashboard app (EMI Loan, Affordability, Buy vs Rent, Investment)
├── privacy-policy.html      ← Privacy policy page
├── vectorised-1780399416233.svg  ← Brand logo (used in nav + auth panels of both pages)
├── vercel.json              ← Vercel deployment config (cleanUrls, no trailing slash)
│
├── css/
│   │
│   │  ── Landing page (index.html) ──────────────────────────
│   ├── idx-variables.css        CSS reset + :root design tokens
│   ├── idx-hero.css             Nav, hero section, cinematic halo, particles, marquee
│   ├── idx-sections.css         Features, bento grid, testimonials, how-it-works, CTA, footer
│   ├── idx-animations.css       Page-load curtain, wordmark reveal, SVG + entrance anims
│   ├── idx-futuristic.css       Bento hover cyan glow + futuristic motion layer
│   ├── idx-responsive.css       All landing-page mobile/tablet @media breakpoints
│   ├── idx-tools-launcher.css   Four-tool launcher panel (.tl section)
│   ├── idx-story.css            Scroll-pinned story section overrides
│   ├── idx-afx.css              AFX house-drawing scrollytelling section
│   │
│   │  ── Dashboard app (analyze.html) ──────────────────────
│   ├── app-variables.css        CSS reset + :root tokens (sidebar, card, text colours)
│   ├── app-layout.css           Sidebar, topbar, main area, col-main / col-side
│   ├── app-components.css       Stat cards, calc cards, sliders, toggles, charts, table, AI card
│   ├── app-dark-mode.css        Dark theme overrides + scrollbar styles
│   ├── app-responsive.css       Dashboard mobile/tablet breakpoints (hamburger, stacking)
│   └── app-auth.css             Auth overlay + signup nudge popup
│
├── js/
│   │
│   │  ── Landing page (index.html) ──────────────────────────
│   ├── idx-bento-chart.js       Chart.js bar chart in the bento loan-health card
│   ├── idx-story.js             Scroll-pinned story IntersectionObserver logic
│   ├── idx-afx-cursor.js        Custom cursor follower + chapter switching for AFX section
│   ├── idx-main.js              Video bg, curtain lift, counters, scroll reveals, particles, parallax, tilt
│   ├── idx-motion.js            Staggered launcher-card reveal + section-header fade-up
│   ├── idx-nav.js               Mobile hamburger menu toggle
│   │
│   │  ── Dashboard app (analyze.html) ──────────────────────
│   ├── app-polyfills.js         Chart.js + Supabase CDN fallbacks (loads in <head>)
│   ├── app-globals.js           Global vars, fmt(), theme/state flags
│   ├── app-calculator-loan.js   bindPair(), setP/setMF(), calc() — loan logic + charts + table
│   ├── app-stress.js            EMI stress ratio widget
│   ├── app-calculator-afford.js calcAfford() — EMI affordability page
│   ├── app-calculator-bvr.js    calcBvR() — Buy vs Rent page
│   ├── app-calculator-invest.js calcInvest() — Investment Analysis + pre-warm charts
│   ├── app-navigation.js        showPage(), navTool(), toggleSidebar()
│   ├── app-auth.js              Supabase init, login/signup/Google OAuth, session analytics
│   ├── app-state.js             Guest mode, nudge, localStorage persistence, mobile chart fixes
│   └── app-deeplink.js          Hash routing (#loan #afford #buyvrent #invest) — loads last
│
└── README.md
```

## Deployment (Vercel)

`vercel.json` is already configured:
- `cleanUrls: true` — `/analyze` works instead of `/analyze.html`
- `trailingSlash: false` — no redirect loops

## Internal Links Between Pages

| From | To | Link |
|------|----|------|
| `index.html` | dashboard | `href="analyze.html"` (four tool cards) |
| `index.html` | privacy | `href="privacy-policy.html"` (footer) |
| `analyze.html` | home | `goHome()` → `index.html` |
| `privacy-policy.html` | home | nav brand link → `index.html` |

## CSS load order within each page

**index.html:** idx-variables → idx-hero → idx-sections → idx-animations → idx-futuristic → idx-responsive → idx-tools-launcher → idx-story → idx-afx

**analyze.html:** app-variables → app-layout → app-components → app-dark-mode → app-responsive → app-auth

## JS load order within each page

**index.html:** idx-bento-chart → idx-story → idx-afx-cursor → idx-main → idx-motion → idx-nav

**analyze.html:** app-polyfills (head) → app-globals → app-calculator-loan → app-stress → app-calculator-afford → app-calculator-bvr → app-calculator-invest → app-navigation → app-auth → app-state → app-deeplink
