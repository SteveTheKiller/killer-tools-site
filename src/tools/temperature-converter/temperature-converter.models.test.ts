import { describe, expect, it } from 'vitest';
import {
  convertCelsiusToKelvin,
  convertKelvinToCelsius,
  convertKelvinToFahrenheit,
  convertKelvinToRankine,
  roundTemperature,
} from './temperature-converter.models';

describe('temperature-converter', () => {
  it('rounds results to the nearest hundredth', () => {
    for (const [celsius, kelvin, fahrenheit, rankine] of [[100, 373.15, 212, 671.67], [0, 273.15, 32, 491.67], [-40, 233.15, -40, 419.67]]) {
      const exact = convertCelsiusToKelvin(celsius);
      expect(roundTemperature(exact)).toBe(kelvin);
      expect(roundTemperature(convertKelvinToFahrenheit(exact))).toBe(fahrenheit);
      expect(roundTemperature(convertKelvinToRankine(exact))).toBe(rankine);
    }
  });

  it('rounds halves away from zero and has no minus zero', () => {
    expect(roundTemperature(0.125)).toBe(0.13);
    expect(roundTemperature(-0.125)).toBe(-0.13);
    expect(roundTemperature(-0.001)).toBe(0);
    expect(roundTemperature(convertKelvinToCelsius(273.15))).toBe(0);
  });
});
