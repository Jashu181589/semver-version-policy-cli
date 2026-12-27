const semver = require('semver');
const { validateDependencyEntry } = require('./validator');

function classifyUpdate(currentVersion, candidateVersion) {
  const cmp = semver.compare(candidateVersion, currentVersion);
  if (cmp === 0) {
    return 'none';
  }
  if (cmp < 0) {
    return 'downgrade';
  }
  return semver.diff(currentVersion, candidateVersion) || 'unknown';
}

function analyzeDependency(entry) {
  const validation = validateDependencyEntry(entry);
  if (!validation.valid) {
    return {
      packageName: entry && entry.packageName ? String(entry.packageName) : '(unknown)',
      valid: false,
      compatible: false,
      updateType: 'invalid',
      satisfiesRange: false,
      withinSupportBounds: false,
      reasons: validation.errors,
    };
  }

  const dep = validation.normalized;
  const updateType = classifyUpdate(dep.currentVersion, dep.candidateVersion);
  const satisfiesRange = semver.satisfies(dep.candidateVersion, dep.requiredRange);
  const aboveMin = semver.compare(dep.candidateVersion, dep.minimumSupportedVersion) >= 0;
  const belowMax = semver.compare(dep.candidateVersion, dep.maximumSupportedVersion) <= 0;
  const withinSupportBounds = aboveMin && belowMax;

  const reasons = [];
  if (!satisfiesRange) {
    reasons.push(
      `Candidate ${dep.candidateVersion} does not satisfy requiredRange "${dep.requiredRange}"`
    );
  }
  if (!aboveMin) {
    reasons.push(
      `Candidate ${dep.candidateVersion} is below minimumSupportedVersion ${dep.minimumSupportedVersion}`
    );
  }
  if (!belowMax) {
    reasons.push(
      `Candidate ${dep.candidateVersion} exceeds maximumSupportedVersion ${dep.maximumSupportedVersion}`
    );
  }

  const compatible = satisfiesRange && withinSupportBounds;

  return {
    packageName: dep.packageName,
    currentVersion: dep.currentVersion,
    candidateVersion: dep.candidateVersion,
    requiredRange: dep.requiredRange,
    minimumSupportedVersion: dep.minimumSupportedVersion,
    maximumSupportedVersion: dep.maximumSupportedVersion,
    valid: true,
    compatible,
    updateType,
    satisfiesRange,
    withinSupportBounds,
    reasons,
  };
}

function analyzeDependencies(entries) {
  const results = entries.map((entry) => analyzeDependency(entry));
  const summary = {
    total: results.length,
    compatible: 0,
    incompatible: 0,
    invalid: 0,
    byUpdateType: {
      patch: 0,
      minor: 0,
      major: 0,
      none: 0,
      downgrade: 0,
    },
  };

  for (const item of results) {
    if (!item.valid) {
      summary.invalid += 1;
      summary.incompatible += 1;
      continue;
    }

    if (item.compatible) {
      summary.compatible += 1;
    } else {
      summary.incompatible += 1;
    }

    if (Object.prototype.hasOwnProperty.call(summary.byUpdateType, item.updateType)) {
      summary.byUpdateType[item.updateType] += 1;
    }
  }

  return { results, summary };
}

module.exports = {
  classifyUpdate,
  analyzeDependency,
  analyzeDependencies,
};
