import { contrastRatio, formatRatio, mixWithBlack, pickBW } from './contrast-utils';

describe('contrast-utils', () => {
  it('should compute 21:1 for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(formatRatio(contrastRatio('#ffffff', '#000000'))).toBe('21.00');
  });

  it('should fail AA for white text on #ffd800', () => {
    expect(contrastRatio('#ffd800', '#ffffff')).toBeLessThan(4.5);
  });

  it('should pick black text on #ffd800 and white text on dark blue', () => {
    expect(pickBW('#ffd800')).toBe('#000000');
    expect(pickBW('#0b2447')).toBe('#ffffff');
  });

  it('should round the ratio down', () => {
    expect(formatRatio(4.499)).toBe('4.49');
  });

  it('should keep the color for keep=1 and return black for keep=0', () => {
    expect(mixWithBlack('#ffd800', 1)).toBe('#ffd800');
    expect(mixWithBlack('#ffd800', 0)).toBe('#000000');
  });

  it('should darken the color the less of it is kept', () => {
    expect(contrastRatio(mixWithBlack('#ffd800', 0.4), '#000000')).toBeLessThan(contrastRatio('#ffd800', '#000000'));
  });
});
