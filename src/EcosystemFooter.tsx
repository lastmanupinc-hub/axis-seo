/**
 * EcosystemFooter.tsx — the visible half.
 *
 * Cross-links between sites you own, plus an author credit. Deliberately
 * visible, deliberately small, deliberately useful to a human reader — that is
 * not a compromise, it is the only version that works:
 *
 *   • Hidden links are hidden-link abuse.
 *   • Identical large link blocks stamped across many sites are a link scheme.
 *
 * A handful of real links a reader would click is both legitimate and the thing
 * that actually corroborates the JSON-LD. The `author` node in structured data
 * is an assertion; a visible byline linking to the same URL is evidence.
 */

import { getSeoConfig, type SeoConfig } from './config.js';

export interface EcosystemFooterProps {
	/** `key` of the product this site IS — excluded from the links. */
	current?: string;
	/** Restrict to these product keys. Defaults to all configured products. */
	show?: string[];
	/** Render the "Built by …" credit. Default true. */
	credit?: boolean;
	className?: string;
	config?: SeoConfig;
}

export function EcosystemFooter({
	current,
	show,
	credit = true,
	className,
	config
}: EcosystemFooterProps) {
	const cfg = config ?? getSeoConfig();
	const products = (cfg.products ?? []).filter(
		(p) => p.key !== current && (!show || show.includes(p.key))
	);

	if (!products.length && !credit) return null;

	return (
		<footer className={className} data-axis-ecosystem>
			{credit && cfg.person && (
				<p>
					Built by{' '}
					<a href={cfg.person.url} rel="author">
						{cfg.person.name}
					</a>
					.
				</p>
			)}

			{products.length > 0 && (
				<nav aria-label="Related products">
					{cfg.organization && <span>Also from {cfg.organization.name}: </span>}
					{products.map((p, i) => (
						<span key={p.key}>
							{i > 0 && ' · '}
							<a href={p.url} title={p.description}>
								{p.name}
							</a>
						</span>
					))}
				</nav>
			)}
		</footer>
	);
}

/**
 * Byline — put it under the H1 on articles.
 *
 * Search guidance explicitly encourages accurate authorship information, and
 * that bylines lead to further information about the author. This is the visible
 * counterpart to the `author` node in the JSON-LD.
 */
export function Byline({
	date,
	className,
	config
}: {
	date?: string;
	className?: string;
	config?: SeoConfig;
}) {
	const cfg = config ?? getSeoConfig();
	if (!cfg.person) return null;

	return (
		<p className={className}>
			By{' '}
			<a href={cfg.person.url} rel="author">
				{cfg.person.name}
			</a>
			{date && (
				<>
					{' · '}
					<time dateTime={date}>
						{new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
							year: 'numeric',
							month: 'long',
							day: 'numeric',
							timeZone: 'UTC'
						})}
					</time>
				</>
			)}
		</p>
	);
}
