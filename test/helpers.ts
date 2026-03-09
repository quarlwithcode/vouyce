import fs from 'fs';
import path from 'path';
import os from 'os';
import { DEFAULT_CONFIG, VouyceConfig, CreateProfileInput } from '../src/core/types.js';

export function makeTmpConfig(overrides: Partial<VouyceConfig> = {}): VouyceConfig {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vouyce-test-'));
  return { ...DEFAULT_CONFIG, data_dir: dir, ...overrides };
}

export function makeProfileInput(overrides: Partial<CreateProfileInput> = {}): CreateProfileInput {
  return {
    name: `test-profile-${Math.random().toString(36).slice(2, 8)}`,
    display_name: 'Test Profile',
    description: 'A test voice profile',
    tone: ['professional', 'friendly'],
    formality: 'conversational',
    preferred_words: [
      { word: 'great', reason: 'Positive tone' },
    ],
    banned_words: [
      { word: 'bad', replacement: 'poor', reason: 'Too negative' },
    ],
    sentence_length: 'medium',
    use_contractions: true,
    use_emoji: false,
    use_exclamations: false,
    max_paragraph_sentences: 4,
    prefer_active_voice: true,
    custom_rules: [],
    examples: [
      { good: 'This is great work.', bad: 'This is bad work.', context: 'Feedback' },
    ],
    brand_name: 'TestBrand',
    ...overrides,
  };
}
