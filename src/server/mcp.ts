/**
 * 🎙️ Vouyce — MCP Server (stdio JSON-RPC)
 * Implements the Model Context Protocol for AI agent integration.
 */

import { Vouyce } from '../core/vouyce.js';
import { VouyceConfig, DEFAULT_CONFIG, APP_VERSION, FORMALITY_LEVELS, SENTENCE_LENGTHS } from '../core/types.js';
import * as readline from 'readline';

const TOOLS = [
  {
    name: 'vouyce_check',
    description: 'Check content against a voice profile. Returns a score (0-100) and list of violations. Use BEFORE sending any content (proposals, emails, social posts) to ensure it matches the brand voice.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'The text to check' },
        profile_name: { type: 'string', description: 'Voice profile name to check against (e.g., "cubicrew-brand")' },
      },
      required: ['content', 'profile_name'],
    },
  },
  {
    name: 'vouyce_create_profile',
    description: 'Create a new voice profile. Define tone, banned/preferred words, style rules, and brand context.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Profile name (lowercase, hyphens ok)' },
        display_name: { type: 'string', description: 'Display name' },
        description: { type: 'string', description: 'What this profile is for' },
        tone: { type: 'array', items: { type: 'string' }, description: 'Tone keywords (e.g., ["professional", "direct"])' },
        formality: { type: 'string', enum: [...FORMALITY_LEVELS], description: 'Formality level' },
        banned_words: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              replacement: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['word'],
          },
        },
        preferred_words: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['word'],
          },
        },
        sentence_length: { type: 'string', enum: [...SENTENCE_LENGTHS] },
        use_contractions: { type: 'boolean' },
        use_emoji: { type: 'boolean' },
        use_exclamations: { type: 'boolean' },
        prefer_active_voice: { type: 'boolean' },
        brand_name: { type: 'string' },
        tagline: { type: 'string' },
        audience: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'vouyce_get_profile',
    description: 'Get a voice profile by name or ID. Returns full profile with all rules.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Profile name or ID (prefix ok)' },
      },
      required: ['name'],
    },
  },
  {
    name: 'vouyce_list_profiles',
    description: 'List all voice profiles.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max profiles to return', default: 100 },
      },
    },
  },
  {
    name: 'vouyce_update_profile',
    description: 'Update fields on an existing voice profile.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Profile name or ID' },
        tone: { type: 'array', items: { type: 'string' } },
        formality: { type: 'string', enum: [...FORMALITY_LEVELS] },
        banned_words: { type: 'array', items: { type: 'object' } },
        preferred_words: { type: 'array', items: { type: 'object' } },
        use_contractions: { type: 'boolean' },
        use_emoji: { type: 'boolean' },
        use_exclamations: { type: 'boolean' },
      },
      required: ['name'],
    },
  },
  {
    name: 'vouyce_check_history',
    description: 'Get recent content check results. Useful for reviewing voice alignment over time.',
    inputSchema: {
      type: 'object',
      properties: {
        profile_name: { type: 'string', description: 'Filter by profile name' },
        limit: { type: 'number', description: 'Max results', default: 20 },
      },
    },
  },
  {
    name: 'vouyce_stats',
    description: 'Get overall Vouyce stats: profile count, total checks, average score.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'vouyce_seed',
    description: 'Load example voice profiles (CubiCrew brand + Vince LinkedIn). Use to get started quickly.',
    inputSchema: {
      type: 'object',
      properties: {
        overwrite: { type: 'boolean', description: 'Overwrite existing profiles with same name', default: false },
      },
    },
  },
];

export async function startMCPServer(config: Partial<VouyceConfig> = {}): Promise<void> {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  const vouyce = await new Vouyce(fullConfig).ready();

  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  let buffer = '';

  function send(msg: unknown): void {
    const json = JSON.stringify(msg);
    process.stdout.write(`Content-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}`);
  }

  async function handleMessage(msg: { id?: number; method: string; params?: Record<string, unknown> }): Promise<void> {
    const { id, method, params } = msg;

    switch (method) {
      case 'initialize':
        send({
          jsonrpc: '2.0', id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: { name: 'vouyce', version: APP_VERSION },
            instructions: `Vouyce manages brand voice profiles. Before generating client-facing content (proposals, emails, social posts, marketing materials), check it against the relevant voice profile using vouyce_check. Fix any violations before sending. Target score: 80+.`,
          },
        });
        break;

      case 'notifications/initialized':
        break;

      case 'tools/list':
        send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
        break;

      case 'tools/call': {
        const { name, arguments: args } = params as { name: string; arguments: Record<string, unknown> };
        let result: string;

        try {
          switch (name) {
            case 'vouyce_check': {
              const check = vouyce.check({
                content: args.content as string,
                profile_name: args.profile_name as string,
              });
              result = JSON.stringify({ ok: true, check });
              break;
            }
            case 'vouyce_create_profile': {
              const profile = vouyce.create(args as unknown as Parameters<typeof vouyce.create>[0]);
              result = JSON.stringify({ ok: true, profile });
              break;
            }
            case 'vouyce_get_profile': {
              const profile = vouyce.get(args.name as string);
              if (!profile) {
                result = JSON.stringify({ ok: false, error: `Profile not found: ${args.name}` });
              } else {
                result = JSON.stringify({ ok: true, profile });
              }
              break;
            }
            case 'vouyce_list_profiles': {
              const profiles = vouyce.list((args.limit as number) ?? 100);
              result = JSON.stringify({ ok: true, profiles, count: profiles.length });
              break;
            }
            case 'vouyce_update_profile': {
              const { name: profileName, ...updates } = args;
              const updated = vouyce.update(profileName as string, updates as Parameters<typeof vouyce.update>[1]);
              result = JSON.stringify({ ok: true, profile: updated });
              break;
            }
            case 'vouyce_check_history': {
              const checks = vouyce.checks(args.profile_name as string | undefined, (args.limit as number) ?? 20);
              result = JSON.stringify({ ok: true, checks, count: checks.length });
              break;
            }
            case 'vouyce_stats': {
              const stats = vouyce.stats();
              result = JSON.stringify({ ok: true, stats });
              break;
            }
            case 'vouyce_seed': {
              const { SEED_PROFILES } = await import('../core/seeds.js');
              const loaded: string[] = [];
              const skipped: string[] = [];
              for (const seed of SEED_PROFILES) {
                try {
                  vouyce.importProfile(seed, (args.overwrite as boolean) ?? false);
                  loaded.push(seed.name);
                } catch {
                  skipped.push(seed.name);
                }
              }
              result = JSON.stringify({ ok: true, loaded, skipped });
              break;
            }
            default:
              result = JSON.stringify({ ok: false, error: `Unknown tool: ${name}` });
          }

          send({
            jsonrpc: '2.0', id,
            result: { content: [{ type: 'text', text: result }] },
          });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          send({
            jsonrpc: '2.0', id,
            result: { content: [{ type: 'text', text: JSON.stringify({ ok: false, error: message }) }], isError: true },
          });
        }
        break;
      }

      default:
        if (id) {
          send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown method: ${method}` } });
        }
    }
  }

  rl.on('line', (line) => {
    buffer += line + '\n';

    while (buffer.includes('\r\n\r\n') || buffer.includes('\n\n')) {
      const headerEnd = buffer.indexOf('\r\n\r\n');
      const altEnd = buffer.indexOf('\n\n');
      const end = headerEnd !== -1 ? headerEnd : altEnd;
      const sep = headerEnd !== -1 ? '\r\n\r\n' : '\n\n';

      if (end === -1) break;

      const header = buffer.substring(0, end);
      const contentLengthMatch = header.match(/Content-Length:\s*(\d+)/i);

      if (contentLengthMatch) {
        const length = parseInt(contentLengthMatch[1]);
        const bodyStart = end + sep.length;
        const remaining = buffer.substring(bodyStart);

        if (remaining.length >= length) {
          const body = remaining.substring(0, length);
          buffer = remaining.substring(length);

          try {
            handleMessage(JSON.parse(body));
          } catch { /* skip malformed */ }
        } else {
          break;
        }
      } else {
        const lines = buffer.split('\n').filter(l => l.trim());
        buffer = '';
        for (const l of lines) {
          try { handleMessage(JSON.parse(l.trim())); } catch { /* skip */ }
        }
      }
    }
  });

  process.stderr.write('🎙️ Vouyce MCP server running on stdio\n');
}
