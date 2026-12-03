# Case Closed AI — Security Policy

**Status:** Early beta prototype. Case Closed AI and Shield do not independently certify downloads, files, URLs or devices as safe. **Do not disable Microsoft Defender, SmartScreen, browser Safe Browsing, or other existing protection.**

## Intended trust boundaries

- The Windows app runs as a normal user, not as a kernel driver or Windows Security Center registered antivirus provider.
- OS health and Microsoft Defender history are read from Windows; a detection-history record is not proof that a malicious file is still present.
- Windows Defender Quick Scan is started only on explicit user approval. It reports completion and detections in Windows Security, not the Case Closed AI UI.
- The Review Vault is a limited, app-local holding directory for files a user explicitly selects. It is **not an antivirus-engine quarantine**. It does not prevent the same content being downloaded, executed elsewhere, or re-created.
- Restore requires explicit confirmation, verifies the stored file's SHA-256, and refuses to overwrite an existing destination.
- Chrome/Edge Shield relies on the browser's own download danger status, personal blacklist choices, and five disclosed tracker endpoint rules. It does not independently inspect file contents or have a malware reputation service.
- Automatic cancellation of browser-danger-status downloads is **off by default**. User consent is required to turn it on.
- Page-specific tracker observations inspect DOM URLs and indicate *referenced endpoints*, not proof that an HTTP request succeeded or tracking completed.
- Case notes are stored locally without encryption. Do not type passwords, medical information, confidential work records, or other secrets into investigations.

## Release blockers for an antivirus-class product

1. Independently validated detection engine: signatures, heuristics, false-positive benchmarks and malware corpus testing in a contained lab.
2. Privilege separation and hardened quarantine with access-control verification, reboot recovery, and incident rollback.
3. A trustworthy, code-signed, authenticated automatic update system with rollback and integrity protection.
4. Signed Windows system integration, Windows Security Center registration where appropriate, and product-specific interoperability testing with Microsoft Defender.
5. Third-party security review, privacy review, documented threat model, consent flows and browser-store policy review.
6. Production code signing or Microsoft Store distribution and publisher verification to address SmartScreen warnings; never suppress or bypass Windows protection to install the app.
7. Real Windows and Chrome/Edge beta tests, accessibility tests and Windows failure-mode testing.

Do not claim these milestones have passed until documented evidence and testing exist.

## Reporting vulnerabilities

For non-sensitive product bugs, open a GitHub issue in the repository. For security-sensitive details, use GitHub's **Report a vulnerability** private reporting flow if the repository has it enabled. Avoid posting exploit details, secrets, real malware samples, or personal data in public issues. The project has no guaranteed security-response SLA yet.

## Testing

Automated checks exercise the rule engine, browser download classification, vault path restrictions, file-evidence interpretation, UI transitions, and packaging. Tests using mocked OS APIs do not replace real Windows integration tests or independent security assessment.
