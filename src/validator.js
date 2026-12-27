const fs = require('node:fs');
const path = require('node:path');
const semver = require('semver');

class PolicyInputError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'PolicyInputError';
    this.code = code;
  }
}

function validateVersion(value, fieldName = 'version') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, value: null, error: `${fieldName} must be a non-empty string` };
  }
  const parsed = semver.valid(value.trim());
  if (!parsed) {
    return { valid: false, value: null, error: `${fieldName} "${value}" is not a valid semver version` };
  }
  return { valid: true, value: parsed, error: null };
}

function validateRange(value, fieldName = 'range') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, value: null, error: `${fieldName} must be a non-empty string` };
  }
  const parsed = semver.validRange(value.trim());
  if (!parsed) {
    return { valid: false, value: null, error: `${fieldName} "${value}" is not a valid semver range` };
  }
  return { valid: true, value: value.trim(), normalizedRange: parsed, error: null };
}

function validateDependencyEntry(entry) {
  const errors = [];

  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { valid: false, errors: ['Dependency entry must be an object'], normalized: null };
  }

  if (typeof entry.packageName !== 'string' || entry.packageName.trim().length === 0) {
    errors.push('packageName must be a non-empty string');
  }

  const current = validateVersion(entry.currentVersion, 'currentVersion');
  if (!current.valid) errors.push(current.error);

  const candidate = validateVersion(entry.candidateVersion, 'candidateVersion');
  if (!candidate.valid) errors.push(candidate.error);

  const requiredRange = validateRange(entry.requiredRange, 'requiredRange');
  if (!requiredRange.valid) errors.push(requiredRange.error);

  const minSupported = validateVersion(entry.minimumSupportedVersion, 'minimumSupportedVersion');
  if (!minSupported.valid) errors.push(minSupported.error);

  const maxSupported = validateVersion(entry.maximumSupportedVersion, 'maximumSupportedVersion');
  if (!maxSupported.valid) errors.push(maxSupported.error);

  if (minSupported.valid && maxSupported.valid) {
    if (semver.compare(minSupported.value, maxSupported.value) > 0) {
      errors.push('minimumSupportedVersion cannot be greater than maximumSupportedVersion');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, normalized: null };
  }

  return {
    valid: true,
    errors: [],
    normalized: {
      packageName: entry.packageName.trim(),
      currentVersion: current.value,
      candidateVersion: candidate.value,
      requiredRange: requiredRange.value,
      minimumSupportedVersion: minSupported.value,
      maximumSupportedVersion: maxSupported.value,
    },
  };
}

function readDependenciesFile(filePath) {
  if (!filePath || typeof filePath !== 'string' || filePath.trim().length === 0) {
    throw new PolicyInputError('A path to a JSON dependencies file is required.', 'MISSING_PATH');
  }

  const resolvedPath = path.resolve(filePath);
  let content;
  try {
    content = fs.readFileSync(resolvedPath, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      throw new PolicyInputError(`Dependencies file not found: ${resolvedPath}`, 'FILE_NOT_FOUND');
    }
    throw new PolicyInputError(`Unable to read dependencies file: ${error.message}`, 'FILE_READ_ERROR');
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    throw new PolicyInputError(`Invalid JSON in dependencies file: ${error.message}`, 'INVALID_JSON');
  }

  if (!Array.isArray(parsed)) {
    throw new PolicyInputError('Dependencies JSON root must be an array of package entries.', 'INVALID_INPUT');
  }

  return parsed;
}

module.exports = {
  PolicyInputError,
  validateVersion,
  validateRange,
  validateDependencyEntry,
  readDependenciesFile,
};
