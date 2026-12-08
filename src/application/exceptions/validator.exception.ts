export class ValidatorException extends Error {
  constructor(
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ValidatorException';
  }
}

export class NotFoundException extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundException';
  }
}

export class ForbiddenException extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenException';
  }
}
