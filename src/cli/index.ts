#!/usr/bin/env node

/**
 * 🎙️ Vouyce — CLI
 * Brand voice management for AI agents.
 *
 * Usage:
 *   vouyce create <name>     Create a voice profile
 *   vouyce list              List all profiles
 *   vouyce show <name>       Show profile details
 *   vouyce check <text>      Check content against a profile
 *   vouyce guide <name>      Generate a style guide
 *   vouyce seed              Load example profiles
 */

import { Command } from 'commander';
import path from 'path';
import fs from 'fs';
import { Vouyce } from '../core/vouyce.js';
import { APP_VERSION, DEFAULT_CONFIG, VouyceConfig, FORMALITY_LEVELS, SENTENCE_LENGTHS } from '../core/types.js';
import { validateConfig } from '../core/config.js';
import { SEED_PROFILES } from '../core/seeds.js';
import { generateGuideHTML, generateGuideMarkdown } from '../reports/guide.js';

const program = new Command();

program
  .name('vouyce')
  .description('🎙️ Vouyce — Brand voice management for AI agents')
  .version(APP_VERSION)
  .option('--json', 'Output as JSON (for scripting/pipelines)')
  .option('-d, --dir <path>', 'Data directory (also: VOUYCE_DIR env var)');

// ─── Init ─────────────────────────────────────────────────

program
  .command('init')
  .description('Initialize a .vouyce/ directory')
  .option('-d, --dir <path>', 'Data directory')
  .action(async (opts) => {
    const dir = path.resolve(resolveDataDir(opts));

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const configPath = path.join(dir, 'config.json');
    if (!fs.existsSync(configPath)) {
      fs.writeFileSync(configPath, JSON.stringify({
        port: 3457,
        default_profile: '',
      }, null, 2));
    }

    console.log(`\n  🎙️ Vouyce initialized!`);
    console.log(`  ├─ Data dir:  ${dir}`);
    console.log(`  ├─ Config:    ${configPath}`);
    console.log(`  ├─ Database:  ${path.join(dir, 'vouyce.db')} (created on first use)`);
    console.log(`  │`);
    console.log(`  │  Next steps:`);
    console.log(`  │  1. vouyce seed              Load example profiles`);
    console.log(`  │  2. vouyce list              See loaded profiles`);
    console.log(`  │  3. vouyce check "text" -p cubicrew-brand`);
    console.log(`  └─ Done!\n`);
  });

// ─── Create ───────────────────────────────────────────────

program
  .command('create <name>')
  .description('Create a new voice profile')
  .option('-d, --dir <path>', 'Data directory')
  .option('--display-name <name>', 'Display name')
  .option('--description <text>', 'Description')
  .option('--tone <words>', 'Comma-separated tone keywords')
  .option('--formality <level>', `Formality (${FORMALITY_LEVELS.join(', ')})`)
  .option('--sentence-length <length>', `Sentence length (${SENTENCE_LENGTHS.join(', ')})`)
  .option('--no-contractions', 'Disable contractions')
  .option('--emoji', 'Enable emoji')
  .option('--exclamations', 'Enable exclamation marks')
  .option('--brand <name>', 'Brand name')
  .option('--tagline <text>', 'Brand tagline')
  .option('--audience <text>', 'Target audience')
  .option('--platforms <list>', 'Comma-separated platforms')
  .action(async (name, opts) => {
    const vouyce = await setup(opts);

    try {
      const profile = vouyce.create({
        name,
        display_name: opts.displayName,
        description: opts.description,
        tone: opts.tone?.split(',').map((t: string) => t.trim()),
        formality: opts.formality,
        sentence_length: opts.sentenceLength,
        use_contractions: opts.contractions !== false,
        use_emoji: opts.emoji === true,
        use_exclamations: opts.exclamations === true,
        brand_name: opts.brand,
        tagline: opts.tagline,
        audience: opts.audience,
        platforms: opts.platforms?.split(',').map((p: string) => p.trim()),
      });

      if (program.opts().json) {
        console.log(JSON.stringify(profile));
      } else {
        console.log(`  Created: ${profile.name}`);
        console.log(`  ID:      ${profile.id.slice(0, 8)}`);
        if (profile.tone.length > 0) console.log(`  Tone:    ${profile.tone.join(', ')}`);
      }
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

// ─── List ─────────────────────────────────────────────────

program
  .command('list')
  .description('List all voice profiles')
  .option('-d, --dir <path>', 'Data directory')
  .option('--limit <n>', 'Max profiles', '100')
  .action(async (opts) => {
    const vouyce = await setup(opts);
    const profiles = vouyce.list(parseInt(opts.limit));

    if (program.opts().json) {
      console.log(JSON.stringify(profiles));
      vouyce.close();
      return;
    }

    if (profiles.length === 0) {
      console.log('\n  No profiles. Run: vouyce seed\n');
      vouyce.close();
      return;
    }

    console.log(`\n  Voice Profiles:`);
    console.log(`  ${'Name'.padEnd(25)} ${'Tone'.padEnd(35)} ${'Formality'.padEnd(15)} Rules`);
    console.log(`  ${'─'.repeat(85)}`);

    for (const p of profiles) {
      const toneStr = p.tone.slice(0, 3).join(', ') + (p.tone.length > 3 ? '...' : '');
      const ruleCount = p.banned_words.length + p.custom_rules.length;
      console.log(`  ${p.name.padEnd(25)} ${toneStr.padEnd(35)} ${p.formality.padEnd(15)} ${ruleCount}`);
    }
    console.log(`\n  ${profiles.length} profile(s)\n`);
    vouyce.close();
  });

// ─── Show ─────────────────────────────────────────────────

program
  .command('show <name>')
  .description('Show voice profile details')
  .option('-d, --dir <path>', 'Data directory')
  .action(async (name, opts) => {
    const vouyce = await setup(opts);
    const profile = vouyce.get(name);

    if (!profile) {
      console.error(`  Profile not found: ${name}`);
      vouyce.close();
      process.exit(1);
    }

    if (program.opts().json) {
      console.log(JSON.stringify(profile));
      vouyce.close();
      return;
    }

    console.log(`\n  🎙️ ${profile.display_name || profile.name}`);
    console.log(`  ${'─'.repeat(50)}`);
    console.log(`  ID:          ${profile.id.slice(0, 8)}`);
    console.log(`  Name:        ${profile.name}`);
    if (profile.description) console.log(`  Description: ${profile.description}`);
    console.log(`  Formality:   ${profile.formality}`);
    console.log(`  Tone:        ${profile.tone.join(', ') || '(none)'}`);

    console.log(`\n  Style:`);
    console.log(`    Sentences:     ${profile.sentence_length}`);
    console.log(`    Contractions:  ${profile.use_contractions ? 'yes' : 'no'}`);
    console.log(`    Emoji:         ${profile.use_emoji ? 'yes' : 'no'}`);
    console.log(`    Exclamations:  ${profile.use_exclamations ? 'yes' : 'no'}`);
    console.log(`    Active voice:  ${profile.prefer_active_voice ? 'preferred' : 'no preference'}`);
    console.log(`    Max paragraph: ${profile.max_paragraph_sentences} sentences`);

    if (profile.banned_words.length > 0) {
      console.log(`\n  Banned Words (${profile.banned_words.length}):`);
      for (const w of profile.banned_words.slice(0, 10)) {
        const repl = w.replacement ? ` → ${w.replacement}` : '';
        console.log(`    ✗ ${w.word}${repl}`);
      }
      if (profile.banned_words.length > 10) {
        console.log(`    ... and ${profile.banned_words.length - 10} more`);
      }
    }

    if (profile.preferred_words.length > 0) {
      console.log(`\n  Preferred Words (${profile.preferred_words.length}):`);
      for (const w of profile.preferred_words) {
        console.log(`    ✓ ${w.word}`);
      }
    }

    if (profile.custom_rules.length > 0) {
      console.log(`\n  Custom Rules (${profile.custom_rules.length}):`);
      for (const r of profile.custom_rules) {
        console.log(`    [${r.severity.toUpperCase()}] ${r.rule}`);
      }
    }

    if (profile.examples.length > 0) {
      console.log(`\n  Examples (${profile.examples.length}):`);
      for (const ex of profile.examples) {
        if (ex.context) console.log(`    ${ex.context}:`);
        console.log(`    ✓ ${ex.good}`);
        console.log(`    ✗ ${ex.bad}`);
        console.log('');
      }
    }

    if (profile.brand_name) {
      console.log(`  Brand:`);
      console.log(`    Name:     ${profile.brand_name}`);
      if (profile.tagline) console.log(`    Tagline:  ${profile.tagline}`);
      if (profile.audience) console.log(`    Audience: ${profile.audience}`);
      if (profile.platforms.length > 0) console.log(`    Platforms: ${profile.platforms.join(', ')}`);
    }

    console.log(`\n  Updated: ${profile.updated_at}\n`);
    vouyce.close();
  });

// ─── Check ────────────────────────────────────────────────

program
  .command('check [text]')
  .description('Check content against a voice profile')
  .option('-d, --dir <path>', 'Data directory')
  .option('-p, --profile <name>', 'Profile to check against')
  .option('-f, --file <path>', 'Read content from file')
  .option('--no-store', 'Do not save check to history')
  .action(async (text, opts) => {
    const vouyce = await setup(opts);

    // Get content from args, file, or stdin
    let content = text;
    if (opts.file) {
      if (!fs.existsSync(opts.file)) {
        console.error(`  File not found: ${opts.file}`);
        vouyce.close();
        process.exit(1);
      }
      content = fs.readFileSync(opts.file, 'utf-8');
    }

    if (!content) {
      // Try reading from stdin
      if (!process.stdin.isTTY) {
        const chunks: Buffer[] = [];
        for await (const chunk of process.stdin) {
          chunks.push(chunk);
        }
        content = Buffer.concat(chunks).toString('utf-8');
      }
    }

    if (!content || content.trim().length === 0) {
      console.error('  No content provided. Pass text as argument, --file, or pipe via stdin.');
      vouyce.close();
      process.exit(1);
    }

    const profileName = opts.profile || loadConfig(resolveDataDir(opts)).default_profile;
    if (!profileName) {
      console.error('  No profile specified. Use -p <name> or set default_profile in config.');
      vouyce.close();
      process.exit(1);
    }

    try {
      const result = vouyce.check({
        content,
        profile_name: profileName,
      });

      if (program.opts().json) {
        console.log(JSON.stringify(result));
        vouyce.close();
        return;
      }

      // Score display
      const scoreColor = result.score >= 80 ? '✓' : result.score >= 50 ? '⚠' : '✗';
      console.log(`\n  ${scoreColor} Score: ${result.score}/100  (${result.profile_name})`);
      console.log(`  ${'─'.repeat(50)}`);

      if (result.violations.length === 0) {
        console.log(`  No violations found. Content aligns with voice profile.`);
      } else {
        console.log(`  ${result.counts.errors} error(s), ${result.counts.warnings} warning(s), ${result.counts.suggestions} suggestion(s)\n`);

        // Group by severity
        const byLevel = { error: [] as typeof result.violations, warning: [] as typeof result.violations, suggestion: [] as typeof result.violations };
        for (const v of result.violations) {
          byLevel[v.severity].push(v);
        }

        for (const level of ['error', 'warning', 'suggestion'] as const) {
          if (byLevel[level].length === 0) continue;
          const icon = level === 'error' ? '✗' : level === 'warning' ? '⚠' : '→';
          console.log(`  ${level.toUpperCase()}S:`);
          for (const v of byLevel[level]) {
            console.log(`    ${icon} [${v.rule}] "${v.text}"`);
            if (v.suggestion) console.log(`      ${v.suggestion}`);
          }
          console.log('');
        }
      }

      console.log(`  Check ID: ${result.id.slice(0, 8)}\n`);
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

// ─── Guide ────────────────────────────────────────────────

program
  .command('guide <name>')
  .description('Generate a style guide from a voice profile')
  .option('-d, --dir <path>', 'Data directory')
  .option('-o, --output <path>', 'Output file path')
  .option('--format <type>', 'Output format (html, markdown)', 'html')
  .action(async (name, opts) => {
    const vouyce = await setup(opts);
    const profile = vouyce.get(name);

    if (!profile) {
      console.error(`  Profile not found: ${name}`);
      vouyce.close();
      process.exit(1);
    }

    const content = opts.format === 'markdown'
      ? generateGuideMarkdown(profile)
      : generateGuideHTML(profile);

    if (opts.output) {
      fs.writeFileSync(opts.output, content);
      console.log(`  Generated: ${opts.output}`);
    } else {
      console.log(content);
    }

    vouyce.close();
  });

// ─── History ──────────────────────────────────────────────

program
  .command('history')
  .description('Show content check history')
  .option('-d, --dir <path>', 'Data directory')
  .option('-p, --profile <name>', 'Filter by profile')
  .option('--limit <n>', 'Max entries', '20')
  .action(async (opts) => {
    const vouyce = await setup(opts);
    const checks = vouyce.checks(opts.profile, parseInt(opts.limit));

    if (program.opts().json) {
      console.log(JSON.stringify(checks));
      vouyce.close();
      return;
    }

    if (checks.length === 0) {
      console.log('\n  No check history.\n');
      vouyce.close();
      return;
    }

    console.log(`\n  Check History:`);
    console.log(`  ${'ID'.padEnd(10)} ${'Score'.padEnd(8)} ${'Profile'.padEnd(20)} ${'Violations'.padEnd(12)} Content`);
    console.log(`  ${'─'.repeat(80)}`);

    for (const c of checks) {
      const violations = `${c.counts.errors}e ${c.counts.warnings}w ${c.counts.suggestions}s`;
      const preview = c.content_preview.slice(0, 30).replace(/\n/g, ' ');
      console.log(`  ${c.id.slice(0, 8).padEnd(10)} ${String(c.score).padEnd(8)} ${c.profile_name.padEnd(20)} ${violations.padEnd(12)} ${preview}...`);
    }
    console.log(`\n  ${checks.length} check(s)\n`);
    vouyce.close();
  });

// ─── Stats ────────────────────────────────────────────────

program
  .command('status')
  .description('Show Vouyce stats')
  .option('-d, --dir <path>', 'Data directory')
  .action(async (opts) => {
    const vouyce = await setup(opts);
    const stats = vouyce.stats();

    if (program.opts().json) {
      console.log(JSON.stringify(stats));
      vouyce.close();
      return;
    }

    console.log(`\n  🎙️ Vouyce Status`);
    console.log(`  ├─ Profiles:     ${stats.profiles}`);
    console.log(`  ├─ Total checks: ${stats.checks.total}`);
    console.log(`  ├─ Avg score:    ${stats.checks.avg_score.toFixed(1)}`);
    console.log(`  ├─ Errors:       ${stats.checks.by_severity.errors}`);
    console.log(`  ├─ Warnings:     ${stats.checks.by_severity.warnings}`);
    console.log(`  └─ Suggestions:  ${stats.checks.by_severity.suggestions}`);
    console.log('');
    vouyce.close();
  });

// ─── Export ───────────────────────────────────────────────

program
  .command('export <name>')
  .description('Export a voice profile as JSON')
  .option('-d, --dir <path>', 'Data directory')
  .option('-o, --output <path>', 'Output file')
  .action(async (name, opts) => {
    const vouyce = await setup(opts);

    try {
      const profile = vouyce.exportProfile(name);
      const json = JSON.stringify(profile, null, 2);

      if (opts.output) {
        fs.writeFileSync(opts.output, json);
        console.log(`  Exported: ${opts.output}`);
      } else {
        console.log(json);
      }
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

// ─── Import ───────────────────────────────────────────────

program
  .command('import <file>')
  .description('Import a voice profile from JSON')
  .option('-d, --dir <path>', 'Data directory')
  .option('--overwrite', 'Overwrite existing profile with same name')
  .action(async (file, opts) => {
    const vouyce = await setup(opts);

    if (!fs.existsSync(file)) {
      console.error(`  File not found: ${file}`);
      vouyce.close();
      process.exit(1);
    }

    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
      const profile = vouyce.importProfile(data, opts.overwrite === true);

      if (program.opts().json) {
        console.log(JSON.stringify(profile));
      } else {
        console.log(`  Imported: ${profile.name} (${profile.id.slice(0, 8)})`);
      }
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

// ─── Delete ───────────────────────────────────────────────

program
  .command('delete <name>')
  .description('Delete a voice profile')
  .option('-d, --dir <path>', 'Data directory')
  .action(async (name, opts) => {
    const vouyce = await setup(opts);
    const deleted = vouyce.delete(name);

    if (!deleted) {
      console.error(`  Profile not found: ${name}`);
      vouyce.close();
      process.exit(1);
    }

    if (program.opts().json) {
      console.log(JSON.stringify({ ok: true }));
    } else {
      console.log(`  Deleted: ${name}`);
    }
    vouyce.close();
  });

// ─── Seed ─────────────────────────────────────────────────

program
  .command('seed')
  .description('Load example voice profiles (CubiCrew + Vince LinkedIn)')
  .option('-d, --dir <path>', 'Data directory')
  .option('--overwrite', 'Overwrite existing profiles')
  .action(async (opts) => {
    const vouyce = await setup(opts);
    const loaded: string[] = [];
    const skipped: string[] = [];

    for (const seed of SEED_PROFILES) {
      try {
        vouyce.importProfile(seed, opts.overwrite === true);
        loaded.push(seed.name);
      } catch {
        skipped.push(seed.name);
      }
    }

    if (program.opts().json) {
      console.log(JSON.stringify({ loaded, skipped }));
      vouyce.close();
      return;
    }

    console.log(`\n  🎙️ Vouyce Seed`);
    if (loaded.length > 0) {
      console.log(`  Loaded:`);
      for (const name of loaded) console.log(`    ✓ ${name}`);
    }
    if (skipped.length > 0) {
      console.log(`  Skipped (already exist):`);
      for (const name of skipped) console.log(`    - ${name} (use --overwrite to replace)`);
    }
    console.log('');
    vouyce.close();
  });

// ─── Add Rule ─────────────────────────────────────────────

program
  .command('ban <profile> <word>')
  .description('Add a banned word to a profile')
  .option('-d, --dir <path>', 'Data directory')
  .option('--replacement <word>', 'Suggested replacement')
  .option('--reason <text>', 'Why this word is banned')
  .action(async (profileName, word, opts) => {
    const vouyce = await setup(opts);

    try {
      const profile = vouyce.get(profileName);
      if (!profile) {
        console.error(`  Profile not found: ${profileName}`);
        vouyce.close();
        process.exit(1);
      }

      const updated = vouyce.update(profileName, {
        banned_words: [
          ...profile.banned_words,
          { word, replacement: opts.replacement, reason: opts.reason },
        ],
      });

      if (program.opts().json) {
        console.log(JSON.stringify(updated));
      } else {
        const repl = opts.replacement ? ` → ${opts.replacement}` : '';
        console.log(`  Banned "${word}"${repl} on ${profileName}`);
      }
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

program
  .command('prefer <profile> <word>')
  .description('Add a preferred word to a profile')
  .option('-d, --dir <path>', 'Data directory')
  .option('--reason <text>', 'Why this word is preferred')
  .action(async (profileName, word, opts) => {
    const vouyce = await setup(opts);

    try {
      const profile = vouyce.get(profileName);
      if (!profile) {
        console.error(`  Profile not found: ${profileName}`);
        vouyce.close();
        process.exit(1);
      }

      const updated = vouyce.update(profileName, {
        preferred_words: [
          ...profile.preferred_words,
          { word, reason: opts.reason },
        ],
      });

      if (program.opts().json) {
        console.log(JSON.stringify(updated));
      } else {
        console.log(`  Added preferred word "${word}" on ${profileName}`);
      }
    } catch (err: unknown) {
      handleError(err);
    }

    vouyce.close();
  });

// ─── Helpers ──────────────────────────────────────────────

function resolveDataDir(subcommandOpts: { dir?: string }): string {
  return subcommandOpts.dir
    ?? program.opts().dir
    ?? process.env.VOUYCE_DIR
    ?? '.vouyce';
}

function loadConfig(dir: string): VouyceConfig {
  const dataDir = path.resolve(dir);
  const configPath = path.join(dataDir, 'config.json');

  let fileConfig: Partial<VouyceConfig> = {};
  if (fs.existsSync(configPath)) {
    try {
      fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    } catch {
      // Ignore bad config
    }
  }

  const validation = validateConfig(fileConfig as Record<string, unknown>);
  if (!validation.valid) {
    for (const err of validation.errors) {
      console.error(`  Config error: ${err}`);
    }
    process.exit(1);
  }

  return { ...DEFAULT_CONFIG, ...fileConfig, data_dir: dataDir };
}

async function setup(opts: { dir?: string }): Promise<Vouyce> {
  const config = loadConfig(resolveDataDir(opts));
  return new Vouyce(config).ready();
}

function handleError(err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  if (program.opts().json) {
    console.log(JSON.stringify({ ok: false, error: message }));
  } else {
    console.error(`  Error: ${message}`);
  }
  process.exit(1);
}

program.parse();
