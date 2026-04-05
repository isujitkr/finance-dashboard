const recordService = require('../services/recordService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, sendCreated, sendPaginated } = require('../utils/apiResponse');
const { CATEGORIES } = require('../config/constants');

const createRecord = catchAsync(async (req, res) => {
  const record = await recordService.createRecord(req.body, req.user._id);
  sendCreated(res, record, 'Financial record created successfully.');
});

const getRecords = catchAsync(async (req, res) => {
  const result = await recordService.getRecords(req.query);

  sendPaginated(res, result.records, {
    total: result.total,
    page: result.page,
    limit: result.limit,
  }, 'Financial records retrieved successfully.');
});

const getRecordById = catchAsync(async (req, res) => {
  const record = await recordService.getRecordById(req.params.id);
  sendSuccess(res, record, 'Financial record retrieved successfully.');
});

const updateRecord = catchAsync(async (req, res) => {
  const record = await recordService.updateRecord(req.params.id, req.body, req.user);
  sendSuccess(res, record, 'Financial record updated successfully.');
});

const deleteRecord = catchAsync(async (req, res) => {
  const result = await recordService.deleteRecord(req.params.id, req.user);
  sendSuccess(res, null, result.message);
});

const hardDeleteRecord = catchAsync(async (req, res) => {
  const result = await recordService.hardDeleteRecord(req.params.id);
  sendSuccess(res, null, result.message);
});

const getCategories = catchAsync(async (req, res) => {
  sendSuccess(res, CATEGORIES, 'Categories retrieved successfully.');
});

module.exports = {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  hardDeleteRecord,
  getCategories,
};