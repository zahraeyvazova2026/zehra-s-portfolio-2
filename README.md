# Zehra Eyvazova — SITE 1101 Portfolio

A responsive, multi-page student portfolio built with semantic HTML, CSS, and vanilla JavaScript.

## Run locally

Open `index.html` in a modern browser. No package installation, build step, external library, or server is required.

## Pages

- `index.html` — Animated introduction and project previews.
- `about.html` — Personal introduction placeholders and contact section.
- `projects.html` — Project 1, Hour of Code, and Robotics descriptions.
- `journey.html` — Scroll-driven, level-based game resume with a readable text alternative.

## Interactions

- Responsive navigation with an accessible mobile menu.
- Scroll-triggered content reveals and motion effects that respect reduced-motion preferences.
- Scroll, trackpad, or touch-swipe through five themed levels; no game keys or movement controls are required.
- Optional synthesized piano notes are off by default. A plain-text resume is available from the journey page.

## Personalize before submission

Replace the bracketed prompts in `about.html` and `projects.html` with your own verified details. Replace `your.email@example.com` with an email address you want to share. Add an image to `assets/images/` if you want to replace the About page photo placeholder.
Edit journey facts and personal placeholders in `js/journey/content.js`. Change character colors in the `JOURNEY_CHARACTER_CONFIG` object in `js/journey/player.js`.

## Project structure

```text
SITE1101-Portfolio/
├── index.html
├── about.html
├── projects.html
├── journey.html
├── css/
│   ├── style.css
│   └── journey.css
├── js/
│   ├── main.js
│   └── journey/
│       ├── game.js
│       ├── levels.js
│       ├── player.js
│       └── content.js
├── assets/
│   └── images/
└── README.md
```
