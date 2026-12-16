/**
 * Security Rules Specification Verification Tests (Dirty Dozen)
 * Run against Firebase Rules Unit Testing emulator when available.
 */
export const dirtyDozenCases = [
  { name: '1. Cross-tenant user profile read denied', path: 'users/userA', actor: 'userB', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: '2. Blanket user collection list denied', path: 'users', actor: 'userA', op: 'list', expected: 'PERMISSION_DENIED' },
  { name: '3. Cross-tenant grade creation denied', path: 'users/userA/grades/g1', actor: 'userB', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '4. Unverified email write denied', path: 'users/userA/subjects/s1', actor: 'userA_unverified', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '5. Shadow field injection rejected by hasOnly', path: 'users/userA/subjects/s1', actor: 'userA', op: 'create', extraField: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: '6. Out-of-range grade value (6) rejected', path: 'users/userA/grades/g1', actor: 'userA', op: 'create', value: 6, expected: 'PERMISSION_DENIED' },
  { name: '7. Orphaned grade subjectId rejected', path: 'users/userA/grades/g1', actor: 'userA', op: 'create', subjectId: 'nonexistent', expected: 'PERMISSION_DENIED' },
  { name: '8. ID poisoning (>128 chars) rejected', path: 'users/userA/tasks/' + 'a'.repeat(130), actor: 'userA', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '9. Oversized payload string rejected', path: 'users/userA/notes/n1', actor: 'userA', op: 'create', contentLength: 20000, expected: 'PERMISSION_DENIED' },
  { name: '10. Immutable userId tampering rejected', path: 'users/userA/grades/g1', actor: 'userA', op: 'update', userId: 'userB', expected: 'PERMISSION_DENIED' },
  { name: '11. Client-forged createdAt timestamp rejected', path: 'users/userA/grades/g1', actor: 'userA', op: 'create', forgedTimestamp: true, expected: 'PERMISSION_DENIED' },
  { name: '12. Cross-tenant subcollection list denied', path: 'users/userA/tasks', actor: 'userB', op: 'list', expected: 'PERMISSION_DENIED' }
];
