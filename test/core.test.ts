import { describe, it, expect, afterEach } from 'vitest';
import { Vouyce } from '../src/core/vouyce.js';
import { makeTmpConfig, makeProfileInput } from './helpers.js';

let vouyce: Vouyce;

afterEach(() => {
  try { vouyce?.close(); } catch {}
});

async function setup(configOverrides = {}) {
  vouyce = await new Vouyce(makeTmpConfig(configOverrides)).ready();
  return vouyce;
}

// ─── Profile Lifecycle ───────────────────────────────────

describe('Profile lifecycle: create → get → update → delete', () => {
  it('creates a profile with defaults', async () => {
    const v = await setup();
    const profile = v.create({ name: 'test-voice' });

    expect(profile.id).toBeTruthy();
    expect(profile.name).toBe('test-voice');
    expect(profile.formality).toBe('professional');
    expect(profile.use_contractions).toBe(true);
    expect(profile.use_emoji).toBe(false);
    expect(profile.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('creates a profile with all options', async () => {
    const v = await setup();
    const input = makeProfileInput({ name: 'full-profile' });
    const profile = v.create(input);

    expect(profile.tone).toEqual(['professional', 'friendly']);
    expect(profile.banned_words.length).toBe(1);
    expect(profile.preferred_words.length).toBe(1);
    expect(profile.brand_name).toBe('TestBrand');
  });

  it('prevents duplicate names', async () => {
    const v = await setup();
    v.create({ name: 'unique-name' });

    expect(() => v.create({ name: 'unique-name' })).toThrow('already exists');
  });

  it('retrieves by name (case insensitive)', async () => {
    const v = await setup();
    v.create({ name: 'My-Profile' });

    const found = v.get('my-profile');
    expect(found).not.toBeNull();
    expect(found!.name).toBe('My-Profile');
  });

  it('retrieves by ID prefix', async () => {
    const v = await setup();
    const created = v.create({ name: 'prefix-test' });
    const prefix = created.id.slice(0, 8);

    const found = v.get(prefix);
    expect(found).not.toBeNull();
    expect(found!.name).toBe('prefix-test');
  });

  it('returns null for unknown profile', async () => {
    const v = await setup();
    expect(v.get('nonexistent')).toBeNull();
  });

  it('lists all profiles', async () => {
    const v = await setup();
    v.create({ name: 'profile-1' });
    v.create({ name: 'profile-2' });
    v.create({ name: 'profile-3' });

    const profiles = v.list();
    expect(profiles.length).toBe(3);
  });

  it('updates a profile', async () => {
    const v = await setup();
    v.create({ name: 'update-me', tone: ['old'] });

    const updated = v.update('update-me', { tone: ['new', 'fresh'] });
    expect(updated.tone).toEqual(['new', 'fresh']);
    expect(updated.name).toBe('update-me');
  });

  it('update throws on missing profile', async () => {
    const v = await setup();
    expect(() => v.update('ghost', { tone: ['x'] })).toThrow('not found');
  });

  it('deletes a profile', async () => {
    const v = await setup();
    v.create({ name: 'delete-me' });

    expect(v.delete('delete-me')).toBe(true);
    expect(v.get('delete-me')).toBeNull();
  });

  it('delete returns false for unknown', async () => {
    const v = await setup();
    expect(v.delete('nope')).toBe(false);
  });
});

// ─── Import / Export ─────────────────────────────────────

describe('Import / Export', () => {
  it('exports and re-imports a profile', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'export-me' }));

    const exported = v.exportProfile('export-me');
    expect(exported.name).toBe('export-me');

    // Delete and re-import
    v.delete('export-me');
    const imported = v.importProfile(exported);
    expect(imported.name).toBe('export-me');
    expect(imported.id).not.toBe(exported.id); // Fresh ID
  });

  it('import with overwrite replaces existing', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'overwrite-me', tone: ['old'] }));

    const newData = makeProfileInput({ name: 'overwrite-me', tone: ['new'] });
    const imported = v.importProfile(newData, true);
    expect(imported.tone).toEqual(['new']);
  });

  it('import without overwrite throws on duplicate', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'no-overwrite' }));

    expect(() => v.importProfile(makeProfileInput({ name: 'no-overwrite' }))).toThrow('already exists');
  });
});

// ─── Stats ──────────────────────────────────────────────

describe('Stats', () => {
  it('returns profile count and check stats', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'stats-profile' }));

    const stats = v.stats();
    expect(stats.profiles).toBe(1);
    expect(stats.checks.total).toBe(0);
    expect(stats.checks.avg_score).toBe(0);
  });
});
