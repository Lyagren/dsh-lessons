# Security Policy

## Supported Versions

Security fixes are provided for the latest release of Lessons.

| Version | Supported |
| --- | --- |
| 0.2.x | Yes |

## Reporting a Vulnerability

Do not report security vulnerabilities in a public GitHub issue, discussion, or pull request.

Use the repository's **Security** tab to submit a private vulnerability report. Include:

- The affected Lessons version and DSH version.
- The affected component, such as the Host plugin, browser page, RPC route, or local store.
- Steps to reproduce the issue and the potential impact.
- Any suggested mitigation or fix.

If private reporting is unavailable, contact Lyagren through GitHub without including exploit details or sensitive data, and request a private reporting channel.

This is an independent open-source project. Response and remediation times are not guaranteed, but valid reports will be reviewed and credited when requested.

## Data Handling

Lessons is local-first, but it records data that may be sensitive:

- Captured failures can include tool names, error codes, signatures, call and session identifiers, workspace paths, and excerpts from tool output.
- Incident normalization applies targeted redaction to common credential patterns. It is not a comprehensive data-loss-prevention system.
- Lesson content you or an agent enter, including root-cause explanations, fixes, and evidence, is not comprehensively secret-redacted.
- The default store is plain-text data under `%DSH_HOME%/lessons`, or `~/.dsh/lessons` when `DSH_HOME` is unset. Its confidentiality depends on the permissions of the operating-system account and filesystem holding it.
- The plugin does not send collected data to an external service. The Web UI calls the plugin's local `/api/lessons/rpc` route provided by DSH.

Do not record credentials, access tokens, private keys, or other secrets in lessons or incident data. Restrict access to the data directory and review its contents before sharing logs, backups, or exports.

## Deployment Notes

- Run only one DSH Host process against each Lessons data directory. The store has no interprocess lockfile.
- Avoid editing lesson files while DSH is running.
- Restrict access to the browser and DSH connection. The review, edit, retire, and cleanup RPC actions assume a trusted local DSH user.
- Guidance given to the model about not reading store files directly is not a security boundary. DSH does not provide Lessons with a read-path denylist or path guard.
- Cleanup is manual. Use preview mode to inspect the planned changes before applying archive or expiry actions.
