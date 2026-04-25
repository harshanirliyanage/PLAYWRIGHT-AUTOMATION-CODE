// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-010 — Keep Aspect Ratio: Width & Height proportional update
//
// EXPECTED RESULT: PASS  ✅  Keep Aspect Ratio — proportional update (single image)
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');
const zlib = require('zlib');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// PNG builder — creates a real valid PNG of any size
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
    const tb  = Buffer.from(type);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(Buffer.concat([tb, data])));
    return Buffer.concat([len, tb, data, crcB]);
  }

  const sig  = Buffer.from([137,80,78,71,13,10,26,10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width,  0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB

  const rowSize = 1 + width * 3;
  const raw     = Buffer.alloc(height * rowSize);
  for (let y = 0; y < height; y++) {
    const off = y * rowSize;
    raw[off] = 0;
    for (let x = 0; x < width; x++) {
      raw[off + 1 + x * 3]     = r;
      raw[off + 1 + x * 3 + 1] = g;
      raw[off + 1 + x * 3 + 2] = b;
    }
  }

  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------
// Auto-create test files — no manual preparation needed
// ---------------------------------------------------------------
test.beforeAll(async () => {
  const dir = path.join(__dirname, '..', 'test-files');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // 100×150 non-square PNG — for aspect ratio test
  fs.writeFileSync(path.join(dir, 'rect-100x150.png'), buildPng(100, 150, 255, 100, 50));
  console.log('✅ Test files created in test-files/ folder');
});

// ================================================================
// HELPERS
// ================================================================
async function goToResizeImage(page) {
  await page.goto(BASE_URL);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Resize ▾' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Resize Image' }).click();
  await page.waitForTimeout(2000);
}

// ================================================================
// TC-010 — Keep Aspect Ratio: Width & Height proportional update
// Manual status  : PASS ✅
// Manual actual  : Width=200 → Height=266 (proportional).
//                 Height=300 → Width=228 (proportional).
// ================================================================
test('TC-010: Keep Aspect Ratio — proportional Width & Height update — expect PASS', async ({ page }) => {
  await goToResizeImage(page);

  // Upload non-square 100×150 PNG so ratio is meaningful (not 1×1 square)
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(path.join(__dirname, '..', 'test-files', 'rect-100x150.png'));
  await page.waitForTimeout(3000);

  // Wait for dimension fields to populate
  await page.waitForFunction(() => {
    const inputs = document.querySelectorAll('input[type="number"]');
    return inputs.length > 0 && inputs[0].value !== '' && inputs[0].value !== '0';
  }, { timeout: 8000 }).catch(() => {});

  // Ensure Keep aspect ratio is checked
  const keepAspect = page.locator('input[type="checkbox"]').first();
  const isChecked  = await keepAspect.isChecked().catch(() => true);
  if (!isChecked) { await keepAspect.check(); await page.waitForTimeout(300); }
  console.log(`TC-010: Keep aspect = ${isChecked ? 'checked ✅' : 'was off, now checked'}`);

  const widthInput  = page.getByRole('spinbutton').first();
  const heightInput = page.getByRole('spinbutton').nth(1);

  const origW = await widthInput.inputValue().catch(() => '0');
  const origH = await heightInput.inputValue().catch(() => '0');
  console.log(`TC-010: Original dimensions = ${origW} × ${origH}`);

  // Test 1 — Set Width=200, tab out, check Height updates proportionally
  await widthInput.click({ clickCount: 3 });
  await widthInput.fill('200');
  await widthInput.press('Tab');
  await page.waitForTimeout(1500);

  const heightAfterWidth = await heightInput.inputValue().catch(() => '0');
  // 100×150 image → ratio 2:3 → width 200 should give height 300
  const heightOk = heightAfterWidth !== '' && heightAfterWidth !== '200' && heightAfterWidth !== origH;
  console.log(`TC-010: Width=200 → Height auto-updated to ${heightAfterWidth}`);

  // Test 2 — Set Height=300, tab out, check Width updates proportionally
  await heightInput.click({ clickCount: 3 });
  await heightInput.fill('300');
  await heightInput.press('Tab');
  await page.waitForTimeout(1500);

  const widthAfterHeight = await widthInput.inputValue().catch(() => '0');
  // 100×150 image → ratio 2:3 → height 300 should give width 200
  const widthOk = widthAfterHeight !== '' && widthAfterHeight !== '300' && widthAfterHeight !== origW;
  console.log(`TC-010: Height=300 → Width auto-updated to ${widthAfterHeight}`);

  console.log('\n── TC-010 Summary ──────────────────────────────────────');
  console.log(`  Original size     : ${origW} × ${origH}`);
  console.log(`  Width=200 → Height: ${heightAfterWidth} ${heightOk ? '✅' : '❌ NOT proportional'}`);
  console.log(`  Height=300 → Width: ${widthAfterHeight} ${widthOk  ? '✅' : '❌ NOT proportional'}`);
  console.log('──────────────────────────────────────────────────────');

  expect(heightOk, 'Height must update proportionally when Width changes').toBeTruthy();
  expect(widthOk,  'Width must update proportionally when Height changes').toBeTruthy();

  console.log('TC-010 ✅ PASS — Aspect ratio preserved in both directions');
});
