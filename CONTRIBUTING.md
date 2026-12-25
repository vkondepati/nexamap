# Contributing to NexaMap

Thank you for your interest in contributing to NexaMap — an open-source GIS viewer for the desktop and the browser. This document explains how to contribute, report issues, propose features, and the workflow we follow.

---

## Quick links

- Report bugs: use Issues
- Propose features: use Issues → Feature request
- Submit code: Fork → branch → Pull Request
- Community: GitHub Discussions
- Maintainers cutting a release: [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)

---

## Getting started

1. Fork the repository and clone your fork:

```bash
git clone https://github.com/<your-username>/nexamap.git
cd nexamap
```

   Then install dependencies and run the app as described in
   [docs/INSTALLATION.md](docs/INSTALLATION.md), and read
   [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the code is organized.

2. Create a feature branch from `main`:

```bash
git checkout -b feat/short-description
```

3. Make changes, run tests, and keep commits small and focused.

4. Push your branch and open a Pull Request against `main`.

---


## Help wanted and good first issues

We tag beginner-friendly tasks with `good first issue` and broader community tasks with `help wanted`.

- Check existing issues and filter by those labels.
- If you want a starter task, open a discussion and share your background.
- If you create an issue intended for newcomers, use the **Good first issue** template.

See also: [`docs/OPEN_SOURCE_ISSUES.md`](docs/OPEN_SOURCE_ISSUES.md) for pre-scoped issue ideas maintainers can publish.

---

## Code of conduct

Please follow the project's `CODE_OF_CONDUCT.md`. Be kind and respectful during reviews and discussions.

---

## Contribution types

- Bug fixes
- New features or tool implementations
- Documentation improvements or examples
- Tests and CI improvements
- Localization and accessibility fixes
- Design (icons, UI/UX proposals)

---

## Branching & workflow

- `main`: the latest reviewed code; releases are tagged from it
- Feature branches: `feat/<short-description>`
- Bugfix branches: `fix/<short-description>`
- Documentation branches: `docs/<short-description>`

Pull Requests should target `main`. Include a clear description, motivation, and link to any relevant issue.

---

## Pull request checklist

- [ ] Matched the style of the surrounding code
- [ ] Tests added or updated (unit/integration)
- [ ] Documentation updated if behavior changes
- [ ] `CHANGELOG.md` updated under **Unreleased** for user-visible changes
- [ ] CI passes

Use the PR template when opening a pull request.

---

## Code style & tooling

- The code is plain JavaScript (no TypeScript or build step for app code).
- No linter or formatter is configured yet: match the style of the
  surrounding code (two-space indentation, semicolons, single quotes).
- Run the tests before committing:

```bash
npm install
npm test
```

CI runs the tests, a desktop packaging check and a web build on every pull
request.

---

## Commit messages

We use Conventional Commits. Examples:

- `fix(parser): handle null geometries`
- `feat(editing): snap to vertices`
- `docs: update CONTRIBUTING.md`
- `chore: bump dependencies`

Good commit messages help with changelog generation.

---

## Tests

- Add unit tests for new logic and regression tests for fixes. Tests live in
  `tests/` and use Node's built-in test runner (`node --test`).
- Logic that can run outside the browser is easiest to test when it lives in
  `shared/` and exports through `module.exports`.

Run tests locally:

```bash
npm test
```

---

## Documentation

- Update `docs/` for new features or user-facing changes (the user guide is
  [docs/USAGE.md](docs/USAGE.md)).
- Only document what works in the code you are submitting; put plans in
  [docs/ROADMAP.md](docs/ROADMAP.md) or `docs/design/`.

---

## Pull request review process

- PRs will be assigned reviewers from maintainers.
- Expect a review cycle: code style, tests, API design, docs.
- Address review comments; maintainers may request changes or approve.
- Once CI passes and approvals obtained, a maintainer will merge.

---

## Commit signing and license

By contributing, you agree to license your contributions under the project's MIT license. A Contributor License Agreement (CLA) is not required at this time. If we change this policy, we will notify contributors.

---

## Security and sensitive issues

If you discover a security vulnerability, see `SECURITY.md` for private reporting instructions. Do not disclose publicly until fixed.

---

## How to propose a new feature

1. Search Issues to avoid duplicates.
2. Open an Issue using the "Feature request" template.
3. Provide motivation, proposed API or UI changes, and examples.
4. If substantial, open a design discussion in GitHub Discussions.

---

## How to become a maintainer

- Contributors who make repeated, high-quality contributions may be invited to become maintainers.
- See `MAINTAINERS.md` for the current list and how additions are made.

---

## Helpful links

- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
- [`SECURITY.md`](SECURITY.md)
- Issue templates in `.github/ISSUE_TEMPLATE`

Thank you for contributing to NexaMap — your help makes the project better for everyone.
