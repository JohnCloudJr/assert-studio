# Assert Studio

Independent community dashboard for AssertDeploy, AssertReason and AssertRun. Candidate 0.1.0. Maintained by John Cloud. MIT-licensed source code; supplied product marks identify the associated projects. No affiliation or endorsement beyond their maintainer is implied.

## Preview

Open `docs/index.html` in a modern browser or serve the `docs` directory on loopback. The static site has no backend, account, analytics, third-party assets, external JavaScript, command execution or network-dependent evidence inspection. A secure browser context (HTTPS or supported local context) is required for Web Crypto SHA-256. The viewer accepts a single UTF-8 JSON file <= 2 MiB. It displays bounded metadata/preview and an optional exact SHA-256 comparison; it is **not a native verifier**, schema validator or attestation tool. A trusted digest is independently supplied; a matching digest only establishes matching bytes. No raw evidence is exported; exported metadata and hashes may still be sensitive.

## Publish on GitHub Pages

Use a separate public repository `JohnCloudJr/assert-studio`. Import this candidate snapshot, then select Settings → Pages → Deploy from a branch → main → /docs → Save. Do not change the source or releases of any companion repository. The actual published URL must be verified after deployment. GitHub Pages is only for the community dashboard, not a commercial service. See https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site.

## Release references

- https://github.com/JohnCloudJr/assertdeploy/tree/v0.1.0
- https://github.com/JohnCloudJr/assertreason/tree/v0.1.0rc1
- https://github.com/JohnCloudJr/assertrun/tree/v0.1.0rc1

Release references are pinned informational records, not live health metrics. All three remain experimental independent tools. AssertGate is only a future proposal. No independent security audit of the dashboard is claimed.

## Test

`python3 tests/browser_test.py` uses Python Playwright and a locally installed Chromium (test-only dependencies, no runtime dependencies). Use the `CHROMIUM` environment variable if needed. The test renders local source in an isolated document fixture and makes no inference or external network requests. If the fixture lacks native Web Crypto, a test-only Python SHA-256 bridge exercises the UI. Actual hosted navigation, native secure-context hashing and CSP enforcement remain deployment checks.
