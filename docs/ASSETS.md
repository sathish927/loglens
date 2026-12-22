# Assets (public/assets)

| Asset | Spec | How to make | Fallback |
|---|---|---|---|
| letters/L,o,g,L2,e,n,s.webp | transparent, about 800px tall, same camera and light | Blender: rounded font, extrude, remesh, inflate (cloth pressure or smooth+displace), glossy blush material | Titan One styled text |
| hero-pour/0000-0089.webp | transparent, 1600px wide, under 6MB total; mobile set 45 frames at 800px | Blender fluid sim, or AI video on a flat background then matte | SVG ribbon |
| ring-pour/0000-0059.webp | same rules, under 4MB | same | static CSS/SVG ring |
| droplets/*.webp | 4 glossy spheres | Blender | radial gradients |
| aws icons | official AWS Architecture Icons, follow AWS trademark rules | download from AWS | text labels |

## Rive files (make in the Rive editor)
| file | state machine | inputs | states |
|---|---|---|---|
| pipeline-icons.riv (4 artboards) | Stage | active (bool), done (trigger) | idle, working, done |
| status.riv | Status | level (number 0 ok, 1 spike, 2 diagnosed) | healthy, alert, resolved |
Fallback: lucide icons animated with Motion, behind the same component props.

## Image prompt for stills
"Glossy translucent crimson liquid pouring in one smooth ribbon, soft studio rim light, coral highlights,
isolated on flat black, no text" (keep lighting identical across every asset).
