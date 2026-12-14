// Who can see a website page: 'everyone' (the default) or 'admin' (only signed-in people on the site's editor list).
// Server-side helpers shared by the websites. The choice is kept inside the saved page data (root props), so no new
// database field is needed. Plain JavaScript like accounts.js, so a server running in plain Node can import it.
// Each site passes its own page loading and saving; nothing here names a site or a database.

export const pageAccess = (data) => (data?.root?.props?.access === 'admin' ? 'admin' : 'everyone');

export function withPageAccess(data, access) {
  const props = { ...(data?.root?.props || {}) };
  if (access === 'admin') props.access = 'admin';
  else delete props.access;
  return { ...data, root: { ...(data?.root || {}), props } };
}

const linkPath = (link) => String(link || '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();

// The title bar data without menu items that point at any of these page names.
export function hidePagesFromMenu(headerData, slugs) {
  const hidden = new Set(slugs.map((s) => linkPath(`/${s}`)));
  if (!hidden.size || !Array.isArray(headerData?.content)) return headerData;
  return {
    ...headerData,
    content: headerData.content.map((block) => (Array.isArray(block?.props?.menu)
      ? { ...block, props: { ...block.props, menu: block.props.menu.filter((m) => !hidden.has(linkPath(m?.link))) } }
      : block)),
  };
}

// Adds PUT <base>/:slug/access { access } for signed-in editors.
// loadPage(slug) returns the saved page data or null; savePage(slug, data) stores it. The home page stays public.
export function registerPageAccess(app, { base, requireEditor, loadPage, savePage }) {
  app.put(`${base}/:slug/access`, requireEditor, async (req, res) => {
    const slug = String(req.params.slug);
    const access = req.body?.access;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return res.status(400).json({ error: 'Page names use lowercase letters, numbers and dashes.' });
    if (access !== 'everyone' && access !== 'admin') return res.status(400).json({ error: 'Choose who can see this page.' });
    if (slug === 'home' && access === 'admin') return res.status(400).json({ error: 'The home page is always public.' });
    try {
      const data = await loadPage(slug);
      if (!data) return res.status(404).json({ error: 'Page not found.' });
      await savePage(slug, withPageAccess(data, access));
      res.json({ success: true });
    } catch (error) {
      console.error('Page access error:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'Could not change who can see this page. Try again.' });
    }
  });
}
