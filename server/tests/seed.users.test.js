import { beforeEach, describe, expect, it, vi } from 'vitest';

const updateOneMock = vi.hoisted(() => vi.fn());

vi.mock('../src/models/user.model.js', () => ({
  default: {
    updateOne: updateOneMock,
  },
}));

import { MOCK_PASSWORD, MOCK_USERS, seedUsers } from '../src/scripts/seedUsers.js';
import { verifyPassword } from '../src/utils/password.js';

describe('seedUsers', () => {
  beforeEach(() => {
    updateOneMock.mockReset();
  });

  it('crea los 4 usuarios mock con hash de contraseña y datos completos', async () => {
    updateOneMock.mockResolvedValue({ upsertedCount: 1 });

    const results = await seedUsers();

    expect(results).toEqual(MOCK_USERS.map(({ email, role }) => ({ email, role, created: true })));
    expect(updateOneMock).toHaveBeenCalledTimes(MOCK_USERS.length);

    for (const [index, { name, email, role }] of MOCK_USERS.entries()) {
      const [filter, update, options] = updateOneMock.mock.calls[index];

      expect(filter).toEqual({ email });
      expect(options).toEqual({ upsert: true });
      expect(update.$setOnInsert).toMatchObject({ name, email, role, active: true });
      expect(update.$setOnInsert.passwordHash).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
      expect(update.$setOnInsert.passwordHash).not.toBe(MOCK_PASSWORD);
      expect(await verifyPassword(MOCK_PASSWORD, update.$setOnInsert.passwordHash)).toBe(true);
    }
  });

  it('genera un hash distinto para cada usuario', async () => {
    updateOneMock.mockResolvedValue({ upsertedCount: 1 });

    await seedUsers();

    const hashes = updateOneMock.mock.calls.map(([, update]) => update.$setOnInsert.passwordHash);

    expect(new Set(hashes).size).toBe(MOCK_USERS.length);
  });

  it('es idempotente: un segundo run no crea duplicados', async () => {
    let calls = 0;
    updateOneMock.mockImplementation(() => {
      calls += 1;
      return Promise.resolve(
        calls <= MOCK_USERS.length
          ? { upsertedCount: 1 }
          : { matchedCount: 1, upsertedCount: 0 },
      );
    });

    const firstRun = await seedUsers();
    const secondRun = await seedUsers();

    expect(firstRun.every(({ created }) => created)).toBe(true);
    expect(secondRun.every(({ created }) => !created)).toBe(true);
    expect(updateOneMock).toHaveBeenCalledTimes(MOCK_USERS.length * 2);
    expect(updateOneMock.mock.calls.map(([filter]) => filter.email)).toEqual(
      [...MOCK_USERS, ...MOCK_USERS].map(({ email }) => email),
    );
  });
});
