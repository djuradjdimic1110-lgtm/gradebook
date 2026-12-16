# Security Specification — GradeBook

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`subjects`, `mathChapters`, `grades`, `tasks`, `notes`, `events`, `notifications`) belongs strictly to `userId == request.auth.uid`.
2. Write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. `users/{userId}` PII (`email`, `displayName`) can never be listed (`allow list: if false`) or read by any user other than the owner.
4. `grades` and `mathChapters` must reference an existing or atomically created `subjects/{subjectId}` document under the same `userId`.
5. Grade `value` is restricted to integers `1..5`, and string fields have strict `.size()` bounds matching `firebase-blueprint.json`.
6. Document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to 128 characters.
7. `createdAt` is immutable and equals `request.time` at creation; `updatedAt` equals `request.time` on creation and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant User Read**: User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Blanket User List**: Any authenticated user attempts `list(/users)` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Grade Create**: User B attempts `create(/users/userA/grades/g1)` with `userId: userB` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: User with `email_verified: false` attempts `create(/users/userA/subjects/s1)` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Owner sends `create` on `subjects` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Out-of-Range Grade Value**: Owner sends `value: 6` or `value: 0` or `value: 4.5` on `grades` -> `PERMISSION_DENIED`.
7. **Orphaned Grade Reference**: Owner creates a grade pointing to non-existent `subjectId: "missing-subject"` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Owner creates a task with document ID containing 500 characters or invalid slashes -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: Owner sends a 50KB `description` string on a task or note -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Owner attempts to update `userId` or `createdAt` on an existing grade -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Owner attempts to create a grade with `createdAt` set to a backdated client timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Unfiltered Subcollection List Spoof**: User B attempts `list(/users/userA/tasks)` -> `PERMISSION_DENIED`.
