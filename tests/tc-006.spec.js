// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-006 — Unsaved data warning on refresh
//
// EXPECTED RESULT: FAIL  ❌  BUG-005: No unsaved-data warning on refresh
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// Auto-create test files — no manual preparation needed
// ---------------------------------------------------------------
test.beforeAll(async () => {
  const dir = path.join(__dirname, '..', 'test-files');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const pdf =
    '%PDF-1.4\n1 0 obj<<\n/Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<<\n/Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<<\n/Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj\n' +
    'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n' +
    'trailer<<\n/Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF';
  fs.writeFileSync(path.join(dir, 'sample.pdf'), pdf);
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToPdfEditor(page) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Editor ▾' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'PDF Editor' }).click();
  await page.waitForTimeout(2000);
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Choose File' }).click(),
  ]);
  await fc.setFiles(path.join(__dirname, '..', 'test-files', 'sample.pdf'));
  await page.waitForTimeout(4000);
}

// ================================================================
// TC-006 — Unsaved data warning on refresh
// Manual result: FAIL ❌  BUG-005
// ================================================================
test('TC-006: Unsaved data warning on refresh [BUG-005]', async ({ page }) => {
  await goToPdfEditor(page);

  // Add unsaved content
  let contentAdded = false;
  const textBtn = page.getByRole('button', { name: 'Text', exact: true });
  if (await textBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await textBtn.click();
    const canvas = page.locator('canvas').nth(1);
    if (await canvas.isVisible().catch(() => false)) {
      await canvas.click({ position: { x: 150, y: 100 } });
      await page.waitForTimeout(600);
      const textarea = page.locator('textarea').first();
      if (await textarea.isVisible({ timeout: 5000 }).catch(() => false)) {
        await textarea.fill('Unsaved content — refresh should warn user');
        await page.waitForTimeout(500);
        contentAdded = true;
        console.log('TC-006: Unsaved content added ✅');
      }
    }
  }

  // Listen for browser warning dialog
  let dialogShown = false;
  page.on('dialog', async (dialog) => {
    dialogShown = true;
    console.log(`TC-006: Dialog: "${dialog.message()}"`);
    await dialog.dismiss();
  });

  // Refresh without saving (exactly as manual tester did)
  await page.reload();
  await page.waitForTimeout(2500);

  const contentRecovered = await page
    .locator(':text("Unsaved content")').isVisible({ timeout: 3000 }).catch(() => false);

  console.log('\n── TC-006 BUG-005 ──────────────────────────────────────');
  console.log(`  Content added        : ${contentAdded ? '✅' : '❌ could not add content'}`);
  console.log(`  Warning dialog shown : ${dialogShown ? '✅' : '❌ NOT shown (BUG)'}`);
  console.log(`  Content recovered    : ${contentRecovered ? '✅' : '❌ data lost'}`);
  console.log('  Severity  : High    |  Priority : High');
  console.log('  Expected  : Browser warns "Leave site? Changes may not be saved"');
  console.log('  Actual    : Page reloads silently — all unsaved work permanently lost');
  console.log('──────────────────────────────────────────────────────');

  // FAIL — no warning dialog (matches manual FAIL)
  expect(dialogShown, 'BUG-005: System must warn user before losing unsaved data').toBeTruthy();
});
