import { describe, expect, it } from 'vitest';
import { baseTime, baseTimeRange, developers, filmStocks, fitsDeveloper, formatTime, isShortTime, startDilution, timeSource } from './dev-calculator.data';

const film = (name: string) => filmStocks.find(item => item.name === name)!;
const developer = (id: string) => developers.find(item => item.id === id)!;
function minutes(name: string, id: string) {
  return developer(id).dilutions.map((_, index) => {
    const seconds = baseTime(film(name), id, index);
    return seconds === null ? null : seconds / 60;
  });
}

describe('dev-calculator', () => {
  it.each([[59.4, '59s'], [59.6, '1m'], [119.7, '2m'], [390, '6m 30s'], [390.5, '6m 31s']])('writes %d seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text);
  });

  it('refuses black and white film in a developer for color film', () => {
    const color = filmStocks.find(item => item.process === 'C41')!;
    const refused = (item: typeof color) => developers.filter(({ id }) => !fitsDeveloper(item, id)).map(({ id }) => id);

    expect(refused(film('Ilford HP5 Plus'))).toEqual(['c41', 'e6']);
    expect(refused(color)).toEqual([]);
  });

  // Typed from the sheets each film names.
  it.each([
    ['Ilford HP5 Plus', 'd76', [7.5, 11]],
    ['Ilford HP5 Plus', 'rodinal', [6, 11, null]],
    ['Ilford HP5 Plus', 'hc110', [5, null, 2.5]],
    ['Ilford FP4 Plus', 'microphen', [8, 10, 14]],
    ['Ilford Delta 3200', 'ddx', [9.5, null]],
    ['Kodak Tri-X 400', 'd76', [6.75, 9.75]],
    ['Kodak Tri-X 400', 'xtol', [7, 9, null, null]],
    ['Kodak T-MAX 400', 'hc110', [5.5, null, null]],
    ['Fujifilm Neopan Acros II', 'd76', [7.25, 10.5]],
    ['Fujifilm Neopan 1600', 'd76', [7.5, 9]],
    ['Rollei RPX 25', 'd76', [null, 8]],
    ['Bergger Pancro 400', 'rodinal', [8, 22, null]],
    ['Fomapan 100', 'd76', [6.5, null]],
    ['Kodak Portra 400', 'c41', [3.25]],
    ['Kodak Ektachrome E100', 'e6', [6]],
  ])('has the time of the sheet for each dilution of %s in %s', (name, id, expected) => {
    expect(minutes(name, id)).toEqual(expected);
  });

  it('names a sheet for every film and has a time in it', () => {
    for (const item of filmStocks) {
      expect(item.source, item.name).toBeTruthy();
      expect(Object.values(item.times).flat().some(seconds => seconds !== null), item.name).toBe(true);
      for (const [id, times] of Object.entries(item.times)) {
        expect(times.length, `${item.name} ${id}`).toBe(developer(id).dilutions.length);
        times.forEach((seconds, index) => {
          const range = baseTimeRange(item, id, index);
          if (range) {
            expect(seconds, `${item.name} ${id}`).toBe((range[0] + range[1]) / 2);
          }
        });
      }
    }
    expect(new Set(filmStocks.map(({ name }) => name)).size).toBe(filmStocks.length);
  });

  it('names the sheet of the developer where the film maker has no time', () => {
    expect(timeSource(film('Fujifilm Neopan 400'), 'd76')).toContain('Fujifilm');
    expect(timeSource(film('Fujifilm Neopan 400'), 'rodinal')).toContain('Rodinal leaflet');
  });

  it('starts at a dilution that has a time', () => {
    expect(startDilution(film('Ilford HP5 Plus'), developer('rodinal'))).toBe(1);
    expect(startDilution(film('Ilford Delta 3200'), developer('rodinal'))).toBe(0);
    expect(startDilution(film('Rollei RPX 25'), developer('d76'))).toBe(1);
    expect(startDilution(film('Adox HR-50'), developer('d76'))).toBe(0);
  });

  it('warns about times under five minutes for black and white film only', () => {
    expect(isShortTime(film('Ilford HP5 Plus'), 299)).toBe(true);
    expect(isShortTime(film('Ilford HP5 Plus'), 300)).toBe(false);
    expect(isShortTime(film('Kodak Portra 400'), 195)).toBe(false);
  });
});
