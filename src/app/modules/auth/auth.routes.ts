import { Router } from 'express';
import validateRequest from '../../middlewares/validateRequest';
import { loginSchemaValidation, registerUserValidationSchema, signupSchemaValidation, verifyLoginOtpSchema } from './auth.validation';
import { login, logout, registerUser, signup, verifyOtp } from './auth.controller';

const authRoutes = Router();

authRoutes.post('/signup', validateRequest(signupSchemaValidation), signup);
authRoutes.post(
  '/register-user',
  validateRequest(registerUserValidationSchema),
  registerUser
);

authRoutes.post('/login', validateRequest(loginSchemaValidation), login);
authRoutes.post(
  '/verify-otp',
  validateRequest(verifyLoginOtpSchema),
  verifyOtp
);

authRoutes.post('/logout', logout);

export default authRoutes;
