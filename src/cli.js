#!/usr/bin/env node
const { readDependenciesFile } = require('./validator');
const { analyzeDependencies } = require('./analyzer');
const { formatReport } = require('./reporter');

function runCli(argv = process.argv.slice(2)) {
  const filePath = argv[0];
  if (!filePath || filePath === '--help' || filePath === '-h') {
    console.log('Usage: node src/cli.js <path-to-dependencies.json>');
    if (!filePath) {
      console.error('Error: Missing dependencies JSON file path.');
      return 1;
    }
    return 0;
  }

  try {
    const entries = readDependenciesFile(filePath);
    const analysis = analyzeDependencies(entries);
    console.log(formatReport(analysis));
    return 0;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return 1;
  }
}

if (require.main === module) {
  process.exitCode = runCli();
}

module.exports = {
  runCli,
};
