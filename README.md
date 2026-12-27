# Uzum Bank — Interactive Fintech Landing Page

A modern, high-converting concept landing page for **Uzum Bank** built with **pure HTML5, CSS3, Vanilla JavaScript, and Three.js** — requiring zero build tools.

---

## Key Features

- **Official Brand Identity & Day/Night Theme**
  - Authentic inline SVG circular icon (`#A6FC6F` / `#7000FF`) and adaptive `uzum bank` vector wordmarks in header and footer.
  - Smooth **Day / Night mode** toggle (`data-theme="dark"` / `"light"`) persisted in `localStorage`.
  - Scroll progress bar (`#scrollProgress`) and `IntersectionObserver` scroll-reveal transitions respecting `prefers-reduced-motion`.

- **Hero Section with Three.js Backdrop & 3D SVG Card Stack**
  - Interactive **Three.js WebGL** particle and procedural wireframe wave canvas (`#heroWebglCanvas`) reacting to pointer parallax, theme switching, and selected card accents.
  - Layered 3D CSS + inline SVG stack featuring real Uzum Bank card variants (**Карта Uzum Visa**, **Виртуальная карта**, **Рассрочка 0% / Лимит 25 млн**).
  - Opposite-cursor holographic glare (`mix-blend-mode: soft-light`), 180° card flip with interactive **CVV reveal**, masked/full PAN toggle, and one-click card number copy.

- **Three.js 360° Physical 3D Card Studio (`#showcase`)**
  - Extruded rounded-rectangle card geometry (`THREE.ExtrudeGeometry`) with a physical neon-lime polycarbonate edge (`#98FF4B`), raised 3D metallic EMV chip, studio 3-point lighting, and dynamic high-DPI `<canvas>` front/back textures.
  - Drag-to-orbit 360° with inertia, keyboard arrow controls, camera presets (*Лицевая*, *Лайм-торец*, *Оборот*), *360° Тур* auto-rotation, live CVV toggle, expandable 3-card comparison table, and automatic CSS+SVG fallback.

- **Interactive Bento Grid, Calculator, Security & FAQ**
  - **0% Transfer Sandbox:** Switch recipient network (`Uzum`, `Uzcard`, `Humo`), choose amount, and trigger an animated transfer confirmation.
  - **Cashback Categories, 2-Min Onboarding & 24/7 Chat:** Interactive category return preview, clickable MyID step walkthrough, and live specialist quick-reply prompts.
  - **UZS Cashback Calculator:** Spending slider (`500 000` – `50 000 000 сум`), quick presets, spending profiles, breakdown bar, and annual reward equivalents.
  - **Security & Conversion Flow:** Interactive 1-tap card freeze demo, dynamic CVV generator, FAQ accordion, SVG QR download banner, and card application modal with `+998` phone formatting.

---

## Project Structure

```text
UZUMBANK/
├── index.html   # Semantic HTML5 markup & reusable inline SVG sprite definitions
├── style.css    # Design tokens, Day/Night themes, glassmorphism, 3D card & responsive styles
├── app.js       # Vanilla JS interactions + Three.js WebGL Hero & 360° Card Studio
└── README.md    # Documentation & contact links
```

---

## Tech Stack

- **HTML5 & Inline SVG** (zero external card or icon raster images)
- **CSS3** (Custom Properties, Grid/Flexbox, `backdrop-filter`, `transform-style: preserve-3d`)
- **Vanilla JavaScript (ES6+)**
- **Three.js (`three@0.170.0`)** via jsDelivr ESM CDN (`https://cdn.jsdelivr.net/npm/three@0.170.0/+esm`)

---

## Running Locally

Because Three.js is loaded via ES Module dynamic `import()`, serve the folder over a local HTTP server (recommended):

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/` in your browser.

---

## Author & Contact

Feel free to reach out for collaborations, frontend/UI-UX projects, or feedback:

- **Portfolio:** [abdulloh-web.uz](https://abdulloh-web.uz)
- **GitHub:** [@abdullokh-web](https://github.com/abdullokh-web)
- **Telegram:** [@AbdullokhOdilov](https://t.me/AbdullokhOdilov)
- **LinkedIn:** [AbdullokhWeb](https://linkedin.com/in/AbdullokhWeb)
- **Instagram:** [@AbdullokhWeb](https://instagram.com/AbdullokhWeb)
