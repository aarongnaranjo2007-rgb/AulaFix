import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedUsers } from './seedUsers.js';

const run = async () => {
  await connectDB(process.env.MONGODB_URI);

  try {
    const results = await seedUsers();
    const created = results.filter((result) => result.created).length;

    console.log(
      `Seed completado: ${created} usuarios creados, ${results.length - created} ya existían.`,
    );
  } finally {
    await disconnectDB();
  }
};

run().catch((error) => {
  console.error(`Error al ejecutar el seed: ${error.message}`);
  process.exitCode = 1;
});
