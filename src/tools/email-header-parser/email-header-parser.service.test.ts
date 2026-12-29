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

  it.each([
    ['Reply-To: b@evil.test', true, false],
    ['Return-Path: <bounce@other.test>', false, true],
    ['Reply-To: B <b@EXAMPLE.com>\nReturn-Path: <x@bounce.example.com>', false, false],
    ['Reply-To: b@notexample.com', true, false],
    ['Return-Path: <>', false, false],
  ])('points out addresses on another domain in %s', (headers, replyToMismatch, returnPathMismatch) => {
    expect(parseRawHeaders(`From: A <a@example.com>\n${headers}`)).toMatchObject({ replyToMismatch, returnPathMismatch });
  });

  it('leaves out a delay it can\'t work out', () => {
    const hops = (time: string) => parseRawHeaders(`Received: from b by c; ${time}\nReceived: from a by b; Wed, 1 Jan 2025 12:00:00 +0000`).hops;
    expect(hops('Wed, 1 Jan 2025 07:00:10 EST')[0].delay).toBe('+10s');
    expect(hops('some time')[0].delay).toBe('');
  });
});
