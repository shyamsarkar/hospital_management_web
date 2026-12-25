# Synthetic UI Fixtures (Development Only)

This directory is intentionally separated from `src/api/`.

Rules:
- Fixtures are synthetic, non-PHI placeholders for isolated UI layout checks and tests.
- Do NOT invent real hospital, patient, user, or business records.
- Do NOT import fixtures inside `src/api/` or present them as live backend responses.
- Any screen displaying fixtures MUST render `MockDataBanner` explicitly.
- Fixtures are disabled by default (`VITE_ENABLE_SYNTHETIC_FIXTURES=false`).
