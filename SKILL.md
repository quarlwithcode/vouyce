# vouyce — Brand Voice Management

Check AI-generated content against stored voice profiles. Enforce tone, vocabulary, and style rules.

## When to Use

Before sending any client-facing content, proposals, social posts, or marketing materials:
1. Check content against the relevant voice profile
2. Fix any violations
3. Re-check if needed

## Quick Start (CLI)

```bash
# Check content
vouyce check "Your draft text here" -p cubicrew-brand

# Check a file
vouyce check --file proposal.html -p cubicrew-brand

# Pipe from stdin
echo "Draft content" | vouyce check -p cubicrew-brand

# JSON output
vouyce check "text" -p cubicrew-brand --json
```

## Quick Start (Library)

```typescript
import { Vouyce } from 'vouyce';

const vouyce = new Vouyce({ data_dir: '.vouyce' });
await vouyce.ready();

const result = vouyce.check({
  content: 'Your text here',
  profile_name: 'cubicrew-brand',
});

if (result.score < 80) {
  console.log('Voice violations:', result.violations);
}

vouyce.close();
```

## Available Profiles

Run `vouyce list` to see profiles. Built-in seeds:

- **cubicrew-brand** — CubiCrew marketing, proposals, client comms
- **vince-linkedin** — Vince's LinkedIn dispatch style

## Profile Management

```bash
# Create
vouyce create my-brand --tone "professional,direct" --formality conversational

# Add banned word
vouyce ban my-brand "chatbot" --replacement "AI employee" --reason "Wrong framing"

# Add preferred word
vouyce prefer my-brand "implement" --reason "Action-oriented"

# Show full profile
vouyce show my-brand

# Generate style guide
vouyce guide my-brand -o style-guide.html

# Export for sharing
vouyce export my-brand -o my-brand.json

# Import
vouyce import my-brand.json
```

## Check Result Format

```json
{
  "score": 53,
  "violations": [
    {
      "rule": "banned_word",
      "severity": "error",
      "text": "chatbot",
      "offset": 4,
      "suggestion": "Replace \"chatbot\" with \"AI employee\" — Wrong framing"
    }
  ],
  "counts": { "errors": 1, "warnings": 0, "suggestions": 0 }
}
```

## Scoring

- Start at 100
- Errors: -10 each
- Warnings: -5 each
- Suggestions: -2 each
- Min score: 0

**Target:** 80+ for publishable content.

## Integration Workflow

```typescript
// In a proposal generation tool:
const proposal = generateProposal(data);
const check = vouyce.check({ content: proposal, profile_name: 'cubicrew-brand' });

if (check.score < 80) {
  // Fix violations before sending
  for (const v of check.violations) {
    console.log(`Fix: ${v.text} → ${v.suggestion}`);
  }
}
```
