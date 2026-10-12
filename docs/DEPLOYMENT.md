# Deployment and rollback

The source repository is private: https://github.com/jche253/lens-planning-studio . The static application uses Sites with project ID recorded in `.openai/hosting.json`. The intended audience is public, as requested by the owner. Never change the GitHub repository to public to obtain hosting.

## Build and publish

1. Run unit and browser checks. Inspect the numerical audit status; unavailable calculations must remain unavailable.
2. `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build`.
3. Inspect output for patient information or secrets. Build only `dist`; never package `tmp`, `output`, vaults, original references or local credentials.
4. Use the Sites source workflow helper with an in-memory short-lived credential, pushing the exact source state and packaging the resulting `dist` archive.
5. Save the exact commit/archive as a Sites version, deploy that version, and record terminal status and version ID in release notes.
6. Verify the public audience, security headers and app availability. Source `_headers` alone does not prove platform enforcement.

No runtime environment secrets are required. `.env.example` describes the optional local-only audit input. pnpm 11 uses `allowBuilds` to authorize only esbuild's install script; core-js and Tesseract postinstall scripts are explicitly disabled. The initial Sites host did not apply `_headers`; meta CSP/no-referrer are active fallbacks. Response-only framing, no-sniff and Permissions-Policy controls remain a clinical-release hosting dependency.

## Recovery

Sites retains saved versions. For a later release, retain the previous successful saved version ID and commit; rollback by deploying that prior saved version through Sites. For the first release there is no previous application version; revert to private/unpublished access if necessary. Do not remove the source commit/tag or prior saved version when deploying a replacement.

GitHub Actions runs shared-model tests and production builds on pushes and pull requests. Automated deployment is intentionally separate from the checks so engine enablement cannot happen merely by supplying credentials. A change that introduces an engine requires license, constant, input, numerical and security review before release.
