import mongoose from 'mongoose';

export const getHealth = async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return res.status(503).json({ status: 'error', db: 'down' });
    }

    await mongoose.connection.db.admin().ping();
    return res.status(200).json({ status: 'ok', db: 'up' });
  } catch {
    return res.status(503).json({ status: 'error', db: 'down' });
  }
};
