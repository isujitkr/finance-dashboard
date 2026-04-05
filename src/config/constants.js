const ROLES = {
  VIEWER: 'viewer',
  ANALYST: 'analyst',
  ADMIN: 'admin',
};

const PERMISSIONS = {
  READ_USERS: 'read:users',
  CREATE_USERS: 'create:users',
  UPDATE_USERS: 'update:users',
  DELETE_USERS: 'delete:users',
  MANAGE_ROLES: 'manage:roles',

  READ_RECORDS: 'read:records',
  CREATE_RECORDS: 'create:records',
  UPDATE_RECORDS: 'update:records',
  DELETE_RECORDS: 'delete:records',

  READ_DASHBOARD: 'read:dashboard',
  READ_ANALYTICS: 'read:analytics',
  READ_TRENDS: 'read:trends',
};

const ROLE_PERMISSIONS = {
  [ROLES.VIEWER]: [
    PERMISSIONS.READ_RECORDS,
    PERMISSIONS.READ_DASHBOARD,
  ],

  [ROLES.ANALYST]: [
    PERMISSIONS.READ_RECORDS,
    PERMISSIONS.READ_DASHBOARD,
    PERMISSIONS.READ_ANALYTICS,
    PERMISSIONS.READ_TRENDS,
    PERMISSIONS.READ_USERS,
  ],

  [ROLES.ADMIN]: Object.values(PERMISSIONS), // Full access
};

const RECORD_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
};

const CATEGORIES = {
  INCOME: ['salary', 'freelance', 'investment', 'rental', 'business', 'gift', 'other_income'],
  EXPENSE: ['food', 'transport', 'housing', 'utilities', 'healthcare', 'entertainment',
    'education', 'shopping', 'insurance', 'taxes', 'other_expense'],
};

const ALL_CATEGORIES = [...CATEGORIES.INCOME, ...CATEGORIES.EXPENSE];

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
};

module.exports = {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  RECORD_TYPES,
  CATEGORIES,
  ALL_CATEGORIES,
  USER_STATUS,
};