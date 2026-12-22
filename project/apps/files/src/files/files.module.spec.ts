import { imageMime } from './files.module';
describe('Image content verification', () => {
  it('accepts PNG and JPEG signatures', () => {
    expect(imageMime(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      'image/png',
    );
    expect(imageMime(Buffer.from([255, 216, 255, 0]))).toBe('image/jpeg');
  });
  it('rejects arbitrary bytes', () =>
    expect(() => imageMime(Buffer.from('not an image'))).toThrow());
});
