// ================================================================
// SQA LAB 03 — Playwright Automation Tests
// Website: https://www.pixelssuite.com/
// TC-007 — All footer links work
//
// EXPECTED RESULT: PASS  ✅  All 5 footer links verified
// ================================================================

const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://www.pixelssuite.com';

// ================================================================
// TC-007 — All footer links work
// Manual result: PASS ✅
// ================================================================
test('TC-007: All footer links work', async ({ page }) => {
  const footerLinks = [
    { name: 'About Us',         path: '/about'      },
    { name: 'Contact',          path: '/contact'    },
    { name: 'Privacy Policy',   path: '/privacy'    },
    { name: 'Terms of Service', path: '/terms'      },
    { name: 'Disclaimer',       path: '/disclaimer' },
  ];

  for (const { name, path: expectedPath } of footerLinks) {
    await page.goto(BASE_URL);
    await page.waitForTimeout(800);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);

    const link = page.getByRole('link', { name });
    const href = await link.getAttribute('href').catch(() => 'N/A');
    await link.click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    const url = page.url();
    const bodyText = (await page.locator('body').textContent().catch(() => '')).toLowerCase();
    const is404    = bodyText.includes('404') || bodyText.includes('not found');
    const correct  = url.includes(expectedPath);

    console.log(
      `TC-007: "${name}" → ${url} | 404=${is404} | correct=${correct} | ` +
      `${(!is404 && correct) ? 'PASS ✅' : 'FAIL ❌'}`
    );
    expect(is404,   `Link "${name}" must not return 404`).toBeFalsy();
    expect(correct, `Link "${name}" must navigate to ${expectedPath}`).toBeTruthy();
  }

  console.log('\n── TC-007 Summary ──────────────────────────────────────');
  footerLinks.forEach(l => console.log(`  PASS ✅  "${l.name}" → ${l.path}`));
  console.log('TC-007 ✅ PASS — All 5 footer links verified successfully');
});
