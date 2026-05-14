// routes/documentRoutes.js
const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../constants/rbac');
const upload = require('../middleware/upload');

// All document routes require authentication
router.use(protect);

router.get('/', documentController.getDocuments);
router.post('/upload', upload.single('document'), documentController.uploadDocument);
router.get('/:id', documentController.getDocument);
router.get('/:id/download', documentController.downloadDocument);
router.delete('/:id', documentController.deleteDocument);

// Verification: managers review/verify; admins inherit the same capability
router.post('/:id/verify', authorize(ROLES.MANAGER, ROLES.ADMIN), documentController.verifyDocument);

module.exports = router;
