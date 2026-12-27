const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { analyzeDependency, analyzeDependencies } = require('../src/analyzer');
const { readDependenciesFile } = require('../src/validator');
const { formatReport } = require('../src/reporter');

describe('analyzer and reporter', () => {
  it('detects compatible patch updates', () => {
    const result = analyzeDependency({
      packageName: 'express',
      currentVersion: '4.18.1',
      candidateVersion: '4.18.2',
      requiredRange: '^4.18.0',
      minimumSupportedVersion: '4.17.0',
      maximumSupportedVersion: '4.21.2',
    });

    assert.equal(result.valid, true);
    assert.equal(result.compatible, true);
    assert.equal(result.updateType, 'patch');
    assert.equal(result.satisfiesRange, true);
  });

  it('detects compatible minor updates', () => {
    const result = analyzeDependency({
      packageName: 'axios',
      currentVersion: '1.4.0',
      candidateVersion: '1.6.0',
      requiredRange: '^1.0.0',
      minimumSupportedVersion: '1.2.0',
      maximumSupportedVersion: '1.9.9',
    });

    assert.equal(result.valid, true);
    assert.equal(result.compatible, true);
    assert.equal(result.updateType, 'minor');
  });

  it('detects major updates and marks out-of-range candidates incompatible', () => {
    const result = analyzeDependency({
      packageName: 'chalk',
      currentVersion: '4.1.2',
      candidateVersion: '5.0.0',
      requiredRange: '^4.0.0',
      minimumSupportedVersion: '4.0.0',
      maximumSupportedVersion: '4.9.9',
    });

    assert.equal(result.valid, true);
    assert.equal(result.compatible, false);
    assert.equal(result.updateType, 'major');
    assert.equal(result.satisfiesRange, false);
    assert.equal(result.withinSupportBounds, false);
    assert.equal(result.reasons.length, 2);
  });

  it('detects candidates below minimumSupportedVersion even when range is satisfied', () => {
    const result = analyzeDependency({
      packageName: 'semver',
      currentVersion: '7.3.7',
      candidateVersion: '7.1.0',
      requiredRange: '^7.0.0',
      minimumSupportedVersion: '7.2.0',
      maximumSupportedVersion: '7.5.0',
    });

    assert.equal(result.valid, true);
    assert.equal(result.satisfiesRange, true);
    assert.equal(result.withinSupportBounds, false);
    assert.equal(result.compatible, false);
    assert.equal(result.updateType, 'downgrade');
  });

  it('analyzes fixtures/dependencies.json and formats report', () => {
    const entries = readDependenciesFile('fixtures/dependencies.json');
    const analysis = analyzeDependencies(entries);

    assert.equal(analysis.summary.total, 3);
    assert.equal(analysis.summary.compatible, 2);
    assert.equal(analysis.summary.incompatible, 1);
    assert.equal(analysis.summary.byUpdateType.patch, 1);
    assert.equal(analysis.summary.byUpdateType.minor, 1);
    assert.equal(analysis.summary.byUpdateType.major, 1);

    const reportText = formatReport(analysis);
    assert.match(reportText, /Semantic Version Compatibility Report/);
    assert.match(reportText, /\[COMPATIBLE\] express: 4\.18\.1 -> 4\.18\.2 \(patch\)/);
    assert.match(reportText, /\[INCOMPATIBLE\] chalk: 4\.1\.2 -> 5\.0\.0 \(major\)/);
  });
});
