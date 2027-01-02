import assert from 'node:assert/strict';
import test from 'node:test';

import {
  checkForAppUpdate,
  cleanReleaseNotes,
  compareSemver,
  formatBytes,
  isNewerVersion,
  parseLatestRelease,
  parseSemver,
} from '../src/domain/updater.ts';

test('parseSemver strips v-prefix and prerelease suffixes', () => {
  assert.deepEqual(parseSemver('v1.15.0'), [1, 15, 0]);
  assert.deepEqual(parseSemver('1.9'), [1, 9, 0]);
  assert.deepEqual(parseSemver('v2.3.4-beta.1'), [2, 3, 4]);
  assert.equal(parseSemver('invalid'), null);
  assert.equal(parseSemver(''), null);
});

test('compareSemver and isNewerVersion handle multi-digit minors correctly', () => {
  assert.ok(compareSemver('1.15.0', '1.9.0') > 0);
  assert.equal(compareSemver('v1.15.0', '1.15.0'), 0);
  assert.ok(compareSemver('1.14.9', '1.15.0') < 0);
  assert.equal(isNewerVersion('v1.16.0', '1.15.0'), true);
  assert.equal(isNewerVersion('v1.15.0', '1.15.0'), false);
  assert.equal(isNewerVersion('v1.14.0', '1.15.0'), false);
  assert.equal(isNewerVersion('not-a-version', '1.15.0'), false);
});

test('formatBytes formats KB and MB cleanly', () => {
  assert.equal(formatBytes(null), '');
  assert.equal(formatBytes(0), '');
  assert.equal(formatBytes(512 * 1024), '512 KB');
  assert.equal(formatBytes(26_214_400), '25.0 MB');
});

test('cleanReleaseNotes strips basic markdown noise', () => {
  assert.equal(cleanReleaseNotes('### Added\n- **Glass** `theme`'), 'Added\n- Glass theme');
});

test('parseLatestRelease extracts APK asset and rejects drafts/prereleases', () => {
  const payload = {
    tag_name: 'v1.16.0',
    name: 'FocusCat v1.16.0',
    body: '## Highlights\n- **Faster** timer',
    html_url: 'https://github.com/AbdulBhashith/FocusCat/releases/tag/v1.16.0',
    published_at: '2027-01-05T10:00:00Z',
    draft: false,
    prerelease: false,
    assets: [
      {
        name: 'checksums.txt',
        browser_download_url: 'https://github.com/AbdulBhashith/FocusCat/releases/download/v1.16.0/checksums.txt',
        size: 120,
      },
      {
        name: 'FocusCat-v1.16.0.apk',
        browser_download_url: 'https://github.com/AbdulBhashith/FocusCat/releases/download/v1.16.0/FocusCat-v1.16.0.apk',
        size: 25_000_000,
      },
    ],
  };

  const parsed = parseLatestRelease(payload);
  assert.ok(parsed);
  assert.equal(parsed.version, '1.16.0');
  assert.equal(parsed.apkName, 'FocusCat-v1.16.0.apk');
  assert.equal(parsed.apkSizeBytes, 25_000_000);
  assert.equal(parseLatestRelease({ ...payload, draft: true }), null);
  assert.equal(parseLatestRelease({ ...payload, prerelease: true }), null);
  assert.equal(parseLatestRelease({ tag_name: 'bad' }), null);
});

test('checkForAppUpdate reports update-available, up-to-date, and offline errors gracefully', async () => {
  const mockNew = (async () =>
    ({
      ok: true,
      json: async () => ({
        tag_name: 'v1.16.0',
        name: 'FocusCat v1.16.0',
        body: '- New stuff',
        html_url: 'https://github.com/AbdulBhashith/FocusCat/releases/tag/v1.16.0',
        assets: [
          {
            name: 'FocusCat-v1.16.0.apk',
            browser_download_url:
              'https://github.com/AbdulBhashith/FocusCat/releases/download/v1.16.0/FocusCat-v1.16.0.apk',
            size: 20_000_000,
          },
        ],
      }),
    }) as Response) as typeof fetch;

  const r1 = await checkForAppUpdate('1.15.0', { fetchImpl: mockNew });
  assert.equal(r1.status, 'update-available');
  if (r1.status === 'update-available') {
    assert.equal(r1.release.version, '1.16.0');
  }

  const r2 = await checkForAppUpdate('1.16.0', { fetchImpl: mockNew });
  assert.equal(r2.status, 'up-to-date');

  const r3 = await checkForAppUpdate('1.15.0', {
    fetchImpl: (async () => {
      throw new Error('Network unreachable');
    }) as typeof fetch,
  });
  assert.deepEqual(r3, { status: 'error', currentVersion: '1.15.0', reason: 'offline' });

  const r4 = await checkForAppUpdate('1.15.0', {
    fetchImpl: (async () => ({ ok: false, status: 403 }) as Response) as typeof fetch,
  });
  assert.deepEqual(r4, { status: 'error', currentVersion: '1.15.0', reason: 'http' });
});
