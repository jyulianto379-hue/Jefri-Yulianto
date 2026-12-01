# Security Specification — PasarPMI SK

## 1. Data Invariants
1. **PII Isolation**: User emails, WhatsApp numbers, and Slovak postal codes (`PSČ`) live strictly in `/users/{userId}/private/{infoId}` (owner-only) or inside `/orders/{orderId}` (participant-only: `buyerId` or `sellerId`). Public `/users/{userId}` and `/listings/{listingId}` contain zero PII.
2. **Identity Integrity**: Every write requires `request.auth != null && request.auth.token.email_verified == true`. Creator/owner/sender UID fields (`uid`, `sellerId`, `buyerId`, `senderId`, `userId`) must strictly equal `request.auth.uid` on creation and remain immutable afterward.
3. **Relational Integrity**:
   - A `Favorite` (`/users/{userId}/favorites/{listingId}`) cannot exist without an existing parent listing `/listings/{listingId}`.
   - An `Order` cannot be created unless `/listings/{listingId}` exists, `sellerId` matches the listing's `sellerId`, and `buyerId != sellerId`.
   - A `Chat` cannot be created unless `/listings/{listingId}` exists, `sellerId` matches the listing's `sellerId`, and `buyerId != sellerId`.
   - A `ChatMessage` (`/chats/{chatId}/messages/{messageId}`) requires the parent `/chats/{chatId}` document to exist and `request.auth.uid` to be a current participant (`buyerId` or `sellerId`) of that parent chat.
4. **Terminal State Locking**:
   - Once an `Order` reaches `'Selesai'` or `'Dibatalkan'`, no further updates are permitted.
   - Once a `Listing` reaches `'Terjual'`, its status cannot revert or be modified.
5. **Temporal Integrity**: All `createdAt` (on create) and `updatedAt` (on create/update) fields must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempts to create a listing -> `PERMISSION_DENIED`.
2. **Seller Impersonation**: User A creates a listing with `sellerId: "userB"` -> `PERMISSION_DENIED`.
3. **Ghost Field / Shadow Write on Listing**: User A creates a listing with an extra `isVerifiedSeller: true` key -> `PERMISSION_DENIED`.
4. **ID Poisoning**: User attempts to write `/listings/<200-char-invalid-id!@#>` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read**: User B attempts `get` on `/users/userA/private/contact` -> `PERMISSION_DENIED`.
6. **Blanket User List Scraping**: User B attempts `list` on `/users` -> `PERMISSION_DENIED`.
7. **Orphan Order Creation**: Buyer creates an order pointing to a non-existent `listingId` -> `PERMISSION_DENIED`.
8. **Self-Order Fraud / Seller Hijack**: Buyer creates an order with `sellerId` different from the actual listing owner -> `PERMISSION_DENIED`.
9. **Terminal Order Mutation**: Seller attempts to change an order whose `status` is `'Selesai'` back to `'Diproses'` -> `PERMISSION_DENIED`.
10. **Buyer Price Tampering**: Buyer updates `priceEur` on an existing `Order` during cancellation -> `PERMISSION_DENIED`.
11. **Unauthorized Chat Eavesdropping**: User C (neither buyer nor seller) attempts `get` or `list` on `/chats/{chatId}/messages` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User creates a listing with `createdAt` set to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
