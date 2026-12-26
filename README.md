# manage_hospital_web

Monorepo for the hospital administration portal and its Rails control-plane API.

- [`frontend/`](frontend/): React admin portal.
- [`backend/`](backend/): Rails API foundation.

The backend has no reviewed OpenAPI contract or live portal feature integration yet. Clinical workflows remain in the separate desktop application.

The Rails/PostgreSQL host and development LAN verification are documented in [backend server/network setup](backend/docs/server-network-setup.md). The web client API base URL remains configurable with `VITE_API_BASE_URL`; no live feature endpoints or authentication are implemented.

## Development

- Portal: `cd frontend && npm ci && npm run dev`
- API: see [backend setup](backend/README.md).

For project status and the next work items, see [progress](progress.md) and the [development roadmap](docs/development-roadmap.md).
