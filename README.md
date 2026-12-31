# axis-seo

Make a JavaScript app readable by the crawlers that don't run JavaScript.

Per-page metadata, a JSON-LD entity graph, and a raw-HTML audit CLI that fails your build when a route ships empty. Framework-agnostic — the Vite plugin transforms built HTML, so React, Svelte, Vue and vanilla all work the same way.

```bash
npm i -D axis-seo
npx axis-seo-audit dist
```

---

## The problem this exists for

A single-page app builds to this:

```html
<body>
  <div id="root"></div>
  <script type="module" src="/main.js"></script>
</body>
```

Extracted body text: **zero characters.**

The usual reassurance is "Googlebot renders JavaScript." It does, on a delayed second pass. Almost nothing else does:

| Crawler | Runs JS? | Sees your content |
|---|---|---|
| Googlebot | Yes, second pass | Eventually |
| OAI-SearchBot (ChatGPT citations) | **No** | Nothing |
| Claude-SearchBot | **No** | Nothing |
| PerplexityBot | **No** | Nothing |
| Bingbot (powers Copilot) | Limited | Little |
| LinkedIn / Facebook / X previews | **No** | Meta tags only |

If being citable by AI assistants matters to you, that table is the whole argument.

A browser will never show you this. DevTools renders the JS and everything looks fine, which is exactly why the bug survives for years. `curl` shows you the truth, and so does this package's audit.

---

## Quick start

**1. Define the entity graph once**

```ts
// seo.config.ts
import { defineSeoConfig } from 'axis-seo';

export default defineSeoConfig({
  siteUrl: 'https://example.com/',   // trailing slash required
  siteName: 'Example',
  person: {
    id: 'https://example.com/#person',
    name: 'Jane Q. Example',
    url: 'https://example.com/about',
    jobTitle: 'Founder',
    sameAs: ['https://github.com/janeexample'],  // must link back — see below
  },
  organization: {
    id: 'https://example.com/#org',
    name: 'Example Co',
    url: 'https://example.com/',
    legalName: 'Example Holdings LLC',
  },
  products: [
    { key: 'widget', name: 'Widget', url: 'https://widget.example.com/' },
  ],
  defaultImage: '/og.png',
});
```

**2. Add the Vite plugin**

```ts
// vite.config.ts
import { axisSeo } from 'axis-seo/vite';
import seoConfig from './seo.config';

export default defineConfig({
  plugins: [
    react(),  // or svelte(), vue(), or nothing
    axisSeo({
      config: seoConfig,
      routes: [
        { path: '/',     title: 'Example — widgets that work', description: '…' },
        { path: '/docs', title: 'Docs — Example', description: '…', kind: 'article' },
      ],
    }),
  ],
});
```

Each route gets its own HTML file, title, canonical, OG tags and JSON-LD, plus `sitemap.xml` and `robots.txt`.

**List only public routes.** Dashboards and account pages stay out — crawlers have no business there, and pre-rendering them leaks structure for no benefit.

**3. Audit the build**

```json
{ "scripts": { "build": "vite build && axis-seo-audit dist" } }
```

Exits non-zero when a route ships empty, so the regression fails the build instead of shipping silently.

---

## What it will not do

It emits **JSON-LD and real head tags**. It will never emit hidden text, off-screen links, `opacity: 0` blocks, or markup describing content that isn't on the page.

Those are hidden-text abuse and invalid structured data. Both are enforced by silent ranking demotion — no warning, no appeal, and you find out months later when nothing ranks. JSON-LD is the sanctioned mechanism for machine-readable page data and gets you the same result legitimately.

The corollary: **only mark up what a visitor can see.** `faq` entries require the Q&A to be visibly rendered. If you find yourself wanting to describe content that isn't there, add the content.

---

## The reciprocity rule

`person.sameAs` is the highest-leverage field in the config, and the easiest to get wrong.

A profile belongs in that list **only once it links back** to `person.url`. One-directional `sameAs` is an unverified assertion. Reciprocated, it's two independent sources agreeing — which is what search engines actually reconcile entities on.

Listing ten profiles you haven't updated is worse than listing two you have.

---

## API

| Export | Purpose |
|---|---|
| `defineSeoConfig(config)` | Define the entity graph. Validates `siteUrl`. |
| `buildSchema(input)` | JSON-LD `@graph` for a page |
| `buildMeta(input)` | Title, canonical and meta tags for a page |
| `auditPage(html, url?)` | Audit raw HTML; returns findings |
| `axisSeo(options)` | Vite plugin (`axis-seo/vite`) |
| `SeoHead`, `Byline`, `EcosystemFooter` | React components (`axis-seo/react`) |

`kind` accepts `website` · `article` · `software` · `collection` · `profile` · `faq`.

### CLI

```bash
axis-seo-audit dist                        # every .html in a directory
axis-seo-audit https://example.com/docs    # a live URL
axis-seo-prerender dist --routes seo.config.ts
```

`axis-seo-prerender` serves the build locally and drives an **already-installed** Chrome or Edge with `--headless --dump-dom`, writing each route's rendered markup back into its HTML file. No browser download, no Puppeteer dependency.

---

## What I'd do differently

Written after using this on four production sites. These are real regrets, not humility theatre.

**1. The Vite plugin should have been the only API.** I built the React `SeoHead` component first, then discovered half the sites I needed it for were Svelte. The plugin — which transforms built HTML and doesn't care about the framework — does everything the component does and works everywhere. The component now exists mostly for people who want per-page control inside React, and it's the part I'd cut first.

**2. Prerendering via headless Chrome is a compromise I'd revisit.** It works, requires no dependencies, and handles apps that read `localStorage` during render or use custom routers where `renderToString` crashes. But it's slow (a second or two per route), depends on a browser being installed, and is hard to run in a minimal CI container. Framework-native SSG (`vite-react-ssg`, SvelteKit's prerenderer) is better when the app can accommodate it. Reach for the prerenderer when it can't.

**3. `auditPage` uses regex, not a real HTML parser.** Deliberate — zero dependencies, and it approximates what a naive crawler does. But it will miscount headings inside comments and can be fooled by attribute values containing tag-like strings. If this grows, `node-html-parser` is the right call. I hit this immediately: an HTML comment containing the literal string `<title>` broke my own check.

**4. There's no way to express "this route is intentionally not indexed."** Right now you omit it from `routes` and it silently gets no treatment. An explicit `noindex: true` that emits the meta tag and skips the sitemap would be clearer than absence-as-configuration.

**5. The audit's thresholds are hardcoded.** `bodyTextLength < 200` is a guess that happens to work. It should be configurable, and it should probably scale with page type — a pricing page and a blog post have very different reasonable minimums.

---

## Development

```bash
npm install
npm test          # 30 tests
npm run build
```

Tests cover schema construction, entity attribution, URL resolution, meta generation, and the audit's detection of empty SPA shells, invalid JSON-LD, and missing head tags.

## Hosted / commercial

From the same author. [Axis' Iliad](https://iliad.trustfabric.ai) turns any codebase into agent-ready artifacts (AGENTS.md, CLAUDE.md, .cursorrules, MCP configs; 152 generators). Pricing: [https://iliad.trustfabric.ai/pricing](https://iliad.trustfabric.ai/pricing).

## License

MIT
