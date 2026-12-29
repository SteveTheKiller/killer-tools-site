import { describe, expect, it } from 'vitest';
import { developers, filmStocks, fitsDeveloper, formatTime } from './dev-calculator.data';

describe('dev-calculator', () => {
  it.each([[59.4, '59s'], [59.6, '1m'], [119.7, '2m'], [390, '6m 30s'], [390.5, '6m 31s']])('writes %d seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });

  it('refuses black and white film in a developer for color film', () => {
    const blackAndWhite = filmStocks.find(film => film.name === 'Ilford HP5 Plus')!;
    const color = filmStocks.find(film => film.process === 'C41')!;
    const refused = (film: typeof color) => developers.filter(developer => !fitsDeveloper(film, developer.id)).map(developer => developer.id);

    expect(refused(blackAndWhite)).toEqual(['c41', 'e6']);
    expect(refused(color)).toEqual([]);
  });
});
