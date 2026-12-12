# Expense Management Web App

A portfolio revamp of a four-person school project. The [original group snapshot](original/source/README.md) is preserved at `a9b6a19`. The exact graded revision remains unverified.

Track SGD expenses, see how much of each budget is left and trace the figures to individual purchases. The demo opens in November 2026 with six months of fictional transactions. No sign-in is needed.

## Try it in two minutes

The [private v1.1.0 release](https://github.com/Brandon-JWK/expense-management-web-app/releases/tag/v1.1.0) includes an offline download.

With Node.js 20.19 or later, run `npm run preview` and open `dist/Expense-Manager.html` in a browser. This builds a self-contained file using Node's built-in modules. If you already have the HTML file, open it directly.

1. **Overview** shows 57 November purchases totalling **S$2,053.50**. The eight monthly limits total S$2,700, leaving **S$646.50**.
2. Choose **Dining** in the category chart. The filtered transactions total **S$326.98**. Search for a merchant or export all matching rows, including those on later pages.
3. In **Budgets**, open Dining's **View expenses**. Select a purchase and increase its amount by S$5. Return to Overview. The monthly balance falls to **S$641.50**.
4. Open **Demo workspace** and choose **Reset demo** to restore the sample. On a phone, the workspace switcher is in the navigation menu.

## Run the local server

From the project directory, run the following commands.

```sh
npm ci
npm start
```

Open [the local app](http://127.0.0.1:3180). With no database URL, the server serves the same browser app with separate sample and personal workspaces. Local records are **unencrypted** and specific to the browser and location. Export the records you need before clearing browser storage. Use fictional data for demonstrations.

### Optional accounts

Use a fresh, dedicated PostgreSQL database and an account permitted to create tables there. Set `EXPENSE_DATABASE_URL` in the process environment to a PostgreSQL connection URL for that database. Keep credentials out of Git. Run `npm run db:generate`, `npm run db:setup` and then `npm start`. The setup command applies the checked-in migration. No coursework database or reset is needed.

Choose **Demo workspace → Create account**. Account data starts empty, with eight categories. Signing in does not import browser records. Each write checks the account and the expected ledger version in a database transaction. A second tab with stale data must reload before saving.

## How the numbers work

| Question | Rule |
| --- | --- |
| Which day counts? | The app uses Singapore calendar dates. A week starts on Monday. Every period includes its first day and stops before the next period. |
| Why can the balance differ from total limits minus total spending? | Total spending includes all active expenses. Each budget only uses the spending of its category and period. The overview reports spending outside monthly limits separately. |
| What if a limit is exceeded? | At S$120 on a S$100 limit, the card shows 120% and S$20 over. Only the progress bar stops at 100%. |
| What does a daily average mean? | Monthly spending divided by all calendar days in the selected month. Both trend lines are cumulative and each ends on its own month's last day. |
| Does editing a limit change history? | Each category has one recurring limit. Edits also change the comparison for past periods. Trash excludes purchases until restored. |

## Verification

| Command | Coverage |
| --- | --- |
| `npm test` | Amounts, dates, categories, edits, deletion, CSV escaping, HTTP behaviour and simulated private sync checks |
| `npx playwright install chromium` then `npm run test:ui` | Chromium workflows, the offline file and navigation at 320, 390, 768, 1024, 1280 and 1440 CSS pixels |
| `npm run test:db` | Account isolation, stale writes, rollback and stored dates. Skipped unless `EXPENSE_TEST_DATABASE_URL` is set |

For the database test, use a **separate disposable** database called `expense_test` on localhost with no URL parameters. In a test shell, set `EXPENSE_DATABASE_URL` to that test URL for the migration and `EXPENSE_TEST_DATABASE_URL` to the same test URL for the test. Generate the client and apply the migration as above. The test creates two random accounts and removes its fixtures on completion.

## Background and scope

The original expense tracker was a four-person school project. Brandon Kwan contributed to budget and category workflows and Playwright coverage. This private follow-up was developed with Codex assistance. It rebuilds the expense, category and budget flows, with a shared calculation module, an offline demo and optional database accounts. It covers a subset of the original product.

See [the case study](docs/CASE_STUDY.md) for the before-and-after reasoning, test evidence and limitations, and [the design brief](docs/DESIGN.md) for the screen and interaction goals.

## Screenshots

| Version | Views |
|---|---|
| Current app | [Desktop overview](docs/evidence/overview-1440.png) · [Desktop budgets](docs/evidence/budgets-1440.png) · [Mobile budgets](docs/evidence/budgets-390.png) |
| School project | [Original dashboard](original/review/original-dashboard.png) · [Original Budget Planner](original/review/original-budgets.png) |

The original captures use fictional data and simulated API responses. The school source export excludes uploaded profile photos, diagnostics and artwork with unverified redistribution rights. The original Git refs remain available in the local workspace.
