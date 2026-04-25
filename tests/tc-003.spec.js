// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-003 — Upload file exceeding size limit
//
// EXPECTED RESULT: FAIL  ❌  BUG-002: No size limit check at upload stage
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

  fs.writeFileSync(path.join(dir, 'large-file.pdf'), Buffer.alloc(27 * 1024 * 1024, 65));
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
// TC-003 — Upload file exceeding size limit
// Manual result: FAIL ❌  BUG-002
// ================================================================
test('TC-003: Upload file exceeding size limit [BUG-002]', async ({ page }) => {
  await goToPdfToWord(page);

  const [fc] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('div').filter({ hasText: /^Select PDF$/ }).click(),
  ]);
  await fc.setFiles(path.join(__dirname, '..', 'test-files', 'large-file.pdf'));
  await page.waitForTimeout(3000);

  const uploadSizeError = await page
    .locator(':text("too large"), :text("size limit"), :text("exceeds"), :text("maximum"), :text("File size")')
    .first().isVisible({ timeout: 3000 }).catch(() => false);

  const convertBtn = page.getByRole('button', { name: 'Convert to Word' });
  if (await convertBtn.isVisible({ timeout: 3000 }).catch(() => false)) await convertBtn.click();
  await page.waitForTimeout(6000);

  const postConvertError = await page
    .locator(':text("Conversion failed"), :text("failed"), :text("error")')
    .first().isVisible({ timeout: 6000 }).catch(() => false);

  console.log('── TC-003 BUG-002 ──────────────────────────────────────');
  console.log(`  Upload size error   : ${uploadSizeError ? '✅ shown' : '❌ NOT shown (BUG)'}`);
  console.log(`  Post-convert error  : ${postConvertError ? '✅ shown' : '❌ not shown'}`);
  console.log('  Severity  : Medium  |  Priority : High');
  console.log('  Expected  : "File size exceeds limit" at upload stage');
  console.log('  Actual    : System silently accepts 27 MB file with no warning');
  console.log('──────────────────────────────────────────────────────');

  // FAIL — no upload-stage size validation (matches manual FAIL)
  expect(uploadSizeError, 'BUG-002: System must show size limit error at upload stage').toBeTruthy();
});
