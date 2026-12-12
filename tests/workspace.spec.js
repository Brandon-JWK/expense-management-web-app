const { test,expect }=require('@playwright/test');
const {readFileSync}=require('node:fs');
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const click=(p,name)=>button(p,name).click();
const input=(p,name,value)=>p.locator('[name="'+name+'"]').fill(value);
let app,base;
test.beforeAll(async()=>{
  app=require('../src/server')().listen(0,'127.0.0.1');
  await require('node:events').once(app,'listening');
  base='http://127.0.0.1:'+app.address().port;
});
test.afterAll(async()=>{if(app)await new Promise(resolve=>app.close(resolve));});
test.beforeEach(async({page:p})=>{
  await p.goto(base);
  await expect(p.locator('h1')).toHaveText('Overview');
});
test('dashboard totals, month switch and accessible trend data',async({page:p})=>{
  await expect(p.locator('.metrics')).toContainText('S$646.50');
  await expect(p.locator('.metrics')).toContainText('S$2,053.50');
  await click(p,'View data');
  await expect(p.locator('tbody tr').last()).toContainText('31');
  await p.keyboard.press('Escape');
  await click(p,'Next month');
  await expect(p.locator('.history')).toContainText('No expenses');
  await expect(p.locator('.metrics')).toContainText('No expenses recorded');
  await expect(p.locator('.metrics')).not.toContainText('100.0%');
  await click(p,'Previous month');
  await p.locator('.keyitem').filter({hasText:'Dining'}).click();
  await expect(p.locator('#filter')).toHaveValue('cat0');
  await expect(p.locator('.results')).toContainText('S$326.98');
});
test('the final day of the longer month appears on the plot and in the table',async({page:p})=>{
  await click(p,'Add expense');
  await input(p,'name','End of month');
  await input(p,'amount','5');
  await input(p,'date','2026-10-31');
  await click(p,'Save expense');
  await click(p,'Next month');
  const line=p.locator('.plot path[stroke-dasharray]');
  const points=(await line.getAttribute('d')).split(' L');
  expect(points).toHaveLength(31);
  expect(points.at(-1).split(',')[1]).not.toEqual(points.at(-2).split(',')[1]);
  await click(p,'View data');
  await expect(p.locator('tbody tr').last()).toContainText('S$1,975.43');
  await p.keyboard.press('Escape');
  await click(p,'Next month');
  expect((await line.getAttribute('d')).split(' L')).toHaveLength(30);
});
test('the grouped category total drills into exactly its component expenses',async({page:p})=>{
  await p.locator('.keyitem').filter({hasText:'Others'}).click();
  await expect(p.locator('dialog')).toContainText('S$103.81');
  await expect(p.locator('dialog .item')).toHaveCount(2);
  await p.locator('dialog .item').filter({hasText:'Health'}).click();
  await expect(p.locator('#filter')).toHaveValue('cat5');
  await expect(p.locator('.results')).toContainText('S$34.97');
});
test('the budget card and drill-down agree across month boundaries and overruns',async({page:p})=>{
  await p.locator('.profile').click();await click(p,'Open personal workspace');
  for(const [name,amount,date] of [['October','50','2026-10-31'],['November','60','2026-11-30']]){
    await click(p,'Add expense');
    await input(p,'name',name);
    await input(p,'amount',amount);
    await input(p,'date',date);
    await click(p,'Save expense');
  }
  await click(p,'Budgets');await click(p,'Set budget');
  await input(p,'amount','100');await click(p,'Save budget');
  const card=p.locator('.tile');
  await expect(card).toContainText('S$60.00 of S$100.00');
  await expect(card).toContainText('60%');
  await expect(card).toContainText('S$40.00 left');
  await click(p,'View expenses');
  await expect(p.locator('dialog .item')).toHaveCount(1);
  await p.locator('dialog .item').filter({hasText:'November'}).click();
  await input(p,'amount','120');await click(p,'Save expense');
  await expect(card).toContainText('120%');
  await expect(card).toContainText('S$20.00 over');
  await click(p,'Previous month');
  await expect(card).toContainText('S$50.00 left');
});
test('add, validate, edit, trash, undo and restore after reload',async({page:p})=>{
  await click(p,'Add expense');
  await input(p,'name','Sample laksa');
  await input(p,'amount','0');
  await click(p,'Save expense');
  await expect(p.locator('#error')).toContainText('greater than zero');
  await input(p,'amount','4.10');
  await click(p,'Save expense');
  const row=p.locator('button.entry').filter({hasText:'Sample laksa'});
  await expect(row).toContainText('S$4.10');
  await row.click();
  await input(p,'amount','9.60');
  await click(p,'Save expense');
  await expect(row).toContainText('S$9.60');
  await row.click();await click(p,'Remove');await click(p,'Undo');
  await row.click();await click(p,'Remove');
  await p.reload();await click(p,'Trash');await row.click();
  await click(p,'Overview');await expect(row).toContainText('S$9.60');
});
test('filters, pagination and a scoped CSV download',async({page:p})=>{
  await click(p,'Transactions');
  await click(p,'Next page');
  await expect(p.locator('.pager')).toContainText('Page 2');
  await p.locator('#query').fill('Tiong Bahru');
  const download=p.waitForEvent('download');
  await click(p,'Export CSV');
  const csv=readFileSync(await (await download).path(),'utf8');
  expect(csv).toContain('Tiong Bahru Bakery');
  expect(csv).not.toContain('Grab');
  await p.locator('#query').fill('neverhere');
  await expect(button(p,'Export CSV')).toBeDisabled();
});
test('a new category supports a recurring budget and blocks unsafe removal',async({page:p})=>{
  await click(p,'Categories');await click(p,'Add category');
  await input(p,'name','Learning');await click(p,'Save category');
  await click(p,'Budgets');await click(p,'Set budget');
  await input(p,'amount','125');await p.locator('[name="period"]').selectOption('weekly');
  await click(p,'Save budget');
  await expect(p.locator('.tile')).toContainText('S$125.00');
  await click(p,'Categories');await click(p,'Edit Learning');
  await click(p,'Remove');await click(p,'Remove');
  await expect(p.locator('#error')).toContainText('in use');
  await p.keyboard.press('Escape');await click(p,'Budgets');
  await click(p,'Edit Learning budget');await click(p,'Remove');await click(p,'Remove');
  await expect(p.locator('.empty')).toContainText('No weekly budgets');
});
test('personal records and demo are separate, descriptions are inert',async({page:p})=>{
  await p.locator('.profile').click();await click(p,'Open personal workspace');
  await expect(p.locator('.history')).toContainText('No expenses');
  await click(p,'Add expense');
  await input(p,'name','<img src=x>');await input(p,'amount','3.20');await click(p,'Save expense');
  await expect(p.locator('.history img')).toHaveCount(0);
  await p.locator('.profile').click();await click(p,'Open sample data');
  await expect(p.locator('.metrics')).toContainText('S$2,053.50');
  await p.locator('.profile').click();await click(p,'Open personal workspace');
  await expect(p.locator('.history')).toContainText('<img src=x>');
});
test('two tabs cannot silently overwrite a stale local version',async({page:p,context})=>{
  const second=await context.newPage();await second.goto(base);
  await click(second,'Add expense');
  await p.locator('button.entry').first().click();await click(p,'Remove');
  await input(second,'name','Other tab');await input(second,'amount','2');
  await click(second,'Save expense');
  await expect(second.locator('#error')).toContainText('another tab');
});
test('pointer feedback and keyboard focus work through refreshes and dialogs',async({page:p})=>{
  await p.emulateMedia({reducedMotion:'no-preference'});
  const month=button(p,'Previous month');
  await month.hover();
  await p.mouse.down();
  await expect(month).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 1)');
  await p.mouse.up();
  await expect(button(p,'November 2026')).toHaveCount(0);
  await expect(month).toBeFocused();
  expect(await month.evaluate(el=>el.matches(':focus-visible'))).toBe(false);

  await p.keyboard.press('Tab');
  const picker=button(p,'October 2026');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveCSS('outline-color','rgb(18, 107, 87)');
  await expect(picker).toHaveCSS('outline-offset','-2px');
  await p.keyboard.press('Enter');
  await expect(p.getByLabel('Month',{exact:true})).toBeFocused();
  await p.keyboard.press('Escape');
  await expect(picker).toBeFocused();

  await click(p,'Budgets');
  const period=p.getByLabel('Budget period');
  await period.focus();
  await period.selectOption('weekly');
  await expect(period).toBeFocused();
  await expect(p.locator('.empty')).toContainText('No weekly budgets');
});

test('motion plays on content changes and respects reduced motion',async({page:p})=>{
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{
    window.motionEvents=[];
    document.addEventListener('animationstart',event=>window.motionEvents.push(event.animationName));
  });
  await click(p,'Previous month');
  await expect.poll(()=>p.evaluate(()=>window.motionEvents)).toEqual(expect.arrayContaining([
    'content-in','trend-draw','meter-fill','segments-fill'
  ]));
  await click(p,'Add expense');
  await expect(p.getByRole('dialog')).toHaveCSS('transition-duration',/0\.22s/);
  await input(p,'name','Rehearsal purchase');await input(p,'amount','5.00');
  await click(p,'Save expense');
  await expect(p.locator('#notice')).toHaveText('Expense saved');
  await expect.poll(()=>p.evaluate(()=>window.motionEvents)).toContain('notice-in');

  await p.emulateMedia({reducedMotion:'reduce'});
  await p.reload();
  await expect(p.locator('.metrics')).toHaveCSS('animation-name','none');
  await expect(p.locator('.trend-line')).toHaveCSS('animation-name','none');
  await expect(p.locator('.ring circle').first()).toHaveCSS('animation-name','none');
  await expect(p.locator('.hero .meter span')).toHaveCSS('animation-name','none');
  await expect(button(p,'Previous month')).toHaveCSS('transition-duration','0s');
  await click(p,'Add expense');
  await expect(p.getByRole('dialog')).toHaveCSS('transition-duration','0s');
});

test('mobile navigation animates, closes and restores focus',async({page:p})=>{
  await p.setViewportSize({width:390,height:844});
  await p.emulateMedia({reducedMotion:'no-preference'});
  const trigger=p.locator('#mobile button');
  const drawer=p.locator('#rail');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(drawer).toHaveCSS('transition-property','transform, visibility');
  await expect(button(p,'Close navigation')).toBeFocused();
  await p.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await expect(trigger).toBeFocused();

  await trigger.click();
  await p.locator('#nav-scrim').click({position:{x:365,y:56}});
  await expect(trigger).toBeFocused();
  await trigger.click();
  await click(p,'Budgets');
  await expect(p.getByRole('heading',{name:'Budgets'})).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await expect(drawer).toHaveCSS('visibility','hidden');
  await p.emulateMedia({reducedMotion:'reduce'});
  await trigger.click();
  await expect(drawer).toHaveCSS('transition-duration','0s');
});

for(const width of [320,390,768,1024,1280,1440]){
  test('navigation and viewport fit at '+width+' px',async({page:p})=>{
    await p.setViewportSize({width,height:900});
    for(const name of ['Overview','Transactions','Insights','Categories','Budgets','Trash']){
      if(width<=860)await click(p,'Open navigation');
      await click(p,name);
      await expect(p.locator('h1')).toHaveText(name);
      expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}
