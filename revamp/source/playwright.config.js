const {defineConfig}=require('@playwright/test');
const path=require('node:path');
const os=require('node:os');
// A synced workspace may lock a previous run's screenshots during cleanup.
if(!/^[a-f0-9-]{36}$/.test(process.env.EXPENSE_RUN_ID || '')) {
  process.env.EXPENSE_RUN_ID = require('node:crypto').randomUUID();
}
module.exports=defineConfig({
  outputDir:path.join(os.tmpdir(),'expense-management-tests',process.env.EXPENSE_RUN_ID),
  testDir:'./tests',testMatch:'**/*.spec.js',workers:1,timeout:20000,
  use:{browserName:'chromium',screenshot:'only-on-failure'}
});
