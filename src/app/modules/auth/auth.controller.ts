import { envMode } from '../../config';
import httpStatus from '../../const/httpStatus';
import catchAsync from '../../utils/catchAsync';
import { successResponse } from '../../utils/response';
import { loginHandler, logoutHandler, registerUserHandler, signupHandler, verifyOtpHandler } from './auth.service';


const signup = catchAsync(async (req, res) => {
  const result = await signupHandler(req.body);

  successResponse(res, {
    success: true,
    message:
      'We sent a verification email to your email address. Please verify your email to complete the signup process.',
    statusCode: httpStatus.OK,
    data: result,
  });
});

const registerUser = catchAsync(async (req, res) => {
  const result = await registerUserHandler(req.body);

  // Set Refresh Token in the cookie
  res.cookie('refreshToken', result.refreshToken, {
    secure: envMode === 'production',
    sameSite: envMode === 'production' ? 'strict' : 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
  });

  successResponse(res, {
    success: true,
    message: 'User registered successfully!',
    statusCode: httpStatus.CREATED,
    data: {
      userInfo: result.user,
      accessToken: result.accessToken,
    },
  });
});

const login = catchAsync(async (req, res) => {
  const result = await loginHandler(req.body);

  if (result.refreshToken) {
    // Set Refresh Token in the cookie
    res.cookie('refreshToken', result.refreshToken, {
      secure: envMode === 'production',
      sameSite: envMode === 'production' ? 'strict' : 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
    });
  }

  if (result.otp) {
    return successResponse(res, {
      success: true,
      message:
        'Please verify the OTP sent to your email to complete the login process. The OTP will expire in 5 minutes.',
      statusCode: httpStatus.OK,
      data: {
        otp: result.otp,
      },
    });
  } else {
    return successResponse(res, {
      success: true,
      message: 'Login successful!',
      statusCode: httpStatus.OK,
      data: {
        userInfo: result.user,
        accessToken: result.accessToken,
      },
    });
  }
});

const verifyOtp = catchAsync(async (req, res) => {
  const result = await verifyOtpHandler(req.body);

  // Set Refresh Token in the cookie
  res.cookie('refreshToken', result.refreshToken, {
    secure: envMode === 'production',
    sameSite: envMode === 'production' ? 'strict' : 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
  });

  successResponse(res, {
    success: true,
    message: 'OTP verified successfully!',
    statusCode: httpStatus.OK,
    data: {
      userInfo: result.user,
      accessToken: result.accessToken,
    },
  });
});

const logout = catchAsync(async (req, res) => {
  const cookies = req.cookies;
  await logoutHandler(cookies);
  res.clearCookie('refreshToken', {
    secure: envMode === 'production',
    sameSite: envMode === 'production' ? 'strict' : 'lax',
    maxAge: 0,
  });
  successResponse(res, {
    success: true,
    message: 'Logout successful!',
    statusCode: httpStatus.OK,
    data: {},
  });
});

export { signup, registerUser, login, verifyOtp, logout };
