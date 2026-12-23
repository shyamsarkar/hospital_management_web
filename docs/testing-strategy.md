# Testing strategy

The fixed web stack is React 19, TypeScript, Vite and MUI. Vitest is used for unit tests, React Testing Library for components, and Playwright for key browser flows. The repository currently has no app or test setup.

## Layers

- **Unit:** permission helpers, API error mapping, pagination/filter utilities, integer-paise formatting, date formatting, theme resolution.
- **Component:** forms and validation display, accessible tables, loading/empty/error/forbidden states, dialogs, responsive navigation, theme controls.
- **Integration/contract:** generated types and representative client behavior against the reviewed OpenAPI contract or controlled test server. Do not claim mocked tests prove the API is implemented.
- **Playwright:** login/session expiry/logout, tenant context change, permission-denied behavior, and representative admin workflows once backend test environment exists.
- **Quality:** lint, strict typecheck, production build, keyboard/accessibility checks, viewport checks, and performance review.

## Security and data safeguards

Tests must verify no token is stored in JS storage, tenant context changes clear scoped cached data, 401/403 errors are handled, and sensitive payloads are not logged. Use synthetic non-PHI fixtures only. Backend teams own authorization, tenant isolation and RLS verification; frontend tests only verify client behavior.

## Release gate

All test commands should be documented in package scripts once project setup exists. Critical flows pass in CI, API contract revision is recorded, and accessibility defects affecting operation are resolved before release. No test has been run because this is a documentation-only task and no web app exists yet.
