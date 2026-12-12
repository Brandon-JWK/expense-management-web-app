const path = require('path');
require("./cron"); // make sure cron runs alongside your server

// Load .env.test for tests, otherwise load .env
const envFile = process.env.NODE_ENV === 'test' 
  ? '.env.test' 
  : '.env';

require('dotenv').config({
  path: path.resolve(process.cwd(), envFile),
});

console.log('='.repeat(50));
console.log('SERVER STARTING');
console.log('Environment:', process.env.NODE_ENV);
console.log('Loading env file:', envFile);
console.log('DATABASE_URL loaded?', !!process.env.DATABASE_URL);
console.log('='.repeat(50));

const app = require('./app');

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`✓ Server listening on port ${port}`);
  console.log(`✓ Server ready at http://localhost:${port}`);
});

// Graceful shutdown for Playwright
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Handle Windows Ctrl+C
if (process.platform === 'win32') {
  require('readline')
    .createInterface({
      input: process.stdin,
      output: process.stdout
    })
    .on('SIGINT', () => {
      process.emit('SIGINT');
    });
}