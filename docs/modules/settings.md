# Module: Settings

**Purpose:** Manage user preferences and authorized organization configuration.

**Allowed roles:** Any signed-in user for local display preferences; users with the appropriate backend permission for profile or hospital configuration.

**Screens:** User profile, light/dark/system theme preference, other application preferences, hospital/tenant configuration where authorized.

**API dependency:** Proposed `GET/PATCH /api/v1/tenant`, `/tenant/settings`; current-user endpoint for profile context. No profile update endpoint or preference persistence contract is specified. Theme may remain local presentation preference, with persistence approach to be decided while avoiding sensitive browser storage.

**Expected data:** Approved profile fields and tenant settings; do not include clinical settings or secrets. Preference values have documented defaults.

**Validation:** Field constraints and allowed settings from API schema; theme restricted to light/dark/system. Server validates configuration.

**Errors:** Field errors, forbidden, stale/conflicting update, unavailable tenant, network failure. Preserve unsaved form data where safe without persisting sensitive values.

**Acceptance:** Theme supports all three modes and system changes; only authorized settings are editable; saved state is confirmed by backend; no secret/PHI is stored in browser preference state.

**Current implementation status (2026-12-23):** Partial. Local appearance preferences are implemented and tested (light/dark/system switching with persistence of only the non-sensitive `hms.admin.theme` key, plus header/login quick controls). Profile viewing/editing and organization/tenant configuration remain pending backend schemas; the page renders an explicit scaffold card for those deferred capabilities.
