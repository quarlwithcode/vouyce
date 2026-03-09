/**
 * 🎙️ Vouyce — Core Class
 * High-level API for managing voice profiles and checking content.
 */

import { v4 as uuid } from 'uuid';
import {
  VoiceProfile, ContentCheck, VouyceConfig, CreateProfileInput,
  CheckContentInput, DEFAULT_CONFIG, SPEC_VERSION,
} from './types.js';
import { VouyceDB } from './database.js';
import { checkContent, CheckResult } from './checker.js';
import { NotFoundError, DuplicateError, ValidationError } from './errors.js';

export class Vouyce {
  private _db: VouyceDB;
  private config: VouyceConfig;

  constructor(config: Partial<VouyceConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this._db = new VouyceDB(this.config);
  }

  async ready(): Promise<this> {
    await this._db.ensureReady();
    return this;
  }

  get database(): VouyceDB { return this._db; }

  // ─── Profile Management ────────────────────────────────

  create(input: CreateProfileInput): VoiceProfile {
    // Check for duplicate name
    const existing = this._db.getProfileByName(input.name);
    if (existing) {
      throw new DuplicateError('Profile', input.name);
    }

    const now = new Date().toISOString();
    const profile: VoiceProfile = {
      id: uuid(),
      name: input.name,
      display_name: input.display_name,
      description: input.description || '',
      version: '1.0.0',
      tone: input.tone || [],
      formality: input.formality || 'professional',
      preferred_words: input.preferred_words || [],
      banned_words: input.banned_words || [],
      sentence_length: input.sentence_length || 'medium',
      use_contractions: input.use_contractions ?? true,
      use_emoji: input.use_emoji ?? false,
      use_exclamations: input.use_exclamations ?? false,
      max_paragraph_sentences: input.max_paragraph_sentences || 5,
      prefer_active_voice: input.prefer_active_voice ?? true,
      custom_rules: (input.custom_rules || []).map(r => ({ ...r, severity: r.severity || 'warning' })),
      examples: input.examples || [],
      brand_name: input.brand_name,
      tagline: input.tagline,
      mission: input.mission,
      values: input.values || [],
      audience: input.audience,
      platforms: input.platforms || [],
      tags: input.tags || [],
      created_at: now,
      updated_at: now,
    };

    return this._db.insertProfile(profile);
  }

  get(nameOrId: string): VoiceProfile | null {
    // Try by name first (most common usage)
    const byName = this._db.getProfileByName(nameOrId);
    if (byName) return byName;

    // Try by exact ID
    const byId = this._db.getProfileById(nameOrId);
    if (byId) return byId;

    // Try by ID prefix
    const byPrefix = this._db.findProfileByPrefix(nameOrId);
    if (byPrefix.length === 1) return byPrefix[0];

    return null;
  }

  list(limit = 100): VoiceProfile[] {
    return this._db.listProfiles(limit);
  }

  update(nameOrId: string, updates: Partial<CreateProfileInput>): VoiceProfile {
    const profile = this.get(nameOrId);
    if (!profile) {
      throw new NotFoundError('Profile', nameOrId);
    }

    // If name is being changed, check for duplicates
    if (updates.name && updates.name !== profile.name) {
      const existing = this._db.getProfileByName(updates.name);
      if (existing) {
        throw new DuplicateError('Profile', updates.name);
      }
    }

    return this._db.updateProfile(profile.id, updates as Partial<VoiceProfile>)!;
  }

  delete(nameOrId: string): boolean {
    const profile = this.get(nameOrId);
    if (!profile) return false;
    return this._db.deleteProfile(profile.id);
  }

  // ─── Content Checking ─────────────────────────────────

  check(input: CheckContentInput): ContentCheck {
    // Resolve profile
    const profileRef = input.profile_name || input.profile_id || this.config.default_profile;
    if (!profileRef) {
      throw new ValidationError('No profile specified and no default_profile configured');
    }

    const profile = this.get(profileRef);
    if (!profile) {
      throw new NotFoundError('Profile', profileRef);
    }

    if (!input.content || input.content.trim().length === 0) {
      throw new ValidationError('Content cannot be empty');
    }

    // Run the check
    const result: CheckResult = checkContent(input.content, profile);

    const check: ContentCheck = {
      id: uuid(),
      profile_id: profile.id,
      profile_name: profile.name,
      content: input.content,
      content_preview: input.content.slice(0, 500),
      score: result.score,
      violations: result.violations,
      counts: result.counts,
      checked_at: new Date().toISOString(),
    };

    // Store the check
    this._db.insertCheck(check);

    return check;
  }

  // ─── Check History ─────────────────────────────────────

  checks(profileNameOrId?: string, limit = 50): ContentCheck[] {
    let profileId: string | undefined;
    if (profileNameOrId) {
      const profile = this.get(profileNameOrId);
      if (profile) profileId = profile.id;
    }
    return this._db.listChecks(profileId, limit);
  }

  checkStats(profileNameOrId?: string): { total: number; avg_score: number; by_severity: { errors: number; warnings: number; suggestions: number } } {
    let profileId: string | undefined;
    if (profileNameOrId) {
      const profile = this.get(profileNameOrId);
      if (profile) profileId = profile.id;
    }
    return this._db.getCheckStats(profileId);
  }

  // ─── Import / Export ──────────────────────────────────

  exportProfile(nameOrId: string): VoiceProfile {
    const profile = this.get(nameOrId);
    if (!profile) {
      throw new NotFoundError('Profile', nameOrId);
    }
    return profile;
  }

  importProfile(data: VoiceProfile | CreateProfileInput, overwrite = false): VoiceProfile {
    // If it has an id, it's a full profile export
    const asProfile = data as VoiceProfile;

    // Check if name already exists
    const existing = this._db.getProfileByName(data.name);
    if (existing) {
      if (overwrite) {
        this._db.deleteProfile(existing.id);
      } else {
        throw new DuplicateError('Profile', data.name);
      }
    }

    // Create fresh with new ID and timestamps
    return this.create({
      name: data.name,
      display_name: asProfile.display_name || (data as CreateProfileInput).display_name,
      description: asProfile.description || (data as CreateProfileInput).description,
      tone: asProfile.tone || (data as CreateProfileInput).tone,
      formality: asProfile.formality || (data as CreateProfileInput).formality,
      preferred_words: asProfile.preferred_words || (data as CreateProfileInput).preferred_words,
      banned_words: asProfile.banned_words || (data as CreateProfileInput).banned_words,
      sentence_length: asProfile.sentence_length || (data as CreateProfileInput).sentence_length,
      use_contractions: asProfile.use_contractions ?? (data as CreateProfileInput).use_contractions,
      use_emoji: asProfile.use_emoji ?? (data as CreateProfileInput).use_emoji,
      use_exclamations: asProfile.use_exclamations ?? (data as CreateProfileInput).use_exclamations,
      max_paragraph_sentences: asProfile.max_paragraph_sentences || (data as CreateProfileInput).max_paragraph_sentences,
      prefer_active_voice: asProfile.prefer_active_voice ?? (data as CreateProfileInput).prefer_active_voice,
      custom_rules: asProfile.custom_rules || (data as CreateProfileInput).custom_rules,
      examples: asProfile.examples || (data as CreateProfileInput).examples,
      brand_name: asProfile.brand_name || (data as CreateProfileInput).brand_name,
      tagline: asProfile.tagline || (data as CreateProfileInput).tagline,
      mission: asProfile.mission || (data as CreateProfileInput).mission,
      values: asProfile.values || (data as CreateProfileInput).values,
      audience: asProfile.audience || (data as CreateProfileInput).audience,
      platforms: asProfile.platforms || (data as CreateProfileInput).platforms,
      tags: asProfile.tags || (data as CreateProfileInput).tags,
    });
  }

  // ─── Stats ─────────────────────────────────────────────

  stats(): { profiles: number; checks: { total: number; avg_score: number; by_severity: { errors: number; warnings: number; suggestions: number } } } {
    return {
      profiles: this._db.getProfileCount(),
      checks: this._db.getCheckStats(),
    };
  }

  // ─── Cleanup ───────────────────────────────────────────

  close(): void {
    this._db.close();
  }
}
