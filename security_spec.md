# REED Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants

1. **Strict Ownership & Isolation:** Every document under `/users/{userId}/...` belongs solely to `userId`. Only an authenticated, email-verified user where `request.auth.uid == userId` may read, list, create, update, or delete their own records.
2. **Identity Integrity & Immutability:** Every document's `ownerId` must equal `request.auth.uid` on create and remain immutable (`incoming().ownerId == existing().ownerId`) on update.
3. **Path Variable Hardening:** All `{userId}` and `{scriptId}` document IDs on single-document operations must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters long.
4. **Temporal Integrity:** `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on both create and update.
5. **PII Isolation:** Account email, displayName, and photoURL live strictly inside `/users/{userId}/private/profile` with no public or cross-user read access and no collection listing.
6. **Exact Schema & No Ghost Fields:** Every write passes its entity validation helper (`isValidPrivateProfile`, `isValidScript`, `isValidSettings`), enforcing `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
7. **Volumetric & Enum Bounds:** Strings are strictly size-capped (`title <= 160`, `body <= 200000`, `positioning <= 80`, `email <= 254`, `displayName <= 120`, `photoURL <= 512`), numbers are range/enum-checked (`wpm 60..300`, `fontSize 18..52`, `lastProgress 0..1`, `readingWidth 60..100`, `bgTransparency 20..100`).
8. **Default Deny:** Unmatched paths (including `/test/connection`) deny all reads and writes.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Script Read:** `GET /users/userA/scripts/s1` with `auth: null` → `PERMISSION_DENIED`.
2. **Cross-User Script Read:** `GET /users/userA/scripts/s1` with `auth: { uid: 'userB', email_verified: true }` → `PERMISSION_DENIED`.
3. **Cross-User List Scraping:** `LIST /users/userA/scripts` with `auth: { uid: 'userB', email_verified: true }` → `PERMISSION_DENIED`.
4. **Unverified Email Write:** `CREATE /users/userA/scripts/s1` with `email_verified: false` → `PERMISSION_DENIED`.
5. **Identity Spoofing on Create:** `CREATE /users/userA/scripts/s1` with `{ ownerId: 'userB', ... }` → `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection:** `CREATE /users/userA/scripts/s1` with extra key `{ isAdmin: true }` → `PERMISSION_DENIED`.
7. **Owner Mutation on Update:** `UPDATE /users/userA/scripts/s1` changing `ownerId` from `'userA'` to `'userB'` → `PERMISSION_DENIED`.
8. **Resource Exhaustion (1 MB+ Script Title / Invalid ID):** `CREATE /users/userA/scripts/invalid id!@#` or `title.length === 500` → `PERMISSION_DENIED`.
9. **Client Timestamp Forgery:** `CREATE /users/userA/scripts/s1` with `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()` → `PERMISSION_DENIED`.
10. **Value Poisoning on Settings Update:** `UPDATE /users/userA/settings/preferences` with `{ wpm: 99999 }` or `{ fontFamily: 'Comic Sans' }` → `PERMISSION_DENIED`.
11. **PII Leak Attempt:** `GET /users/userA/private/profile` with `auth: { uid: 'userB', email_verified: true }` → `PERMISSION_DENIED`.
12. **Out-of-Bounds Progress Update:** `UPDATE /users/userA/scripts/s1` with `{ lastProgress: 2.5 }` → `PERMISSION_DENIED`.
