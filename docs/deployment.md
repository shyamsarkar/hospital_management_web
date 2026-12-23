# Deployment plan

Deployment topology is undecided. The portal is a static/client application that calls a separately hosted Rails API; production origins, hosting provider, domain, CDN and environments must be approved before implementation.

## Requirements

- Build-time API origin must be environment-specific and must not contain secrets.
- Production serves over HTTPS with secure headers and a restrictive Content Security Policy appropriate to the API and approved assets.
- Rails CORS allows only approved portal origins; credentialed requests and CSRF behavior are configured together.
- Client-side route fallback is configured if history-based routing is selected.
- Source maps, error reporting and analytics must not collect credentials, PHI or sensitive API bodies.
- Release process identifies frontend build revision and compatible API/OpenAPI version; API compatibility and rollback plan are documented.
- Provide operational monitoring for availability and failed requests without sensitive payload capture.

## Environments and completion gate

Define local, test/staging and production URLs, configuration ownership, deployment/rollback procedure and browser support matrix. Validate cookie domain/SameSite behavior across portal/API origins. Deployment is not ready until the Rails test environment, CORS/CSRF configuration, security headers, smoke test and incident contact are agreed.
