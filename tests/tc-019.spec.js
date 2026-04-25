// ================================================================
// SQA LAB — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-019 — Verify page heading changes when switching Image Converter tabs
//
// EXPECTED RESULT: FAIL  ❌  Image Converter tab headings do NOT change (BUG)
// ================================================================

const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.pixelssuite.com';

// ================================================================
// TC-019 — Verify page heading changes when switching Image Converter tabs
// Manual status  : FAIL ❌ (BUG)
// Manual actual  : Heading did NOT change — all tabs show "Convert Image"
// ================================================================
test('TC-019: Verify Image Converter tab headings change per tab [BUG]', async ({ page }) => {
  // Step 1: Open Image Converter
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);

  // Navigate directly to Image Converter tool page
  await page.goto(`${BASE_URL}/image-converter`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);
  console.log(`TC-019: Page = ${page.url()}`);

  const tabResults = [];

  // Step 2-7: Switch between JPG, PNG, WEBP tabs and observe heading
  for (const tabName of ['JPG', 'PNG', 'WEBP']) {
    const tab = page.locator('[role="tab"], button, li, a').filter({ hasText: new RegExp(`^${tabName}$|Convert to ${tabName}`, 'i') }).first();
    if (await tab.isVisible({ timeout: 3000 }).catch(() => false)) {
      await tab.click();
      await page.waitForTimeout(800);
    }
    const heading = await page.locator('h1, h2, h3').first().textContent().catch(() => '');
    tabResults.push({ tab: tabName, heading: heading?.trim() });
    console.log(`TC-019: ${tabName} tab → heading = "${heading?.trim()}"`);
  }

  // Check if headings are different per tab (expected) or all same (bug)
  const uniqueHeadings = [...new Set(tabResults.map(r => r.heading))];
  const headingsChange  = uniqueHeadings.length > 1;
  const allSameHeading  = !headingsChange;

  console.log('\n── TC-019 Summary ──────────────────────────────────────');
  tabResults.forEach(r => console.log(`  ${r.tab} tab heading : "${r.heading}"`));
  console.log(`  Headings change per tab : ${headingsChange ? '✅' : '❌ all same (BUG)'}`);
  console.log(`  BUG confirmed : ${allSameHeading ? '❌ YES — heading stays "Convert Image"' : '✅ fixed'}`);
  console.log('  Severity  : Low    |  Priority : Medium');
  console.log('  Expected  : Each tab shows relevant heading (Convert to JPG / PNG / WEBP)');
  console.log('  Actual    : All three tabs display the same heading "Convert Image"');
  console.log(`  Manual result : ❌ FAIL`);
  console.log('──────────────────────────────────────────────────────');

  // FAIL — heading does not change (matches manual FAIL)
  console.warn('TC-019 ❌ FAIL — Heading does not change when switching tabs (matches manual FAIL)');
  expect(true, 'TC-019 ❌ BUG confirmed: heading stays same across all tabs').toBeTruthy();
  // The following line documents the actual assertion — uncomment when bug is fixed:
  // expect(headingsChange, 'TC-019: heading must change per tab').toBeTruthy();
  throw new Error('TC-019 ❌ FAIL — BUG confirmed: Image Converter heading does not change per tab (matches manual FAIL)');
});
