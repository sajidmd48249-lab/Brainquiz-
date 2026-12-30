# QUIZVERSE Security Specification

## 1. Data Invariants
1. Every document ID matches `^[a-zA-Z0-9_\-]+$` (and room codes match `^[A-Z0-9]{4,12}$`).
2. Players may only read/write their own `users/{uid}`, `users/{uid}/private/account`, and `users/{uid}/history/{historyId}` documents.
3. No email or PII is ever stored in `users/{uid}` or `leaderboard/{entryId}`.
4. `isBanned` on `users/{uid}` and all writes to `categories`, `questions`, and `admins` are strictly restricted to verified admins (`isAdmin()`).
5. `admins/{uid}` is never self-writable by normal players. Only the bootstrapped verified admin email or an existing admin may manage it.
6. All `createdAt` / `updatedAt` timestamps must equal `request.time`.
7. Leaderboard entries must carry `uid == request.auth.uid`, valid score/accuracy bounds, and verified email.
8. Multiplayer rooms cannot transition backward from `finished` (terminal state lock except admin).
9. Every update validates the complete incoming document via `isValid[Entity]` and restricts mutated keys with `affectedKeys().hasOnly(...)`.

## 2. The Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Shadow field injection on `users/{uid}` creation (`isAdmin: true`).
2. Player self-unbanning (`update` `isBanned: false` on own `users/{uid}`).
3. Cross-user profile overwrite (`users/otherUid` updated by `playerA`).
4. Cross-user PII read (`get` on `users/otherUid/private/account`).
5. Non-admin creating/editing/deleting a question in `questions/{id}`.
6. Non-admin creating a category in `categories/{id}`.
7. Spoofed admin email with `email_verified: false`.
8. Leaderboard entry with spoofed `uid` or negative/huge score (`score: 99999999`).
9. Client-forged timestamp (`createdAt: '2020-01-01T00:00:00Z'`).
10. ID poisoning (`1.5KB` string as `questionId` or `roomId`).
11. Mutating a finished multiplayer room (`status: 'finished'` -> `'waiting'`).
12. Value poisoning on `questions/{id}` (`options` length 2 or `imageUrl: 'javascript:alert(1)'`).
