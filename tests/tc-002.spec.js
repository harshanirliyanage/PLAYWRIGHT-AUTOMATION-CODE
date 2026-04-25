// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-002 — Upload unsupported file format (.exe)
//
// EXPECTED RESULT: FAIL  ❌  BUG-001: No upload-stage validation for .exe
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

  fs.writeFileSync(path.join(dir, 'sample.exe'), 'This is not a real exe file');
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToPdfToWord(page) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Document Converter ▾' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'PDF → Word' }).first().click();
  await page.waitForTimeout(2000);
}

// ================================================================
// TC-002 — Upload unsupported file format (.exe)
// Manual result: FAIL ❌  BUG-001
// Automation intentionally FAILs — bug confirmed, matches manual
// ================================================================
test('TC-002: Upload unsupported file (.exe) [BUG-001]', async ({ page }) => {
  await goToPdfToWord(page);

  const [fc] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('div').filter({ hasText: /^Select PDF$/ }).click(),
  ]);
  await fc.setFiles(path.join(__dirname, '..', 'test-files', 'sample.exe'));
  await page.waitForTimeout(2000);

  // Check: does the system show an error at upload stage?
  const uploadError = await page
    .locator(':text("not supported"), :text("only PDF"), :text("unsupported"), :text("invalid file")')
    .first().isVisible({ timeout: 3000 }).catch(() => false);

  // Click Convert to replicate manual tester's steps
  const convertBtn = page.getByRole('button', { name: 'Convert to Word' });
  if (await convertBtn.isVisible({ timeout: 3000 }).catch(() => false)) await convertBtn.click();
  await page.waitForTimeout(5000);

  const postConvertError = await page
    .locator(':text("Conversion failed"), :text("Please try another file"), :text("failed")')
    .first().isVisible({ timeout: 5000 }).catch(() => false);

  console.log('── TC-002 BUG-001 ──────────────────────────────────────');
  console.log(`  Upload-stage error  : ${uploadError ? '✅ shown' : '❌ NOT shown (BUG)'}`);
  console.log(`  Post-convert error  : ${postConvertError ? '✅ shown' : '❌ not shown'}`);
  console.log('  Severity  : Medium  |  Priority : High');
  console.log('  Expected  : Error shown immediately at upload — file rejected');
  console.log('  Actual    : No upload validation. System silently accepts .exe');
  console.log('──────────────────────────────────────────────────────');

  // FAIL — no upload-stage validation (matches manual FAIL)
  expect(uploadError, 'BUG-001: System must reject unsupported file at upload stage').toBeTruthy();
});
