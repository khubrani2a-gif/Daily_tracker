# Professional audit and hardening — release 203

## Scope and design

Review the existing Arabic RTL application across daily activities, worship and Quran, learning, health, family/finance, and reading. Preserve established workflows, financial calculations, verified Quran text, and existing data. Improve the shared interface rather than add another navigation system.

The visual update uses a consistent green palette, local outline SVG icons with Arabic names, clearer card hierarchy, readable dark-mode filled buttons, calmer borders, and a shared modal presentation. Main views were inspected at 320, 390, 820 and 1440 CSS pixels in both themes. Reduced-motion preferences are respected.

## Verified defects and fixes

- Reciter API/cache fields reached `innerHTML`. A malicious cached or remote name executed script in a regression reproduction. Normalize response shapes and identifiers, reject malformed entries, and render all names with `textContent` in keyboard-operable buttons.
- Importing an exported daily backup discarded its scope, allowing a daily restore to replace unrelated records. Preserve and validate scope; reject contradictory or effectively empty backups before any writes. A full restore still replaces absent records, but requires actual validated backup content.
- Account migration could discard an unscoped value when its account-scoped destination already differed. Preflight every collision before mutation and retain both sources. Startup recovery offers a local rescue JSON containing both versions; it never chooses a winner. This rescue format is an evidence export, not the ordinary import format.
- JSON `null` in navigation or layout preferences could prevent startup. Apply empty preference defaults safely.
- Shared task sheets lacked consistent focus containment, scroll locking, and restoration. Cover nested sheets and disclosures, including hidden controls inside closed details. Planner sheets share the same Tab handler.
- Sync failure lists obscured useful actions. Keep local-save failures visible, fold repeated module details, expose data protection, and route learning conflicts to explicit review. No automatic conflict resolution was introduced.
- Correct inaccessible empty hidden memorization control, notes field labeling, and measured text contrast issues. Shared accent foreground colors now work in both themes.

## Security boundaries

Firebase compat scripts have SHA-384 integrity hashes verified against the SDK bytes used in emulator tests. Add same-origin referrer policy and `object-src 'none'; base-uri 'self'`. This is a limited CSP hardening measure, **not** a comprehensive script CSP or a claim that inline scripting is isolated.

Compatible lockfile updates reduced npm audit vulnerable package records from 37 to 29 (critical 1 to 0; high 13 to 11; moderate 23 to 18). Remaining records include transitive Firebase/CLI/test SDK dependencies and propagated parent records. They are not 29 independently demonstrated runtime exploits. Direct package versions were retained; no forced major downgrade or speculative override was used. A zero production-only npm audit excludes CDN scripts and is not used as proof of browser security.

Firebase ownership rules were tested locally with the real SDK and emulator, including unauthenticated and other-account denials. This does not verify the rules currently deployed to the user's Firebase project. No production rules or personal records were changed by these checks.

## Validation

New regression suites: `app-safety-v203`, `reciter-security-v203`, `storage-conflict-v203`, `recovery-ui-v203`, `browser-hardening-v203`, and `task-sheet-focus-v203`. Existing full-restore and theme tests retain their behavior assertions with a valid nonempty fixture and the new palette. The fixed-expense browser fixture uses a stable loopback HTTP origin: repeated file-URL reloads intermittently lost its session seed marker and reinserted legacy data. Native Storage tracing reproduced that reseed; the production conflict guard correctly blocked it and was not weakened.

The audit also runs the complete existing Node/browser suite, real Firebase integration/rules tests, and WebKit durable storage checks. Release workflow results are the authoritative final gate. Emulator tests use loopback port 8095 to avoid the environment's reserved 8080.

An external temporary axe-core harness found no WCAG A/AA automated violations on the six main views in either theme after fixes. Across 48 route/theme/viewport combinations no horizontal document overflow was observed. This sampled automated audit is not a claim that every dialog, populated state, or assistive technology interaction is fully accessible. An independent source review found the disclosure focus issue above, which was fixed and regression-tested.

Personal two-device account synchronization, a year's real records, and original device storage constraints are separate from synthetic fixtures. Browser storage availability cannot be guaranteed indefinitely; external backups remain useful. Existing ambiguous copies stay preserved for deliberate reconciliation.
