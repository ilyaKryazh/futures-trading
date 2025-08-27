import { HttpException, HttpStatus } from '@nestjs/common';

export class AuthException extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.UNAUTHORIZED) {
    super(
      {
        statusCode: status,
        message,
        error: 'Authentication Error',
      },
      status,
    );
  }
}

export class TokenExpiredException extends AuthException {
  constructor() {
    super('Access token has expired', HttpStatus.UNAUTHORIZED);
  }
}

export class InvalidTokenException extends AuthException {
  constructor() {
    super('Invalid access token', HttpStatus.UNAUTHORIZED);
  }
}

export class MissingTokenException extends AuthException {
  constructor() {
    super('Access token is required', HttpStatus.UNAUTHORIZED);
  }
}
