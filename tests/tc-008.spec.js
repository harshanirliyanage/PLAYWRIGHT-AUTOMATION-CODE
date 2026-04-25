// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-008 — Upload image via 'Select Files' button (Crop PNG)
//
// EXPECTED RESULT: PASS  ✅  Upload image via Select Files button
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
  fs.writeFileSync(path.join(dir, 'sample.png'), tiny);
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToCropPng(page) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Crop ▾' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Crop PNG' }).click();
  await page.waitForTimeout(2000);
}

// ================================================================
// TC-008 — Upload image via 'Select Files' button (Crop PNG)
// Manual status  : PASS ✅
// Manual actual  : File uploaded. Preview shown. Width & Height auto-populated.
// ================================================================
test('TC-008: Upload image via Select Files button — expect PASS', async ({ page }) => {
  await goToCropPng(page);

  // Try hidden file input first (most reliable), then fallback strategies
  const fileInput = page.locator('input[type="file"]').first();
  let uploadDone = false;

  try {
    await fileInput.setInputFiles(path.join(__dirname, '..', 'test-files', 'sample.png'));
    await page.waitForTimeout(2500);
    uploadDone = true;
  } catch {
    // Fallback: waitForEvent + click visible upload area
    try {
      const [fc] = await Promise.all([
        page.waitForEvent('filechooser', { timeout: 8000 }),
        page.locator('[class*="upload"], [class*="drop"], label').first().click(),
      ]);
      await fc.setFiles(path.join(__dirname, '..', 'test-files', 'sample.png'));
      await page.waitForTimeout(2500);
      uploadDone = true;
    } catch (e) {
      console.log(`TC-008: All upload strategies failed — ${e.message}`);
    }
  }

  // Verify: preview panel visible
  const previewVisible = await page
    .locator('canvas, img[src*="blob"], [class*="preview"], [class*="crop"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);

  // Verify: Width and Height fields auto-populated
  const widthVal  = await page.getByRole('spinbutton', { name: 'Width'  }).inputValue().catch(() => '');
  const heightVal = await page.getByRole('spinbutton', { name: 'Height' }).inputValue().catch(() => '');
  const widthOk   = widthVal  !== '' && widthVal  !== '0';
  const heightOk  = heightVal !== '' && heightVal !== '0';

  console.log('\n── TC-008 Summary ──────────────────────────────────────');
  console.log(`  Upload done           : ${uploadDone    ? '✅' : '❌'}`);
  console.log(`  Preview visible       : ${previewVisible ? '✅' : '❌'}`);
  console.log(`  Width auto-populated  : ${widthOk  ? '✅ ' + widthVal  : '❌ empty'}`);
  console.log(`  Height auto-populated : ${heightOk ? '✅ ' + heightVal : '❌ empty'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(uploadDone,    'TC-008: File upload must succeed').toBeTruthy();
  expect(previewVisible,'TC-008: Preview must be visible after upload').toBeTruthy();
  expect(widthOk,       'TC-008: Width must be auto-populated').toBeTruthy();
  expect(heightOk,      'TC-008: Height must be auto-populated').toBeTruthy();

  console.log('TC-008 ✅ PASS — Image uploaded, preview shown, dimensions populated');
});
