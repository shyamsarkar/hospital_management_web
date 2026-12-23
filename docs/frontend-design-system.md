# Frontend design system

## Identity

Web and desktop should share the Princess Computer visual identity while retaining platform-appropriate components. The web implementation uses MUI's theme system. The desktop reference audit is `../hospital_management/docs/ui-theme-reuse.md`; it records a Princess Computer source theme and component inventory, but does not by itself approve copying every asset or establish final portal tokens.

## Required shared decisions

Define and review shared tokens for color, typography, spacing, border radius, elevation, focus, and semantic states. Define matching behavior for buttons, inputs, cards, tables, sidebar/navigation, header, dialogs and responsive breakpoints. Support light, dark and system preferences, including OS preference changes while system mode is selected. MUI palette, typography, shape, component overrides and CSS variables should derive from the approved token source.

## Design dependencies

- Confirm which Princess Computer theme source/revision is authoritative and permission to reuse its assets.
- Confirm logo/brand assets and font distribution/loading approach.
- Reconcile its custom CSS components with this portal's required MUI components; do not copy coupled app or Tauri code.
- Confirm final layout direction and responsive navigation behavior for this portal.

Until these decisions are approved, exact values for colors, type scale, spacing and radius are intentionally unspecified. Do not invent token values. The audited source contains candidate values; they become portal tokens only after explicit design review. Maintain contrast, focus visibility and reduced-motion support across both themes.
