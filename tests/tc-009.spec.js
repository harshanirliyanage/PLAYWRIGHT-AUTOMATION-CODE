// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-009 — Upload image via Drag & Drop (Crop PNG)
//
// EXPECTED RESULT: PASS  ✅  Upload image via Drag & Drop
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
// TC-009 — Upload image via Drag & Drop (Crop PNG)
// Manual status  : PASS ✅
// Manual actual  : Image accepted. Preview shown. Dimensions shown.
// Approach: Use setInputFiles on the hidden file input —
//           same internal handler the browser uses for drag & drop.
// ================================================================
test('TC-009: Upload image via Drag & Drop — expect PASS', async ({ page }) => {
  await goToCropPng(page);

  // Use hidden file input — same internal handler as drag & drop
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(path.join(__dirname, '..', 'test-files', 'sample.png'));
  await page.waitForTimeout(3000);

  // Verify: preview visible
  const previewVisible = await page
    .locator('canvas, img[src*="blob"], [class*="preview"], [class*="crop"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);

  // Verify: dimensions shown
  const heightVal = await page.getByRole('spinbutton', { name: 'Height' }).inputValue().catch(() => '');
  const dimsShown = heightVal !== '' && heightVal !== '0';

  console.log('\n── TC-009 Summary ──────────────────────────────────────');
  console.log(`  Preview visible    : ${previewVisible ? '✅' : '❌'}`);
  console.log(`  Dimensions shown   : ${dimsShown ? '✅ Height=' + heightVal : '❌ empty'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(previewVisible, 'Preview must show after drag & drop').toBeTruthy();
  expect(dimsShown,      'Dimensions must be shown after drag & drop').toBeTruthy();

  console.log('TC-009 ✅ PASS — Image uploaded, preview and dimensions shown');
});
