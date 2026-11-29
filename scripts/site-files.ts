/**
 * The documents published on the website next to the app, so that
 * https://agentairbag.rakibhq.xyz/llms.txt and friends return the real file.
 * Each entry is a repository path that is served at the same path on the site.
 */
export const SITE_ORIGIN = 'https://agentairbag.rakibhq.xyz/';

export const PUBLISHED_FILES: string[] = [
  'llms.txt',
  'llms-full.txt',
  'README.md',
  'docs/README.md',
  'docs/ARCHITECTURE.md',
  'docs/SCENARIOS.md',
  'docs/CLAIMS.md',
  'docs/FACTS.md',
  'docs/VERIFIED_FACTS.md',
  'docs/DEPLOY.md',
  'docs/SECURITY_NOTES.md',
  'docs/DESIGN.md',
  'docs/DEMO_SCRIPT.md',
  'docs/HACKATHON.md',
  'docs/MASTER_PROMPT.md',
  'fixtures/report.naive.json',
  'fixtures/report.hardened.json',
  'examples/http-agent.mjs',
];

/** Files the site build generates instead of copying one to one. */
export const GENERATED_SITE_FILES: string[] = ['data/scenarios.yaml'];

/** Remove generated copies left behind by builds of older revisions. */
export const RETIRED_SITE_FILES = ['AGENTS.md', 'BUILD_LOG.md', 'DECISIONS.md', 'docs/SECURITY.md'];
