import User from '../models/user.model.js';
import { hashPassword } from '../utils/password.js';

export const MOCK_PASSWORD = 'MockPassword123!';

export const MOCK_USERS = [
  { name: 'Marcos Ruiz', email: 'marcos.student@aulafix.local', role: 'STUDENT' },
  { name: 'Carmen López', email: 'carmen.teacher@aulafix.local', role: 'TEACHER' },
  { name: 'Manuel Pérez', email: 'manuel.maintenance@aulafix.local', role: 'MAINTENANCE' },
  { name: 'Dirección TIC', email: 'admin@aulafix.local', role: 'ADMIN' },
];

export const seedUsers = async () => {
  const results = [];

  for (const { name, email, role } of MOCK_USERS) {
    const passwordHash = await hashPassword(MOCK_PASSWORD);
    const result = await User.updateOne(
      { email },
      { $setOnInsert: { name, email, role, passwordHash, active: true } },
      { upsert: true },
    );

    results.push({ email, role, created: result.upsertedCount === 1 });
  }

  return results;
};
