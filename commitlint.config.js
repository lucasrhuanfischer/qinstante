module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // escopos sugeridos: api, web, ci, deps, repo, contracts
    'scope-enum': [1, 'always', ['api', 'web', 'ci', 'deps', 'repo', 'contracts', 'claude']],
  },
};
