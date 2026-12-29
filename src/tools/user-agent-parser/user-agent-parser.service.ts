import { UAParser } from 'ua-parser-js';

// Search engines, AI crawlers and command line clients, which the parser doesn't know by itself.
// PowerShell and most crawlers also name themselves Mozilla.
const otherClients = {
  browser: [
    [/\b((?:Google|bing|Apple|Yandex|Baidu|DuckDuck|Ahrefs|Semrush|GPT|Claude|Perplexity|CC)bot|Baiduspider|facebookexternalhit|Slackbot|Discordbot|Twitterbot|LinkedInBot|Amazonbot|Bytespider)[/-]v?([\d.]+)/i],
    ['name', 'version'],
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
  const parsed = UAParser(userAgent, otherClients);
  return { browser: parsed.browser, engine: parsed.engine, os: parsed.os, device: parsed.device, cpu: parsed.cpu };
}
