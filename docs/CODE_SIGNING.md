# Code Signing

## Code signing policy

This policy applies once the project's application to the SignPath Foundation
is accepted. Until then, Windows and macOS installers are not signed.

Free code signing provided by [SignPath.io](https://about.signpath.io),
certificate by [SignPath Foundation](https://signpath.org).

- Committers and reviewers: the [maintainers](../MAINTAINERS.md)
- Approvers: the repository owner, [vkondepati](https://github.com/vkondepati)

Changes from people who are not committers are reviewed by a maintainer before
they are merged. Every signing request is approved by hand. Installers are
built by [GitHub Actions](../.github/workflows/release.yml) from the source in
this repository.

Privacy: see [PRIVACY.md](PRIVACY.md) for what NexaMap sends to other systems.

## For maintainers: getting the certificates

### Windows: SignPath Foundation (free)

1. Turn on two-factor authentication for every GitHub account with write
   access. SignPath requires it for GitHub and for SignPath.
2. Apply at <https://signpath.org/apply>. Read the
   [conditions](https://signpath.org/terms) first; acceptance is at their
   discretion.
3. When accepted, create a SignPath project with the slug `nexamap`, connect
   this repository as a trusted build system, and add an artifact
   configuration that signs `NexaMap-*-win-x64.exe` and restricts the product
   name to `NexaMap`.
4. In GitHub under **Settings → Secrets and variables → Actions**, add:

   | Kind | Name | Value |
   | --- | --- | --- |
   | Secret | `SIGNPATH_API_TOKEN` | API token of a SignPath user who may submit requests |
   | Variable | `SIGNPATH_ORGANIZATION_ID` | Organization ID from SignPath |
   | Variable | `SIGNPATH_SIGNING_POLICY` | Signing policy slug, for example `release-signing` |

If you buy a certificate instead, add the secrets `WIN_CSC_LINK` (the `.pfx`
file, base64-encoded) and `WIN_CSC_KEY_PASSWORD`, and leave the SignPath
settings empty.

### macOS: Apple Developer Program (paid, yearly)

1. Enrol at <https://developer.apple.com/programs/>.
2. Create a **Developer ID Application** certificate and export it with its
   private key as a password-protected `.p12` file.
3. In App Store Connect under **Users and Access → Integrations**, create an
   API key for notarization and download the `.p8` file.
4. Add these GitHub secrets:

   | Secret | Value |
   | --- | --- |
   | `MAC_CSC_LINK` | The `.p12` file, base64-encoded |
   | `MAC_CSC_KEY_PASSWORD` | Its password |
   | `APPLE_API_KEY_P8` | Contents of the `.p8` file |
   | `APPLE_API_KEY_ID` | Key ID |
   | `APPLE_API_ISSUER` | Issuer ID |

### What the release build does

- With no signing settings, it builds unsigned installers, as before.
- With them, it signs (and on macOS notarizes) the installers and then checks
  the signatures before anything is published.
- A final version such as `v1.0.0` is **not published** unless the Windows and
  macOS installers are signed. Pre-releases may be unsigned.
