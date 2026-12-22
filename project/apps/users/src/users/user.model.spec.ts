import { createConnection } from 'mongoose';
import { UserModel, UserSchema, SubscriptionSchema } from './user.model';
describe('MongoDB schema', () => {
  it('requires a password hash and creates unique email and subscription indexes', async () => {
    const connection = createConnection();
    try {
      const Model = connection.model(UserModel.name, UserSchema);
      const doc = new Model({
        id: '1',
        name: 'Reader',
        email: 'TEST@EXAMPLE.ORG',
        createdAt: new Date().toISOString(),
      });
      expect(doc.email).toBe('test@example.org');
      expect(doc.validateSync()?.errors.passwordHash).toBeDefined();
      expect(UserSchema.indexes()).toEqual(
        expect.arrayContaining([
          [{ email: 1 }, expect.objectContaining({ unique: true })],
        ]),
      );
      expect(SubscriptionSchema.indexes()).toEqual(
        expect.arrayContaining([
          [
            { followerId: 1, authorId: 1 },
            expect.objectContaining({ unique: true }),
          ],
        ]),
      );
    } finally {
      await connection.close();
    }
  });
});
