# Security Specification — মুদি খাতা POS

## 1. Data Invariants
1. Every document lives under `/stores/{ownerId}` and carries an immutable `ownerId` matching both the path wildcard `ownerId` and `request.auth.uid`.
2. All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. Every single-document path ID (`ownerId`, `productId`, `customerId`, `saleId`, `paymentId`, `expenseId`) matches `^[a-zA-Z0-9_\-]+$` and is at most 128 characters.
4. No shadow/unknown fields are allowed on create (`hasAll` + `hasOnly`), and updates use strict `affectedKeys().hasOnly(...)` action branches preceded by `isValid[Entity](incoming())`.
5. `createdAt` is strictly equal to `request.time` on creation and immutable on update; `updatedAt` equals `request.time` on creation and update.
6. Customer PII (`phone`, `address`) is isolated strictly to the owning store account (`request.auth.uid == ownerId`).
7. Sale documents have bounded line items (`items.size() > 0 && items.size() <= 50`) and terminal state locking once `status == 'voided'`.
8. `duePayments` documents require the referenced customer document to exist under `/stores/{ownerId}/customers/{customerId}` and are immutable after creation (only owner can delete if correcting an error).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/stores/owner1/products` -> DENIED (`isSignedIn()` false).
2. Email unverified token writing to `/stores/owner1` -> DENIED (`email_verified == true` false).
3. Cross-tenant read: `userB` listing `/stores/userA/customers` -> DENIED (`request.auth.uid == ownerId` false).
4. Identity spoofing: `userA` creating product under `/stores/userA/products/p1` with `ownerId: "userB"` -> DENIED.
5. Shadow field injection: creating a product with extra field `isAdmin: true` -> DENIED (`hasOnly` rejects).
6. ID poisoning: creating product with document ID containing spaces or >128 chars -> DENIED (`isValidId` rejects).
7. Negative price/value poisoning: setting `sellPrice: -100` or `stock: "lots"` -> DENIED (`isValidProduct` rejects).
8. Client timestamp tampering: creating sale with `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp -> DENIED (`request.time` check rejects).
9. Unbounded array DoS: creating sale with 51+ line items -> DENIED (`items.size() <= 50` rejects).
10. Terminal state bypass: updating a sale whose `existing().status == 'voided'` back to `'completed'` -> DENIED.
11. Orphaned due payment: creating `duePayments/pay1` pointing to non-existent `customerId: "ghost"` -> DENIED (`exists(...)` check rejects).
12. Value poisoning on allowed update key: updating `storeName` on `/stores/userA` to a 500-char string -> DENIED (`isValidStore` rejects).
