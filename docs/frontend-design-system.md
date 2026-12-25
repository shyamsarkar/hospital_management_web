# Frontend design system

## Identity

Web and desktop should share the Princess Computer visual identity while retaining platform-appropriate components. The web implementation uses MUI's theme system (`frontend/src/app/theme/`). The desktop reference audit (`../hospital_management/docs/ui-theme-reuse.md`) was **not present locally** during Phase 2 initialization.

## Provisional Phase 2 implementation status

Candidate tokens were inspected directly from the locally available Princess Computer desktop source (`../princess_computer/desktop/src/App.css` and `src/theme/ThemeProvider.tsx`) and mapped into `frontend/src/app/theme/tokens.ts` and `createAppTheme.ts`:

- **Implemented as provisional candidates (pending owner approval):**
  - Light and dark color palettes (slate/indigo surfaces, dark navy sidebar `#1b1f3b` light / `#0a0c14` dark, primary `#6366f1` light / `#818cf8` dark, semantic success/error/warning/info colors).
  - Light, dark, and system theme preferences with live OS `prefers-color-scheme` tracking (`ThemeProvider.tsx`), pre-paint anti-FOUC script in `frontend/index.html`, and persistence of only the non-sensitive preference key `hms.admin.theme`.
  - Typography scale (`24px` page title, `17px` section title, `14px` body, `13px` table, `12px` caption) using local system-safe fallback stack (`'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`) without external CDN font fetches.
  - Shape radii (`6px` sm, `10px` md, `14px` lg, `999px` pill), focus-visible ring, reduced-motion CSS overrides, and subtle card/dialog shadows.
  - Configurable collapsible desktop drawer (`260px` / `72px`) and temporary mobile drawer (`< md`) controlled by `candidateLayoutTokens.sidebarPosition` / `AppLayout`'s `sidebarPosition` prop (`"left" | "right"`) — currently defaulting to `"left"` provisionally pending formal owner approval, separate from the desktop right-side sidebar decision.

These values are **not** final approved brand tokens. All values remain isolated in `frontend/src/app/theme/tokens.ts` for single-file replacement after design sign-off.

## Required shared decisions (still open)

- Cross-check against `../hospital_management/docs/ui-theme-reuse.md` once the desktop repository is available locally.
- Confirm which Princess Computer theme source/revision is authoritative and permission to reuse its assets.
- Confirm logo/brand assets (current shell uses a generic MUI hospital icon placeholder).
- Confirm font distribution/loading approach (self-hosted Inter vs system fonts vs approved CDN + CSP).
- Confirm final sidebar placement (left vs right), header controls, and density/responsive navigation rules for this portal.
- Complete WCAG contrast verification across both provisional themes and adjust any failing foreground/background pairs before final approval.

Maintain contrast, focus visibility and reduced-motion support across both themes.
