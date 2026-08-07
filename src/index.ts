/**
 * axis-seo — core entry point.
 *
 * Framework-agnostic. React components live at `axis-seo/react` and the Vite
 * plugin at `axis-seo/vite`, so a Svelte or Vue project never pulls React in.
 */

export {
	defineSeoConfig,
	getSeoConfig,
	resetSeoConfig,
	type SeoConfig,
	type PersonConfig,
	type OrganizationConfig,
	type ProductConfig
} from './config.js';

export {
	buildSchema,
	buildMeta,
	type SeoInput,
	type PageKind,
	type Breadcrumb,
	type FaqItem,
	type MetaTag
} from './schema.js';

export { auditPage, type AuditResult } from './audit.js';
