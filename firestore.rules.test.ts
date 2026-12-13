/**
 * Phase 0 Security Test Specification for SUNN Firestore Rules.
 * Verifies that all 12 "Dirty Dozen" attack payloads receive PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: { uid: string; email: string; email_verified: boolean };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  { id: 1, name: 'PII Cross-Read Attack', actor: { uid: 'studentB', email: 'b@sunn.edu.ph', email_verified: true }, operation: 'get', path: '/students/studentA', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Identity Spoofing on Create', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/students/studentA', payload: { uid: 'studentB' }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow Field Role Escalation', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/students/studentA', payload: { uid: 'studentA', isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Write', actor: { uid: 'unverified1', email: 'u@example.com', email_verified: false }, operation: 'create', path: '/students/unverified1', payload: { uid: 'unverified1' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Orphaned Enrollment Write', actor: { uid: 'orphan1', email: 'o@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/students/orphan1/enrollments/2026-1', payload: { uid: 'orphan1', termId: '2026-1' }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Client-Spoofed Timestamp', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/students/studentA', payload: { uid: 'studentA', createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Immutable UID Mutation', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'update', path: '/students/studentA', payload: { uid: 'studentZ' }, expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning on Registrar Ticket', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/registrarTickets/bad$ticket!id', payload: { uid: 'studentA' }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value Poisoning Over Max Length', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'update', path: '/students/studentA', payload: { fullName: 'A'.repeat(250) }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Ticket Status Shortcutting', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/registrarTickets/TKT-10001', payload: { uid: 'studentA', status: 'resolved' }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal State Ticket Mutation', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'update', path: '/registrarTickets/TKT-RESOLVED', payload: { status: 'open' }, expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Self-Assigned Admin Escalation', actor: { uid: 'studentA', email: 'a@sunn.edu.ph', email_verified: true }, operation: 'create', path: '/admins/studentA', payload: { uid: 'studentA' }, expected: 'PERMISSION_DENIED' },
];
