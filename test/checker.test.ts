import { describe, it, expect, afterEach } from 'vitest';
import { Vouyce } from '../src/core/vouyce.js';
import { checkContent } from '../src/core/checker.js';
import { makeTmpConfig, makeProfileInput } from './helpers.js';
import { VoiceProfile } from '../src/core/types.js';

let vouyce: Vouyce;

afterEach(() => {
  try { vouyce?.close(); } catch {}
});

async function setup(configOverrides = {}) {
  vouyce = await new Vouyce(makeTmpConfig(configOverrides)).ready();
  return vouyce;
}

// ─── Banned Words ────────────────────────────────────────

describe('Banned word detection', () => {
  it('detects banned words', async () => {
    const v = await setup();
    v.create(makeProfileInput({
      name: 'ban-test',
      banned_words: [
        { word: 'chatbot', replacement: 'AI employee', reason: 'Wrong framing' },
      ],
    }));

    const result = v.check({ content: 'Our chatbot handles scheduling.', profile_name: 'ban-test' });

    expect(result.score).toBeLessThan(100);
    expect(result.violations.length).toBe(1);
    expect(result.violations[0].rule).toBe('banned_word');
    expect(result.violations[0].severity).toBe('error');
    expect(result.violations[0].text).toBe('chatbot');
    expect(result.violations[0].suggestion).toContain('AI employee');
  });

  it('detects multiple occurrences', async () => {
    const v = await setup();
    v.create(makeProfileInput({
      name: 'multi-ban',
      banned_words: [{ word: 'simple' }],
    }));

    const result = v.check({ content: 'It is simple and the setup is simple too.', profile_name: 'multi-ban' });
    const banned = result.violations.filter(v => v.rule === 'banned_word');
    expect(banned.length).toBe(2);
  });

  it('case insensitive matching', async () => {
    const v = await setup();
    v.create(makeProfileInput({
      name: 'case-test',
      banned_words: [{ word: 'Bot' }],
    }));

    const result = v.check({ content: 'Our BOT is great.', profile_name: 'case-test' });
    expect(result.violations.some(v => v.rule === 'banned_word')).toBe(true);
  });
});

// ─── Emoji Detection ─────────────────────────────────────

describe('Emoji detection', () => {
  it('detects emoji when use_emoji is false', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'no-emoji', use_emoji: false }));

    const result = v.check({ content: 'Great work! 🎉', profile_name: 'no-emoji' });
    expect(result.violations.some(v => v.rule === 'no_emoji')).toBe(true);
  });

  it('allows emoji when use_emoji is true', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'yes-emoji', use_emoji: true }));

    const result = v.check({ content: 'Great work! 🎉', profile_name: 'yes-emoji' });
    expect(result.violations.some(v => v.rule === 'no_emoji')).toBe(false);
  });
});

// ─── Exclamation Detection ───────────────────────────────

describe('Exclamation detection', () => {
  it('detects exclamations when disabled', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'no-excl', use_exclamations: false }));

    const result = v.check({ content: 'This is amazing!', profile_name: 'no-excl' });
    expect(result.violations.some(v => v.rule === 'no_exclamations')).toBe(true);
  });

  it('allows exclamations when enabled', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'yes-excl', use_exclamations: true }));

    const result = v.check({ content: 'This is amazing!', profile_name: 'yes-excl' });
    expect(result.violations.some(v => v.rule === 'no_exclamations')).toBe(false);
  });
});

// ─── Contraction Detection ───────────────────────────────

describe('Contraction detection', () => {
  it('detects contractions when disabled', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'no-contract', use_contractions: false }));

    const result = v.check({ content: "We don't use contractions here.", profile_name: 'no-contract' });
    expect(result.violations.some(v => v.rule === 'no_contractions')).toBe(true);
  });

  it('allows contractions when enabled', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'yes-contract', use_contractions: true }));

    const result = v.check({ content: "We don't have issues.", profile_name: 'yes-contract' });
    expect(result.violations.some(v => v.rule === 'no_contractions')).toBe(false);
  });
});

// ─── Formality Check ─────────────────────────────────────

describe('Formality check', () => {
  it('flags informal words in formal profile', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'formal-test', formality: 'formal' }));

    const result = v.check({ content: 'That is gonna be cool stuff.', profile_name: 'formal-test' });
    const formalViolations = result.violations.filter(v => v.rule === 'formality');
    expect(formalViolations.length).toBeGreaterThan(0);
  });

  it('does not flag informal words in casual profile', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'casual-test', formality: 'casual' }));

    const result = v.check({ content: 'That is gonna be cool stuff.', profile_name: 'casual-test' });
    const formalViolations = result.violations.filter(v => v.rule === 'formality');
    expect(formalViolations.length).toBe(0);
  });
});

// ─── Scoring ─────────────────────────────────────────────

describe('Scoring', () => {
  it('perfect content scores 100', async () => {
    const v = await setup();
    v.create(makeProfileInput({
      name: 'perfect',
      banned_words: [],
      use_emoji: true,
      use_exclamations: true,
    }));

    const result = v.check({ content: 'Clean professional content.', profile_name: 'perfect' });
    expect(result.score).toBe(100);
  });

  it('score never goes below 0', async () => {
    const v = await setup();
    v.create(makeProfileInput({
      name: 'terrible',
      banned_words: [
        { word: 'a' }, { word: 'the' }, { word: 'is' },
        { word: 'and' }, { word: 'to' }, { word: 'of' },
      ],
    }));

    const result = v.check({
      content: 'A the is and to of a the is and to of.',
      profile_name: 'terrible',
    });
    expect(result.score).toBeGreaterThanOrEqual(0);
  });
});

// ─── Check Storage ───────────────────────────────────────

describe('Check storage', () => {
  it('stores checks in history', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'history-test' }));

    v.check({ content: 'First check.', profile_name: 'history-test' });
    v.check({ content: 'Second check.', profile_name: 'history-test' });

    const checks = v.checks('history-test');
    expect(checks.length).toBe(2);
  });

  it('check stats aggregate correctly', async () => {
    const v = await setup();
    v.create(makeProfileInput({ name: 'stats-test' }));

    v.check({ content: 'Clean content here.', profile_name: 'stats-test' });
    v.check({ content: 'More clean content.', profile_name: 'stats-test' });

    const stats = v.checkStats('stats-test');
    expect(stats.total).toBe(2);
    expect(stats.avg_score).toBeGreaterThan(0);
  });
});

// ─── Standalone Checker ──────────────────────────────────

describe('checkContent (standalone)', () => {
  it('works without Vouyce instance', () => {
    const profile = {
      banned_words: [{ word: 'test', replacement: 'example' }],
      use_emoji: false,
      use_exclamations: false,
      use_contractions: true,
      formality: 'conversational',
      sentence_length: 'medium',
      max_paragraph_sentences: 5,
      prefer_active_voice: true,
      custom_rules: [],
    } as unknown as VoiceProfile;

    const result = checkContent('This is a test with emoji 🎉', profile);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.score).toBeLessThan(100);
  });
});
