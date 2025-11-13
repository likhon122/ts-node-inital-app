import jwt from 'jsonwebtoken';

import {
  accessTokenExpiresIn,
  envMode,
  frontendUrl,
  jwtSecretKey,
  refreshTokenExpiresIn,
} from '../../config';
import createJwtToken from '../../utils/createJwtToken';
import isPasswordMatched from '../../utils/isPasswordMatched';
import { TUser } from '../users/user.types';
import { User } from '../users/user.model';
import AppError from '../../errors/appError';
import httpStatus from '../../const/httpStatus';
import sendEmail from '../../utils/sendEmail';
import { userRoles } from '../users/user.constant';

const signupHandler = async (payload: TUser) => {
  // Find if user already exists
  const userExists = await User.findOne({ email: payload.email });

  if (userExists) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'User already exists with this email'
    );
  }

  // Create a new jwt token to verify email
  const userJwtToken = jwt.sign(payload, jwtSecretKey as string, {
    expiresIn: '5m',
  });

  // Mail body
  const mailBody = {
    to: payload.email,
    subject: 'Verify your email',
    message: 'Please verify your email by clicking the link below.',
    html: `<p>Click <a href="${frontendUrl}/verify-email?token=${userJwtToken}">here</a> to verify your email. This link will expire in 5 minutes.</p>`,
  };

  // Send verification email
  sendEmail(mailBody);
  return envMode === 'development'
    ? {
        token: envMode === 'development' ? userJwtToken : '',
      }
    : {};
};

const registerUserHandler = async (payload: { token: string }) => {
  const { token } = payload;

  const decodedData = jwt.verify(token, jwtSecretKey);

  if (!decodedData) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid or expired token!');
  }

  const decodedToken = decodedData as {
    name: string;
    email: string;
    password: string;
  };

  const { name, email, password } = decodedToken;

  // Find if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'User already exists. Please login.'
    );
  }

  // Send a welcome email
  const mailBody = {
    to: email,
    subject: 'Welcome to Our Platform!',
    message: 'We are excited to have you on board.',
    html: `<p>Hi ${name},</p><p>Welcome to our platform! We're thrilled to have you with us.</p>`,
  };
  sendEmail(mailBody);
  // Generate a default profile image using gravatar
  const userData = {
    name,
    email,
    password,
    role: userRoles.subscriber,
  };

  // Create a new user
  const user = await User.create(userData);

  // Create Refresh token and Access Token
  const refreshToken = createJwtToken(
    { userId: user._id.toString(), role: user.role },
    jwtSecretKey as string,
    refreshTokenExpiresIn
  );

  const accessToken = createJwtToken(
    { userId: user._id.toString(), role: user.role },
    jwtSecretKey as string,
    accessTokenExpiresIn
  );

  user.password = '';

  return {
    user,
    accessToken,
    refreshToken,
  };
};

const loginHandler = async (payload: { email: string; password: string }) => {
  const { email, password } = payload;

  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid email or password!');
  }

  if (user.isDeleted) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'User account has been deleted. Please contact support to restore your account.'
    );
  }

  const isPasswordValid = await isPasswordMatched(password, user.password);
  if (!isPasswordValid) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid email or password!');
  }

  // Send a verification email if the user is an author
  if (user.role === userRoles.admin) {
    // Generate 4 digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    // Generate otpExpiry time 5 minutes from now
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    const mailBody = {
      to: user.email,
      subject: 'Author Account Login Notification',
      message: 'Please verify your email by clicking the link below.',
      html: `<p>Your OTP for login is: <strong>${otp}</strong>. This OTP will expire in 5 minutes.</p>`,
    };
    // Send verification email
    sendEmail(mailBody);

    const updateOtp = await User.findByIdAndUpdate(
      user._id,
      { loginOtp: parseInt(otp), loginOtpExpires: otpExpiry },
      { new: true }
    ).select('_id');

    if (!updateOtp) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Failed to generate OTP. Please try again.'
      );
    }

    return envMode === 'development'
      ? {
          otp: otp,
        }
      : {};
  } else {
    // Create Refresh token and Access Token
    const refreshToken = createJwtToken(
      { userId: user._id.toString(), role: user.role },
      jwtSecretKey as string,
      refreshTokenExpiresIn
    );
    const accessToken = createJwtToken(
      { userId: user._id.toString(), role: user.role },
      jwtSecretKey as string,
      accessTokenExpiresIn
    );

    user.password = '';

    return {
      user,
      accessToken,
      refreshToken,
    };
  }
};

const verifyOtpHandler = async (payload: { email: string; otp: number }) => {
  const { email, otp } = payload;

  const user = await User.findOne({ email }).select(
    '+loginOtp +loginOtpExpires +password'
  );
  if (!user) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid email or password!');
  }

  if (user.isDeleted) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'User account has been deleted. Please contact support to restore your account.'
    );
  }

  if (user.loginOtp !== otp) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid OTP provided!');
  }

  if (!user.loginOtpExpires) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'OTP has expired! Please try again.'
    );
  }

  if (user.loginOtpExpires < new Date()) {
    throw new AppError(httpStatus.BAD_REQUEST, 'OTP has expired!');
  }

  // Create Refresh token and Access Token
  const refreshToken = createJwtToken(
    { userId: user._id.toString(), role: user.role },
    jwtSecretKey as string,
    refreshTokenExpiresIn
  );
  const accessToken = createJwtToken(
    { userId: user._id.toString(), role: user.role },
    jwtSecretKey as string,
    accessTokenExpiresIn
  );

  const updateUser = await User.findByIdAndUpdate(
    user._id,
    { loginOtp: null, loginOtpExpires: null },
    { new: true }
  ).select('_id');

  if (!updateUser) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Failed to update user. Please try again.'
    );
  }

  user.password = '';

  return {
    user,
    accessToken,
    refreshToken,
  };
};

const logoutHandler = async (payload: { refreshToken: string }) => {
  if (!payload || !payload.refreshToken) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'You are not logged in! Please login to access this resource.'
    );
  }

  return {};
};

export {
  signupHandler,
  registerUserHandler,
  loginHandler,
  verifyOtpHandler,
  logoutHandler,
};
