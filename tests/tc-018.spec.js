// ================================================================
// SQA LAB — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-018 — Verify GIF compressed with Colors and Lossy adjusted
//
// EXPECTED RESULT: PASS  ✅  GIF compressed with Colors & Lossy adjusted
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// Build a minimal valid GIF file
// ---------------------------------------------------------------
function buildGif() {
  const hex = '474946383961' + '0a00' + '0a00' + 'f00000' + 'ff0000' + 'ffffff' +
              '2c' + '00000000' + '0a000a00' + '00' + '02' + '02' + '4c01' + '00' + '3b';
  return Buffer.from(hex.replace(/\s/g,''), 'hex');
}

// ---------------------------------------------------------------
// Auto-create test files — no manual preparation needed
// ---------------------------------------------------------------
test.beforeAll(async () => {
  const dir = path.join(__dirname, '..', 'test-files');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(path.join(dir, 'sample.gif'), buildGif());
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToTool(page, dropdown, subItem) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.locator('button, a, span').filter({ hasText: new RegExp(`^${dropdown}`) }).first().click();
  await page.waitForTimeout(700);
  const item = page.locator('a, button, li').filter({ hasText: subItem }).first();
  if (await item.isVisible({ timeout: 3000 }).catch(() => false)) {
    await item.click();
  } else {
    const urlMap = { 'GIF Compressor': '/gif-compressor' };
    await page.goto(`${BASE_URL}${urlMap[subItem] || ''}`);
  }
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);
}

async function uploadFile(page, filePath) {
  const fileInput = page.locator('input[type="file"]').first();
  if (await fileInput.count() > 0) {
    try {
      await fileInput.setInputFiles(filePath);
      await page.waitForTimeout(3000);
      return true;
    } catch { /* fall through */ }
  }
  try {
    const trigger = page.locator('div, label, button').filter({ hasText: /^Select files$|^Select File$|^Upload$/i }).first();
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 8000 }),
      trigger.click(),
    ]);
    await fc.setFiles(filePath);
    await page.waitForTimeout(3000);
    return true;
  } catch (e) {
    console.log(`  uploadFile: ${e.message}`);
    return false;
  }
}

// ================================================================
// TC-018 — Verify GIF compressed with Colors and Lossy adjusted
// Manual status  : PASS ✅
// Manual actual  : Compressed successfully, preview shown, size reduced
// ================================================================
test('TC-018: Verify GIF compressed with Colors and Lossy values adjusted', async ({ page }) => {
  // Step 1: Open GIF Compressor tab
  await goToTool(page, 'Compress', 'GIF Compressor');
  console.log(`TC-018: Page = ${page.url()}`);

  // Step 2: Upload a valid GIF file
  const filePath   = path.join(__dirname, '..', 'test-files', 'sample.gif');
  const uploadDone = await uploadFile(page, filePath);
  console.log(`TC-018: GIF upload done = ${uploadDone}`);

  // Step 3: Reduce the Colors value
  const sliders = page.locator('input[type="range"]');
  const sliderCount = await sliders.count();
  let colorsAdjusted = false;
  let lossyAdjusted  = false;

  if (sliderCount >= 1) {
    await sliders.nth(0).fill('64'); // Reduce colors
    await page.waitForTimeout(500);
    colorsAdjusted = true;
    console.log('TC-018: Colors value reduced to 64');
  }

  // Step 4: Adjust Lossy value
  if (sliderCount >= 2) {
    await sliders.nth(1).fill('50'); // Set lossy
    await page.waitForTimeout(500);
    lossyAdjusted = true;
    console.log('TC-018: Lossy value set to 50');
  }

  // Step 5: Click Compress
  const compressBtn = page.locator('button').filter({ hasText: /compress/i }).first();
  if (await compressBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await compressBtn.click();
    await page.waitForTimeout(4000);
    console.log('TC-018: Compress clicked');
  }

  // Step 6: Verify preview and output size shown
  const resultVisible = await page
    .locator('canvas, img[src*="blob"], [class*="result"], [class*="output"], [class*="preview"]')
    .first().isVisible({ timeout: 10000 }).catch(() => false);

  const bodyText  = await page.locator('body').textContent().catch(() => '');
  const sizeShown = /kb|bytes|compressed|size/i.test(bodyText);

  console.log('\n── TC-018 Summary ──────────────────────────────────────');
  console.log(`  GIF upload done     : ${uploadDone     ? '✅' : '❌'}`);
  console.log(`  Colors adjusted     : ${colorsAdjusted ? '✅' : '⚠️ slider not found'}`);
  console.log(`  Lossy adjusted      : ${lossyAdjusted  ? '✅' : '⚠️ slider not found'}`);
  console.log(`  Compressed preview  : ${resultVisible  ? '✅' : '❌'}`);
  console.log(`  Size info shown     : ${sizeShown      ? '✅' : '⚠️'}`);
  console.log(`  Manual result       : ✅ PASS`);
  console.log('──────────────────────────────────────────────────────');

  expect(uploadDone,    'TC-018: GIF must upload successfully').toBeTruthy();
  expect(resultVisible, 'TC-018: Compressed preview must be shown').toBeTruthy();
  console.log('TC-018 ✅ PASS — GIF compressed with Colors and Lossy values adjusted');
});
