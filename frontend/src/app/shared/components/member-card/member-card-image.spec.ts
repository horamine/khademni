import { cardFileName } from './member-card-image';

describe('Member card image', () => {
  it('is saved under the member number', () => {
    expect(cardFileName('KH-2026-0001')).toBe('carte-membre-KH-2026-0001.png');
    expect(cardFileName('KH/../2026 01')).toBe('carte-membre-KH..202601.png'.replace('..', ''));
  });
});
