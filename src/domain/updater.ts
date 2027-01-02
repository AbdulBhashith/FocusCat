/**
 * Pure, offline-safe GitHub Releases update checker for FocusCat.
 * Only performs a read-only GET against the public Releases API — zero user data is ever sent.
 */

export const GITHUB_REPO = 'AbdulBhashith/FocusCat';
export const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases/latest`;

export interface ReleaseInfo {
  tagName: string;
  version: string;
  title: string;
  notes: string;
  releaseUrl: string;
  apkUrl: string | null;
  apkName: string | null;
  apkSizeBytes: number | null;
  publishedAt: string | null;
}

export type UpdateCheckResult =
  | { status: 'update-available'; currentVersion: string; release: ReleaseInfo }
  | { status: 'up-to-date'; currentVersion: string; latestVersion: string; release: ReleaseInfo }
  | { status: 'error'; currentVersion: string; reason: 'offline' | 'http' | 'invalid' };

export function parseSemver(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^v/i, '').split(/[+-]/)[0] ?? '';
  if (!/^\d+(\.\d+){0,2}$/.test(cleaned)) return null;
  const parts = cleaned.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function isNewerVersion(remoteVersion: string, currentVersion: string): boolean {
  const remote = parseSemver(remoteVersion);
  const current = parseSemver(currentVersion);
  if (!remote || !current) return false;
  return compareSemver(remoteVersion, currentVersion) > 0;
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatReleaseDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function cleanReleaseNotes(body: string): string {
  return body
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

interface RawAsset {
  name?: unknown;
  browser_download_url?: unknown;
  size?: unknown;
}

export function parseLatestRelease(payload: unknown): ReleaseInfo | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  if (obj.draft === true || obj.prerelease === true) return null;

  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  const parsed = parseSemver(tagName);
  if (!tagName || !parsed) return null;

  const version = `${parsed[0]}.${parsed[1]}.${parsed[2]}`;
  const title =
    typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `FocusCat v${version}`;
  const notes = typeof obj.body === 'string' ? obj.body.trim() : '';
  const releaseUrl =
    typeof obj.html_url === 'string' && obj.html_url.startsWith('https://')
      ? obj.html_url
      : RELEASES_PAGE_URL;
  const publishedAt = typeof obj.published_at === 'string' ? obj.published_at : null;

  let apkUrl: string | null = null;
  let apkName: string | null = null;
  let apkSizeBytes: number | null = null;

  if (Array.isArray(obj.assets)) {
    const apkAssets = (obj.assets as RawAsset[]).filter(
      (a) =>
        typeof a?.name === 'string' &&
        a.name.toLowerCase().endsWith('.apk') &&
        typeof a.browser_download_url === 'string' &&
        a.browser_download_url.startsWith('https://'),
    );
    const preferred =
      apkAssets.find((a) => String(a.name).toLowerCase().includes('arm64')) ?? apkAssets[0];
    if (preferred) {
      apkName = String(preferred.name);
      apkUrl = String(preferred.browser_download_url);
      apkSizeBytes =
        typeof preferred.size === 'number' && Number.isFinite(preferred.size)
          ? preferred.size
          : null;
    }
  }

  return {
    tagName,
    version,
    title,
    notes,
    releaseUrl,
    apkUrl,
    apkName,
    apkSizeBytes,
    publishedAt,
  };
}

export async function checkForAppUpdate(
  currentVersion: string,
  options?: {
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  },
): Promise<UpdateCheckResult> {
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 7000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchFn(LATEST_RELEASE_API, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { status: 'error', currentVersion, reason: 'http' };
    }
    const json: unknown = await res.json();
    const release = parseLatestRelease(json);
    if (!release) {
      return { status: 'error', currentVersion, reason: 'invalid' };
    }
    if (isNewerVersion(release.version, currentVersion)) {
      return { status: 'update-available', currentVersion, release };
    }
    return {
      status: 'up-to-date',
      currentVersion,
      latestVersion: release.version,
      release,
    };
  } catch {
    return { status: 'error', currentVersion, reason: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
