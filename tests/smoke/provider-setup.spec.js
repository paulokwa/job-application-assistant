import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium, expect, test } from '@playwright/test';

const extensionPath = fileURLToPath(new URL('../../', import.meta.url));
const defaultModel = 'gemini-3.5-flash-lite';
const alternateModel = 'gemini-3.8-flash';
const testCredential = randomUUID();
const connected = { candidates: [{ content: { parts: [{ text: 'Connected' }] } }] };

let context;
let worker;

test.beforeAll(async ({ headless }) => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
});

test.beforeEach(async () => {
  await worker.evaluate(() => chrome.storage.local.remove('providerSettings'));
});

test.afterAll(async () => {
  await context?.close();
});

async function openSettings() {
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.providerRequests = [];
    window.fetch = (url, options) => new Promise(resolve => {
      window.providerRequests.push({ url: new URL(url), options, resolve });
    });
  });
  await page.goto(new URL('/settings/settings.html?embed=true', worker.url()).href);
  return page;
}

async function selectOption(page, field, option) {
  const select = page.locator(`#csel-${field}`);
  await select.locator('.csel-trigger').click();
  await select.getByRole('option', { name: option, exact: true }).click();
}

async function finishRequest(page, index, data = connected, status = 200) {
  await expect.poll(() => page.evaluate(() => window.providerRequests.length)).toBe(index + 1);
  await page.evaluate(({ index, status, data }) => {
    window.providerRequests[index].resolve({ ok: status === 200, status, json: async () => data });
  }, { index, status, data });
}

test('new Gemini setup tests the form and saves only on request', async () => {
  const page = await openSettings();
  const key = page.getByLabel('API Key', { exact: true });
  const result = page.locator('#test-result');
  const check = page.getByRole('button', { name: 'Test Connection' });

  await selectOption(page, 'provider', 'Google Gemini');
  await expect(page.locator('#csel-model-trigger')).toHaveText(defaultModel);
  await expect(page.locator('#hint-gemini-model-access')).toBeVisible();
  await check.click();
  await expect(result).toHaveText('Enter your API key before testing the connection.');

  await key.fill(testCredential);
  await expect(result).toBeEmpty();
  await selectOption(page, 'model', 'Custom...');
  const custom = page.getByLabel('Custom model name');
  await expect(custom).toHaveAttribute('placeholder', `e.g. ${defaultModel}`);
  await check.click();
  await expect(result).toHaveText('Enter a custom model name.');
  expect(await page.evaluate(() => window.providerRequests.length)).toBe(0);

  await custom.fill(`models/${defaultModel}`);
  await check.click();
  await finishRequest(page, 0, { candidates: [{ content: { parts: [{ thought: true, text: 'Thought only' }] } }] });
  await expect(result).toContainText('empty response');
  await custom.fill(alternateModel);
  await expect(result).toBeEmpty();
  await check.click();
  await finishRequest(page, 1);
  await expect(result).toHaveText('Connected. To keep changes, click Save AI Settings.');
  expect(await page.evaluate(credential => {
    const { url, options } = window.providerRequests[1];
    return {
      path: url.pathname,
      hasQuery: Boolean(url.search),
      usesFormKey: options.headers['x-goog-api-key'] === credential,
      setsTemperature: Boolean(JSON.parse(options.body).generationConfig?.temperature),
    };
  }, testCredential)).toEqual({
    path: `/v1beta/models/${alternateModel}:generateContent`,
    hasQuery: false,
    usesFormKey: true,
    setsTemperature: false,
  });
  expect(await worker.evaluate(async () => Boolean((await chrome.storage.local.get('providerSettings')).providerSettings))).toBe(false);

  await page.getByRole('button', { name: 'Save AI Settings' }).click();
  await expect(page.getByRole('button', { name: '✓ Saved' })).toBeVisible();
  await page.reload();
  await expect(page.locator('#csel-model-trigger')).toHaveText(alternateModel);
  expect(await key.evaluate((field, credential) => field.value === credential, testCredential)).toBe(true);
  await page.close();
});

test('keeps a saved legacy selection and gives actionable Gemini errors', async () => {
  await worker.evaluate(apiKey => chrome.storage.local.set({
    providerSettings: { provider: 'gemini', apiKey, modelName: 'gemini-2.5-flash' },
  }), testCredential);
  const page = await openSettings();
  const result = page.locator('#test-result');
  const custom = page.getByLabel('Custom model name');
  const check = page.getByRole('button', { name: 'Test Connection' });

  await expect(custom).toHaveValue('gemini-2.5-flash');
  await check.click();
  await finishRequest(page, 0, {}, 404);
  await expect(result).toContainText('unavailable for this project');
  await expect(result).toContainText(defaultModel);
  expect(await page.evaluate(() => window.providerRequests.length)).toBe(1);

  await selectOption(page, 'model', defaultModel);
  await expect(result).toBeEmpty();
  await check.click();
  await finishRequest(page, 1, {}, 404);
  await expect(result).toContainText('Check model access in Google AI Studio');
  await expect(result).not.toContainText(defaultModel);
  await check.click();
  await finishRequest(page, 2, {}, 403);
  await expect(result).toContainText('whether your project can use this model');

  await selectOption(page, 'provider', 'OpenAI (ChatGPT)');
  await expect(result).toBeEmpty();
  await selectOption(page, 'model', 'Custom...');
  await expect(custom).toHaveAttribute('placeholder', 'e.g. gpt-4o-mini');
  await selectOption(page, 'provider', 'Google Gemini');
  await expect(custom).toHaveValue('gemini-2.5-flash');
  await page.close();
});

test('ignores a late result from a superseded test and clears results on edits', async () => {
  const page = await openSettings();
  const key = page.getByLabel('API Key', { exact: true });
  const result = page.locator('#test-result');
  const check = page.getByRole('button', { name: 'Test Connection' });

  await selectOption(page, 'provider', 'Google Gemini');
  await key.fill(testCredential);
  await check.click();
  await expect(result).toHaveText('Testing…');
  await key.fill('');
  await expect(result).toBeEmpty();
  await check.click();
  await expect(result).toHaveText('Enter your API key before testing the connection.');

  await key.fill(randomUUID());
  await check.click();
  // The mocked fetch can still finish after cancellation.
  await expect.poll(() => page.evaluate(() => window.providerRequests.length)).toBe(2);
  await page.evaluate((data) => window.providerRequests[0].resolve({
    ok: true, status: 200, json: async () => data,
  }), connected);
  expect(await page.evaluate(() => window.providerRequests[0].options.signal.aborted)).toBe(true);
  await expect(result).toHaveText('Testing…');
  await expect(check).toBeDisabled();
  await finishRequest(page, 1);
  await expect(result).toContainText('Connected.');
  await key.fill('');
  await expect(result).toBeEmpty();

  await selectOption(page, 'provider', 'Ollama (Local AI)');
  await check.click();
  await finishRequest(page, 2, { message: { content: 'Connected' } });
  await expect(result).toContainText('Connected.');
  await page.getByLabel('Local Endpoint').fill('http://localhost:11435');
  await expect(result).toBeEmpty();
  await page.close();
});
