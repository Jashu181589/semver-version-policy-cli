function formatReport(analysis) {
  const lines = ['=== Semantic Version Compatibility Report ===', ''];

  if (analysis.results.length === 0) {
    lines.push('No dependency entries found.');
  } else {
    for (const item of analysis.results) {
      if (!item.valid) {
        lines.push(`[INVALID] ${item.packageName}`);
        for (const reason of item.reasons) {
          lines.push(`  - ${reason}`);
        }
        continue;
      }

      const status = item.compatible ? 'COMPATIBLE' : 'INCOMPATIBLE';
      lines.push(
        `[${status}] ${item.packageName}: ${item.currentVersion} -> ${item.candidateVersion} (${item.updateType})`
      );
      lines.push(
        `  Range: ${item.requiredRange} (${item.satisfiesRange ? 'satisfied' : 'not satisfied'}) | Bounds: [${item.minimumSupportedVersion}, ${item.maximumSupportedVersion}] (${item.withinSupportBounds ? 'within' : 'out of bounds'})`
      );
      for (const reason of item.reasons) {
        lines.push(`  - ${reason}`);
      }
    }
  }

  const { summary } = analysis;
  lines.push('');
  lines.push('Summary');
  lines.push(`  Total:        ${summary.total}`);
  lines.push(`  Compatible:   ${summary.compatible}`);
  lines.push(`  Incompatible: ${summary.incompatible}`);
  lines.push(`  Invalid:      ${summary.invalid}`);
  lines.push(
    `  Updates:      patch=${summary.byUpdateType.patch}, minor=${summary.byUpdateType.minor}, major=${summary.byUpdateType.major}`
  );

  return lines.join('\n');
}

module.exports = {
  formatReport,
};
