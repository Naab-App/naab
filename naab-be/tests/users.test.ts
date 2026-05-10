import { describe, expect, test } from 'vitest';
import { getCurrentUserOrNull } from '../convex/model/users';

describe('getCurrentUserOrNull', () => {
  test('returns null when unauthenticated', async () => {
    const result = await getCurrentUserOrNull({
      auth: {
        getUserIdentity: async () => null
      },
      db: {
        get: async () => null
      }
    });

    expect(result).toBeNull();
  });

  test('returns the authenticated user document', async () => {
    const user = {
      _id: 'user_1',
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com'
    };
    const result = await getCurrentUserOrNull({
      auth: {
        getUserIdentity: async () => ({
          subject: 'user_1',
          tokenIdentifier: 'token|user_1'
        })
      },
      db: {
        get: async () => user
      }
    });

    expect(result?._id).toBe('user_1');
    expect(result?.firstName).toBe('Jane');
    expect(result?.lastName).toBe('Doe');
    expect(result?.email).toBe('jane@example.com');
  });

  test('reads the user id from the auth subject before loading the user', async () => {
    let requestedUserId: string | null = null;
    const user = {
      _id: 'user_1',
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com'
    };

    const result = await getCurrentUserOrNull({
      auth: {
        getUserIdentity: async () => ({
          subject: 'user_1|session_1'
        })
      },
      db: {
        get: async (userId: string) => {
          requestedUserId = userId;
          return userId === 'user_1' ? user : null;
        }
      }
    });

    expect(requestedUserId).toBe('user_1');
    expect(result?._id).toBe('user_1');
  });
});
