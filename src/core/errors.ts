/**
 * 🎙️ Vouyce — Error Classes
 */

export class VouyceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VouyceError';
  }
}

export class ValidationError extends VouyceError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends VouyceError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`);
    this.name = 'NotFoundError';
  }
}

export class ConfigError extends VouyceError {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export class DuplicateError extends VouyceError {
  constructor(resource: string, name: string) {
    super(`${resource} already exists: ${name}`);
    this.name = 'DuplicateError';
  }
}
