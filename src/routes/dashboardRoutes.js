const express = require('express');
const router = express.Router();

const {
  getSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
  getDailyBreakdown,
  comparePeriods,
} = require('../controllers/dashboardController');

const { authenticate } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/authorize');
const { PERMISSIONS } = require('../config/constants');

router.use(authenticate);

// ─── Viewer+ Routes ───────────────────────────────────────────────────────────

router.get(
  '/summary',
  requirePermission(PERMISSIONS.READ_DASHBOARD),
  getSummary
);

router.get(
  '/activity',
  requirePermission(PERMISSIONS.READ_DASHBOARD),
  getRecentActivity
);

// ─── Analyst+ Routes ──────────────────────────────────────────────────────────

router.get(
  '/categories',
  requirePermission(PERMISSIONS.READ_ANALYTICS),
  getCategoryTotals
);

router.get(
  '/top-categories',
  requirePermission(PERMISSIONS.READ_ANALYTICS),
  getTopCategories
);

router.get(
  '/trends/monthly',
  requirePermission(PERMISSIONS.READ_TRENDS),
  getMonthlyTrends
);

router.get(
  '/trends/weekly',
  requirePermission(PERMISSIONS.READ_TRENDS),
  getWeeklyTrends
);

router.get(
  '/daily/:year/:month',
  requirePermission(PERMISSIONS.READ_ANALYTICS),
  getDailyBreakdown
);

router.get(
  '/compare',
  requirePermission(PERMISSIONS.READ_ANALYTICS),
  comparePeriods
);

module.exports = router;