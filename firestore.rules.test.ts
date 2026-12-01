/**
 * Adversarial Security Test Runner for PasarPMI SK Firestore Rules
 * Verifies all "Dirty Dozen" payloads from security_spec.md return PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Unverified Email Spoof',
    path: '/listings/test-listing-1',
    auth: { uid: 'userA', email_verified: false },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Seller Impersonation',
    path: '/listings/test-listing-2',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { sellerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Ghost Field Shadow Write',
    path: '/listings/test-listing-3',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { sellerId: 'userA', isVerifiedSeller: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. ID Poisoning (Invalid Characters / Length)',
    path: '/listings/bad$id!@#',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-User Private PII Read',
    path: '/users/userA/private/contact',
    auth: { uid: 'userB', email_verified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Blanket User List Scraping',
    path: '/users',
    auth: { uid: 'userB', email_verified: true },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Orphan Order Creation',
    path: '/orders/order-orphan',
    auth: { uid: 'userB', email_verified: true },
    operation: 'create',
    payload: { listingId: 'nonexistent-listing', buyerId: 'userB', sellerId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Seller Hijack on Order',
    path: '/orders/order-hijack',
    auth: { uid: 'userB', email_verified: true },
    operation: 'create',
    payload: { listingId: 'listing-owned-by-A', buyerId: 'userB', sellerId: 'userC' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Terminal Order Mutation',
    path: '/orders/order-completed',
    auth: { uid: 'userA', email_verified: true },
    operation: 'update',
    payload: { status: 'Diproses' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Buyer Price Tampering During Cancel',
    path: '/orders/order-pending',
    auth: { uid: 'userB', email_verified: true },
    operation: 'update',
    payload: { status: 'Dibatalkan', priceEur: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Unauthorized Chat Eavesdropping',
    path: '/chats/chat-1/messages',
    auth: { uid: 'userC', email_verified: true },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Client Timestamp Forgery',
    path: '/listings/test-listing-12',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { sellerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
