// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-013 — Keep Aspect Ratio for multiple images (Bulk Resize)
//
// EXPECTED RESULT: FAIL  ❌  BUG-006: Aspect ratio not preserved for multiple images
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
// TC-013 — Keep Aspect Ratio for multiple images (Bulk Resize)
// Manual status  : FAIL ❌  BUG-006
// Manual actual  : Height does NOT auto-update. Keep aspect has no effect.
// ================================================================
test('TC-013: Aspect ratio for multiple images (Bulk Resize) — expect FAIL (BUG-006)', async ({ page }) => {
  await goToBulkResize(page);

  // Upload 3 images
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

  // Ensure Keep aspect is checked
  const keepAspect = page.locator('input[type="checkbox"]').first();
  const isChecked  = await keepAspect.isChecked().catch(() => true);
  if (!isChecked) { await keepAspect.check(); await page.waitForTimeout(300); }
  console.log(`TC-013: Keep aspect = ${isChecked ? 'checked ✅' : 'now checked'}`);

  const widthField   = page.getByPlaceholder('Width');
  const heightField  = page.getByPlaceholder('Height');
  const heightBefore = await heightField.inputValue().catch(() => '');

  // Enter Width and press Tab — Height should auto-update if feature works
  await widthField.click({ clickCount: 3 });
  await widthField.fill('300');
  await widthField.press('Tab');
  await page.waitForTimeout(1500);

  const heightAfter   = await heightField.inputValue().catch(() => '');
  const heightUpdated = heightAfter !== '' && heightAfter !== heightBefore && heightAfter !== '300';

  // ── BUG-006 ─────────────────────────────────────────────────────
  // Severity : Medium | Priority : Medium
  // Expected : Height auto-updates proportionally when Width entered
  //            and "Keep aspect" is checked — even for multiple images.
  // Actual   : Height stays empty — "Keep aspect" has no effect
  //            in Bulk Resize mode. Aspect ratio not preserved.
  // ────────────────────────────────────────────────────────────────
  console.log('\n── TC-013 BUG-006 ──────────────────────────────────────');
  console.log(`  Keep aspect checked : ✅`);
  console.log(`  Width set to        : 300`);
  console.log(`  Height before       : "${heightBefore}"`);
  console.log(`  Height after Tab    : "${heightAfter}"`);
  console.log(`  Height auto-updated : ${heightUpdated ? '✅' : '❌ NOT updated (BUG)'}`);
  console.log('  Severity  : Medium  |  Priority : Medium');
  console.log('  Expected  : Height proportionally updates when Width entered');
  console.log('  Actual    : "Keep aspect" has no effect in Bulk Resize mode');
  console.log('──────────────────────────────────────────────────────');

  if (!heightUpdated) console.warn('TC-013 ❌ FAIL — BUG-006 confirmed (matches manual FAIL)');

  expect(heightUpdated,
    'BUG-006: Height must auto-update proportionally in Bulk Resize when Keep aspect is checked'
  ).toBeTruthy();
});
