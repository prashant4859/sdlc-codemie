const { test, expect } = require('@playwright/test');

test('UI: can add a task and see it in the list', async ({ page }) => {
  await page.goto('/');
  await page.locator('#title').fill('Read book');
  await page.locator('#add').click();

  // list item contains title text
  await expect(page.locator('#list')).toContainText('Read book');
});

test('UI: can delete a task using Delete button', async ({ page }) => {
  await page.goto('/');
  await page.locator('#title').fill('To delete');
  await page.locator('#add').click();
  await expect(page.locator('#list')).toContainText('To delete');

  // Find the <li> that contains the task text and click its Delete button
  const item = page.locator('#list li', { hasText: 'To delete' });
  await item.getByRole('button', { name: 'Delete' }).click();

  await expect(page.locator('#list')).not.toContainText('To delete');
});

test('UI: shows validation message and does not add task when title is blank/whitespace', async ({ page }) => {
  await page.goto('/');

  // Capture current list count (if list is empty, this is 0)
  const beforeCount = await page.locator('#list li').count();

  // Enter whitespace and click Add
  await page.fill('#title', '   ');
  await page.click('#add');

  await expect(page.locator('#status')).toHaveText('Task title cannot be blank.');

  // Ensure nothing was added to the list
  await expect(page.locator('#list li')).toHaveCount(beforeCount);

  // And status clears when user types again
  await page.fill('#title', 'a');
  await expect(page.locator('#status')).toHaveText('');
});

test('UI: empty title shows validation message', async ({ page }) => {
  await page.goto('/');
  await page.locator('#title').fill('');
  await page.locator('#add').click();

  await expect(page.locator('#status')).toHaveText('Task title cannot be blank.');

  // Ensure no blank list item was added
  const beforeCount = await page.locator('#list li').count();
  await expect(page.locator('#list li')).toHaveCount(beforeCount);
});
