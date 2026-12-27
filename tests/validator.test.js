const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  PolicyInputError,
  validateVersion,
  validateRange,
  validateDependencyEntry,
  readDependenciesFile,
} = require('../src/validator');

describe('validator', () => {
  let tempDir;

  before(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'semver-policy-test-'));
  });

  after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('validates valid semver version strings', () => {
    const result = validateVersion('1.2.3');
    assert.equal(result.valid, true);
    assert.equal(result.value, '1.2.3');
  });

  it('rejects invalid semver version strings', () => {
    const result = validateVersion('not-a-version');
    assert.equal(result.valid, false);
    assert.equal(result.value, null);
    assert.match(result.error, /not a valid semver version/i);
  });

  it('validates valid semver version ranges', () => {
    const result = validateRange('^4.18.0');
    assert.equal(result.valid, true);
    assert.equal(result.value, '^4.18.0');
  });

  it('rejects invalid semver version ranges', () => {
    const result = validateRange('>>invalid<<');
    assert.equal(result.valid, false);
    assert.match(result.error, /not a valid semver range/i);
  });

  it('rejects entries where minimumSupportedVersion exceeds maximumSupportedVersion', () => {
    const result = validateDependencyEntry({
      packageName: 'demo',
      currentVersion: '1.0.0',
      candidateVersion: '1.1.0',
      requiredRange: '^1.0.0',
      minimumSupportedVersion: '2.0.0',
      maximumSupportedVersion: '1.5.0',
    });

    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => /minimumSupportedVersion/i.test(e)));
  });

  it('throws PolicyInputError for missing input file', () => {
    assert.throws(
      () => readDependenciesFile(path.join(tempDir, 'missing.json')),
      (err) => {
        assert.ok(err instanceof PolicyInputError);
        assert.equal(err.code, 'FILE_NOT_FOUND');
        return true;
      }
    );
  });

  it('throws PolicyInputError for malformed JSON input', () => {
    const badFile = path.join(tempDir, 'bad.json');
    fs.writeFileSync(badFile, '{ invalid json', 'utf8');

    assert.throws(
      () => readDependenciesFile(badFile),
      (err) => {
        assert.ok(err instanceof PolicyInputError);
        assert.equal(err.code, 'INVALID_JSON');
        return true;
      }
    );
  });
});
