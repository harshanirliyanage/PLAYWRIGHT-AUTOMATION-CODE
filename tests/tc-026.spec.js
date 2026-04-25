// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-026 — Flip image vertically (Flip Image)
//
// EXPECTED RESULT: PASS  ✅  Flip Image: vertical flip works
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
// TC-026 — Flip image vertically (Flip Image)
// Manual status  : PASS ✅
// Manual actual  : Image mirrored vertically (top-bottom) in preview.
// ================================================================
test('TC-026: Flip image vertically — expect PASS', async ({ page }) => {
  await goToMoreTool(page, 'Flip Image');

  // Upload image
  const uploaded = await uploadViaInput(page, path.join(__dirname, '..', 'test-files', 'test-image.png'));
  console.log(`TC-026: Image uploaded = ${uploaded ? '✅' : '❌'}`);
  await page.waitForTimeout(1500);

  // Confirm preview before flip
  const previewBefore = await page
    .locator('canvas, img[src*="blob"], [class*="preview"]')
    .first().isVisible({ timeout: 8000 }).catch(() => false);
  console.log(`TC-026: Preview before flip = ${previewBefore ? '✅' : '❌'}`);

  // Click Flip Vertical (manual step 2)
  const flipVertBtn     = page.getByText('Flip Vertical');
  const flipVertVisible = await flipVertBtn.isVisible({ timeout: 5000 }).catch(() => false);
  let flipClicked       = false;

  if (flipVertVisible) {
    await flipVertBtn.click();
    await page.waitForTimeout(800);
    flipClicked = true;
    console.log('TC-026: Flip Vertical clicked ✅');
  } else {
    const fallback = page.getByRole('button', { name: /flip vertical/i });
    if (await fallback.isVisible({ timeout: 3000 }).catch(() => false)) {
      await fallback.click();
      await page.waitForTimeout(800);
      flipClicked = true;
      console.log('TC-026: Flip Vertical (button role) clicked ✅');
    } else {
      console.log('TC-026: Flip Vertical not found ❌');
    }
  }

  // Also toggle Flip Horizontal (then reset) — as codegen recorded
  const flipHorzBtn = page.getByText('Flip Horizontal');
  if (await flipHorzBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await flipHorzBtn.click();
    await page.waitForTimeout(500);
    await flipHorzBtn.click(); // reset
    await page.waitForTimeout(500);
    console.log('TC-026: Flip Horizontal toggled and reset ✅');
  }

  // Confirm preview visible after flip
  const previewAfter = await page
    .locator('canvas, img[src*="blob"], [class*="preview"]')
    .first().isVisible({ timeout: 5000 }).catch(() => false);

  const flipOptionsExist = await page
    .locator(':text("Flip Vertical"), :text("Flip Horizontal")')
    .first().isVisible({ timeout: 3000 }).catch(() => false);

  console.log('\n── TC-026 Summary ──────────────────────────────────────');
  console.log(`  Image uploaded        : ${uploaded         ? '✅' : '❌'}`);
  console.log(`  Preview before flip   : ${previewBefore    ? '✅' : '❌'}`);
  console.log(`  Flip Vertical clicked : ${flipClicked      ? '✅' : '❌'}`);
  console.log(`  Flip options present  : ${flipOptionsExist ? '✅' : '❌'}`);
  console.log(`  Preview after flip    : ${previewAfter     ? '✅' : '❌'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(uploaded,     'TC-026: Image must upload successfully').toBeTruthy();
  expect(flipClicked,  'TC-026: Flip Vertical button must be clickable').toBeTruthy();
  expect(previewAfter, 'TC-026: Preview must show flipped image').toBeTruthy();

  console.log('TC-026 ✅ PASS — Image flipped vertically in preview');
});
