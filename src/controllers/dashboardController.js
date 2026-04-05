const dashboardService = require('../services/dashboardService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const getSummary = catchAsync(async (req, res) => {
  const { startDate, endDate, type, category, currency } = req.query;
  const filters = { startDate, endDate, type, category, currency };

  const summary = await dashboardService.getSummary(filters);
  sendSuccess(res, summary, 'Dashboard summary retrieved successfully.');
});

const getCategoryTotals = catchAsync(async (req, res) => {
  const { startDate, endDate, type } = req.query;
  const filters = { startDate, endDate, type };

  const data = await dashboardService.getCategoryTotals(filters);
  sendSuccess(res, data, 'Category totals retrieved successfully.');
});

const getMonthlyTrends = catchAsync(async (req, res) => {
  const { year, months } = req.query;

  if (year && (isNaN(year) || year < 2000 || year > 2100)) {
    return sendError(res, 'Year must be a valid year between 2000 and 2100.', 400);
  }

  const data = await dashboardService.getMonthlyTrends(
    year ? parseInt(year) : null,
    months ? parseInt(months) : 12
  );

  sendSuccess(res, data, 'Monthly trends retrieved successfully.');
});

const getWeeklyTrends = catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;

  const data = await dashboardService.getWeeklyTrends(startDate, endDate);
  sendSuccess(res, data, 'Weekly trends retrieved successfully.');
});

const getRecentActivity = catchAsync(async (req, res) => {
  const limit = req.query.limit;
  const data = await dashboardService.getRecentActivity(limit);
  sendSuccess(res, data, 'Recent activity retrieved successfully.');
});

const getTopCategories = catchAsync(async (req, res) => {
  const { type, limit, startDate, endDate } = req.query;
  const validType = ['income', 'expense'].includes(type) ? type : 'expense';

  const data = await dashboardService.getTopCategories(
    validType,
    parseInt(limit) || 5,
    { startDate, endDate }
  );

  sendSuccess(res, data, `Top ${validType} categories retrieved successfully.`);
});

const getDailyBreakdown = catchAsync(async (req, res) => {
  const { year, month } = req.params;

  const y = parseInt(year);
  const m = parseInt(month);

  if (isNaN(y) || isNaN(m) || m < 1 || m > 12) {
    return sendError(res, 'Invalid year or month. Month must be between 1 and 12.', 400);
  }

  const data = await dashboardService.getDailyBreakdown(y, m);
  sendSuccess(res, data, `Daily breakdown for ${y}-${String(m).padStart(2, '0')} retrieved successfully.`);
});

const comparePeriods = catchAsync(async (req, res) => {
  const { period1Start, period1End, period2Start, period2End } = req.query;

  if (!period1Start || !period1End || !period2Start || !period2End) {
    return sendError(
      res,
      'All four parameters are required: period1Start, period1End, period2Start, period2End.',
      400
    );
  }

  const data = await dashboardService.getPeriodComparison(
    period1Start, period1End,
    period2Start, period2End
  );

  sendSuccess(res, data, 'Period comparison retrieved successfully.');
});

module.exports = {
  getSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
  getDailyBreakdown,
  comparePeriods,
};