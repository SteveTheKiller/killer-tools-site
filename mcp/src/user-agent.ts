import { UAParser } from 'ua-parser-js';

// Command line clients, which the parser doesn't know by itself. PowerShell also names itself Mozilla.
const commandLineClients = {
  browser: [
    [/PowerShell\/([\d.]+)/i],
    ['version', ['name', 'PowerShell']],
    [/\bcurl\/([\d.]+)/i],
    ['version', ['name', 'curl']],
    [/\bWget\/([\d.]+)/i],
    ['version', ['name', 'Wget']],
    [/\bpython-requests\/([\d.]+)/i],
    ['version', ['name', 'Python Requests']],
  ],
};

export function parseUserAgent(userAgent: string) {
  const parsed = UAParser(userAgent, commandLineClients);
  return { browser: parsed.browser, engine: parsed.engine, os: parsed.os, device: parsed.device, cpu: parsed.cpu };
}
