// controllers/adminController.js
// Admin-only operations: user management and role assignment

const User = require('../models/User');
const { ALL_ROLES } = require('../constants/rbac');
const Document = require('../models/Document');

/**
 * GET /api/admin/users
 * Get all users (Admin only)
 */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password -twoFactorSecret').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

/**
 * PATCH /api/admin/users/:id/role
 * Change a user's role (Admin only)
 */
exports.updateUserRole = async (req, res) => {
  try {
    const normalized = String(role).toLowerCase();
    if (!ALL_ROLES.includes(normalized)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    // Prevent admin from demoting themselves
    if (req.params.id === req.user._id.toString() && normalized !== 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot change your own role.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: normalized },
      { new: true, runValidators: true }
    ).select('-password -twoFactorSecret');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({ success: true, message: `Role updated to '${normalized}'.`, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update role.' });
  }
};

/**
 * PATCH /api/admin/users/:id/status
 * Activate or deactivate a user account (Admin only)
 */
exports.toggleUserStatus = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: `User account ${user.isActive ? 'activated' : 'deactivated'}.`,
      isActive: user.isActive,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update user status.' });
  }
};

/**
 * DELETE /api/admin/users/:id
 * Delete a user and their documents (Admin only)
 */
exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // Soft delete all user documents
    await Document.updateMany({ owner: req.params.id }, { isDeleted: true });
    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'User and their documents deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
};

/**
 * GET /api/admin/stats
 * Get system statistics for the admin dashboard
 */
exports.getStats = async (req, res) => {
  try {
    const [totalUsers, totalDocuments, roleBreakdown, verificationBreakdown] = await Promise.all([
      User.countDocuments(),
      Document.countDocuments({ isDeleted: false }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Document.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$verificationStatus', count: { $sum: 1 } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      stats: { totalUsers, totalDocuments, roleBreakdown, verificationBreakdown },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};
