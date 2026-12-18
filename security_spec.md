# Security Specification — Neatify 3D Firestore Rules

## 1. Data Invariants
1. **Owner Integrity (`users`, `svgProjects`, `bookings`)**: Authenticated users may only access or modify their own profile, private email record, saved SVG projects, and bookings where `ownerId == request.auth.uid`.
2. **PII Isolation**: Customer phone numbers, emails, names, and locations in `/bookings` and emails in `/users/{userId}/private` and `/newsletterSubscribers` are never publicly readable or listable.
3. **Booking Workflow & Immutability**: Newly created bookings must enter with `status == 'submitted'`. `bookingRef`, `idempotencyKey`, `ownerId`, and `createdAt` are immutable after creation. Terminal statuses (`completed`, `cancelled`) cannot be transitioned by clients.
4. **Temporal Integrity**: `createdAt` and `updatedAt` fields must strictly equal `request.time`.
5. **No Shadow Fields or Oversized Payloads**: Every write enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update, with `.size()` caps on every string and array (`svgMarkup <= 250000`, `layerOrder.size() <= 40`, `hiddenLayerIds.size() <= 40`).
6. **Admin Gate**: Role checks never rely on client claims or unverified email strings; `isAdmin()` verifies existence of `/databases/$(database)/documents/admins/$(request.auth.uid)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Booking**: Booking create payload with extra `isVerified: true` → MUST reject (`PERMISSION_DENIED`).
2. **Booking Status Shortcutting**: Creating a booking with `status: "confirmed"` instead of `"submitted"` → MUST reject.
3. **Cross-User SVG Project Read**: Authenticated User B attempting `get /svgProjects/{userAProject}` → MUST reject.
4. **Blanket List Scraping on Bookings**: Calling `list /bookings` without scoping `where('ownerId', '==', uid)` → MUST reject.
5. **Owner Spoofing on SVG Save**: User A creating an SVG project with `ownerId: "user-b"` → MUST reject.
6. **Immortal Timestamp Forgery**: Creating a booking or SVG project with a client-fabricated `createdAt` instead of `request.time` → MUST reject.
7. **ID Poisoning**: Creating `/svgProjects/{1500_char_invalid_id}` → MUST reject via `isValidId()`.
8. **Unverified Email Write**: Authenticated user with `email_verified: false` writing to `/svgProjects` → MUST reject.
9. **Oversized SVG Array Exhaustion**: Saving `layerOrder` with 100 entries (exceeds max 40) → MUST reject.
10. **PII Leak on Newsletter**: Any non-admin attempting `get` or `list` on `/newsletterSubscribers` → MUST reject.
11. **Role Escalation on Profile**: User A adding `role: "admin"` during `/users/{uid}` create or update → MUST reject.
12. **Terminal State Mutation**: Non-admin attempting to update a booking whose existing `status == "completed"` → MUST reject.
