# HMS Web Admin Portal

Planning documentation for the Hospital Management System's React 19 administration portal. This repository does not yet contain an initialized React application.

The portal serves tenant/hospital administrators and platform super administrators through a planned Rails REST API. Clinical workflows and offline-first operation belong to the separate Tauri + Rust + SQLCipher desktop application in `../hospital_management`.

## Start here

1. [Product overview](docs/overview.md)
2. [Architecture and application boundaries](docs/architecture.md)
3. [Requirements and module index](docs/requirements.md)
4. [Frontend architecture](docs/frontend-architecture.md)
5. [API dependencies and contract status](docs/frontend-api-integration.md)
6. [Development roadmap](docs/development-roadmap.md)
7. [Current progress and open decisions](progress.md)

The sibling `../hospital_management/docs/api-design.md` is a proposed control-plane API reference. No Rails backend implementation or generated OpenAPI document has been verified; documented endpoint paths are dependencies, not claims of implementation. Frontend feature integration requires owner approval of a versioned API contract first. See [API integration](docs/frontend-api-integration.md) and [problem.md](problem.md) for details.
