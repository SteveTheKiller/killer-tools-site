import { describe, expect, it } from 'vitest';
import { parseRawHeaders } from './email-header-parser.service';

function results(headers: string) {
  return parseRawHeaders(headers).auth.map(({ protocol, result }) => `${protocol} ${result}`);
}

describe('email-header-parser', () => {
  it('shows only the authentication results that are there', () => {
    expect(results('Authentication-Results: mx1.example.org; spf=pass smtp.mailfrom=example.com; dkim=fail header.d=example.com; dmarc=fail (p=REJECT sp=REJECT dis=QUARANTINE) header.from=example.com'))
      .toEqual(['SPF pass', 'DKIM fail', 'DMARC fail']);
    expect(results('Authentication-Results: mx.example.org; arc=pass (i=1)')).toEqual(['ARC pass']);
  });
});
