# Security Specification — Mafatihul Huda Digital Library

## Data Invariants
1. **Strict Identity Ownership**: `reading_progress`, `bookmarks`, `favorites`, and `reading_notes` may only be created, read, listed, updated, or deleted when `userId == request.auth.uid` (or by a verified Admin).
2. **No Self-Assigned Privilege Escalation**: Users registering in `/users/{userId}` can only create a profile with `role == 'siswa'` and cannot modify `role` or `isActive` on updates.
3. **Verified Email Enforcement**: All write operations require `request.auth.token.email_verified == true`.
4. **PII Isolation**: `/users/{userId}` documents containing email addresses and class metadata are readable only by the owner (`userId == request.auth.uid`) or verified Admin (`isAdmin()`).
5. **Strict Key & Type Enforcement**: Every write is validated by an entity-specific `isValid*()` helper checking required keys, allowed keys (`hasOnly`), string `.size()` boundaries, integer bounds, and server timestamp equality (`request.time`).
6. **Admin Bootstrapping**: Bootstrapped admin email `faisoljatiwaluyo@gmail.com` is only recognized when `request.auth.token.email_verified == true`.

## The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Privilege Escalation on Create**: Creating `/users/{uid}` with `role: "admin"` as a regular student.
2. **Role Tampering on Update**: Updating own `/users/{uid}` to change `role` from `"siswa"` to `"guru"`.
3. **Shadow Field Injection**: Creating `/reading_notes/{id}` with an extra ghost key `isAdminApproved: true`.
4. **Cross-User Reading Progress Spoofing**: Writing `/reading_progress/{id}` with `userId` belonging to another student.
5. **Unverified Email Admin Spoof**: Attempting admin read/write with `email == "faisoljatiwaluyo@gmail.com"` and `email_verified == false`.
6. **PII Cross-Read Attack**: Student A calling `get` on `/users/{studentB}`.
7. **Unscoped List Scraping**: Student A calling `list` on `/bookmarks` without matching `userId == request.auth.uid`.
8. **ID Poisoning Attack**: Writing to `/bookmarks/{1500-char-invalid-id}` with illegal characters.
9. **Denial-of-Wallet Oversized Note**: Creating `/reading_notes/{id}` with `content.size() > 2000`.
10. **Client Timestamp Forgery**: Creating `/bookmarks/{id}` with a backdated `createdAt` not equal to `request.time`.
11. **Immutable Owner Mutation**: Updating `/reading_progress/{id}` to mutate `userId` or `ebookId`.
12. **Unauthorized School Settings Edit**: Student or Teacher attempting to update `/school_settings/main`.
