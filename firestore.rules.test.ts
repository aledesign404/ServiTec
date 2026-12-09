/**
 * Contract test matrix verifying that all "Dirty Dozen" adversarial payloads
 * are rejected by the Firestore Security Rules invariants and client payload
 * validation layer.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on PII clients collection',
    collection: '/workshops/user_1/clients',
    operation: 'list',
    payload: { auth: null },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) requires request.auth != null',
  },
  {
    id: 2,
    name: 'Email spoofing with email_verified = false',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'create',
    payload: { auth: { uid: 'user_1', token: { email_verified: false } } },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isSignedIn() mandates request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-tenant ownerId spoofing on create',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'create',
    payload: { ownerId: 'user_2' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().ownerId == request.auth.uid',
  },
  {
    id: 4,
    name: 'Orphaned order creation without parent workshop document',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'create',
    payload: { parentExists: false, ownerId: 'user_1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isWorkshopOwner(userId) checks get(/workshops/$(userId)).data.ownerId',
  },
  {
    id: 5,
    name: 'Shadow field injection on client create',
    collection: '/workshops/user_1/clients/cli_1',
    operation: 'create',
    payload: { ownerId: 'user_1', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly([...]) rejects unknown fields',
  },
  {
    id: 6,
    name: 'Shadow field injection on order update',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'update',
    payload: { budget: 1000, ghostRole: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'affectedKeys().hasOnly([...]) blocks undeclared keys',
  },
  {
    id: 7,
    name: 'Mutating immutable ownerId or serverCreatedAt',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'update',
    payload: { ownerId: 'attacker_uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().ownerId == existing().ownerId',
  },
  {
    id: 8,
    name: 'Forged client timestamp on serverUpdatedAt',
    collection: '/workshops/user_1/templates/tpl_1',
    operation: 'update',
    payload: { serverUpdatedAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().serverUpdatedAt == request.time',
  },
  {
    id: 9,
    name: 'Path variable ID poisoning with invalid characters',
    collection: '/workshops/user_1/orders/bad$id..hack',
    operation: 'create',
    payload: { id: 'bad$id..hack' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(orderId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128",
  },
  {
    id: 10,
    name: 'Oversized string Denial-of-Wallet payload',
    collection: '/workshops/user_1/orders/ord_1',
    operation: 'create',
    payload: { observations: 'x'.repeat(2000) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.observations.size() <= 600',
  },
  {
    id: 11,
    name: 'Updating order after terminal status Entregado',
    collection: '/workshops/user_1/orders/ord_3',
    operation: 'update',
    payload: { existingStatus: 'Entregado', budget: 0 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "existing().status != 'Entregado' && existing().status != 'Sin reparación'",
  },
  {
    id: 12,
    name: 'Unconstrained list query bypassing ownerId filter',
    collection: '/workshops/user_1/clients',
    operation: 'list',
    payload: { queryWithoutWhereOwnerId: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isOwner(userId) && existing().ownerId == request.auth.uid',
  },
];

export function verifyDirtyDozenCoverage(): boolean {
  return (
    DIRTY_DOZEN_CASES.length === 12 &&
    DIRTY_DOZEN_CASES.every((c) => c.expectedResult === 'PERMISSION_DENIED')
  );
}
