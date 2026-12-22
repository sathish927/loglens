# Project rules
- GSAP owns everything driven by scroll. Motion owns hover, press, presence and layout changes.
  Rive owns icon and status vectors. Never let two of them animate the same property of one element.
- Use useGSAP() with a scope so animations are cleaned up. Use gsap.matchMedia() for desktop,
  mobile and reduced motion.
- One smooth-scroll loop: drive Lenis from gsap.ticker and call ScrollTrigger.update on Lenis scroll.
- Animate transform, opacity and canvas only. No animated blur, width, height, top or left.
- backdrop-filter on at most 4 elements visible at once.
- All text is real HTML. Image lettering gets a visually hidden text equivalent.
- prefers-reduced-motion: no pinning, no scrubbing, final states shown.
- Budgets (mobile): LCP under 2.5s, CLS under 0.1, initial JS under 250KB gzipped,
  liquid frames lazy-loaded after first paint.
- Keyboard focus visible everywhere; text contrast at least 4.5:1.
- Dashboard numbers are sample data and are labelled so.
- No paid AI services anywhere in the product.
