/**
 * Build MongoDB filter query from request query params for financial records
 */
const buildRecordFilter = (query) => {
  const filter = {};

  if (query.type) {
    filter.type = query.type;
  }

  // Category filter (single or multiple)
  if (query.category) {
    const categories = Array.isArray(query.category)
      ? query.category
      : query.category.split(',').map((c) => c.trim());
    filter.category = { $in: categories };
  }

  // Date range filter
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      filter.date.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999); // Include full end day
      filter.date.$lte = end;
    }
  }

  // Amount range filter
  if (query.minAmount || query.maxAmount) {
    filter.amount = {};
    if (query.minAmount) filter.amount.$gte = parseFloat(query.minAmount);
    if (query.maxAmount) filter.amount.$lte = parseFloat(query.maxAmount);
  }

  // Currency filter
  if (query.currency) {
    filter.currency = query.currency.toUpperCase();
  }

  // Tags filter
  if (query.tags) {
    const tags = Array.isArray(query.tags)
      ? query.tags
      : query.tags.split(',').map((t) => t.trim());
    filter.tags = { $in: tags };
  }

  // Text search in description/notes
  if (query.search) {
    filter.$or = [
      { description: { $regex: query.search, $options: 'i' } },
      { notes: { $regex: query.search, $options: 'i' } },
    ];
  }

  // Month filter (format: YYYY-MM)
  if (query.month) {
    const [year, month] = query.month.split('-').map(Number);
    if (year && month) {
      filter.date = {
        $gte: new Date(year, month - 1, 1),
        $lt: new Date(year, month, 1),
      };
    }
  }

  return filter;
};


const buildPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

const buildSort = (query ) => {
  const sortableFields = ['date', 'amount', 'category', 'type', 'createdAt', 'updatedAt'];
  const sortField = sortableFields.includes(query.sortBy) ? query.sortBy : 'date';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return { [sortField]: sortOrder };
};

module.exports = {
  buildRecordFilter,
  buildPagination,
  buildSort,
};