# EXPENSE MANAGEMENT web-app

ST0526 CICD Starter Project

## Getting Started

1. Procure 2 Postgres Database (e.g. from Neon DB), one would be used for development and the other for test environment
2. Create 2 `.env` file named `.env.development` and `.env.test` both with the following content:

   ```
   DATABASE_URL=
   PORT=
   ```

   2.1 `DATABASE_URL`: Paste the connection string for development and test environment into the `.env` files respectively.
   2.2 Set PORT to `3000` for `.env.development` and `3001` for `.env.test`

3. Install dependencies: `npm install`
4. Install Excel and pdf : `npm install pdfkit xlsx`
5. Run initial Prisma migration: `npx dotenv -e .env.development -- prisma migrate dev --name init`
6. Setup database: `npm run migration:reset`
7. Setup the data for gamification feature: 
   - open the terminal in src-public-scripts folder
   - `node setup-gamification.js`
8. Start server: `npm start`
9. Run end-2-end test: `npx playwright test` 