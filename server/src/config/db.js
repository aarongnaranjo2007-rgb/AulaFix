import mongoose from 'mongoose';

export const connectDB = async (uri) => {
  if (!uri) {
    throw new Error('MONGODB_URI no está definida. Configura server/.env a partir de server/.env.example.');
  }

  try {
    await mongoose.connect(uri);
    console.log('MongoDB conectado correctamente.');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`No se pudo conectar a MongoDB: ${message}`);
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
};
