// utils/rbac.js — mirrors backend/constants/rbac.js for UI checks

export const ROLES = Object.freeze({
  USER: 'user',
  MANAGER: 'manager',
  ADMIN: 'admin',
});

export function canManageUsersAndRoles(role) {
  return role === ROLES.ADMIN;
}

export function canVerifyDocuments(role) {
  return role === ROLES.MANAGER || role === ROLES.ADMIN;
}

export function canReviewAllDocuments(role) {
  return canVerifyDocuments(role);
}

function sameActor(userId, ownerId) {
  if (userId == null || ownerId == null) return false;
  return String(userId) === String(ownerId);
}

export function canDeleteDocument(role, userId, ownerId) {
  return sameActor(userId, ownerId) || role === ROLES.ADMIN;
}
