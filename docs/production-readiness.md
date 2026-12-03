# Case Closed AI — Production Readiness

The purpose of v0.6 is an evidence-grounded *additional protection layer* for consumer troubleshooting; not a Windows Defender replacement.

| Capability | v0.6 status | Required before production-grade claims |
|---|---|---|
| Native health checks | Implemented, needs varied Windows beta testing | Reliable field diagnostics, error telemetry with consent |
| Microsoft Defender integration | Reads status/history, user-approved scan request | Detection remediation status verification across Defender versions |
| File explanation | SHA-256, publisher-signature status, exact Defender history path match | Strong provenance and reputation validation |
| Review vault | Explicit move/restore, limited folders and size | Hardened ACLs, integrity and crash testing, secure rollback |
| Browser tracker blocking | Five transparent static rules | Audited subscriptions, trusted signed rule updates, measured false positives |
| Download warnings | Uses browser danger status + file type | Independent malware intelligence and file content scanning if claimed |
| Dangerous download cancellation | Opt-in, attempts Chrome/Edge cancel | Verify timing under browser flags, download methods and Safe Browsing races |
| Tracking clues on pages | User-initiated DOM-reference inspection | Clarify network attempt vs completed request, privacy audit |
| Case reasoning | Offline curated rules and next-step verification | Deeper OS evidence, domain expert review, independent diagnosis evaluations |
| Website | Source and static package built | One-time Pages activation, real domain and public release link |
| Windows installer | Unsigned NSIS review package | Trusted code signing, provenance, installation/upgrade/uninstall QA |
| Browser extension | Developer-mode ZIP | Chrome/Edge web-store approvals and privacy permission review |
| Independent antivirus replacement | Not implemented | Signed real-time security engine, lab benchmarking, hardened privileges and third-party review |

## Non-negotiable safety goals
- No automatic deletion on heuristics or filename similarity.
- No claims of clean/virus-free status from a single scan or signed publisher alone.
- Keep Windows Defender and browser Safe Browsing enabled.
- Never insert private signing keys into GitHub repositories, app source, or browser extension bundles.
- No cloud upload of files, browsing history or case details without specific permission and a documented privacy policy.

## Before a public launch
- Conduct Windows 10/11 test matrix, on-boot and tray recovery tests, low-resource and offline test cases.
- Test Chrome/Edge across download danger transitions, redirects and extension service-worker suspends.
- Review automatic-cancel user consent and reversible action design.
- Add release signing, verified binaries/checksums, release provenance and independently reviewed security updates.
- Publish a privacy policy, security contact and extension permission disclosures.
- Confirm GitHub Pages is enabled and the site's actual URL works.
