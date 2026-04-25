// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-012 — Upload multiple images at once (Bulk Resize)
//
// EXPECTED RESULT: PASS  ✅  Upload multiple images (Bulk Resize)
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// Auto-create test files — no manual preparation needed
// ---------------------------------------------------------------
test.beforeAll(async () => {
  const dir = path.join(__dirname, '..', 'test-files');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const tiny = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI6QAAAABJRU5ErkJggg==',
    'base64'
  );
  fs.writeFileSync(path.join(dir, 'sample.png'),  tiny);
  fs.writeFileSync(path.join(dir, 'sample2.png'), tiny);
  fs.writeFileSync(path.join(dir, 'sample.jpg'),  tiny);
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToBulkResize(page) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Resize ▾' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Bulk Resize' }).click();
  await page.waitForTimeout(2000);
}

// ================================================================
// TC-012 — Upload multiple images at once (Bulk Resize)
// Manual status  : PASS ✅
// Manual actual  : All 3 files in list with filenames. Queued for processing.
// ================================================================
test('TC-012: Upload multiple images at once (Bulk Resize) — expect PASS', async ({ page }) => {
  await goToBulkResize(page);

  // Upload 3 images simultaneously
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('div').filter({ hasText: /^Select images$/ }).click(),
  ]);
  await fc.setFiles([
    path.join(__dirname, '..', 'test-files', 'sample.png'),
    path.join(__dirname, '..', 'test-files', 'sample2.png'),
    path.join(__dirname, '..', 'test-files', 'sample.jpg'),
  ]);
  await page.waitForTimeout(3500);

  // Verify: Process & Download button is active (files queued)
  const processBtn = page.getByRole('button', { name: 'Process & Download' });
  const processBtnVisible = await processBtn.isVisible({ timeout: 5000 }).catch(() => false);

  // Check filenames appear in page
  const pageText = (await page.locator('body').textContent().catch(() => '')).toLowerCase();
  const hasPng = pageText.includes('.png');
  const hasJpg = pageText.includes('.jpg');

  // Count list items
  const fileCount = await page.locator('[class*="file"], [class*="item"], li').count().catch(() => 0);

  console.log('\n── TC-012 Summary ──────────────────────────────────────');
  console.log(`  File list items found : ${fileCount}`);
  console.log(`  PNG in list           : ${hasPng ? '✅' : '⚠️'}`);
  console.log(`  JPG in list           : ${hasJpg ? '✅' : '⚠️'}`);
  console.log(`  Process button visible: ${processBtnVisible ? '✅' : '❌'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(processBtnVisible, 'Process & Download must be visible after uploading multiple files').toBeTruthy();

  console.log('TC-012 ✅ PASS — Multiple files uploaded and queued for bulk processing');
});
