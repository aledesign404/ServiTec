# Security Specification — ServiTec Firestore Database

## 1. Data Invariants

1. **Tenant / Workshop Isolation:** Every document lives under `/workshops/{userId}` (or its direct subcollections) and carries an immutable `ownerId` equal to `request.auth.uid`. Cross-user reads, queries, writes, or deletes are strictly forbidden.
2. **Verified Identity:** Every read and write requires an authenticated user with `request.auth.token.email_verified == true`.
3. **Master Gate Parent Integrity:** Subcollection documents (`orders`, `clients`, `templates`, `accounting`, `posProducts`, `posSales`) cannot be created, read individually, updated, or deleted unless the parent `/workshops/{userId}` document exists and its `ownerId == request.auth.uid`.
4. **No Shadow Fields:** Every `create` requires exact required keys via `data.keys().hasAll(...)` and forbids extra keys via `data.keys().hasOnly(...)`. Every `update` is partitioned into named action branches using `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
5. **Temporal & Immutable Field Integrity:** `ownerId`, `id`, and `serverCreatedAt` are immutable after creation. `serverCreatedAt` must equal `request.time` on create; `serverUpdatedAt` must equal `request.time` on create and update.
6. **PII Isolation:** Client names, phones, documents, and addresses/emails inside `clients` and `orders` are only readable by the verified workshop owner.
7. **Terminal State Locking:** Once a `ServiceOrder` reaches `'Entregado'` or `'Sin reparación'`, subsequent `update` operations are rejected.
8. **Bounded Arrays & Strings:** Every `string` field enforces `.size()`, and every array (`equipmentTypes`, `photos`, `patternSequence`, `items`) enforces `.size() <= MAX` plus element type validation.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Collection | Expected Result |
|---|---------------|-------------------|-----------------|
| 1 | Unauthenticated `get` / `list` | `/workshops/{uid}/clients` | `PERMISSION_DENIED` |
| 2 | Unverified email token (`email_verified: false`) | `/workshops/{uid}/orders` | `PERMISSION_DENIED` |
| 3 | Cross-tenant `ownerId` spoofing on `create` | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 4 | Orphaned subcollection write without parent `/workshops/{uid}` | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 5 | Shadow field injection (`isAdmin: true` / `ghost: 1`) on `create` | `/workshops/{uid}/clients/{id}` | `PERMISSION_DENIED` |
| 6 | Shadow field injection on `update` | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 7 | Mutating immutable `ownerId` or `serverCreatedAt` on `update` | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 8 | Client-forged `serverUpdatedAt` timestamp (`!= request.time`) | `/workshops/{uid}/templates/{id}` | `PERMISSION_DENIED` |
| 9 | Oversized ID poisoning (`150` chars or invalid chars `../`) | `/workshops/{uid}/orders/{badId}` | `PERMISSION_DENIED` |
| 10 | Oversized string payload (`> maxLength`) | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 11 | Modifying a terminal-state order (`status == 'Entregado'`) | `/workshops/{uid}/orders/{id}` | `PERMISSION_DENIED` |
| 12 | Blanket `list` query without `where('ownerId', '==', uid)` | `/workshops/{uid}/clients` | `PERMISSION_DENIED` |
