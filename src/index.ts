/**
 * 🎙️ Vouyce
 * Brand voice management for AI agents.
 * Define, store, and enforce voice profiles across all generated content.
 *
 * @example
 * ```ts
 * import { Vouyce } from 'vouyce';
 *
 * const vouyce = new Vouyce({ data_dir: '.vouyce' });
 * await vouyce.ready();
 *
 * // Create a profile
 * vouyce.create({ name: 'my-brand', tone: ['professional', 'friendly'] });
 *
 * // Check content
 * const result = vouyce.check({ content: 'Your text here', profile_name: 'my-brand' });
 * console.log(`Score: ${result.score}/100, Violations: ${result.violations.length}`);
 * ```
 */

export { Vouyce } from './core/vouyce.js';
export { VouyceDB } from './core/database.js';
export { checkContent } from './core/checker.js';
export type { CheckResult } from './core/checker.js';
export { SEED_PROFILES, CUBICREW_PROFILE, VINCE_LINKEDIN_PROFILE } from './core/seeds.js';
export * from './core/types.js';
export { VouyceError, ValidationError, NotFoundError, ConfigError, DuplicateError } from './core/errors.js';
export { validateConfig } from './core/config.js';
