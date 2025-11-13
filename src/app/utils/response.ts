import { Response } from 'express';

type TSuccessResponse = {
  success: true;
  message: string;
  statusCode: number;
  data: object | [] | string | number | boolean;
};

const successResponse = (
  res: Response,
  { success, message, statusCode, data }: TSuccessResponse
) => {
  res.status(statusCode).send({
    success,
    message,
    data,
  });
};

export { successResponse };
