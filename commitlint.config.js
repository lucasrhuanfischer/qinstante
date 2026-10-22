module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // escopos sugeridos: api, web, ci, deps, repo, contracts, claude (ferramental de IA), specs (backlog), features (artefatos do fluxo)
    'scope-enum': [1, 'always', ['api', 'web', 'ci', 'deps', 'repo', 'contracts', 'claude', 'specs', 'features']],
  },
};
