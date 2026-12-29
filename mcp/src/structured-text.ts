import type { McpServer } from '@modelcontextprotocol/server';
import { stringify as stringifyToml } from 'iarna-toml-esm';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { convertJson } from '../../src/tools/json-converter/json-converter.service';
import { formatJson } from '../../src/tools/json-viewer/json.models';
import { convertToml } from '../../src/tools/toml-converter/toml-converter.service';
import { formatYaml, indentSizeMessage, maxIndentSize, minIndentSize } from '../../src/tools/yaml-viewer/yaml-models';
import { parseJson, stringifyJson } from '../../src/utils/exactJson';

const inputText = z.string().min(1).max(4096);
const maxOutputLength = 16384;

function output(text: string) {
  return text.length > maxOutputLength
    ? { content: [{ type: 'text' as const, text: 'Output is too large' }], isError: true }
    : { content: [{ type: 'text' as const, text: JSON.stringify({ text }) }] };
}

function invalid() {
  return { content: [{ type: 'text' as const, text: 'Invalid structured text' }], isError: true };
}

export function registerStructuredText(server: McpServer) {
  server.registerTool('format_json', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Prettify JSON5-compatible text with optional key sorting using KillerTools JSON Viewer.',
    inputSchema: {
      text: inputText,
      indentSize: z.number().int().min(0).max(10).default(3),
      sortKeys: z.boolean().default(true),
    },
  }, async ({ text, indentSize, sortKeys }) => {
    try {
      return output(formatJson({ rawJson: text, indentSize, sortKeys }));
    }
    catch { return invalid(); }
  });

  server.registerTool('format_yaml', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Prettify YAML with optional key sorting using KillerTools YAML Viewer.',
    inputSchema: {
      text: inputText,
      indentSize: z.number(indentSizeMessage).int(indentSizeMessage).min(minIndentSize, indentSizeMessage).max(maxIndentSize, indentSizeMessage).default(2),
      sortKeys: z.boolean().default(false),
    },
  }, async ({ text, indentSize, sortKeys }) => {
    try {
      return output(formatYaml({ rawYaml: text, indentSize, sortKeys }));
    }
    catch { return invalid(); }
  });

  server.registerTool('convert_json', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Convert JSON5-compatible text to YAML or TOML using KillerTools.',
    inputSchema: { text: inputText, to: z.enum(['yaml', 'toml']) },
  }, async ({ text, to }) => {
    try {
      return output(convertJson(text, to));
    }
    catch { return invalid(); }
  });

  server.registerTool('convert_yaml', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Convert YAML text to JSON or TOML using KillerTools.',
    inputSchema: { text: inputText, to: z.enum(['json', 'toml']) },
  }, async ({ text, to }) => {
    try {
      const value = parseYaml(text, { merge: true, intAsBigInt: true });
      if (!value) {
        return invalid();
      }
      return output(to === 'json' ? stringifyJson(value, 2) :[stringifyToml(value)].flat().join('\n').trim());
    }
    catch { return invalid(); }
  });

  server.registerTool('convert_toml', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Convert TOML text to JSON or YAML using KillerTools.',
    inputSchema: { text: inputText, to: z.enum(['json', 'yaml']) },
  }, async ({ text, to }) => {
    try {
      return output(convertToml(text, to));
    }
    catch { return invalid(); }
  });

  server.registerTool('minify_json', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Minify JSON5-compatible text using KillerTools JSON Minify.',
    inputSchema: { text: inputText },
  }, async ({ text }) => {
    try {
      return output(stringifyJson(parseJson(text)));
    }
    catch {
      return invalid();
    }
  });
}
