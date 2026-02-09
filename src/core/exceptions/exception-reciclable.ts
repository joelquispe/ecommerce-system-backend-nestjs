import { HttpException, HttpStatus } from '@nestjs/common';

export class ExceptionReciclable extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_REQUEST) {
    super(
      {
        data: null,
        success: false,
        message,
      },
      status,
    );
  }
}
