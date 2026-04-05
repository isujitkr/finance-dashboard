const express = require('express');
const router = express.Router();

const {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  hardDeleteRecord,
  // bulkCreateRecords,
  getCategories,
} = require('../controllers/recordController');

const { authenticate } = require('../middleware/authenticate');
const { adminOnly, anyRole, requirePermission } = require('../middleware/authorize');
const { PERMISSIONS } = require('../config/constants');

const {
  createRecordValidator,
  updateRecordValidator,
  mongoIdValidator,
  recordQueryValidator,
} = require('../validators');

// ─── All routes below require authentication ──────────────────────────────────
router.use(authenticate);

// ─── Read Routes (Viewer, Analyst, Admin) ─────────────────────────────────────

router.get(
  '/',
  requirePermission(PERMISSIONS.READ_RECORDS),
  recordQueryValidator,
  getRecords
);

router.get(
  '/:id',
  requirePermission(PERMISSIONS.READ_RECORDS),
  mongoIdValidator('id'),
  getRecordById
);

// ─── Write Routes (Admin only) ────────────────────────────────────────────────

router.post(
  '/',
  requirePermission(PERMISSIONS.CREATE_RECORDS),
  createRecordValidator,
  createRecord
);

router.patch(
  '/:id',
  requirePermission(PERMISSIONS.UPDATE_RECORDS),
  mongoIdValidator('id'),
  updateRecordValidator,
  updateRecord
);

router.delete(
  '/:id',
  requirePermission(PERMISSIONS.DELETE_RECORDS),
  mongoIdValidator('id'),
  deleteRecord
);

router.delete(
  '/:id/permanent',
  requirePermission(PERMISSIONS.DELETE_RECORDS),
  mongoIdValidator('id'),
  hardDeleteRecord
);

module.exports = router;