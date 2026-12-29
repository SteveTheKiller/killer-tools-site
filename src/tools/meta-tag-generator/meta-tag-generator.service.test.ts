import { describe, expect, it } from 'vitest';
import { generateMetaTags } from './meta-tag-generator.service';

describe('meta-tag-generator service', () => {
  it('writes the Open Graph tags, then the Twitter ones with what they share', () => {
    expect(generateMetaTags({ 'type': 'website', 'twitter:card': 'summary', 'title': 'KillerTools', 'description': '', 'image:alt': 'A logo' })).toBe([
      '<!-- og meta -->',
      '<meta property="og:type" content="website" />',
      '<meta property="og:title" content="KillerTools" />',
      '<meta property="og:image:alt" content="A logo" />',
      '',
      '<!-- twitter meta -->',
      '<meta name="twitter:card" content="summary" />',
      '<meta name="twitter:title" content="KillerTools" />',
      '<meta name="twitter:image:alt" content="A logo" />',
    ].join('\n'));
  });

  it.each(['article:author', 'book:isbn', 'profile:username', 'music:album:disk', 'video:release_date'])('writes %s under its own name', (key) => {
    expect(generateMetaTags({ [key]: 'x' })).toBe(`<!-- og meta -->\n<meta property="${key}" content="x" />`);
  });

  it('keeps a Twitter title that was given', () => {
    const html = generateMetaTags({ 'title': 'Long title', 'twitter:title': 'Short' });
    expect(html).toContain('<meta name="twitter:title" content="Short" />');
    expect(html).not.toContain('<meta name="twitter:title" content="Long title" />');
  });

  it('escapes what would end the attribute', () => {
    expect(generateMetaTags({ title: ' "Tom" & <Jerry> ' })).toContain('<meta property="og:title" content="&quot;Tom&quot; &amp; &lt;Jerry&gt;" />');
  });
});
