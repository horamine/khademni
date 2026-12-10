import { checkFile } from './profile';

const MB = 1024 * 1024;
const file = (type: string, size: number) => {
  const f = new File(['x'], 'f', { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('checkFile (before upload)', () => {
  it('accepts JPG, PNG and WebP photos up to 2 MB', () => {
    expect(checkFile(file('image/jpeg', MB), 'image')).toBeNull();
    expect(checkFile(file('image/png', 2 * MB), 'image')).toBeNull();
    expect(checkFile(file('image/webp', 10), 'image')).toBeNull();
  });

  it('refuses other images and photos over 2 MB', () => {
    expect(checkFile(file('image/gif', 10), 'image')).toBe('ERRORS.IMAGE_TYPE_INVALID');
    expect(checkFile(file('image/svg+xml', 10), 'image')).toBe('ERRORS.IMAGE_TYPE_INVALID');
    expect(checkFile(file('image/png', 2 * MB + 1), 'image')).toBe('ERRORS.IMAGE_TOO_LARGE');
  });

  it('accepts only PDF CVs up to 5 MB', () => {
    expect(checkFile(file('application/pdf', 5 * MB), 'cv')).toBeNull();
    expect(checkFile(file('application/msword', 10), 'cv')).toBe('ERRORS.CV_TYPE_INVALID');
    expect(checkFile(file('application/pdf', 5 * MB + 1), 'cv')).toBe('ERRORS.CV_TOO_LARGE');
  });
});
