// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-004 — Text editing and formatting
//
// EXPECTED RESULT: FAIL  ❌  BUG-003: Italic/font missing; formatting bugs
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
// TC-004 — Text editing and formatting
// Manual result: FAIL ❌  BUG-003
// ================================================================
test('TC-004: Text editing and formatting [BUG-003]', async ({ page }) => {
  await goToPdfEditor(page);

  const editorLoaded = await page
    .locator('canvas, [class*="editor"], [class*="pdf"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);
  expect(editorLoaded, 'PDF editor must load').toBeTruthy();
  console.log(`TC-004: Editor loaded = ${editorLoaded}`);

  let textTyped = false;
  let boldApplied = false;
  let italicAvailable = false;
  let fontSizeAvail = false;
  let blackHighlight = false;

  // Step 1 — Activate Text tool
  const textToolBtn = page.getByRole('button', { name: 'Text', exact: true });
  if (await textToolBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await textToolBtn.click();
    await page.waitForTimeout(500);

    // Step 2 — Click canvas to place text cursor
    const canvas = page.locator('canvas').nth(1);
    if (await canvas.isVisible({ timeout: 5000 }).catch(() => false)) {
      await canvas.click({ position: { x: 150, y: 100 } });
      await page.waitForTimeout(800);

      // Step 3 — Type in textarea
      const textarea = page.locator('textarea').first();
      if (await textarea.isVisible({ timeout: 5000 }).catch(() => false)) {
        await textarea.fill('SQA Test Case');
        await page.waitForTimeout(400);
        textTyped = true;
        console.log('TC-004: Text typed ✅');

        // Step 4 — Bold
        await textarea.press('ControlOrMeta+a');
        await page.waitForTimeout(300);
        const boldBtn = page.locator('button[title*="Bold"], [class*="bold"]').first();
        if (await boldBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await boldBtn.click();
          await page.waitForTimeout(500);
          boldApplied = true;
          console.log('TC-004: Bold applied ✅');

          // Check black highlight bug after formatting
          blackHighlight = await page.evaluate(() => {
            for (const el of document.querySelectorAll('span, div, mark')) {
              const bg = window.getComputedStyle(el).backgroundColor;
              if ((bg === 'rgb(0, 0, 0)' || bg === 'rgba(0,0,0,1)') &&
                el.tagName !== 'BODY' && el.tagName !== 'HTML') return true;
            }
            return false;
          }).catch(() => false);
          if (blackHighlight) console.warn('TC-004: ❌ BLACK HIGHLIGHT BUG after bold');
        } else {
          console.log('TC-004: Bold button not found in toolbar');
        }

        // Step 5 — Italic (toolbar check)
        const italicBtn = page.locator('button[title*="Italic"], [class*="italic"]').first();
        italicAvailable = await italicBtn.isVisible({ timeout: 2000 }).catch(() => false);
        if (italicAvailable) {
          await italicBtn.click();
          await page.waitForTimeout(400);
          console.log('TC-004: Italic applied ✅');
        } else {
          console.log('TC-004: Italic button not found in toolbar');
        }

        // Step 6 — Font size control check
        const fontInput = page.locator('input[type="number"]').first();
        fontSizeAvail = await fontInput.isVisible({ timeout: 2000 }).catch(() => false);
        if (fontSizeAvail) {
          await fontInput.click({ clickCount: 3 });
          await fontInput.fill('18');
          await fontInput.press('Enter');
          await page.waitForTimeout(400);
          console.log('TC-004: Font size changed ✅');
        } else {
          console.log('TC-004: Font size control not found');
        }
      } else {
        console.log('TC-004: Textarea not visible after canvas click');
      }
    }
  }

  console.log('\n── TC-004 BUG-003 ──────────────────────────────────────');
  console.log(`  Text typed          : ${textTyped ? '✅' : '❌'}`);
  console.log(`  Bold applied        : ${boldApplied ? '✅' : '❌'}`);
  console.log(`  Italic available    : ${italicAvailable ? '✅' : '❌ NOT in toolbar (BUG)'}`);
  console.log(`  Font size control   : ${fontSizeAvail ? '✅' : '❌ NOT found (BUG)'}`);
  console.log(`  Black highlight bug : ${blackHighlight ? '❌ BUG FOUND' : '✅ not detected'}`);
  console.log('  Severity  : Medium  |  Priority : Medium');
  console.log('  Expected  : Bold, italic, font size all apply to selected text only');
  console.log('  Actual    : Italic/font missing in toolbar; black highlight appears;');
  console.log('              text selection is inconsistent; misalignment after format');
  console.log('──────────────────────────────────────────────────────');

  // FAIL — italic not in toolbar + formatting bugs (matches manual FAIL)
  expect(italicAvailable, 'BUG-003: Italic formatting must be available in toolbar').toBeTruthy();
});
