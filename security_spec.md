# Security Specification — Nazi & Cici Wedding Invitation

## Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied.
2. **Invitation Template Integrity (`/invitations/{invitationId}`)**:
   - Public guests may `get` `/invitations/main` to display the live wedding invitation.
   - Only verified Host Admins (`email_verified == true` and matching bootstrapped host email or `/admins/{uid}`) may create, update, or delete invitation configurations.
   - All string fields are strictly bounded in size, `weddingDateISO` matches `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, arrays (`loveStory <= 5`, `giftAccounts <= 6`) are strictly size-bounded and element-typed, `updatedBy == request.auth.uid`, and `updatedAt == request.time`.
3. **Guest RSVP & Wishes (`/rsvps/{rsvpId}`)**:
   - Public guests may create an RSVP document with strict field allowlisting (`hasAll` + `hasOnly`), valid document ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), bounded strings (`guestName <= 80`, `message <= 500`), valid enum (`attendance in ['hadir', 'tidak_hadir', 'ragu']`), bounded integer (`0 <= guestCount <= 10`), `syncedToSheet == false` on create, and server timestamp (`createdAt == request.time`).
   - Public guests may read/list wishes (`resource.data.attendance in ['hadir', 'tidak_hadir', 'ragu']`). Zero PII (no email, phone, or address) is stored in `rsvps`.
   - Only verified Host Admins may update `rsvps` (restricted strictly to toggling `syncedToSheet`, keeping `guestName`, `attendance`, `guestCount`, `message`, `createdAt` immutable) or delete spam entries.
4. **Admin Records (`/admins/{adminUid}`)**:
   - Readable only by the matching signed-in user or existing Host Admin; never writable from client SDKs.

## The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on RSVP Create**: Adding `isAdmin: true` or `extraField: "hack"` to `/rsvps/{id}`.
2. **Client-Spoofed Timestamp on RSVP Create**: Providing a past/future client timestamp instead of `request.time`.
3. **Pre-Synced Flag Abuse**: Creating an RSVP with `syncedToSheet: true`.
4. **Oversized Message / DoW Attack**: Creating an RSVP with a 5,000-character `message` or 200-character `guestName`.
5. **Invalid Attendance Enum**: Submitting `attendance: "vip_hack"`.
6. **Out-of-Bounds Guest Count**: Submitting `guestCount: 999` or `guestCount: -1`.
7. **Poisoned Document ID**: Writing to `/rsvps/bad$id!!with..spaces`.
8. **Guest Tampering with Another Guest's RSVP**: Non-admin attempting `update` or `delete` on `/rsvps/{id}`.
9. **Admin Mutating Immutable Guest Message**: Admin attempting to alter `message` or `createdAt` during an RSVP update.
10. **Non-Admin Overwriting Invitation Config**: Guest or unauthenticated user writing to `/invitations/main`.
11. **Unverified Email Spoofing**: Signed-in user with host email but `email_verified: false` attempting to update `/invitations/main`.
12. **Self-Assigned Admin Escalation**: Signed-in user attempting to create `/admins/{uid}` with `role: "admin"`.
