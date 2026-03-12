# vouyce — Agent Integration

Drop this into your AI agent's instructions to integrate vouyce brand voice checking.

## When to Use
- Before sending any client-facing content (proposals, emails, posts)
- When drafting LinkedIn posts, marketing materials, or brand copy
- During content review or editing passes
- When creating content for a specific brand

## Key Commands
```bash
# Check content against a voice profile
vouyce check "Your draft text" -p <profile-name> --json -d .vouyce

# Check a file
vouyce check --file <path> -p <profile-name> --json -d .vouyce

# List available voice profiles
vouyce list --json -d .vouyce

# Show profile details (rules, banned words, preferred words)
vouyce show <profile-name> --json -d .vouyce

# Create a new voice profile
vouyce create <name> --tone "professional,direct" --formality conversational --json -d .vouyce

# Add banned word
vouyce ban <profile> "<word>" --replacement "<alternative>" --reason "<why>" -d .vouyce

# Add preferred word
vouyce prefer <profile> "<word>" --reason "<why>" -d .vouyce

# Check history and stats
vouyce stats --json -d .vouyce
```

## Integration Protocol
1. Before publishing content → run `vouyce check` against the appropriate profile
2. Parse JSON output: if `score < 80`, fix violations before publishing
3. Each violation includes `rule`, `severity`, `text`, `offset`, and `suggestion`
4. Apply suggestions, then re-check to confirm score is 80+
5. Log check to history (automatic)

## Scoring
- 100 = perfect match to voice profile
- Errors: -10 each (banned words, wrong formality)
- Warnings: -5 each (tone drift, pattern mismatch)
- Suggestions: -2 each (minor style notes)
- Target: 80+ for publishable content

## Important
- Always use `-d .vouyce` (or set `VOUYCE_DIR`) for consistent data location
- `--json` flag on every command for programmatic parsing
- Profile names are lowercase, hyphenated (e.g., `cubicrew-brand`)
- Built-in seed profiles: `cubicrew-brand`, `vince-linkedin`
