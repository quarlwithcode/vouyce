#!/usr/bin/env node
/**
 * 🎙️ Vouyce MCP Server — entry point
 * Run: node dist/server/index.js
 * Or:  vouyce-mcp (if installed globally)
 */

import { startMCPServer } from './mcp.js';
import path from 'path';

const dataDir = process.env.VOUYCE_DIR || path.resolve('.vouyce');
startMCPServer({ data_dir: dataDir });
