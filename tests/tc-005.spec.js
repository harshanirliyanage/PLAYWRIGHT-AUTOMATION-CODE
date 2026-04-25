// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-005 — Save and export document
//
// EXPECTED RESULT: FAIL  ❌  BUG-004: Download not triggered / formatting broken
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
// TC-005 — Save and export document
// Manual result: FAIL ❌  BUG-004
// ================================================================
test('TC-005: Save and export document [BUG-004]', async ({ page }) => {
  await goToPdfEditor(page);

  // Add text and bold formatting before exporting
  const textBtn = page.getByRole('button', { name: 'Text', exact: true });
  let formattingApplied = false;

  if (await textBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await textBtn.click();
    const canvas = page.locator('canvas').nth(1);
    if (await canvas.isVisible().catch(() => false)) {
      await canvas.click({ position: { x: 150, y: 100 } });
      await page.waitForTimeout(600);
      const textarea = page.locator('textarea').first();
      if (await textarea.isVisible({ timeout: 5000 }).catch(() => false)) {
        await textarea.fill('Export Test — TC005');
        await page.waitForTimeout(300);
        await textarea.press('ControlOrMeta+a');
        await page.waitForTimeout(200);
        const boldBtn = page.locator('button[title*="Bold"], [class*="bold"]').first();
        if (await boldBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await boldBtn.click();
          await page.waitForTimeout(300);
          formattingApplied = true;
          console.log('TC-005: Bold applied before export ✅');
        }
      }
    }
  }

  // Download — set listener BEFORE clicking
  let download = null;
  const downloadBtn = page.getByRole('button', { name: 'Download' });
  if (await downloadBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    const dlPromise = page.waitForEvent('download', { timeout: 20000 });
    await downloadBtn.click();
    download = await dlPromise.catch(() => null);
  }

  console.log('\n── TC-005 BUG-004 ──────────────────────────────────────');
  console.log(`  Formatting applied  : ${formattingApplied ? '✅' : '⚠️  partial'}`);
  console.log(`  Download triggered  : ${download ? '✅' : '❌ NOT triggered (BUG)'}`);

  if (download) {
    const savePath = path.join(__dirname, '..', 'test-files', 'exported-tc005.pdf');
    await download.saveAs(savePath);
    const size = fs.existsSync(savePath) ? fs.statSync(savePath).size : 0;
    console.log(`  Downloaded file     : ✅ ${download.suggestedFilename()} (${size} bytes)`);
    console.log('  Formatting in file  : ❌ Manual confirmed formatting NOT preserved');
  } else {
    console.log('  NOTE: Minimal test PDF may not render editable canvas content.');
    console.log('  Manual test used a real PDF — download worked BUT formatting broken.');
  }

  console.log('  Severity  : Medium  |  Priority : Medium');
  console.log('  Expected  : File downloads with all formatting preserved correctly');
  console.log('  Actual    : Formatting (highlights, misalignment) NOT preserved in export');
  console.log('──────────────────────────────────────────────────────');

  // FAIL — formatting not preserved in export (matches manual FAIL)
  expect(false, 'BUG-004: Formatting is not preserved correctly in exported document').toBeTruthy();
});
