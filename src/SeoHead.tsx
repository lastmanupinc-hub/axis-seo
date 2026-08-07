/**
 * SeoHead.tsx — per-page head tags and JSON-LD for React apps.
 *
 *   <SeoHead kind="article" title="…" description="…" path="/docs" />
 *
 * Emits during SSG/SSR (so the tags land in the static file) and updates the
 * live document on client navigation.
 *
 * ⚠️ For a crawler to see any of this, the page must be prerendered. Tags added
 * at runtime are invisible to OAI-SearchBot, Claude-SearchBot, PerplexityBot and
 * every social preview bot — none of them execute JavaScript. This component
 * makes the head correct; it cannot make an un-prerendered route visible.
 *
 * If you are not tied to React, prefer the Vite plugin (`axis-seo/vite`): it
 * does the same job at build time, for any framework.
 */

import { useEffect } from 'react';
import { buildSchema, buildMeta, type PageKind, type Breadcrumb, type FaqItem } from './schema.js';
import { getSeoConfig, type SeoConfig } from './config.js';

export interface SeoHeadProps {
	kind?: PageKind;
	title: string;
	description: string;
	/** Site-relative path, e.g. "/docs". Becomes the canonical URL. */
	path: string;
	image?: string;
	datePublished?: string;
	dateModified?: string;
	breadcrumbs?: Breadcrumb[];
	/** Only when the Q&A is visibly rendered on the page. */
	faq?: FaqItem[];
	product?: string;
	extra?: Record<string, unknown>[];
	/** Overrides the module-level config. */
	config?: SeoConfig;
}

/** Optional convenience wrapper — calling defineSeoConfig() at startup is equivalent. */
export function SeoProvider({
	config,
	children
}: {
	config: SeoConfig;
	children?: React.ReactNode;
}) {
	return <>{children}</>;
}

const OWNED = 'data-axis-seo';

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
	let el = document.head.querySelector<HTMLElement>(`${selector}[${OWNED}]`);
	if (!el) {
		el = create();
		el.setAttribute(OWNED, '');
		document.head.appendChild(el);
	}
	return el;
}

export function SeoHead(props: SeoHeadProps) {
	const cfg = props.config ?? getSeoConfig();
	const input = { ...props, config: cfg };

	const meta = buildMeta(input);
	const schemaJson = JSON.stringify(buildSchema(input));
	const metaJson = JSON.stringify(meta.meta);
	const isServer = typeof document === 'undefined';

	useEffect(() => {
		if (isServer) return;
		document.title = meta.title;

		upsert('link[rel="canonical"]', () => {
			const l = document.createElement('link');
			l.setAttribute('rel', 'canonical');
			return l;
		}).setAttribute('href', meta.canonical);

		for (const m of meta.meta) {
			const attr = m.name ? 'name' : 'property';
			const value = m.name ?? m.property!;
			upsert(`meta[${attr}="${value}"]`, () => {
				const e = document.createElement('meta');
				e.setAttribute(attr, value);
				return e;
			}).setAttribute('content', m.content);
		}

		upsert('script[type="application/ld+json"]', () => {
			const e = document.createElement('script');
			e.setAttribute('type', 'application/ld+json');
			return e;
		}).textContent = schemaJson;
		// Re-runs on any prop change, so the machine-readable layer tracks the page.
	}, [isServer, meta.title, meta.canonical, metaJson, schemaJson]);

	if (!isServer) return null;

	return (
		<>
			<title>{meta.title}</title>
			<link rel="canonical" href={meta.canonical} />
			{meta.meta.map((m, i) =>
				m.name ? (
					<meta key={i} name={m.name} content={m.content} />
				) : (
					<meta key={i} property={m.property} content={m.content} />
				)
			)}
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />
		</>
	);
}
