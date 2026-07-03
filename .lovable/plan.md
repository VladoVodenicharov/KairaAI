## Goal

Re-skin Kaira with the requested pastel palette. **Color tokens only** — no layout, spacing, typography, component, animation, route, or logic changes. Because nearly every surface in the app already resolves to semantic tokens (`--background`, `--primary`, `--accent`, `--sidebar-bg`, `--chart-*`, etc.), 95% of the refresh happens in one file: `src/styles.css`. The remaining ~5% is the small set of components that hardcode dark Night Indigo bands or `bg-black` overlays.

## 1. Rewrite the token layer in `src/styles.css`

Replace the current Night-Indigo-anchored values with the pastel system. Names stay identical so every consumer picks them up automatically.

```text
Brand
  --primary           #6D5EF5   (was #1B003F)
  --primary-hover     #7E70F7
  --primary-pressed   #5B4CE0
  --accent            #8B7BFF   (lavender-leaning purple, was #4B0082)
  --accent-soft       #E9E5FF   (Soft Lilac)
  --supporting        #B9AEFF   (Lavender)
  --info              #7FB2FF   (derived from Sky Blue #DCEBFF)
  --link              #6D5EF5

Surfaces
  --background        #FAFBFF
  --surface           #FFFFFF
  --surface-alt       #F7F5FF
  --surface-hover     #F1EEFB
  --surface-soft      #E9E5FF
  --overlay           rgba(109, 94, 245, 0.18)   (lavender, no more near-black)

Foreground
  --foreground        #1B1A2E   (kept deep for contrast on white)
  --foreground-muted  #5E5B7A
  --foreground-subtle #8E8AA8
  --disabled          #C9C5DC

Borders
  --border / --input  #ECEAF8
  --divider           #F1EEFB

Legacy brand aliases (kept for components that still read them — re-pointed,
not removed, to avoid touching consumers):
  --night-indigo      #2A1F66   (deep lavender-indigo, no longer near-black)
  --twilight-purple   #6D5EF5
  --midnight-blue     #5C6BD6
  --dusky-blue        #7FB2FF
  --lavender-haze     #E9E5FF

Status (softened)
  --success / --kpi-good   #6BCBA8 (soft mint, bg rgba(109,203,168,.14))
  --warning / --kpi-warn   #F2C078 (warm pastel amber)
  --danger  / --kpi-risk   #F08A8A (soft coral)
  --destructive            #F08A8A
  Info pill                #C9DCFF on #DCEBFF

Sidebar (was a saturated #1B003F slab — softened per "avoid dark backgrounds /
saturated purple blocks")
  --sidebar-bg            #F7F5FF
  --sidebar-border        #ECEAF8
  --sidebar-fg            #5E5B7A
  --sidebar-fg-active     #1B1A2E
  --sidebar-hover         #F1EEFB
  --sidebar-active        #E9E5FF
  --sidebar-accent-bar    #6D5EF5

Charts (pastel rotation)
  --chart-1 #6D5EF5   --chart-2 #7FB2FF   --chart-3 #F5A9D8 (pink)
  --chart-4 #FFC6A0 (peach)  --chart-5 #9FE3C7 (mint)  --chart-6 #C9C5DC

Selection
  --selection-bg  #E9E5FF
  --selection-fg  #1B1A2E

Signature gradient (light, not paint)
  --gradient-brand
    linear-gradient(135deg, #E9E5FF 0%, #FFD9F4 50%, #DCEBFF 100%)

New helper gradients + glows
  --gradient-lavender-pink linear-gradient(135deg, #E9E5FF, #FFD9F4)
  --gradient-purple-lavender linear-gradient(135deg, #6D5EF5, #B9AEFF)
  --gradient-blue-lavender linear-gradient(135deg, #DCEBFF, #E9E5FF)
  --gradient-white-glow radial-gradient(closest-side,
        color-mix(in oklab, #B9AEFF 30%, transparent), transparent 70%)
  --spark-glow        color-mix(in oklab, #B9AEFF 55%, transparent)
  --spark-glow-soft   color-mix(in oklab, #B9AEFF 28%, transparent)
  --spark-glow-edge   color-mix(in oklab, #DCEBFF 60%, transparent)

Shadows — lavender-tinted, lighter
  --shadow-sm  0 1px 2px rgba(109, 94, 245, .06)
  --shadow-md  0 4px 14px -2px rgba(109, 94, 245, .08)
  --shadow-lg  0 14px 34px -10px rgba(109, 94, 245, .12)
  --shadow-card-hover  0 10px 28px -12px rgba(109, 94, 245, .18)
  --shadow-floating    0 24px 60px -20px rgba(109, 94, 245, .22)

Focus ring stays purple
  --focus-ring rgba(109, 94, 245, 0.40)
  --ring       #6D5EF5
```

No structural changes to `@theme inline`, `@layer base`, utilities, or keyframes — they already pull from these tokens.

## 2. Soften the four components that hardcode dark Night Indigo surfaces

These can't inherit from tokens because they use `bg-[color:var(--night-indigo)]` for *intentional* dark bands. The brief explicitly says *"Avoid dark backgrounds, saturated purple blocks"*, so re-skin them to light pastel while preserving every layout/animation:

1. **`src/components/AppShell.tsx`** — sidebar chrome
   - Swap the white-on-dark utilities (`bg-white/[0.04]`, `border-white/8`, `text-[color:var(--lavender-haze)]`) for light equivalents (`bg-[color:var(--surface)]`, `border-[color:var(--border)]`, `text-[color:var(--primary)]`).
   - Active-row indicator uses `--sidebar-active` (Soft Lilac) with `--primary` accent bar — already what the tokens point at.

2. **`src/components/marketing/FinalCTA.tsx`** — final call-to-action band
   - Replace `bg-[color:var(--night-indigo)] text-white` with `bg-[color:var(--surface-alt)] text-foreground`.
   - Primary CTA stays purple `--primary`; secondary becomes ghost on white.
   - Halo + StarField switch to `--gradient-white-glow` / lavender stars (StarField already reads tokens).

3. **`src/components/marketing/ProductStory.tsx`** — sequential dark band
   - Same treatment: light `--surface-alt` background, foreground text in `--foreground`, decorative radial uses the new lavender→pink glow at very low opacity.

4. **`src/components/marketing/AppFrame.tsx`** — `tone="dark"` window chrome
   - Re-tone the dark variant to a soft lavender bezel (`bg-[color:var(--surface-soft)] ring-[color:var(--border)]`) with a lavender-tinted shadow, so embedded screenshots float on light glow instead of a black frame.

5. **`src/routes/auth.tsx`** — full-bleed indigo auth split
   - Repaint the left panel from `--night-indigo` to `--gradient-lavender-pink` (very soft), text shifts to `--foreground`, decorative dots use `--primary/30`. Form panel unchanged.

6. **Shadcn overlays** (`alert-dialog.tsx`, `dialog.tsx`, `drawer.tsx`, `sheet.tsx`) — change `bg-black/80` → `bg-[color:var(--overlay)]` so modals dim with lavender wash instead of pure black.

Nothing else moves: no class renames, no JSX restructure, no animation tweaks.

## 3. Verification

- Build passes.
- Manually walk Dashboard → Strategy → Campaigns → Missions (Calendar/Board/Timeline) → Settings → Business Audit → AI Visibility → Landing → Auth and confirm: no remaining near-black slab, no saturated `#4B0082` block, every card stays white, charts render with the pastel rotation, focus rings still visible.
- Lighthouse contrast check on `--foreground` (`#1B1A2E`) over `--background` (`#FAFBFF`) and `--primary-foreground` (white) over `--primary` (`#6D5EF5`) — both clear AA.

## Out of scope (explicitly not touched)

Layouts, spacing scale, type scale, font families, component composition, animations/keyframes, route tree, server functions, AI prompts, copy, data model.

## Technical notes

- All token changes land in `src/styles.css`; `@theme inline` mapping already forwards them to Tailwind utilities — no class renames needed.
- Legacy `--night-indigo` / `--twilight-purple` / `--lavender-haze` names are re-pointed (not removed) so the dozens of `text-[color:var(--lavender-haze)]` / `bg-[color:var(--night-indigo)]` call sites in planner, settings, and marketing motion just inherit the new pastels without code edits.
- Status tokens (`--success`, `--warning`, `--danger`) are softened but kept semantic so `<Badge variant="destructive">` etc. continue to work.
