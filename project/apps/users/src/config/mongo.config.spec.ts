import { buildMongoUri } from './mongo.config';
describe('Mongo configuration', () => {
  it('uses environment variables and encodes credentials', () => {
    expect(
      buildMongoUri({
        MONGO_HOST: 'localhost',
        MONGO_PORT: '27017',
        MONGO_DATABASE: 'readme',
        MONGO_USER: 'a',
        MONGO_PASSWORD: 'b@c',
      }),
    ).toBe('mongodb://a:b%40c@localhost:27017/readme?authSource=admin');
    expect(() => buildMongoUri({})).toThrow('MONGO_HOST');
  });
});
