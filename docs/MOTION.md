# Motion storyboard

## Liquid system
A fixed, full-viewport layer behind content, driven by one master page progress value.
- Hero pour and final ring: scrubbed image sequence drawn on canvas.
- Between sections: SVG ribbon paths revealed by stroke/mask with a gradient and moving highlight.
  Optional upgrade: WebGL shader for refraction, desktop only.
- The stream must enter each section where it left the previous one.
Do not scrub a <video>; seeking stutters on many devices.

## Lettering
Each letter of LogLens is its own image. Inflate: scaleX .7->1.08->1, scaleY .2->1.12->1,
y 40->0, ease elastic.out(1, .5), stagger .07. Transform origin bottom.
On load play once; on scroll out, scrub letters drifting apart and softly deflating. Reverse on return.
Headline accent words elsewhere use the same squash and stretch through SplitText.

## Scenes (desktop)
| Scene | Trigger | What happens |
|---|---|---|
| Hero | load, then pin +100% | Stream pours from top, fills behind lettering, dashboard surfaces out of it |
| Problem | enter, scrub | Liquid splits into droplets carrying raw log lines; they merge into the glass panel |
| Pipeline | pin +250% | Drop flows through four stages; each tile fills like a vessel and its Rive icon fires |
| Demo | user-driven | Spike: graph surges, liquid ripples once, badge turns coral |
| Features | enter once | Six tiles inflate in sequence |
| Stack | select | Liquid line runs to the chosen service |
| Impact | pin +80% | Stream coils into the ring; "Higher uptime" inflates; droplets settle |

Mobile: no pinning except the hero (+60%), half the frames, no pointer tilt.
Reduced motion: still images and plain fades.
Extras: magnetic primary buttons, pointer tilt max 6 degrees. No custom cursor, no scroll hijacking.
