# VibeLens Design System: The Blueprint Archivist

## Aesthetic Direction: Editorial Utilitarianism
Moving away from the "soft and bubbly" generic AI SaaS aesthetic. This system celebrates the raw, structural beauty of code. It is precise, authoritative, and unapologetically sharp.

Key Principles:
1. **Absolute Geometry:** 0px border radii everywhere. Real structural corners.
2. **Asymmetric Tension:** Generous, intentional padding, creating a flow towards the Code Graph.
3. **Industrial Tactility:** No rounded pills. Toggles are industrial switches. Surfaces feel like stacked vellum. No 1px borders for structure (use background color shifts instead).

## Core Colors & Themes (Stored as CSS variables)

**Light Mode (Soft Paper & Espresso)**
- `--bg-primary`: `#ebe8e1` (Unbleached paper)
- `--bg-secondary`: `#e1ded7` (Darker paper for panels)
- `--bg-node`: `#ffffff` (Pure white for floating nodes)
- `--text-primary`: `#1a1614` (Deep espresso)
- `--text-secondary`: `#5c5651`
- `--accent-primary`: `#c47055` (Muted terracotta)
- `--border-color`: `#d6d3cc`

**Dark Mode (Deep Oxidized Olive & Bone)**
- `--bg-primary`: `#111410` (Oxidized olive/bronze - floor)
- `--bg-secondary`: `#191c18` (Low surface container - sidebar)
- `--bg-node`: `#1d201c` (Workspace surface)
- `--bg-floating`: `#333631` (Floating overlays with backdrop-blur)
- `--text-primary`: `#e1e3dc` (Soft bone/parchment)
- `--text-secondary`: `#a09f98`
- `--accent-primary`: `#e08a38` (Intense Amber for interaction)
- `--accent-secondary`: `#ffb77b`
- `--border-color`: `rgba(161, 141, 126, 0.15)` (Ghost border fallback)

## Typography
- **Display/Headings**: Space Grotesk (Architectural, tight tracking `-0.02em`)
- **Body**: Inter (Restrained, functional)
- **Code/Mono**: JetBrains Mono (Sharp, untainted)

## Interaction & Animation
- **Hover Transitions**: Crisp `150ms cubic-bezier(0.4, 0, 0.2, 1)`.
- **Glassmorphism**: Soft background blurring (`12px`) only for floating overlays (like the stats and right-side panels), keeping the structural 0px borders.
- **Micro-animations**: Hovering on nodes gives a highly tactile depth (darker shadow, slight background shift).

## Implementation Rules
- No standard drop shadows on flat cards. Use background tiers (background color changing) or the Ghost Border (15% opacity).
- No standard pill buttons. Everything is an industrial rectangle.
