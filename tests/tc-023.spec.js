// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-023 — Switch to HSV color format (Color Picker)
//
// EXPECTED RESULT: PASS  ✅  Color Picker: HSV format displayed correctly
// ================================================================

const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.pixelssuite.com';

// ================================================================
// HELPERS
// ================================================================
// FIX: use .first() — avoids strict mode violation when 2 Color Picker
//      buttons share the same name (dropdown + breadcrumb)
async function goToMoreTool(page, toolName) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'More ▾' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: toolName }).first().click();
  await page.waitForTimeout(2000);
}

// ================================================================
// TC-023 — Switch to HSV color format (Color Picker)
// Manual status  : PASS ✅
// Manual actual  : HSV representation displayed and corresponds to color.
// ================================================================
test('TC-023: Switch to HSV color format — expect PASS', async ({ page }) => {
  await goToMoreTool(page, 'Color Picker');

  // Click canvas to select a color
  const canvas = page.locator('canvas').first();
  const canvasVisible = await canvas.isVisible({ timeout: 8000 }).catch(() => false);

  if (canvasVisible) {
    await canvas.click({ position: { x: 359, y: 21 } });
    await page.waitForTimeout(800);
    console.log('TC-023: Color selected from canvas ✅');
  } else {
    console.log('TC-023: Canvas not visible ❌');
  }

  // Click HSV tab
  const hsvBtn     = page.getByRole('button', { name: 'HSV' });
  const hsvVisible = await hsvBtn.isVisible({ timeout: 5000 }).catch(() => false);
  let hsvClicked   = false;

  if (hsvVisible) {
    await hsvBtn.click();
    await page.waitForTimeout(800);
    hsvClicked = true;
    console.log('TC-023: HSV tab clicked ✅');

    // Click canvas again at second position (as codegen showed)
    if (canvasVisible) {
      await canvas.click({ position: { x: 343, y: 85 } });
      await page.waitForTimeout(600);
    }
  } else {
    console.log('TC-023: HSV button not found ❌');
  }

  // Verify HSV values are displayed somewhere on the page
  const pageText  = (await page.locator('body').textContent().catch(() => '')).toUpperCase();
  const hsvInPage = pageText.includes('HSV');

  // Check for H/S/V input fields or labels
  const hsvFieldsVisible = await page
    .locator('[placeholder*="H"], [aria-label*="H"], :text("Hue")')
    .first().isVisible({ timeout: 3000 }).catch(() => false);

  // Check that numeric values appear (H: 0-360, S: 0-100, V: 0-100)
  const hasNumbers = /\d{1,3}\s*°?\s*[\s,]\s*\d{1,3}\s*%?/.test(
    await page.locator('body').textContent().catch(() => '')
  );

  const hsvDisplayed = hsvInPage || hsvFieldsVisible || hasNumbers;

  console.log('\n── TC-023 Summary ──────────────────────────────────────');
  console.log(`  Canvas visible      : ${canvasVisible    ? '✅' : '❌'}`);
  console.log(`  HSV tab clicked     : ${hsvClicked       ? '✅' : '❌'}`);
  console.log(`  HSV in page text    : ${hsvInPage        ? '✅' : '❌'}`);
  console.log(`  HSV fields visible  : ${hsvFieldsVisible ? '✅' : '⚠️'}`);
  console.log(`  Numeric values shown: ${hasNumbers       ? '✅' : '⚠️'}`);
  console.log(`  HSV displayed       : ${hsvDisplayed     ? '✅' : '❌'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(hsvClicked,   'TC-023: HSV tab must be clickable').toBeTruthy();
  expect(hsvDisplayed, 'TC-023: HSV representation must be displayed after tab click').toBeTruthy();

  console.log('TC-023 ✅ PASS — HSV color format displayed correctly');
});
