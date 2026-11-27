# Nearby Price — Firestore Security Specification

## 1. Data Invariants

1. **PII Isolation**: Customer and shop-owner personal profiles (`/profiles/{uid}`) containing emails and personal phone numbers are readable only by the profile owner or an administrator. Public shop documents (`/shops/{shopId}`) only expose business contact details once `status == 'approved'`.
2. **No Self-Promoted Admins**: Users creating `/profiles/{uid}` can only assign `role` to `'customer'` or `'shop_owner'`. Administrator status is determined strictly by the `/admins/{uid}` registry or verified bootstrapped admin identity (`kowsalya091226@gmail.com` with `email_verified == true`).
3. **Approval Gate for Shops & Prices**: Shop owners can only create shops with `status == 'pending'`. Only administrators can transition a shop or price to `'approved'` or `'rejected'`. Whenever a shop owner updates a price, `status` must revert to `'pending'` for admin re-approval.
4. **Relational Ownership**: A shop price (`/shop_prices/{priceId}`) can only be created by the verified owner of the referenced `/shops/{shopId}` document (`get(...).data.ownerUid == request.auth.uid`).
5. **Shopping List Master Gate**: Items under `/shopping_lists/{listId}/items/{itemId}` require ownership of the parent list (`/shopping_lists/{listId}`), and list queries enforce `resource.data.ownerUid == request.auth.uid`.
6. **Temporal & Structural Integrity**: Every document enforces strict `keys().hasAll(...)` and `keys().hasOnly(...)` on creation, `affectedKeys().hasOnly(...)` on update, immutable `createdAt`/`ownerUid`, server timestamp `request.time` validation, and bounded string/number limits.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Admin Escalation**: Creating `/profiles/{uid}` with `{ uid, role: "admin", ... }` as a regular user -> **REJECTED** (`role in ['customer', 'shop_owner']`).
2. **Role Mutation Shadow Update**: Updating `/profiles/{uid}` with `{ role: "admin" }` -> **REJECTED** (`affectedKeys().hasOnly(...)` excludes `role` and `incoming().role == existing().role`).
3. **Ghost Field Injection on Shop Create**: Creating `/shops/shop1` with `{ ..., isVerified: true }` -> **REJECTED** (`keys().hasOnly(...)` blocks unknown fields).
4. **Pre-Approved Shop Bypass**: Shop owner creating `/shops/shop1` with `{ status: "approved" }` -> **REJECTED** (`incoming().status == 'pending'`).
5. **Shop Approval Self-Transition**: Shop owner updating `/shops/shop1` with `{ status: "approved" }` -> **REJECTED** (`incoming().status == existing().status` for non-admins).
6. **Orphaned / Hijacked Shop Price**: User A creating `/shop_prices/p1` referencing User B's `shopId` -> **REJECTED** (`get(/shops/$(shopId)).data.ownerUid == request.auth.uid`).
7. **Unverified Email Spoofing**: Unverified user (`email_verified: false`) attempting write or spoofed admin check -> **REJECTED** (`request.auth.token.email_verified == true`).
8. **Negative or Extreme Price Poisoning**: Creating `/shop_prices/p1` with `price: -50` or `price: 9999999` -> **REJECTED** (`price > 0 && price <= 100000`).
9. **Oversized Path ID Poisoning**: Creating `/shops/<200-char-invalid-id>` -> **REJECTED** (`isValidId(shopId)`).
10. **Customer PII Blanket Read**: User A reading `/profiles/{userB}` -> **REJECTED** (`isOwner(uid) || isAdmin()`).
11. **Backdated Timestamp Spoofing**: Creating `/shop_prices/p1` with `createdAt` != `request.time` -> **REJECTED** (`incoming().createdAt == request.time`).
12. **Unfiltered Pending Shop Scraping**: Anonymous user listing `/shops` without `status == 'approved'` filter -> **REJECTED** (`resource.data.status == 'approved'`).
