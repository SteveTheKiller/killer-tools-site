import { describe, expect, it } from 'vitest';
import { parseUserAgent } from './user-agent-parser.service';

describe('user-agent-parser', () => {
  it.each([
    ['curl/8.10.1', 'curl', '8.10.1'],
    ['Wget/1.21.4', 'Wget', '1.21.4'],
    ['python-requests/2.32.3', 'Python Requests', '2.32.3'],
    ['Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.2161', 'PowerShell', '5.1.26100.2161'],
    ['Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100; en-US) PowerShell/7.5.0', 'PowerShell', '7.5.0'],
    ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Googlebot', '2.1'],
    ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/120.0.0.0 Safari/537.36', 'bingbot', '2.0'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Chrome', '120.0.0.0'],
  ])('knows %s', (userAgent, name, version) => {
    expect(parseUserAgent(userAgent).browser).toEqual({ name, version, major: version.split('.')[0], type: undefined });
  });
});
