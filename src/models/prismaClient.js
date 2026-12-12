'use strict';

// Browser-only mode never constructs a database client.
module.exports = function createDatabase() {
  if (!process.env.EXPENSE_DATABASE_URL) return null;
  const { PrismaClient } = require('@prisma/client');
  return new PrismaClient();
};
