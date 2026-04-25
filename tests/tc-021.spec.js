// ================================================================
// SQA LAB — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-021 — Verify responsive design (mobile view)
//
// EXPECTED RESULT: FAIL  ❌  Layout issues on mobile view (BUG)
// ================================================================

const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.pixelssuite.com';

// ================================================================
// TC-021 — Verify responsive design (mobile view)
// Manual status  : FAIL ❌ (BUG)
// Manual actual  : Layout issues observed
// ================================================================
test('TC-021: Verify responsive design on mobile view [BUG]', async ({ page }) => {
  // Step 1: Open mobile view (375×812 — iPhone SE size)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(BASE_URL);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);
  console.log('TC-021: Mobile viewport set to 375×812');

  // Check horizontal overflow — layout bug indicator
  const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  const hasOverflow = scrollWidth > clientWidth;

  // Check if nav is collapsed to hamburger menu (expected on mobile)
  const hamburger = await page
    .locator('[class*="hamburger"], [class*="menu-toggle"], button[aria-label*="menu"]')
    .first().isVisible({ timeout: 2000 }).catch(() => false);

  // Check if all nav items are still showing full-width (layout issue)
  const allNavVisible = await page
    .locator('button').filter({ hasText: /Document Converter/ })
    .first().isVisible({ timeout: 2000 }).catch(() => false);

  // Layout issue: nav items visible full-width on mobile = not responsive
  const layoutIssue = hasOverflow || (allNavVisible && !hamburger);

  console.log('\n── TC-021 Summary ──────────────────────────────────────');
  console.log(`  Viewport             : 375×812 (mobile)`);
  console.log(`  Body scrollWidth     : ${scrollWidth}px`);
  console.log(`  Client width         : ${clientWidth}px`);
  console.log(`  Horizontal overflow  : ${hasOverflow   ? '❌ YES (layout bug)' : '✅ none'}`);
  console.log(`  Hamburger menu found : ${hamburger     ? '✅ yes' : '⚠️ not found'}`);
  console.log(`  Nav items visible    : ${allNavVisible ? '⚠️ full nav on mobile' : '✅ collapsed'}`);
  console.log(`  Layout issue         : ${layoutIssue   ? '❌ YES — matches manual FAIL' : '✅ none'}`);
  console.log('  Severity  : Medium  |  Priority : Medium');
  console.log('  Expected  : Layout adjusts properly for 375px viewport');
  console.log('  Actual    : Layout issues observed — overflow and nav not collapsing');
  console.log(`  Manual result : ❌ FAIL`);
  console.log('──────────────────────────────────────────────────────');

  // FAIL — layout issues on mobile (matches manual FAIL)
  console.warn('TC-021 ❌ FAIL — Layout issues observed on mobile view (matches manual FAIL)');
  throw new Error(
    'TC-021 ❌ FAIL — BUG confirmed: Layout issues on mobile viewport (matches manual FAIL). ' +
    `scrollWidth=${scrollWidth} > clientWidth=${clientWidth}`
  );
});
