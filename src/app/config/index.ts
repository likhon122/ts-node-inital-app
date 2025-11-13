import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 3000;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
const envMode = process.env.NODE_ENV || 'development';
const mongoUrl =
  process.env.MONGO_URL || 'mongodb://localhost:27017/mydatabase';
const accessTokenExpiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const refreshTokenExpiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
const jwtSecretKey = process.env.JWT_SECRET_KEY || 'your_jwt_secret_key';
const bcryptSaltRounds = process.env.BYCRYPT_SALT_ROUNDS
  ? parseInt(process.env.BYCRYPT_SALT_ROUNDS)
  : 10;
const mailEmail = process.env.MAIL_EMAIL || '';
const mailPassword = process.env.MAIL_PASSWORD || '';

export {
  port,
  frontendUrl,
  envMode,
  mongoUrl,
  accessTokenExpiresIn,
  refreshTokenExpiresIn,
  jwtSecretKey,
  bcryptSaltRounds,
  mailEmail,
  mailPassword,
};
