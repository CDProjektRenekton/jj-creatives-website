// Journal articles, kept in src/content/posts.json (admin → Journal). Body is simple HTML. The index, sitemap and
// pages update on build. Drafts (`draft: true`) are left off the site.
import posts from '../content/posts.json' with { type: 'json' };

const shown = posts.filter((p) => !p.draft);
export { shown as posts };
