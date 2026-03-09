/**
 * 🎙️ Vouyce — Config Validation
 */

export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateConfig(config: Record<string, unknown>): ConfigValidationResult {
  const errors: string[] = [];

  if (config.port !== undefined) {
    const port = Number(config.port);
    if (isNaN(port) || port < 1 || port > 65535) {
      errors.push('port must be between 1 and 65535');
    }
  }

  if (config.data_dir !== undefined && typeof config.data_dir !== 'string') {
    errors.push('data_dir must be a string');
  }

  if (config.default_profile !== undefined && typeof config.default_profile !== 'string') {
    errors.push('default_profile must be a string');
  }

  return { valid: errors.length === 0, errors };
}
