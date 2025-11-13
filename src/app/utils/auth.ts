import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import jwt from 'jsonwebtoken';
import AppError from '../errors/appError';
import catchAsync from '../utils/catchAsync';
import { jwtSecretKey } from '../config';
import { TUserRole } from '../modules/users/user.types';
import verifyJwtToken from './verifyJwt';
import { User } from '../modules/users/user.model';
import {
  authorVerificationStatuses,
  userRoles,
} from '../modules/users/user.constant';

const auth = (...roles: TUserRole[]) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    // Here you can implement your authentication logic

    // Get the token from the request headers
    const token = req.headers?.authorization;

    // Check if the token is present
    if (!token) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        'Your are unauthorized to access this resource!'
      );
    }

    // Check if the token is valid
    const isValidToken = verifyJwtToken(token, jwtSecretKey as string);

    if (!isValidToken) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        'Your are unauthorized to access this resource!'
      );
    }

    // Check if the user has the required role
    if (roles?.length && !roles.includes(isValidToken.role)) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        'You are not allowed to access this resource!'
      );
    }

    // Check if the user exists in the database
    const user = await User.isUserExistByCustomId(isValidToken.userId);

    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found with this ID');
    }

    if (user.role !== isValidToken.role) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        'You are not allowed to access this resource!'
      );
    }

    // Check If the user is deleted or blocked
    if (user.isDeleted) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        `This ${user.role} is already deleted! Please contact the customer support.`
      );
    } else if (user.status === 'blocked') {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        `This ${user.role} is blocked! Please contact the customer support.`
      );
    }

    // Check author verification status for authors
    if (
      user.role === userRoles.author &&
      user.authorVerificationStatus !== authorVerificationStatuses.active
    ) {
      if (
        user.authorVerificationStatus === authorVerificationStatuses.not_started
      ) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'You have not started the author verification process. Please complete the verification to continue.'
        );
      }
      if (
        user.authorVerificationStatus === authorVerificationStatuses.suspended
      ) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'Your author account verification was suspended. Please contact support for more information.'
        );
      }
      if (
        user.authorVerificationStatus === authorVerificationStatuses.pending
      ) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'Your author account is not verified yet. Please wait for the verification.'
        );
      }
    }

    // Attach the user to the request object
    req.user = isValidToken as jwt.JwtPayload;

    next();
  });
};

export default auth;
