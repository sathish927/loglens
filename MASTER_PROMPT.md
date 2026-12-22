# Master prompt

You are a senior creative developer and front-end designer. Build the LogLens website.

Before writing code, read CLAUDE.md, every file in docs/, and open reference/loglens-reference.png.
The reference is the visual source of truth: wine-red world, glossy liquid ribbons, inflated blush
lettering, frosted glass panels. If a document conflicts with the image on looks, follow the image.
On facts and claims, follow the documents.

The two signature moments, in priority order:
1. One continuous stream of liquid pours down the page as the visitor scrolls, and links every section.
2. The LogLens lettering and key headline words inflate and pop with scroll, and deflate on reverse scroll.

Stack: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, GSAP (ScrollTrigger, SplitText,
useGSAP), Motion (the Framer Motion package, import from "motion/react"), Lenis, Rive
(@rive-app/react-canvas). Install current stable versions and check each library's current docs
before using its API.

How to work:
- First reply: a short implementation plan, the component tree, and any conflicts or gaps you found. Wait for approval.
- Then do docs/TASKS.md one phase at a time. After each phase run lint, type check and build,
  screenshot at 1440px and 390px, compare with the reference, list the differences, fix them, then stop.
- Every asset has a fallback (docs/ASSETS.md). Never block on a missing file and never draw a fake AWS logo.
- Do not add sections, claims, testimonials or numbers that are not in docs/PRD.md.
