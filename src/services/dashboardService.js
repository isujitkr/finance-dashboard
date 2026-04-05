const FinancialRecord = require('../models/FinancialRecord');

class DashboardService {
  async getSummary(filters = {}) {
    const matchStage = this._buildMatchStage(filters);

    const result = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
          minAmount: { $min: '$amount' },
          maxAmount: { $max: '$amount' },
        },
      },
    ]);

    const summary = {
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      incomeCount: 0,
      expenseCount: 0,
      avgIncomeAmount: 0,
      avgExpenseAmount: 0,
    };

    result.forEach((item) => {
      if (item._id === 'income') {
        summary.totalIncome = parseFloat(item.total.toFixed(2));
        summary.incomeCount = item.count;
        summary.avgIncomeAmount = parseFloat(item.avgAmount.toFixed(2));
      } else if (item._id === 'expense') {
        summary.totalExpenses = parseFloat(item.total.toFixed(2));
        summary.expenseCount = item.count;
        summary.avgExpenseAmount = parseFloat(item.avgAmount.toFixed(2));
      }
    });

    summary.netBalance = parseFloat(
      (summary.totalIncome - summary.totalExpenses).toFixed(2)
    );
    summary.totalTransactions = summary.incomeCount + summary.expenseCount;
    summary.savingsRate = summary.totalIncome > 0
      ? parseFloat(((summary.netBalance / summary.totalIncome) * 100).toFixed(2))
      : 0;

    return summary;
  }

  async getCategoryTotals(filters = {}) {
    const matchStage = this._buildMatchStage(filters);

    const result = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
        },
      },
      { $sort: { total: -1 } },
      {
        $group: {
          _id: '$_id.type',
          categories: {
            $push: {
              category: '$_id.category',
              total: { $round: ['$total', 2] },
              count: '$count',
              avgAmount: { $round: ['$avgAmount', 2] },
            },
          },
          typeTotal: { $sum: '$total' },
        },
      },
    ]);

    const formatted = { income: [], expense: [] };
    result.forEach((item) => {
      formatted[item._id] = item.categories;
    });

    return formatted;
  }

  async getMonthlyTrends(year, months = 12) {
    const startDate = year
      ? new Date(year, 0, 1)
      : new Date(new Date().setMonth(new Date().getMonth() - months + 1, 1));

    const result = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      {
        $group: {
          _id: { year: '$_id.year', month: '$_id.month' },
          entries: {
            $push: {
              type: '$_id.type',
              total: { $round: ['$total', 2] },
              count: '$count',
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Format into a clean monthly structure
    return result.map((item) => {
      const monthData = {
        year: item._id.year,
        month: item._id.month,
        monthLabel: new Date(item._id.year, item._id.month - 1, 1).toLocaleString('default', {
          month: 'long',
          year: 'numeric',
        }),
        income: 0,
        expenses: 0,
        netBalance: 0,
        incomeCount: 0,
        expenseCount: 0,
      };

      item.entries.forEach((e) => {
        if (e.type === 'income') {
          monthData.income = e.total;
          monthData.incomeCount = e.count;
        } else {
          monthData.expenses = e.total;
          monthData.expenseCount = e.count;
        }
      });

      monthData.netBalance = parseFloat(
        (monthData.income - monthData.expenses).toFixed(2)
      );

      return monthData;
    });
  }

  async getWeeklyTrends(startDate, endDate) {
    const start = startDate ? new Date(startDate) : new Date(new Date().setDate(1));
    const end = endDate ? new Date(endDate) : new Date();

    const result = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            week: { $week: '$date' },
            year: { $year: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
      {
        $group: {
          _id: { week: '$_id.week', year: '$_id.year' },
          entries: {
            $push: {
              type: '$_id.type',
              total: { $round: ['$total', 2] },
              count: '$count',
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]);

    return result.map((item) => {
      const weekData = {
        year: item._id.year,
        week: item._id.week,
        income: 0,
        expenses: 0,
        netBalance: 0,
      };

      item.entries.forEach((e) => {
        if (e.type === 'income') weekData.income = e.total;
        else weekData.expenses = e.total;
      });

      weekData.netBalance = parseFloat(
        (weekData.income - weekData.expenses).toFixed(2)
      );

      return weekData;
    });
  }

  async getRecentActivity(limit = 10) {
    const records = await FinancialRecord.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('createdBy', 'firstName lastName email')
      .select('amount type category date description createdAt createdBy currency')
      .lean();

    return records;
  }

  async getTopCategories(type = 'expense', limit = 5, filters = {}) {
    const matchStage = {
      ...this._buildMatchStage(filters),
      type,
    };

    const result = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
        },
      },
      { $sort: { total: -1 } },
      { $limit: Math.min(limit, 20) },
      {
        $project: {
          category: '$_id',
          total: { $round: ['$total', 2] },
          count: 1,
          avgAmount: { $round: ['$avgAmount', 2] },
          _id: 0,
        },
      },
    ]);

    return result;
  }

  async getDailyBreakdown(year, month) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const result = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            day: { $dayOfMonth: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.day': 1 } },
    ]);

    const daysInMonth = new Date(year, month, 0).getDate();
    const dayMap = {};

    for (let d = 1; d <= daysInMonth; d++) {
      dayMap[d] = { day: d, income: 0, expenses: 0, netBalance: 0 };
    }

    result.forEach((item) => {
      const day = item._id.day;
      if (item._id.type === 'income') {
        dayMap[day].income = parseFloat(item.total.toFixed(2));
      } else {
        dayMap[day].expenses = parseFloat(item.total.toFixed(2));
      }
      dayMap[day].netBalance = parseFloat(
        (dayMap[day].income - dayMap[day].expenses).toFixed(2)
      );
    });

    return Object.values(dayMap);
  }

  async getPeriodComparison(period1Start, period1End, period2Start, period2End) {
    const getPeriodSummary = async (start, end) => {
      const result = await FinancialRecord.aggregate([
        {
          $match: {
            isDeleted: { $ne: true },
            date: { $gte: new Date(start), $lte: new Date(end) },
          },
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]);

      const summary = { income: 0, expenses: 0, netBalance: 0, transactions: 0 };
      result.forEach((r) => {
        if (r._id === 'income') { summary.income = r.total; summary.transactions += r.count; }
        else { summary.expenses = r.total; summary.transactions += r.count; }
      });
      summary.netBalance = parseFloat((summary.income - summary.expenses).toFixed(2));
      return summary;
    };

    const [period1, period2] = await Promise.all([
      getPeriodSummary(period1Start, period1End),
      getPeriodSummary(period2Start, period2End),
    ]);

    const changes = {
      income: this._calcChange(period1.income, period2.income),
      expenses: this._calcChange(period1.expenses, period2.expenses),
      netBalance: this._calcChange(period1.netBalance, period2.netBalance),
      transactions: this._calcChange(period1.transactions, period2.transactions),
    };

    return {
      period1: { start: period1Start, end: period1End, ...period1 },
      period2: { start: period2Start, end: period2End, ...period2 },
      changes,
    };
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────────

  _buildMatchStage(filters) {
    const match = { isDeleted: { $ne: true } };

    if (filters.startDate || filters.endDate) {
      match.date = {};
      if (filters.startDate) match.date.$gte = new Date(filters.startDate);
      if (filters.endDate) match.date.$lte = new Date(filters.endDate);
    }

    if (filters.type) match.type = filters.type;
    if (filters.category) match.category = filters.category;
    if (filters.currency) match.currency = filters.currency.toUpperCase();

    return match;
  }

  _calcChange(oldVal, newVal) {
    if (oldVal === 0) return newVal > 0 ? 100 : 0;
    const change = ((newVal - oldVal) / Math.abs(oldVal)) * 100;
    return parseFloat(change.toFixed(2));
  }
}

module.exports = new DashboardService();