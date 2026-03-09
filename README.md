# 🎙️ Vouyce

Brand voice management for AI agents. Define, store, and enforce voice profiles across all generated content.

## Why

Every brand has a voice. Most AI agents ignore it. Vouyce fixes that.

- **Define** voice profiles with tone, vocabulary rules, style constraints
- **Check** content against profiles — get a score and actionable violations
- **Enforce** consistency across AI-generated content, proposals, emails, social posts
- **Track** alignment over time with check history and stats

Works as a CLI, a TypeScript library, or an MCP server.

## Install

```bash
npm install -g vouyce
```

## Quick Start

```bash
# Initialize
vouyce init

# Load example profiles (CubiCrew + Vince LinkedIn)
vouyce seed

# Check content against a profile
vouyce check "Our chatbot is simple and easy to use!" -p cubicrew-brand

# Output:
# ⚠ Score: 70/100  (cubicrew-brand)
#   3 error(s): chatbot → AI employee, simple → straightforward, easy → streamlined

# Generate a style guide
vouyce guide cubicrew-brand -o style-guide.html
```

## CLI Commands

```
vouyce init                    Initialize .vouyce/ directory
vouyce create <name>           Create a voice profile
vouyce list                    List all profiles
vouyce show <name>             Show profile details
vouyce check [text]            Check content against a profile
vouyce guide <name>            Generate a style guide (HTML/markdown)
vouyce history                 Show content check history
vouyce status                  Show stats
vouyce export <name>           Export profile as JSON
vouyce import <file>           Import profile from JSON
vouyce delete <name>           Delete a profile
vouyce seed                    Load example profiles
vouyce ban <profile> <word>    Add a banned word
vouyce prefer <profile> <word> Add a preferred word
```

All commands support `--json` for scripting and `-d <dir>` for custom data directories.

## Content Checking

Vouyce checks content against 8 rule types:

| Rule | Severity | What It Checks |
|------|----------|----------------|
| `banned_word` | error | Words/phrases that violate the voice |
| `no_emoji` | warning | Emoji in no-emoji profiles |
| `no_exclamations` | suggestion | Exclamation marks in measured-tone profiles |
| `no_contractions` | warning | Contractions in formal profiles |
| `formality` | warning | Informal words in formal/academic profiles |
| `sentence_length` | suggestion | Average words/sentence vs target |
| `paragraph_length` | suggestion | Sentences per paragraph vs max |
| `active_voice` | suggestion | Passive voice detection |

**Scoring:** 100 base, -10/error, -5/warning, -2/suggestion. Never below 0.

## Voice Profile

```typescript
{
  name: "my-brand",
  tone: ["professional", "direct", "friendly"],
  formality: "conversational",  // casual | conversational | professional | formal | academic

  // Vocabulary
  banned_words: [
    { word: "chatbot", replacement: "AI employee", reason: "Wrong framing" }
  ],
  preferred_words: [
    { word: "implement", reason: "We implement, not just sell" }
  ],

  // Style
  sentence_length: "medium",    // short | medium | long | mixed
  use_contractions: true,
  use_emoji: false,
  use_exclamations: false,
  prefer_active_voice: true,
  max_paragraph_sentences: 4,

  // Custom rules (free-text, any severity)
  custom_rules: [
    { rule: "No em-dashes. Use colons.", severity: "error" }
  ],

  // Good/bad examples for calibration
  examples: [
    { good: "We implement AI employees.", bad: "Our chatbot helps.", context: "Service description" }
  ],

  // Brand context
  brand_name: "CubiCrew",
  tagline: "Work Outside The Box",
  audience: "Service business owners (40-60)"
}
```

## Library Usage

```typescript
import { Vouyce } from 'vouyce';

const vouyce = new Vouyce({ data_dir: '.vouyce' });
await vouyce.ready();

// Create
vouyce.create({
  name: 'my-brand',
  tone: ['professional', 'friendly'],
  banned_words: [{ word: 'chatbot', replacement: 'AI employee' }],
});

// Check
const result = vouyce.check({
  content: 'Our chatbot handles scheduling.',
  profile_name: 'my-brand',
});

console.log(result.score);       // 90
console.log(result.violations);  // [{ rule: 'banned_word', text: 'chatbot', ... }]

// Style guide
import { generateGuideHTML } from 'vouyce';
const profile = vouyce.get('my-brand');
const html = generateGuideHTML(profile);
```

## Standalone Checker

Check content without a database:

```typescript
import { checkContent, VoiceProfile } from 'vouyce';

const profile = { /* partial profile */ } as VoiceProfile;
const result = checkContent('Your text here', profile);
// { score: 85, violations: [...], counts: { errors: 1, warnings: 0, suggestions: 1 } }
```

## Piping

```bash
# Check a file
vouyce check --file draft.md -p my-brand

# Pipe from stdin
cat draft.md | vouyce check -p my-brand

# JSON output for scripts
vouyce check "text" -p my-brand --json | jq '.score'
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VOUYCE_DIR` | `.vouyce` | Data directory |

## Data Storage

SQLite database at `$VOUYCE_DIR/vouyce.db`. Versioned migrations handle schema changes.

## License

MIT

## Author

Vince Quarles — [CubiCrew](https://cubicrew.com)
