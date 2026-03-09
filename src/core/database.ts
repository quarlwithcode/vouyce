/**
 * 🎙️ Vouyce — Database Layer (SQLite via better-sqlite3)
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { VoiceProfile, ContentCheck, VouyceConfig, Violation } from './types.js';

export class VouyceDB {
  private db: Database.Database;
  private config: VouyceConfig;
  private dbPath: string;

  constructor(config: VouyceConfig) {
    this.config = config;
    const dbDir = path.resolve(config.data_dir);
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
    this.dbPath = path.join(dbDir, 'vouyce.db');
    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.migrate();
  }

  // ─── Versioned Migration System ────────────────────────

  static readonly SCHEMA_VERSION = 1;

  private static readonly MIGRATIONS: Array<(db: Database.Database) => void> = [
    // ── Migration 1: initial schema ──
    (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          display_name TEXT,
          description TEXT NOT NULL DEFAULT '',
          version TEXT NOT NULL DEFAULT '1.0.0',

          -- Tone
          tone TEXT NOT NULL DEFAULT '[]',
          formality TEXT NOT NULL DEFAULT 'professional',

          -- Vocabulary
          preferred_words TEXT NOT NULL DEFAULT '[]',
          banned_words TEXT NOT NULL DEFAULT '[]',

          -- Style rules
          sentence_length TEXT NOT NULL DEFAULT 'medium',
          use_contractions INTEGER NOT NULL DEFAULT 1,
          use_emoji INTEGER NOT NULL DEFAULT 0,
          use_exclamations INTEGER NOT NULL DEFAULT 0,
          max_paragraph_sentences INTEGER NOT NULL DEFAULT 5,
          prefer_active_voice INTEGER NOT NULL DEFAULT 1,
          custom_rules TEXT NOT NULL DEFAULT '[]',

          -- Examples
          examples TEXT NOT NULL DEFAULT '[]',

          -- Brand context
          brand_name TEXT,
          tagline TEXT,
          mission TEXT,
          values_ TEXT NOT NULL DEFAULT '[]',
          audience TEXT,
          platforms TEXT NOT NULL DEFAULT '[]',

          -- Metadata
          tags TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);

        CREATE TABLE IF NOT EXISTS checks (
          id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          profile_name TEXT NOT NULL,
          content TEXT NOT NULL,
          content_preview TEXT NOT NULL,
          score REAL NOT NULL DEFAULT 100,
          violations TEXT NOT NULL DEFAULT '[]',
          errors_count INTEGER NOT NULL DEFAULT 0,
          warnings_count INTEGER NOT NULL DEFAULT 0,
          suggestions_count INTEGER NOT NULL DEFAULT 0,
          checked_at TEXT NOT NULL DEFAULT (datetime('now')),

          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_checks_profile ON checks(profile_id);
        CREATE INDEX IF NOT EXISTS idx_checks_date ON checks(checked_at);
      `);
    },
  ];

  private migrate(): void {
    // Create schema_version table if not exists
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_version (
        version INTEGER NOT NULL DEFAULT 0
      );
    `);

    const row = this.db.prepare('SELECT version FROM schema_version').get() as { version: number } | undefined;
    let currentVersion = row?.version ?? 0;

    if (!row) {
      this.db.prepare('INSERT INTO schema_version (version) VALUES (0)').run();
    }

    // Run pending migrations
    for (let i = currentVersion; i < VouyceDB.SCHEMA_VERSION; i++) {
      VouyceDB.MIGRATIONS[i](this.db);
      this.db.prepare('UPDATE schema_version SET version = ?').run(i + 1);
    }
  }

  async ensureReady(): Promise<void> {
    // SQLite is synchronous with better-sqlite3, but keep API consistent with clawck
  }

  // ─── Profile CRUD ──────────────────────────────────────

  insertProfile(profile: VoiceProfile): VoiceProfile {
    const stmt = this.db.prepare(`
      INSERT INTO profiles (
        id, name, display_name, description, version,
        tone, formality,
        preferred_words, banned_words,
        sentence_length, use_contractions, use_emoji, use_exclamations,
        max_paragraph_sentences, prefer_active_voice, custom_rules,
        examples,
        brand_name, tagline, mission, values_, audience, platforms,
        tags, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?
      )
    `);

    stmt.run(
      profile.id, profile.name, profile.display_name ?? null, profile.description, profile.version,
      JSON.stringify(profile.tone), profile.formality,
      JSON.stringify(profile.preferred_words), JSON.stringify(profile.banned_words),
      profile.sentence_length, profile.use_contractions ? 1 : 0, profile.use_emoji ? 1 : 0, profile.use_exclamations ? 1 : 0,
      profile.max_paragraph_sentences, profile.prefer_active_voice ? 1 : 0, JSON.stringify(profile.custom_rules),
      JSON.stringify(profile.examples),
      profile.brand_name ?? null, profile.tagline ?? null, profile.mission ?? null,
      JSON.stringify(profile.values), profile.audience ?? null, JSON.stringify(profile.platforms),
      JSON.stringify(profile.tags), profile.created_at, profile.updated_at,
    );

    return profile;
  }

  getProfileById(id: string): VoiceProfile | null {
    const row = this.db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as ProfileRow | undefined;
    if (!row) return null;
    return this.rowToProfile(row);
  }

  getProfileByName(name: string): VoiceProfile | null {
    const row = this.db.prepare('SELECT * FROM profiles WHERE name = ? COLLATE NOCASE').get(name) as ProfileRow | undefined;
    if (!row) return null;
    return this.rowToProfile(row);
  }

  findProfileByPrefix(prefix: string): VoiceProfile[] {
    const rows = this.db.prepare('SELECT * FROM profiles WHERE id LIKE ? || \'%\'').all(prefix) as ProfileRow[];
    return rows.map(r => this.rowToProfile(r));
  }

  listProfiles(limit = 100): VoiceProfile[] {
    const rows = this.db.prepare('SELECT * FROM profiles ORDER BY updated_at DESC LIMIT ?').all(limit) as ProfileRow[];
    return rows.map(r => this.rowToProfile(r));
  }

  updateProfile(id: string, updates: Partial<VoiceProfile>): VoiceProfile | null {
    const existing = this.getProfileById(id);
    if (!existing) return null;

    const merged: VoiceProfile = { ...existing, ...updates, id: existing.id, created_at: existing.created_at, updated_at: new Date().toISOString() };

    const stmt = this.db.prepare(`
      UPDATE profiles SET
        name = ?, display_name = ?, description = ?, version = ?,
        tone = ?, formality = ?,
        preferred_words = ?, banned_words = ?,
        sentence_length = ?, use_contractions = ?, use_emoji = ?, use_exclamations = ?,
        max_paragraph_sentences = ?, prefer_active_voice = ?, custom_rules = ?,
        examples = ?,
        brand_name = ?, tagline = ?, mission = ?, values_ = ?, audience = ?, platforms = ?,
        tags = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      merged.name, merged.display_name ?? null, merged.description, merged.version,
      JSON.stringify(merged.tone), merged.formality,
      JSON.stringify(merged.preferred_words), JSON.stringify(merged.banned_words),
      merged.sentence_length, merged.use_contractions ? 1 : 0, merged.use_emoji ? 1 : 0, merged.use_exclamations ? 1 : 0,
      merged.max_paragraph_sentences, merged.prefer_active_voice ? 1 : 0, JSON.stringify(merged.custom_rules),
      JSON.stringify(merged.examples),
      merged.brand_name ?? null, merged.tagline ?? null, merged.mission ?? null,
      JSON.stringify(merged.values), merged.audience ?? null, JSON.stringify(merged.platforms),
      JSON.stringify(merged.tags), merged.updated_at,
      id,
    );

    return merged;
  }

  deleteProfile(id: string): boolean {
    const result = this.db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getProfileCount(): number {
    const row = this.db.prepare('SELECT COUNT(*) as count FROM profiles').get() as { count: number };
    return row.count;
  }

  // ─── Content Check CRUD ────────────────────────────────

  insertCheck(check: ContentCheck): ContentCheck {
    const stmt = this.db.prepare(`
      INSERT INTO checks (
        id, profile_id, profile_name, content, content_preview,
        score, violations, errors_count, warnings_count, suggestions_count,
        checked_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      check.id, check.profile_id, check.profile_name, check.content, check.content_preview,
      check.score, JSON.stringify(check.violations), check.counts.errors, check.counts.warnings, check.counts.suggestions,
      check.checked_at,
    );

    return check;
  }

  getCheckById(id: string): ContentCheck | null {
    const row = this.db.prepare('SELECT * FROM checks WHERE id = ?').get(id) as CheckRow | undefined;
    if (!row) return null;
    return this.rowToCheck(row);
  }

  listChecks(profileId?: string, limit = 50): ContentCheck[] {
    let sql = 'SELECT * FROM checks';
    const params: unknown[] = [];

    if (profileId) {
      sql += ' WHERE profile_id = ?';
      params.push(profileId);
    }

    sql += ' ORDER BY checked_at DESC LIMIT ?';
    params.push(limit);

    const rows = this.db.prepare(sql).all(...params) as CheckRow[];
    return rows.map(r => this.rowToCheck(r));
  }

  getCheckStats(profileId?: string): { total: number; avg_score: number; by_severity: { errors: number; warnings: number; suggestions: number } } {
    let sql = 'SELECT COUNT(*) as total, AVG(score) as avg_score, SUM(errors_count) as errors, SUM(warnings_count) as warnings, SUM(suggestions_count) as suggestions FROM checks';
    const params: unknown[] = [];

    if (profileId) {
      sql += ' WHERE profile_id = ?';
      params.push(profileId);
    }

    const row = this.db.prepare(sql).get(...params) as { total: number; avg_score: number | null; errors: number; warnings: number; suggestions: number };

    return {
      total: row.total,
      avg_score: row.avg_score ?? 0,
      by_severity: { errors: row.errors || 0, warnings: row.warnings || 0, suggestions: row.suggestions || 0 },
    };
  }

  // ─── Row Conversion ────────────────────────────────────

  private rowToProfile(row: ProfileRow): VoiceProfile {
    return {
      id: row.id,
      name: row.name,
      display_name: row.display_name ?? undefined,
      description: row.description,
      version: row.version,
      tone: JSON.parse(row.tone),
      formality: row.formality as VoiceProfile['formality'],
      preferred_words: JSON.parse(row.preferred_words),
      banned_words: JSON.parse(row.banned_words),
      sentence_length: row.sentence_length as VoiceProfile['sentence_length'],
      use_contractions: row.use_contractions === 1,
      use_emoji: row.use_emoji === 1,
      use_exclamations: row.use_exclamations === 1,
      max_paragraph_sentences: row.max_paragraph_sentences,
      prefer_active_voice: row.prefer_active_voice === 1,
      custom_rules: JSON.parse(row.custom_rules),
      examples: JSON.parse(row.examples),
      brand_name: row.brand_name ?? undefined,
      tagline: row.tagline ?? undefined,
      mission: row.mission ?? undefined,
      values: JSON.parse(row.values_),
      audience: row.audience ?? undefined,
      platforms: JSON.parse(row.platforms),
      tags: JSON.parse(row.tags),
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private rowToCheck(row: CheckRow): ContentCheck {
    const violations: Violation[] = JSON.parse(row.violations);
    return {
      id: row.id,
      profile_id: row.profile_id,
      profile_name: row.profile_name,
      content: row.content,
      content_preview: row.content_preview,
      score: row.score,
      violations,
      counts: {
        errors: row.errors_count,
        warnings: row.warnings_count,
        suggestions: row.suggestions_count,
      },
      checked_at: row.checked_at,
    };
  }

  // ─── Cleanup ───────────────────────────────────────────

  close(): void {
    this.db.close();
  }
}

// ─── Row Types (internal) ────────────────────────────────

interface ProfileRow {
  id: string;
  name: string;
  display_name: string | null;
  description: string;
  version: string;
  tone: string;
  formality: string;
  preferred_words: string;
  banned_words: string;
  sentence_length: string;
  use_contractions: number;
  use_emoji: number;
  use_exclamations: number;
  max_paragraph_sentences: number;
  prefer_active_voice: number;
  custom_rules: string;
  examples: string;
  brand_name: string | null;
  tagline: string | null;
  mission: string | null;
  values_: string;
  audience: string | null;
  platforms: string;
  tags: string;
  created_at: string;
  updated_at: string;
}

interface CheckRow {
  id: string;
  profile_id: string;
  profile_name: string;
  content: string;
  content_preview: string;
  score: number;
  violations: string;
  errors_count: number;
  warnings_count: number;
  suggestions_count: number;
  checked_at: string;
}
