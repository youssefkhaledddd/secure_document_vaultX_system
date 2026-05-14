// constants/rbac.js
// Single source of truth for role → capability mapping

const ROLES = Object.freeze({
  USER: 'user',
  MANAGER: 'manager',
  ADMIN: 'admin',
});

const ALL_ROLES = [ROLES.USER, ROLES.MANAGER, ROLES.ADMIN];

/** Admin: manage users and roles (admin API + elevated document delete). */
function canManageUsersAndRoles(role) {
  return role === ROLES.ADMIN;
}

/** Manager + Admin: list all documents, view metadata, download for review, verify integrity. */
function canReviewAllDocuments(role) {
  return role === ROLES.MANAGER || role === ROLES.ADMIN;
}

/** POST /documents/:id/verify */
function canVerifyDocuments(role) {
  return canReviewAllDocuments(role);
}

function sameActor(userId, ownerId) {
  return String(userId) === String(ownerId);
}

/** Read single doc, list includes doc, download */
function canAccessDocumentMetadata(role, userId, ownerId) {
  return sameActor(userId, ownerId) || canReviewAllDocuments(role);
}

/** Decrypt & download file */
function canDownloadDocument(role, userId, ownerId) {
  return sameActor(userId, ownerId) || canReviewAllDocuments(role);
}

/**
 * Soft-delete: owner manages their own; only admin may remove another user's file.
 * Managers may review/verify but not delete others' documents.
 */
function canDeleteDocument(role, userId, ownerId) {
  return sameActor(userId, ownerId) || role === ROLES.ADMIN;
}

module.exports = {
  ROLES,
  ALL_ROLES,
  canManageUsersAndRoles,
  canReviewAllDocuments,
  canVerifyDocuments,
  canAccessDocumentMetadata,
  canDownloadDocument,
  canDeleteDocument,
};
