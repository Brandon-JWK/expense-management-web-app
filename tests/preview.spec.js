const {test,expect}=require('@playwright/test');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');

test('the portable file works offline with no server requests',async({page,context})=>{
  const root=resolve(__dirname,'..');
  execFileSync(process.execPath,['scripts/preview.js'],{cwd:root});
  const file=resolve(root,'dist/Expense-Manager.html');
  const network=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await expect(page.locator('.metrics')).toContainText('S$646.50');
  await page.getByRole('button',{name:'Add expense'}).click();
  await page.getByLabel('Description').fill('Test meal');
  await page.getByLabel('Amount (SGD)').fill('6.50');
  await page.getByRole('button',{name:'Save expense'}).click();
  await expect(page.locator('.metrics')).toContainText('S$640.00');
  await page.reload();
  await expect(page.locator('.history')).toContainText('Test meal');
  await page.locator('.profile').click();
  await page.getByRole('button',{name:'Reset demo'}).click();
  await page.getByRole('button',{name:'Reset demo'}).click();
  await expect(page.locator('.metrics')).toContainText('S$646.50');
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});
