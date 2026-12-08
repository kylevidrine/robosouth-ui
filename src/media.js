// Server side of the picture library used by the page editor on every site. Server-only: STRAPI_API_KEY never leaves
// the site's server. Settings, read from the site's own server environment: STRAPI_URL, STRAPI_API_KEY, SITE_KEY.
//
// Each site sees only its own pictures: the Strapi media folder is always looked up here from this server's SITE_KEY
// (mediaFolderId on the matching row in Strapi "sites"). The browser never names a folder, and a site with no folder
// stops with an error rather than touching the shared library or another site's folder.

const env = (name) => process.env[name] || '';
const ready = () => !!(env('STRAPI_URL') && env('STRAPI_API_KEY') && env('SITE_KEY'));

const LIST_ERROR = 'The pictures could not be loaded. Try again.';
const UPLOAD_ERROR = 'The picture could not be uploaded. Try again.';
const DELETE_ERROR = 'The picture could not be deleted. Try again.';
const NOT_FOUND = 'That picture could not be found.';
const MAX_UPLOAD = '20mb';

export class MediaFolderError extends Error {}

function strapiFetch(pathAndQuery, init = {}) {
  return fetch(`${env('STRAPI_URL')}${pathAndQuery}`, {
    ...init,
    headers: { Authorization: `Bearer ${env('STRAPI_API_KEY')}`, ...(init.headers || {}) },
  });
}

export async function siteMediaFolderId() {
  const siteKey = env('SITE_KEY');
  if (!siteKey) throw new MediaFolderError('SITE_KEY must be set');
  const query = new URLSearchParams({ 'filters[name][$eq]': siteKey, 'fields[0]': 'mediaFolderId', 'pagination[limit]': '1' });
  const res = await strapiFetch(`/api/sites?${query}`);
  if (!res.ok) throw new Error(`Strapi site lookup failed (${res.status})`);
  const id = (await res.json()).data?.[0]?.mediaFolderId;
  if (!Number.isInteger(id) || id < 1) throw new MediaFolderError(`Strapi site "${siteKey}" has no mediaFolderId`);
  return id;
}

async function filesIn(folder) {
  const res = await strapiFetch(`/api/site-media?folder=${folder}`);
  if (!res.ok) throw new Error(`Strapi media list failed (${res.status})`);
  const files = await res.json();
  return Array.isArray(files) ? files : [];
}

// This site's pictures, newest first.
export async function siteImages() {
  return filesIn(await siteMediaFolderId());
}

// Uploads one file into this site's folder and returns Strapi's file rows.
export async function uploadSiteImage(buffer, name, type) {
  const folder = await siteMediaFolderId();
  const form = new FormData();
  form.append('folder', String(folder));
  form.append('name', name);
  form.append('files', new Blob([new Uint8Array(buffer)], { type }), name);
  const res = await strapiFetch('/api/site-media', { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Strapi upload failed (${res.status})`);
  return res.json();
}

// Deletes one picture only if it is in this site's folder; false for anything else (another site's picture included).
// Checked here and again by Strapi.
export async function deleteSiteImage(id) {
  const folder = await siteMediaFolderId();
  if (!(await filesIn(folder)).some((file) => file.id === Number(id))) return false;
  const res = await strapiFetch(`/api/site-media/${Number(id)}?folder=${folder}`, { method: 'DELETE' });
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`Strapi file delete failed (${res.status})`);
  return true;
}

export function toImage(file) {
  const abs = (url) => (url.startsWith('http') ? url : `${env('STRAPI_URL')}${url}`);
  const thumb = file.formats?.small?.url || file.formats?.thumbnail?.url || file.url;
  return { id: String(file.id), name: file.name, url: abs(file.url), thumbnailUrl: abs(thumb) };
}

// Adds GET/POST `base`, DELETE `base/:id` and GET `base-ready`. requireEditor is the site's own sign-in check and
// runs before every one of them.
export function registerSiteMedia(app, { express, base, requireEditor, notSetUpMessage }) {
  if (!express || !base || typeof requireEditor !== 'function') throw new Error('registerSiteMedia needs express, base and requireEditor');

  const handle = (message, fn) => async (req, res) => {
    if (!ready()) return res.status(503).json({ error: message });
    try {
      await fn(req, res);
    } catch (error) {
      console.error('[site-media]', error instanceof Error ? error.message : error);
      const notSetUp = error instanceof MediaFolderError;
      res.status(notSetUp ? 503 : 500).json({ error: (notSetUp && notSetUpMessage) || message });
    }
  };

  // Whether this site has a picture folder yet.
  app.get(`${base}-ready`, requireEditor, handle(LIST_ERROR, async (_req, res) => {
    try {
      await siteMediaFolderId();
    } catch (error) {
      if (error instanceof MediaFolderError) return res.json({ ready: false });
      throw error;
    }
    res.json({ ready: true });
  }));

  app.get(base, requireEditor, handle(LIST_ERROR, async (_req, res) => {
    res.json({ images: (await siteImages()).map(toImage) });
  }));

  app.post(base, requireEditor, express.raw({ type: 'image/*', limit: MAX_UPLOAD }), handle(UPLOAD_ERROR, async (req, res) => {
    const type = String(req.headers['content-type'] || '');
    if (!type.startsWith('image/') || !Buffer.isBuffer(req.body) || !req.body.length) {
      return res.status(400).json({ error: 'Choose a picture file (JPG, PNG, WebP or GIF).' });
    }
    const name = decodeURIComponent(String(req.headers['x-file-name'] || '')).trim();
    if (!name) return res.status(400).json({ error: 'The picture could not be read. Try again.' });
    const [file] = await uploadSiteImage(req.body, name, type);
    if (!file) throw new Error('Strapi upload returned no file');
    res.json({ image: toImage(file) });
  }));

  app.delete(`${base}/:id`, requireEditor, handle(DELETE_ERROR, async (req, res) => {
    const id = String(req.params.id);
    if (!/^[1-9]\d{0,9}$/.test(id)) return res.status(400).json({ error: NOT_FOUND });
    if (!(await deleteSiteImage(Number(id)))) return res.status(404).json({ error: NOT_FOUND });
    res.json({ ok: true });
  }));
}
