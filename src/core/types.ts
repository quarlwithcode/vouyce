/**
 * 🎙️ Vouyce — Core Types & Schema
 * The data model for brand voice management.
 */

import { z } from 'zod';

// ─── Version Constants ───────────────────────────────────

export const SPEC_VERSION = '0.1.0';
export const APP_VERSION = '0.1.0';

// ─── Formality Levels ────────────────────────────────────

export const FORMALITY_LEVELS = ['casual', 'conversational', 'professional', 'formal', 'academic'] as const;
export type FormalityLevel = typeof FORMALITY_LEVELS[number];

// ─── Sentence Length ─────────────────────────────────────

export const SENTENCE_LENGTHS = ['short', 'medium', 'long', 'mixed'] as const;
export type SentenceLength = typeof SENTENCE_LENGTHS[number];

// ─── Severity Levels ─────────────────────────────────────

export const SEVERITY_LEVELS = ['error', 'warning', 'suggestion'] as const;
export type Severity = typeof SEVERITY_LEVELS[number];

// ─── Voice Profile ───────────────────────────────────────

export const VoiceProfileSchema = z.object({
  /** Unique profile ID (UUID) */
  id: z.string(),

  /** Human-readable profile name (e.g., "cubicrew-brand") */
  name: z.string().min(1).max(100),

  /** Display name (e.g., "CubiCrew Brand Voice") */
  display_name: z.string().optional(),

  /** What this profile is for */
  description: z.string().default(''),

  /** Version for tracking changes */
  version: z.string().default('1.0.0'),

  // ─── Tone ────────────────────────────────────────

  /** Tone keywords that define the voice (e.g., "professional", "direct", "fun") */
  tone: z.array(z.string()).default([]),

  /** Formality level */
  formality: z.enum(FORMALITY_LEVELS).default('professional'),

  // ─── Vocabulary ──────────────────────────────────

  /** Words/phrases to prefer (mapped to why) */
  preferred_words: z.array(z.object({
    word: z.string(),
    reason: z.string().optional(),
  })).default([]),

  /** Words/phrases to ban (mapped to replacement + why) */
  banned_words: z.array(z.object({
    word: z.string(),
    replacement: z.string().optional(),
    reason: z.string().optional(),
  })).default([]),

  // ─── Style Rules ─────────────────────────────────

  /** Preferred sentence length */
  sentence_length: z.enum(SENTENCE_LENGTHS).default('medium'),

  /** Use contractions? */
  use_contractions: z.boolean().default(true),

  /** Use emoji? */
  use_emoji: z.boolean().default(false),

  /** Use exclamation marks? */
  use_exclamations: z.boolean().default(false),

  /** Maximum paragraph length (sentences) */
  max_paragraph_sentences: z.number().int().min(1).max(20).default(5),

  /** Use active voice over passive */
  prefer_active_voice: z.boolean().default(true),

  /** Additional custom rules (free-text, checked by AI) */
  custom_rules: z.array(z.object({
    rule: z.string(),
    severity: z.enum(SEVERITY_LEVELS).default('warning'),
    example_good: z.string().optional(),
    example_bad: z.string().optional(),
  })).default([]),

  // ─── Examples ────────────────────────────────────

  /** Good/bad writing examples for calibration */
  examples: z.array(z.object({
    good: z.string(),
    bad: z.string(),
    context: z.string().optional(),
  })).default([]),

  // ─── Brand Context ───────────────────────────────

  /** Brand/person name */
  brand_name: z.string().optional(),

  /** Tagline */
  tagline: z.string().optional(),

  /** Mission statement */
  mission: z.string().optional(),

  /** Core values */
  values: z.array(z.string()).default([]),

  /** Target audience description */
  audience: z.string().optional(),

  /** Content platforms this voice is used on */
  platforms: z.array(z.string()).default([]),

  // ─── Metadata ────────────────────────────────────

  /** Tags for organizing profiles */
  tags: z.array(z.string()).default([]),

  /** ISO 8601 creation timestamp */
  created_at: z.string(),

  /** ISO 8601 last-updated timestamp */
  updated_at: z.string(),
});

export type VoiceProfile = z.infer<typeof VoiceProfileSchema>;

// ─── Content Check ───────────────────────────────────────

export const ViolationSchema = z.object({
  /** What rule was violated */
  rule: z.string(),

  /** Severity level */
  severity: z.enum(SEVERITY_LEVELS),

  /** The violating text */
  text: z.string(),

  /** Where in the content (character offset) */
  offset: z.number().optional(),

  /** Suggested fix */
  suggestion: z.string().optional(),
});
export type Violation = z.infer<typeof ViolationSchema>;

export const ContentCheckSchema = z.object({
  /** Check ID */
  id: z.string(),

  /** Profile ID used for check */
  profile_id: z.string(),

  /** Profile name (denormalized for display) */
  profile_name: z.string(),

  /** The content that was checked */
  content: z.string(),

  /** Content truncated for storage (first 500 chars) */
  content_preview: z.string(),

  /** Voice alignment score (0-100) */
  score: z.number().min(0).max(100),

  /** Violations found */
  violations: z.array(ViolationSchema),

  /** Total violation count by severity */
  counts: z.object({
    errors: z.number(),
    warnings: z.number(),
    suggestions: z.number(),
  }),

  /** ISO 8601 timestamp */
  checked_at: z.string(),
});
export type ContentCheck = z.infer<typeof ContentCheckSchema>;

// ─── Configuration ───────────────────────────────────────

export interface VouyceConfig {
  /** Path to data directory */
  data_dir: string;

  /** Port for API server */
  port: number;

  /** Default profile name to use when none specified */
  default_profile?: string;
}

export const DEFAULT_CONFIG: VouyceConfig = {
  data_dir: '.vouyce',
  port: 3457,
};

// ─── Input Types ─────────────────────────────────────────

export interface CreateProfileInput {
  name: string;
  display_name?: string;
  description?: string;
  tone?: string[];
  formality?: FormalityLevel;
  preferred_words?: Array<{ word: string; reason?: string }>;
  banned_words?: Array<{ word: string; replacement?: string; reason?: string }>;
  sentence_length?: SentenceLength;
  use_contractions?: boolean;
  use_emoji?: boolean;
  use_exclamations?: boolean;
  max_paragraph_sentences?: number;
  prefer_active_voice?: boolean;
  custom_rules?: Array<{ rule: string; severity?: Severity; example_good?: string; example_bad?: string }>;
  examples?: Array<{ good: string; bad: string; context?: string }>;
  brand_name?: string;
  tagline?: string;
  mission?: string;
  values?: string[];
  audience?: string;
  platforms?: string[];
  tags?: string[];
}

export interface CheckContentInput {
  content: string;
  profile_name?: string;
  profile_id?: string;
}

export interface UpdateProfileInput {
  /** Fields to merge-update (any subset of CreateProfileInput) */
  [key: string]: unknown;
}
