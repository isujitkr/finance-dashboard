const FinancialRecord = require('../models/FinancialRecord');
const AppError = require('../utils/AppError');
const { ROLES, CATEGORIES } = require('../config/constants');
const { buildRecordFilter, buildPagination, buildSort } = require('../utils/queryBuilder');
const { canModifyResource } = require('../middleware/authorize');

class FinancialRecordService {

  async createRecord(data, userId) {
    const validCategories =
      data.type === 'income' ? CATEGORIES.INCOME : CATEGORIES.EXPENSE;

    if (!validCategories.includes(data.category)) {
      throw new AppError(
        `Category "${data.category}" is not valid for type "${data.type}". ` +
        `Valid categories: ${validCategories.join(', ')}`,
        400
      );
    }

    const record = await FinancialRecord.create({
      ...data,
      createdBy: userId,
    });

    return record;
  }

  async getRecords(queryParams) {
    const filter = buildRecordFilter(queryParams);
    const { page, limit, skip } = buildPagination(queryParams);
    const sort = buildSort(queryParams);

    const [records, total] = await Promise.all([
      FinancialRecord.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'firstName lastName email role')
        .populate('updatedBy', 'firstName lastName email')
        .lean(),
      FinancialRecord.countDocuments(filter),
    ]);

    return { records, total, page, limit };
  }

  async getRecordById(recordId) {
    const record = await FinancialRecord.findById(recordId)
      .populate('createdBy', 'firstName lastName email role')
      .populate('updatedBy', 'firstName lastName email');

    if (!record) {
      throw new AppError('Financial record not found.', 404);
    }

    return record;
  }

  async updateRecord(recordId, updates, requestingUser) {
    const record = await FinancialRecord.findById(recordId);

    if (!record) {
      throw new AppError('Financial record not found.', 404);
    }

    const isAuthorized = canModifyResource(record.createdBy, requestingUser);

    if (!isAuthorized) {
      throw new AppError('You do not have permission to update this record.', 403);
    }

    const newType = updates.type || record.type;
    const newCategory = updates.category || record.category;
    const validCategories =
      newType === 'income' ? CATEGORIES.INCOME : CATEGORIES.EXPENSE;

    if (!validCategories.includes(newCategory)) {
      throw new AppError(
        `Category "${newCategory}" is not valid for type "${newType}". ` +
        `Valid categories: ${validCategories.join(', ')}`,
        400
      );
    }

    const allowedUpdates = [
      'amount', 'type', 'category', 'date', 'description',
      'currency', 'isRecurring', 'recurringFrequency',
    ];

    allowedUpdates.forEach((field) => {
      if (updates[field] !== undefined) {
        record[field] = updates[field];
      }
    });

    record.updatedBy = requestingUser._id;
    await record.save();

    return record.populate('createdBy', 'firstName lastName email');
  }

  async deleteRecord(recordId, requestingUser) {
    const record = await FinancialRecord.findById(recordId).select('+isDeleted');

    if (!record) {
      throw new AppError('Financial record not found.', 404);
    }

    const isAdmin = requestingUser.role === ROLES.ADMIN;
    const isCreator = record.createdBy.toString() === requestingUser._id.toString();

    if (!isAdmin && !isCreator) {
      throw new AppError('You do not have permission to delete this record.', 403);
    }

    // Soft delete
    record.isDeleted = true;
    record.deletedAt = new Date();
    record.deletedBy = requestingUser._id;
    await record.save();

    return { message: 'Record deleted successfully.' };
  }

  async hardDeleteRecord(recordId) {
    const result = await FinancialRecord.findByIdAndDelete(recordId);
    if (!result) {
      throw new AppError('Financial record not found.', 404);
    }
    return { message: 'Record permanently deleted.' };
  }
}

module.exports = new FinancialRecordService();