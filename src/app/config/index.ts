import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 3000;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
const envMode = process.env.NODE_ENV || 'development';
const mongoUrl =
  process.env.MONGO_URL || 'mongodb://localhost:27017/mydatabase';

export { port, frontendUrl, envMode, mongoUrl };
