# API versioning

## Policy

- All public routes live under `/api/v1`; there is no unversioned API surface (a routing spec asserts that `/health` does not resolve).
- Version `v1` is defined once in `Api::Meta::API_VERSION` and stamped on every `/api/v1` response via the `X-Api-Version` header.
- Breaking changes require a new `/api/v2` namespace with an explicit compatibility window; additive fields within `v1` are allowed.
- Health payload and error envelopes always include the version so clients can log what they talked to.

## Implemented surface

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/api/v1/health` | none (monitoring) | `{status, application, api_version, database:{status,latency_ms}}`; HTTP 200 connected, HTTP 503 disconnected |
| any | `/api/v1/*unmatched` | none | JSON 404 envelope `route_not_found` with request id |
| GET | `/up` | none (boot probe) | Rails boot-level health without database reporting |

## Contract flow (planned)

When owner approval lands, an OpenAPI document will be generated from routes and serializers as the reviewed contract for the React portal and the desktop sync client. The portal must generate its TypeScript types from that document and record the contract revision it consumed; portal fixtures remain synthetic until then.
