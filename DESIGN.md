# Lookback design system

Lookback borrows its look from [Open Circle](https://github.com/opencirclehq/open-circle):
the font, the colours, the black texture buttons, the icons and the way surfaces are built.
The slides are flyers drawn in that language. Every value below comes from Open Circle's
`src/index.css`, `tailwind.config.ts` and `src/components/ui/texture-button.tsx`.

## Rules

- **Font:** Aspekta, variable weight 100 to 900, self-hosted at `public/fonts/AspektaVF.woff2`
  (SIL Open Font License, `public/fonts/OFL.txt`). Turn on `font-feature-settings: "ss01", "cv11"`.
  Never Inter.
- **Icons:** Solar icons from `@solar-icons/react`. Use `linear` for interface icons and
  `bold-duotone` for the big decorative ones on slides. Import per style, for example
  `import { CupStarIcon } from "@solar-icons/react/linear"`.
- **Dark first.** Ink `#04060A`, paper `#F4F7FB`. A light theme exists for the privacy page and
  any printed export.
- **No borders and no drop shadows.** Surfaces are separated by fill and gradient only.
- **Motion:** the `motion` library with springs, not timed easing. Respect reduced motion
  everywhere.

## Colour tokens (HSL)

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--background` | `220 43% 3%` (#04060A) | `220 20% 97%` | Page |
| `--foreground` | `214 45% 97%` (#F4F7FB) | `220 30% 12%` | Main text |
| `--card` | `218 31% 7%` | `0 0% 100%` | Raised surface |
| `--secondary` / `--muted` | `218 25% 12%` | `220 18% 92%` | Quiet surface |
| `--t2` | `217 30% 85%` | `220 22% 24%` | Strong secondary text |
| `--t3` | `218 18% 70%` | `220 14% 38%` | Secondary text |
| `--t4` | `220 13% 44%` | `220 12% 40%` | Hints, captions |
| `--up` | `156 58% 59%` | `156 72% 25%` | Good news, "live" dots |
| `--down` | `357 82% 66%` | `357 70% 40%` | Errors only |
| `--warn` | `35 85% 67%` | `32 90% 30%` | Warnings only |
| `--radius` | `0.875rem` (14px) | same | Cards and slides |

Medal tints, for the Top Yappers podium:

| Medal | Top | Mid | Bottom | Ring |
| --- | --- | --- | --- | --- |
| Gold | `45 64% 78%` | `43 48% 61%` | `40 36% 41%` | `44 55% 65%` |
| Silver | `218 14% 91%` | `218 9% 74%` | `218 7% 51%` | `218 13% 77%` |
| Bronze | `26 57% 77%` | `24 43% 59%` | `22 34% 39%` | `25 47% 64%` |

## Surfaces and light

- **Page wash:** a white radial glow from above plus light rising from the bottom edge.
  ```css
  background:
    radial-gradient(120% 55% at 50% -14%, hsl(0 0% 100% / 0.15) 0%, hsl(0 0% 100% / 0.05) 38%, transparent 72%),
    radial-gradient(60% 40% at 50% 0%, hsl(214 60% 92% / 0.06) 0%, transparent 70%),
    linear-gradient(to top, hsl(214 45% 97% / 0.06) 0%, hsl(214 45% 97% / 0.02) 26%, transparent 55%),
    hsl(var(--background));
  ```
- **Surface sheen** for cards: `linear-gradient(160deg, white 7.5% → 2.5% at 42% → 4%)`.
- **Rising surface** for stat blocks: `linear-gradient(to top, white 11% → 4.5% at 34% → 2%)`.
- **Gradient headline text:** vertical fade from `--foreground` at 25% to 62% of a cooler grey.
- **Focus ring:** `2px solid hsl(var(--foreground) / 0.55)`, offset 3px, radius 10px.

## The black texture button

A full pill made of two layers, with no border:

- **Outer rim:** 1px of padding over a gradient, `black/70 → black`, or `white/25 → white/5`
  on dark backgrounds. That rim gives the bevel.
- **Inner face:** `neutral-800 → black` (`neutral-700 → neutral-900` on dark), with white text
  at 90% opacity in medium weight. Sizes: `px-5 py-2.5 text-sm` by default,
  `px-6 py-3 text-base` for large.
- **Hover:** the face lightens one step (`neutral-600 → neutral-800` on dark).
- **Press:** the face goes flat black. **Loading:** a spinner sits inside the face and the
  button disables itself.
- **Touch:** at least 44 by 44 px on phones.

Variants: `primary` (black), `secondary` (soft neutral) and `minimal` (white face). The indigo
`accent` variant is not used in Lookback.

## Motion

- **Springs:** layout changes use `stiffness 340, damping 34`. Snappier pieces use
  `stiffness 420–460, damping 34–38`.
- **Live dot:** a ping that scales to 2.4x and fades, 1.8s, repeating.
- **Reduced motion:** every animation and transition drops to near zero.

## Flyer slides, in this language

- **Format:** each slide is a 9:16 flyer on the dark page wash, with the 14px radius.
- **Headlines:** Aspekta at 800 to 900 weight, tight tracking, with the gradient fade. One big
  number or name per slide.
- **Flyer details:** "FEATURING", "LIVE AT SWE", date ribbons and ticket stubs, built from
  the surface sheen. Never with borders.
- **Podium:** the medal tints with a brushed-metal look, avatars ringed in the medal colour.
- **Avatars:** generated from names. There are no real profile photos.
- **Live dot:** `--up` green with the ping animation, for "now playing" moments.
- **Sharing:** every slide exports as a 9:16 image with a small Lookback mark.
