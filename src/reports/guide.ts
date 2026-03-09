/**
 * 🎙️ Vouyce — Style Guide Generator
 * Generates HTML or markdown style guides from voice profiles.
 */

import { VoiceProfile } from '../core/types.js';

export function generateGuideHTML(profile: VoiceProfile): string {
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escape(profile.display_name || profile.name)} — Voice Style Guide</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px 24px; color: #1a1a1a; line-height: 1.6; }
    h1 { font-size: 28px; margin-bottom: 8px; }
    h2 { font-size: 20px; margin: 32px 0 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e5e5; }
    h3 { font-size: 16px; margin: 20px 0 8px; }
    .subtitle { color: #666; font-size: 14px; margin-bottom: 24px; }
    .meta { background: #f8f8f8; padding: 16px; border-radius: 8px; margin-bottom: 24px; }
    .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .meta-item { }
    .meta-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
    .meta-value { font-weight: 600; }
    .tone-tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
    .tone-tag { background: #e8f4fd; color: #0066cc; padding: 4px 12px; border-radius: 16px; font-size: 13px; }
    .word-table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    .word-table th, .word-table td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #eee; }
    .word-table th { font-size: 12px; text-transform: uppercase; color: #888; }
    .banned { color: #cc3333; }
    .preferred { color: #228833; }
    .example { background: #f8f8f8; padding: 16px; border-radius: 8px; margin: 12px 0; }
    .example-label { font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 4px; }
    .example-good { border-left: 3px solid #228833; padding-left: 12px; margin: 8px 0; }
    .example-bad { border-left: 3px solid #cc3333; padding-left: 12px; margin: 8px 0; }
    .rule { padding: 12px; margin: 8px 0; border-radius: 6px; }
    .rule.error { background: #fef2f2; border-left: 3px solid #cc3333; }
    .rule.warning { background: #fffbeb; border-left: 3px solid #f59e0b; }
    .rule.suggestion { background: #f0fdf4; border-left: 3px solid #228833; }
    .rule-severity { font-size: 11px; font-weight: 600; text-transform: uppercase; }
    .style-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
    .style-item { background: #f8f8f8; padding: 12px; border-radius: 8px; }
    .style-label { font-size: 12px; color: #888; }
    .style-value { font-weight: 600; font-size: 15px; }
    .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #eee; font-size: 12px; color: #999; }
  </style>
</head>
<body>
  <h1>${escape(profile.display_name || profile.name)}</h1>
  <div class="subtitle">${escape(profile.description)}</div>

  ${profile.brand_name || profile.tagline || profile.mission ? `
  <div class="meta">
    <div class="meta-grid">
      ${profile.brand_name ? `<div class="meta-item"><div class="meta-label">Brand</div><div class="meta-value">${escape(profile.brand_name)}</div></div>` : ''}
      ${profile.tagline ? `<div class="meta-item"><div class="meta-label">Tagline</div><div class="meta-value">${escape(profile.tagline)}</div></div>` : ''}
      ${profile.audience ? `<div class="meta-item"><div class="meta-label">Audience</div><div class="meta-value">${escape(profile.audience)}</div></div>` : ''}
    </div>
    ${profile.mission ? `<div style="margin-top: 12px;"><div class="meta-label">Mission</div><div>${escape(profile.mission)}</div></div>` : ''}
    ${profile.values.length > 0 ? `<div style="margin-top: 8px;"><div class="meta-label">Values</div><div>${profile.values.map(v => escape(v)).join(' · ')}</div></div>` : ''}
  </div>` : ''}

  <h2>Tone</h2>
  <div class="tone-tags">
    ${profile.tone.map(t => `<span class="tone-tag">${escape(t)}</span>`).join('\n    ')}
  </div>
  <p style="margin-top: 8px;">Formality: <strong>${profile.formality}</strong></p>

  <h2>Style Rules</h2>
  <div class="style-grid">
    <div class="style-item"><div class="style-label">Sentence Length</div><div class="style-value">${profile.sentence_length}</div></div>
    <div class="style-item"><div class="style-label">Contractions</div><div class="style-value">${profile.use_contractions ? 'Yes' : 'No'}</div></div>
    <div class="style-item"><div class="style-label">Emoji</div><div class="style-value">${profile.use_emoji ? 'Yes' : 'No'}</div></div>
    <div class="style-item"><div class="style-label">Exclamations</div><div class="style-value">${profile.use_exclamations ? 'Yes' : 'No'}</div></div>
    <div class="style-item"><div class="style-label">Active Voice</div><div class="style-value">${profile.prefer_active_voice ? 'Preferred' : 'No preference'}</div></div>
    <div class="style-item"><div class="style-label">Max Paragraph</div><div class="style-value">${profile.max_paragraph_sentences} sentences</div></div>
  </div>

  ${profile.banned_words.length > 0 ? `
  <h2>Banned Words</h2>
  <table class="word-table">
    <tr><th>Word</th><th>Replacement</th><th>Reason</th></tr>
    ${profile.banned_words.map(w => `<tr>
      <td class="banned"><strong>${escape(w.word)}</strong></td>
      <td>${w.replacement ? escape(w.replacement) : '—'}</td>
      <td>${w.reason ? escape(w.reason) : ''}</td>
    </tr>`).join('\n    ')}
  </table>` : ''}

  ${profile.preferred_words.length > 0 ? `
  <h2>Preferred Words</h2>
  <table class="word-table">
    <tr><th>Word</th><th>Why</th></tr>
    ${profile.preferred_words.map(w => `<tr>
      <td class="preferred"><strong>${escape(w.word)}</strong></td>
      <td>${w.reason ? escape(w.reason) : ''}</td>
    </tr>`).join('\n    ')}
  </table>` : ''}

  ${profile.custom_rules.length > 0 ? `
  <h2>Custom Rules</h2>
  ${profile.custom_rules.map(r => `
    <div class="rule ${r.severity}">
      <div class="rule-severity">${r.severity}</div>
      <div>${escape(r.rule)}</div>
      ${r.example_good ? `<div class="example-good" style="margin-top: 8px;">✓ ${escape(r.example_good)}</div>` : ''}
      ${r.example_bad ? `<div class="example-bad">✗ ${escape(r.example_bad)}</div>` : ''}
    </div>
  `).join('')}` : ''}

  ${profile.examples.length > 0 ? `
  <h2>Examples</h2>
  ${profile.examples.map(ex => `
    <div class="example">
      ${ex.context ? `<div class="example-label">${escape(ex.context)}</div>` : ''}
      <div class="example-good">✓ ${escape(ex.good)}</div>
      <div class="example-bad">✗ ${escape(ex.bad)}</div>
    </div>
  `).join('')}` : ''}

  ${profile.platforms.length > 0 ? `
  <h2>Platforms</h2>
  <p>${profile.platforms.map(p => escape(p)).join(', ')}</p>` : ''}

  <div class="footer">
    Generated by Vouyce v${profile.version} · Profile: ${escape(profile.name)} · ${new Date().toISOString().split('T')[0]}
  </div>
</body>
</html>`;
}

export function generateGuideMarkdown(profile: VoiceProfile): string {
  let md = `# ${profile.display_name || profile.name}\n\n`;
  md += `${profile.description}\n\n`;

  if (profile.brand_name || profile.tagline) {
    md += `**Brand:** ${profile.brand_name || ''}\n`;
    if (profile.tagline) md += `**Tagline:** ${profile.tagline}\n`;
    if (profile.mission) md += `**Mission:** ${profile.mission}\n`;
    if (profile.audience) md += `**Audience:** ${profile.audience}\n`;
    if (profile.values.length > 0) md += `**Values:** ${profile.values.join(', ')}\n`;
    md += '\n';
  }

  md += `## Tone\n\n`;
  md += profile.tone.map(t => `- ${t}`).join('\n') + '\n';
  md += `\nFormality: **${profile.formality}**\n\n`;

  md += `## Style Rules\n\n`;
  md += `- Sentence length: **${profile.sentence_length}**\n`;
  md += `- Contractions: **${profile.use_contractions ? 'Yes' : 'No'}**\n`;
  md += `- Emoji: **${profile.use_emoji ? 'Yes' : 'No'}**\n`;
  md += `- Exclamations: **${profile.use_exclamations ? 'Yes' : 'No'}**\n`;
  md += `- Active voice: **${profile.prefer_active_voice ? 'Preferred' : 'No preference'}**\n`;
  md += `- Max paragraph: **${profile.max_paragraph_sentences} sentences**\n\n`;

  if (profile.banned_words.length > 0) {
    md += `## Banned Words\n\n`;
    md += `| Word | Replacement | Reason |\n|------|-------------|--------|\n`;
    for (const w of profile.banned_words) {
      md += `| ${w.word} | ${w.replacement || '—'} | ${w.reason || ''} |\n`;
    }
    md += '\n';
  }

  if (profile.preferred_words.length > 0) {
    md += `## Preferred Words\n\n`;
    for (const w of profile.preferred_words) {
      md += `- **${w.word}**${w.reason ? ` — ${w.reason}` : ''}\n`;
    }
    md += '\n';
  }

  if (profile.custom_rules.length > 0) {
    md += `## Custom Rules\n\n`;
    for (const r of profile.custom_rules) {
      md += `### [${r.severity.toUpperCase()}] ${r.rule}\n`;
      if (r.example_good) md += `- ✓ ${r.example_good}\n`;
      if (r.example_bad) md += `- ✗ ${r.example_bad}\n`;
      md += '\n';
    }
  }

  if (profile.examples.length > 0) {
    md += `## Examples\n\n`;
    for (const ex of profile.examples) {
      if (ex.context) md += `### ${ex.context}\n`;
      md += `- ✓ ${ex.good}\n`;
      md += `- ✗ ${ex.bad}\n\n`;
    }
  }

  return md;
}
