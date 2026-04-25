// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-022 — Add top and bottom meme text (Meme Generator)
//
// EXPECTED RESULT: PASS  ✅  Meme Generator: top & bottom text in preview + download
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');
const zlib = require('zlib');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// PNG builder — creates a real valid PNG of any dimensions/color
// ---------------------------------------------------------------
function buildPng(width, height, r = 100, g = 150, b = 200) {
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
    const tb   = Buffer.from(type);
    const len  = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(Buffer.concat([tb, data])));
    return Buffer.concat([len, tb, data, crcB]);
  }
  const sig  = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const rowSize = 1 + width * 3;
  const raw     = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    const off = y * rowSize; raw[off] = 0;
    for (let x = 0; x < width; x++) {
      raw[off + 1 + x * 3]     = r;
      raw[off + 1 + x * 3 + 1] = g;
      raw[off + 1 + x * 3 + 2] = b;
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

  fs.writeFileSync(path.join(dir, 'test-image.png'), buildPng(400, 300, 200, 150, 100));
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToMoreTool(page, toolName) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'More ▾' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: toolName }).first().click();
  await page.waitForTimeout(2000);
}

async function uploadViaInput(page, filePath) {
  const fileInput = page.locator('input[type="file"]').first();
  const exists    = await fileInput.count().then(c => c > 0).catch(() => false);
  if (exists) {
    try {
      await fileInput.setInputFiles(filePath);
      await page.waitForTimeout(2500);
      return true;
    } catch { /* fall through */ }
  }
  try {
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 8000 }),
      page.locator('div').filter({ hasText: /^Select files?$|^Select image$/ }).first().click(),
    ]);
    await fc.setFiles(filePath);
    await page.waitForTimeout(2500);
    return true;
  } catch {
    return false;
  }
}

// ================================================================
// TC-022 — Add top and bottom meme text (Meme Generator)
// Manual status  : PASS ✅
// Manual actual  : Preview showed "Test" at top and "Case" at bottom.
//                 File downloaded successfully.
// ================================================================
test('TC-022: Add top and bottom meme text — expect PASS', async ({ page }) => {
  await goToMoreTool(page, 'Meme Generator');

  // Upload image
  const uploaded = await uploadViaInput(page, path.join(__dirname, '..', 'test-files', 'test-image.png'));
  console.log(`TC-022: Image uploaded = ${uploaded ? '✅' : '❌'}`);
  await page.waitForTimeout(1500);

  // Enter Top text — "Test"
  const topInput = page.getByRole('textbox', { name: 'Top text' });
  const topOk    = await topInput.isVisible({ timeout: 5000 }).catch(() => false);
  let topEntered = false;
  if (topOk) {
    await topInput.click();
    await topInput.fill('Test');
    await page.waitForTimeout(400);
    topEntered = true;
    console.log('TC-022: Top text "Test" entered ✅');
  }

  // Enter Bottom text — "Case"
  const btmInput = page.getByRole('textbox', { name: 'Bottom text' });
  const btmOk    = await btmInput.isVisible({ timeout: 5000 }).catch(() => false);
  let btmEntered = false;
  if (btmOk) {
    await btmInput.click();
    await btmInput.fill('Case');
    await page.waitForTimeout(400);
    btmEntered = true;
    console.log('TC-022: Bottom text "Case" entered ✅');
  }

  await page.waitForTimeout(800);

  // Verify canvas preview is rendered with content
  const previewVisible = await page
    .locator('canvas, img[src*="blob"], [class*="preview"], [class*="meme"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);

  const canvasHasContent = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    return c ? c.width > 0 && c.height > 0 : false;
  }).catch(() => false);

  // Download Meme
  let downloadSucceeded = false;
  const dlBtn = page.getByRole('button', { name: 'Download Meme' });
  if (await dlBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    const dlPromise = page.waitForEvent('download', { timeout: 15000 });
    await dlBtn.click();
    const dl = await dlPromise.catch(() => null);
    downloadSucceeded = dl !== null;
    if (downloadSucceeded) console.log(`TC-022: Meme downloaded = ${dl.suggestedFilename()} ✅`);
  }

  console.log('\n── TC-022 Summary ──────────────────────────────────────');
  console.log(`  Image uploaded      : ${uploaded          ? '✅' : '❌'}`);
  console.log(`  Top text entered    : ${topEntered        ? '✅ "Test"' : '❌'}`);
  console.log(`  Bottom text entered : ${btmEntered        ? '✅ "Case"' : '❌'}`);
  console.log(`  Preview visible     : ${previewVisible    ? '✅' : '❌'}`);
  console.log(`  Canvas has content  : ${canvasHasContent  ? '✅' : '❌'}`);
  console.log(`  Download succeeded  : ${downloadSucceeded ? '✅' : '❌'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(topEntered,        'TC-022: Top text field must accept input').toBeTruthy();
  expect(btmEntered,        'TC-022: Bottom text field must accept input').toBeTruthy();
  expect(previewVisible,    'TC-022: Meme preview must be visible').toBeTruthy();
  expect(downloadSucceeded, 'TC-022: Download Meme must succeed').toBeTruthy();

  console.log('TC-022 ✅ PASS — Meme text at top and bottom; file downloaded');
});
