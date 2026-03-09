/**
 * 🎙️ Vouyce — Content Checker
 * Rule-based voice alignment checking.
 *
 * Checks content against a voice profile and returns violations + score.
 * This is deterministic (no LLM needed) — checks vocabulary, style rules, etc.
 */

import { VoiceProfile, Violation, Severity } from './types.js';

export interface CheckResult {
  score: number;
  violations: Violation[];
  counts: { errors: number; warnings: number; suggestions: number };
}

/**
 * Check content against a voice profile.
 * Returns a score (0-100) and list of violations.
 */
export function checkContent(content: string, profile: VoiceProfile): CheckResult {
  const violations: Violation[] = [];

  // ─── Banned Words ──────────────────────────────────────
  for (const banned of profile.banned_words) {
    const regex = new RegExp(`\\b${escapeRegex(banned.word)}\\b`, 'gi');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      const suggestion = banned.replacement
        ? `Replace "${banned.word}" with "${banned.replacement}"`
        : `Remove "${banned.word}"`;

      violations.push({
        rule: 'banned_word',
        severity: 'error',
        text: match[0],
        offset: match.index,
        suggestion: banned.reason
          ? `${suggestion} — ${banned.reason}`
          : suggestion,
      });
    }
  }

  // ─── Emoji Check ───────────────────────────────────────
  if (!profile.use_emoji) {
    const emojiRegex = /[\u{1F600}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}]/gu;
    let match: RegExpExecArray | null;
    while ((match = emojiRegex.exec(content)) !== null) {
      violations.push({
        rule: 'no_emoji',
        severity: 'warning',
        text: match[0],
        offset: match.index,
        suggestion: 'Remove emoji — this voice profile does not use emoji',
      });
    }
  }

  // ─── Exclamation Check ─────────────────────────────────
  if (!profile.use_exclamations) {
    const exclRegex = /!+/g;
    let match: RegExpExecArray | null;
    while ((match = exclRegex.exec(content)) !== null) {
      violations.push({
        rule: 'no_exclamations',
        severity: 'suggestion',
        text: match[0],
        offset: match.index,
        suggestion: 'Consider removing exclamation mark — this voice profile prefers measured tone',
      });
    }
  }

  // ─── Contraction Check ─────────────────────────────────
  if (!profile.use_contractions) {
    const contractions = [
      "don't", "doesn't", "didn't", "can't", "couldn't", "wouldn't", "shouldn't",
      "won't", "isn't", "aren't", "wasn't", "weren't", "hasn't", "haven't",
      "hadn't", "it's", "that's", "there's", "here's", "what's", "who's",
      "let's", "we're", "they're", "you're", "I'm", "he's", "she's",
      "we've", "they've", "you've", "I've", "we'll", "they'll", "you'll",
      "I'll", "he'll", "she'll", "it'll",
    ];
    for (const contraction of contractions) {
      const regex = new RegExp(`\\b${escapeRegex(contraction)}\\b`, 'gi');
      let match: RegExpExecArray | null;
      while ((match = regex.exec(content)) !== null) {
        violations.push({
          rule: 'no_contractions',
          severity: 'warning',
          text: match[0],
          offset: match.index,
          suggestion: `Expand "${match[0]}" — this voice profile does not use contractions`,
        });
      }
    }
  }

  // ─── Formality Check ───────────────────────────────────
  if (profile.formality === 'formal' || profile.formality === 'academic') {
    const informalWords = ['gonna', 'wanna', 'gotta', 'kinda', 'sorta', 'yeah', 'nope', 'yep', 'cool', 'awesome', 'stuff', 'things', 'guy', 'guys', 'ok', 'okay'];
    for (const word of informalWords) {
      const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, 'gi');
      let match: RegExpExecArray | null;
      while ((match = regex.exec(content)) !== null) {
        violations.push({
          rule: 'formality',
          severity: 'warning',
          text: match[0],
          offset: match.index,
          suggestion: `"${match[0]}" is too informal for ${profile.formality} voice`,
        });
      }
    }
  }

  // ─── Sentence Length Check ─────────────────────────────
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length > 0) {
    const avgWords = sentences.reduce((sum, s) => sum + s.trim().split(/\s+/).length, 0) / sentences.length;

    if (profile.sentence_length === 'short' && avgWords > 15) {
      violations.push({
        rule: 'sentence_length',
        severity: 'suggestion',
        text: `Average ${Math.round(avgWords)} words/sentence`,
        suggestion: 'Sentences are too long — this voice profile prefers short sentences (under 15 words)',
      });
    } else if (profile.sentence_length === 'medium' && avgWords > 25) {
      violations.push({
        rule: 'sentence_length',
        severity: 'suggestion',
        text: `Average ${Math.round(avgWords)} words/sentence`,
        suggestion: 'Sentences are too long — this voice profile prefers medium-length sentences (under 25 words)',
      });
    }
  }

  // ─── Paragraph Length Check ────────────────────────────
  const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  for (const para of paragraphs) {
    const paraSentences = para.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (paraSentences.length > profile.max_paragraph_sentences) {
      violations.push({
        rule: 'paragraph_length',
        severity: 'suggestion',
        text: `Paragraph with ${paraSentences.length} sentences`,
        suggestion: `Break up paragraph — max ${profile.max_paragraph_sentences} sentences per paragraph`,
      });
    }
  }

  // ─── Passive Voice Check (simple heuristic) ────────────
  if (profile.prefer_active_voice) {
    const passivePatterns = [
      /\b(was|were|been|being|is|are|am)\s+(being\s+)?\w+ed\b/gi,
      /\b(was|were|been|being|is|are|am)\s+(being\s+)?\w+en\b/gi,
    ];
    for (const pattern of passivePatterns) {
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(content)) !== null) {
        // Filter out common false positives
        const phrase = match[0].toLowerCase();
        if (['is used', 'is based', 'is called', 'is named', 'is designed', 'is built'].some(fp => phrase.includes(fp))) {
          continue;
        }
        violations.push({
          rule: 'active_voice',
          severity: 'suggestion',
          text: match[0],
          offset: match.index,
          suggestion: 'Consider rewriting in active voice',
        });
      }
    }
  }

  // ─── Preferred Word Suggestions ────────────────────────
  // (We don't flag missing preferred words as violations,
  //  but we note when the content is light on them)

  // ─── Calculate Score ───────────────────────────────────
  const counts = {
    errors: violations.filter(v => v.severity === 'error').length,
    warnings: violations.filter(v => v.severity === 'warning').length,
    suggestions: violations.filter(v => v.severity === 'suggestion').length,
  };

  // Scoring: start at 100, deduct per violation
  // Errors: -10 each, Warnings: -5 each, Suggestions: -2 each
  const deduction = (counts.errors * 10) + (counts.warnings * 5) + (counts.suggestions * 2);
  const score = Math.max(0, Math.min(100, 100 - deduction));

  return { score, violations, counts };
}

// ─── Helpers ─────────────────────────────────────────────

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
