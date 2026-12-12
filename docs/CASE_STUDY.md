# Why the budget total changed

In a monthly budget of S$100, a S$50 purchase on 31 October and a S$60 purchase on 30 November can produce two plausible totals. All-time spending is S$110. November spending is S$60. Only the latter answers how much of November's budget remains.

## Starting point

The original group app used Node.js, Express, Prisma, PostgreSQL and browser JavaScript. In the reviewed source, the server normally restricted budget progress to the selected period. The card also summed expenses by category from a separate request without dates. That creates a risk of showing all-time spending on a monthly card. The original project was inspected in source form. An incorrect live result in the submitted coursework has not been established.

The private local archive preserves the group snapshot at `a9b6a19e45e9` and the later test branch at `39b624cd7b22`. Their application and Prisma trees match. Neither is designated as the graded submission. The initial commit on this project's main branch, `857c87e`, contains five selected team-authored files for comparison. The complete school archive stays local and separate from main.

## Design decision

One module now selects the active rows and derives spending, limits and remaining balances. A separate calculation per screen was simpler to change in isolation, but it allowed category and date filters to drift. Using the same selection for the card and its drill-down makes a mismatch easy to test.

| Step | Implementation |
| --- | --- |
| 1. Record | [The editor](../src/public/app.js) collects an amount, a category and a calendar date. |
| 2. Validate | [Ledger.change](../src/public/ledger.js) checks the operation and represents money as positive integer cents. |
| 3. Save | The browser stores local workspaces separately. For accounts, [Express](../src/server.js) resolves the session and [the store](../src/models/ledgerStore.js) checks the version and applies the operation atomically. |
| 4. Reconcile | The ledger selects active rows in the period, groups them by category and reports spending without a matching budget separately. The card opens those same purchases. |

## Reproduce the boundary case

In an empty workspace, add the two Dining purchases below, then set a monthly Dining limit of S$100. Switch between October and November, open the November card and edit its sole purchase.

| Action | Used | Available | Card |
| --- | ---: | ---: | --- |
| Select October after adding S$50 on 31 October | S$50 | S$50 | 50% |
| Select November after adding S$60 on 30 November | S$60 | S$40 | 60% |
| Change the November purchase to S$120 | S$120 | −S$20 | 120%, S$20 over |
| Move the November purchase to Trash | S$0 | S$100 | 0% |

The automated checks cover this boundary in the calculation module, in Chromium and after an HTTP round trip through PostgreSQL. The database case also includes a deleted purchase and a rejected invalid edit. Another browser test places an expense on 31 October and checks the last point and table value alongside November's 30-day line.

## Limits of this version

The app returns the whole account ledger after a change. This keeps the local demo and account views consistent for a small dataset. Larger ledgers would need server-side aggregation and pagination. Browser storage can be cleared and its version check cannot guarantee atomic writes across tabs. Use the local server and PostgreSQL when testing concurrent account edits.

The app binds to loopback. It has no production hosting, bank connections, email verification or password recovery. The sample records are fictional. Test results establish behaviour on these fixtures only.
