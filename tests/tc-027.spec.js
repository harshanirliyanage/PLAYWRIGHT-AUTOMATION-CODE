// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-027 — OCR on image with handwritten text (Image to Text)
//
// EXPECTED RESULT: FAIL  ❌  BUG: OCR cannot recognize handwritten text
// ================================================================

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');
const zlib = require('zlib');

const BASE_URL = 'https://www.pixelssuite.com';

// ---------------------------------------------------------------
// Build a PNG with black pixel "strokes" simulating handwritten text
// White background with random black pixel blocks forming word-like shapes
// ---------------------------------------------------------------
function buildHandwritingPng(width, height) {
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

  // White background pixels
  const rowSize = 1 + width * 3;
  const raw     = Buffer.alloc(height * rowSize, 255); // all white
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0; // filter byte
  }

  // Draw black stroke blocks that look vaguely like letters/handwriting
  const strokes = [
    { x1: 20, y1: 20, x2: 25, y2: 60 }, // Vertical left bar of H
    { x1: 45, y1: 20, x2: 50, y2: 60 }, // Vertical right bar of H
    { x1: 20, y1: 38, x2: 50, y2: 43 }, // Horizontal crossbar of H
    { x1: 65, y1: 25, x2: 68, y2: 60 }, // "i" body
    { x1: 65, y1: 18, x2: 68, y2: 22 }, // "i" dot
    { x1: 80, y1: 30, x2: 110, y2: 35 }, // Scribble lines
    { x1: 80, y1: 45, x2: 100, y2: 50 },
    { x1: 80, y1: 55, x2: 115, y2: 60 },
    { x1: 130, y1: 20, x2: 135, y2: 60 },
    { x1: 150, y1: 20, x2: 180, y2: 25 },
    { x1: 150, y1: 38, x2: 175, y2: 43 },
    { x1: 150, y1: 55, x2: 180, y2: 60 },
  ];

  for (const s of strokes) {
    for (let y = Math.max(0, s.y1); y < Math.min(height, s.y2); y++) {
      for (let x = Math.max(0, s.x1); x < Math.min(width, s.x2); x++) {
        const off = y * rowSize + 1 + x * 3;
        raw[off] = 0; raw[off + 1] = 0; raw[off + 2] = 0; // black
      }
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

  // Handwriting-like image — white BG with black pixel strokes
  fs.writeFileSync(path.join(dir, 'handwritten-image.png'), buildHandwritingPng(400, 300));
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

// ================================================================
// TC-027 — OCR on image with handwritten text (Image to Text)
// Manual status  : FAIL ❌  BUG
// Manual actual  : OCR cannot recognize handwritten text properly.
//                 Result is empty or inaccurate.
// ================================================================
test('TC-027: OCR on handwritten text — expect FAIL (BUG)', async ({ page }) => {
  await goToMoreTool(page, 'Image to Text');

  // Upload handwriting-simulation image (black strokes on white)
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 8000 }),
    page.locator('div').filter({ hasText: /^Select image$/ }).click(),
  ]);
  await fc.setFiles(path.join(__dirname, '..', 'test-files', 'handwritten-image.png'));
  await page.waitForTimeout(3000);
  console.log('TC-027: Handwritten-style image uploaded ✅');

  // Click Start OCR
  const ocrBtn        = page.getByRole('button', { name: 'Start OCR' });
  const ocrBtnVisible = await ocrBtn.isVisible({ timeout: 8000 }).catch(() => false);
  let ocrStarted      = false;

  if (ocrBtnVisible) {
    await ocrBtn.click();
    await page.waitForTimeout(6000); // OCR takes time
    ocrStarted = true;
    console.log('TC-027: OCR started ✅');
  } else {
    console.log('TC-027: Start OCR button not found ❌');
  }

  // Read OCR result area
  const resultArea    = page.locator('textarea, [class*="result"], [class*="output"], pre').first();
  const resultVisible = await resultArea.isVisible({ timeout: 8000 }).catch(() => false);
  const resultText    = resultVisible
    ? ((await resultArea.inputValue().catch(() => '')) ||
       (await resultArea.textContent().catch(() => '')))
    : '';

  // "Meaningful" means at least 2 recognizable English words
  const wordMatches   = (resultText.match(/[a-zA-Z]{3,}/g) || []);
  const ocrMeaningful = wordMatches.length >= 2;

  // ── BUG ─────────────────────────────────────────────────────────
  // Severity : Medium | Priority : Medium
  // Expected : OCR recognizes handwritten text (at least partially)
  // Actual   : OCR cannot properly recognize handwritten text.
  //            Result is empty or garbled — no useful text extracted.
  //            The tool works for printed text only, not handwriting.
  // ────────────────────────────────────────────────────────────────
  console.log('\n── TC-027 BUG ──────────────────────────────────────────');
  console.log(`  Image uploaded       : ✅ (pixel strokes on white background)`);
  console.log(`  OCR started          : ${ocrStarted    ? '✅' : '❌'}`);
  console.log(`  Result area visible  : ${resultVisible ? '✅' : '❌'}`);
  console.log(`  OCR output text      : "${resultText.trim().substring(0, 80)}"`);
  console.log(`  Words recognized     : ${wordMatches.length} (need ≥2 for "meaningful")`);
  console.log(`  OCR meaningful       : ${ocrMeaningful ? '✅' : '❌ BUG — cannot read handwriting'}`);
  console.log('  Severity  : Medium  |  Priority : Medium');
  console.log('  Expected  : OCR recognizes handwritten text at least partially');
  console.log('  Actual    : OCR fails to produce meaningful output for handwriting');
  console.log('──────────────────────────────────────────────────────');

  if (!ocrMeaningful) {
    console.warn('TC-027 ❌ FAIL — BUG confirmed: OCR cannot read handwritten text (matches manual FAIL)');
  }

  // FAIL — matches manual FAIL (OCR cannot recognize handwriting)
  expect(ocrMeaningful,
    'BUG: OCR must recognize handwritten text — currently returns empty/garbled output'
  ).toBeTruthy();
});
