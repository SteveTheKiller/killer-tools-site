import { describe, expect, it } from 'vitest';
import { unescapeHtmlEntities } from './html-entities.service';

describe('html-entities', () => {
  it('decodes every entity', () => {
    expect(unescapeHtmlEntities('&lt;div&gt;Tom &amp; Jerry&#39;s &quot;Caf&eacute;&quot;&lt;/div&gt;')).toBe('<div>Tom & Jerry\'s "Café"</div>');
    expect(unescapeHtmlEntities('&#8364; &#x20AC; &copy; &apos;x&apos;')).toBe('€ € © \'x\'');
    expect(unescapeHtmlEntities('a&nbsp;b')).toBe('a\u00A0b');
  });

  it('decodes each entity once and leaves everything else as it is', () => {
    expect(unescapeHtmlEntities('&amp;lt;')).toBe('&lt;');
    expect(unescapeHtmlEntities('&unknown; a & b C:\\*x\\*')).toBe('&unknown; a & b C:\\*x\\*');
  });
});
