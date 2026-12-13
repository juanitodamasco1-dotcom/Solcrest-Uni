# SUNN Portal Firestore Security Specification (Phase 0)

## 1. Core Data Invariants
1. **PII Isolation**: `/students/{uid}` contains student email, full name, and Student ID; only the owning verified user (`request.auth.uid == uid`) or a verified admin may read or mutate it.
2. **Master Gate Relational Sync**: `/students/{uid}/enrollments/{termId}` requires `/students/{uid}` existence (`existsAfter(...)` on create, `exists(...)` on update) and `uid == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` are strictly immutable; `createdAt` and `updatedAt` are validated against `request.time`.
4. **Verified Auth Mandate**: All student writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **No Self-Assigned Roles**: `/admins/{uid}` is strictly non-writable by clients.
6. **Terminal State Locking**: `/registrarTickets/{ticketId}` must be created with `status == 'open'`, and non-admin updates are blocked once `status == 'resolved'`.
7. **Strict Boundaries & Array Guarding**: All strings enforce `.size()` bounds, path IDs enforce `isValidId()`, and arrays enforce bounded lengths and element validation.

## 2. The "Dirty Dozen" Attack Payloads
1. PII Cross-Read Attack (`get /students/userA` as `userB`) -> `PERMISSION_DENIED`.
2. Identity Spoofing on Create (`uid: "userB"` at `/students/userA`) -> `PERMISSION_DENIED`.
3. Shadow Field / Role Escalation (`isAdmin: true`) -> `PERMISSION_DENIED`.
4. Unverified Email Write (`email_verified: false`) -> `PERMISSION_DENIED`.
5. Orphaned Enrollment Write without Parent Student Profile -> `PERMISSION_DENIED`.
6. Client-Spoofed Timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`.
7. Immutable Field Tampering (`uid` or `createdAt` changed on update) -> `PERMISSION_DENIED`.
8. ID Poisoning (invalid characters or >128 chars in doc ID) -> `PERMISSION_DENIED`.
9. Value Poisoning Over Max Length (500-char `fullName` or >12 enlisted courses) -> `PERMISSION_DENIED`.
10. Ticket Status Shortcutting (`status: "resolved"` on create) -> `PERMISSION_DENIED`.
11. Terminal Ticket Mutation (updating resolved ticket as student) -> `PERMISSION_DENIED`.
12. Unauthorized Admin Self-Grant (writing `/admins/{uid}`) -> `PERMISSION_DENIED`.
