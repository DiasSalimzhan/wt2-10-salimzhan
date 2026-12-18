class DomainError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends DomainError {
  constructor(message, details = {}) {
    super('VALIDATION_ERROR', message, details);
  }
}

class InvalidQueryError extends DomainError {
  constructor(message, details = {}) {
    super('INVALID_QUERY', message, details);
  }
}

class NotFoundError extends DomainError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message);
  }
}

class ConflictError extends DomainError {
  constructor(message, details = {}) {
    super('CONFLICT', message, details);
  }
}

module.exports = {
  DomainError,
  ValidationError,
  InvalidQueryError,
  NotFoundError,
  ConflictError
};
