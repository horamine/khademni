import { embedUrl } from './presentation-video';

describe('Video of the dossier on the profile', () => {
  it('plays YouTube and Vimeo videos in the page', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(embedUrl('https://youtu.be/dQw4w9WgXcQ?t=3')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(embedUrl('https://www.youtube.com/shorts/abcDEF12345')).toBe('https://www.youtube-nocookie.com/embed/abcDEF12345');
    expect(embedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789');
  });

  it('keeps any other address as a plain link', () => {
    expect(embedUrl('https://drive.google.com/file/d/abc/view')).toBeNull();
    expect(embedUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(embedUrl('https://evil.tn/youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  });
});
