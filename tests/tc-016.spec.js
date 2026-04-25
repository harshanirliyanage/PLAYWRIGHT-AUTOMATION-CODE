// ================================================================
// SQA LAB — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-016 — Verify that PNG files can be successfully uploaded in PNG Compressor
//
// EXPECTED RESULT: PASS  ✅  PNG file uploads successfully to PNG Compressor
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');
const zlib = require('zlib');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// Build a real 200×200 PNG (~10KB) — varied colors for real compression
// ---------------------------------------------------------------
function buildPng(width, height) {
  const crc32 = (() => {
    const t = [];
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t.push(c);
    }
    return (buf) => {
      let c = 0xffffffff;
      for (const b of buf) c = t[(c ^ b) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
  })();
  function chunk(type, data) {
    const tb = Buffer.from(type);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(Buffer.concat([tb, data])));
    return Buffer.concat([len, tb, data, crcB]);
  }
  const sig  = Buffer.from([137,80,78,71,13,10,26,10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < width; x++) {
      raw[y * rowSize + 1 + x*3]   = (x * 2 + y) % 256;
      raw[y * rowSize + 1 + x*3+1] = (y * 3 + x) % 256;
      raw[y * rowSize + 1 + x*3+2] = (x + y * 2) % 256;
    }
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------
// Auto-create test files — no manual preparation needed
// ---------------------------------------------------------------
test.beforeAll(async () => {
  const dir = path.join(__dirname, '..', 'test-files');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(path.join(dir, 'compress-test.png'), buildPng(200, 200));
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
    const urlMap = { 'PNG Compressor': '/png-compressor' };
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
// TC-016 — Verify PNG file uploads successfully in PNG Compressor
// Manual status  : PASS ✅
// Manual actual  : System accepted the PNG file successfully
// NOTE: Manual TC-016 tests PNG upload (not JPG rejection).
// ================================================================
test('TC-016: Verify PNG file uploads successfully in PNG Compressor', async ({ page }) => {
  // Step 1: Navigate to PNG Compressor
  await goToTool(page, 'Compress', 'PNG Compressor');
  console.log(`TC-016: Page = ${page.url()}`);

  // Step 2: Upload a valid PNG file
  const filePath   = path.join(__dirname, '..', 'test-files', 'compress-test.png');
  const uploadDone = await uploadFile(page, filePath);
  console.log(`TC-016: PNG upload done = ${uploadDone}`);

  // Step 3: Verify the PNG was accepted
  const previewVisible = await page
    .locator('canvas, img[src*="blob"], [class*="preview"], [class*="result"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);

  // Check no error message appeared
  const bodyText = await page.locator('body').textContent().catch(() => '');
  const hasError = /invalid|error|not supported|rejected/i.test(bodyText);

  // Download button should be visible
  const downloadBtn     = page.getByRole('button', { name: /download/i }).first();
  const downloadVisible = await downloadBtn.isVisible({ timeout: 5000 }).catch(() => false);

  console.log('\n── TC-016 Summary ──────────────────────────────────────');
  console.log(`  PNG upload done     : ${uploadDone      ? '✅' : '❌'}`);
  console.log(`  Preview visible     : ${previewVisible  ? '✅' : '⚠️'}`);
  console.log(`  Error shown         : ${hasError        ? '❌ error shown' : '✅ no error'}`);
  console.log(`  Download available  : ${downloadVisible ? '✅' : '⚠️'}`);
  console.log(`  Manual result       : ✅ PASS`);
  console.log('──────────────────────────────────────────────────────');

  expect(uploadDone, 'TC-016: PNG file must be accepted by PNG Compressor').toBeTruthy();
  expect(!hasError,  'TC-016: No error should appear when uploading PNG').toBeTruthy();
  console.log('TC-016 ✅ PASS — PNG file uploaded successfully in PNG Compressor');
});
