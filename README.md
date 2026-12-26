# KiertoIAM

**An offline IAM training simulator for a fictional logistics company.** Investigate access decisions, manage identities and document findings without a live tenant or a Microsoft account.

[Try the demo](https://joonasilomaki.github.io/KiertoIAM/) · [Test results](docs/TESTING.md) · [Suomenkielinen käyttöohje](docs/KAYTTO.md)

**25 exercises** across six labs and three additional scenarios. The administration controls are in English. Instructions and feedback are in Finnish.

## Training scenarios

A dispatcher changes teams, a transport partner needs temporary access and a driver connects from outside the depot. Each scenario asks the learner to investigate who has access, identify the settings behind that access and explain the result.

## Try a policy review

Can a driver use Fleet Manager from an unmanaged workstation? Start by checking what the device policy actually enforces.

1. Open the [live demo](https://joonasilomaki.github.io/KiertoIAM/) in a desktop browser. No sign-in or download is required. Reloading the page clears your progress.
2. Select **Learning dashboard**. Under **LAB 06**, start **Review a Conditional Access policy** with *Aloita ohjattuna* (guided).
3. Find **Require compliant devices**. Identify the included group, the excluded user and the policy state. Consider whether the policy alone can settle the access question.
4. Record your findings and select **Tarkista tulos** to check them. Choose *Ilman opastusta* for an independent attempt.

For a second investigation, try **LAB + → Configuration Review**. The report stays alongside the portal. Its 17 fields cover a driver's permissions, group membership, password policy, MFA and a What If scenario. Focus a field for a navigation hint in guided mode.

## Two decisions worth inspecting

| Problem found during testing | Change and evidence |
|---|---|
| A stale browser tab could report a successful restore even though reloading brought back the previous data. | The portable edition verifies the storage operation before replacing the working view. [Storage code](src/storage.js) · [Regression tests](tests/portfolio.py) |
| The audit report covered the settings being inspected. Its guidance pointed back to the report even when the learner needed a specific password reset setting. | The report now shares the screen with the portal. Selecting a field updates its navigation hint in guided mode. [Report implementation](src/report.js) · [Layout tests](tests/split.py) |

## What the simulator models

| Area | Example |
|---|---|
| Users and groups | Invite a logistics partner or correct a duplicate account in a CSV batch. |
| Licensing | Give a dispatcher the same product directly and through a group. Verify that only one seat is used and that removing the direct grant preserves inherited access. |
| Authentication | Inspect Smart Lockout, password reset and selected MFA settings. Legacy settings are labelled as historical practice. |
| Conditional Access | Compare matching, excluded and disabled policies. A separate control check models the effect of the supplied evidence. |
| Documentation | Record observations without modifying a read-only exercise directory. Check answers against its current data. |

Each exercise has an isolated directory. The Sandbox is independent. The dashboard records attempts and distinguishes guided outcomes from independent ones. All grading runs locally and can be inspected in the source.

## Choose a build

| | [Portable edition](KiertoIAM-1.7.html) | [Web demo](https://joonasilomaki.github.io/KiertoIAM/) |
|---|---|---|
| Progress | Browser storage where available | Memory until reload |
| JSON backup and restore | Yes, including drafts | Excluded from build |
| Bulk import | Training CSV files | Two built-in datasets |
| Exercises | 25 | 25 |

Use fictional data only. Do not enter real credentials, addresses, company records or password lists. The portable edition automatically saves drafts before confirmation. Its JSON export includes those drafts, audit entries and exercise history in plain text. Keep it private. See [data handling](SECURITY.md) and [Finnish usage and migration notes](docs/KAYTTO.md).

## Build and test

Python 3.10+ and its standard library build both standalone files. No runtime framework or backend is needed. Browser tests require Playwright and Chromium.

```sh
python build.py
python -m pip install playwright
python -m playwright install chromium
python run_tests.py
```

The test runner uses a disposable workspace. It checks that the packaged HTML matches the sources. See [testing notes](docs/TESTING.md) for the shorter checks and optional historical compatibility suite. For static hosting, serve only the contents of the **demo** directory from a dedicated origin.

## Implementation and scope

The directory model resolves role assignments and licence paths. The same Conditional Access evaluator supplies What If results and exercise grading. The build selects either a memory-only adapter or the local persistence and backup modules. An embedded content security policy restricts script execution to the built script and disables application network connections.

This is an educational approximation. Roles are selectable, audit entries are editable local data and exercise scores are self-study feedback. The app does not connect to Microsoft services or authenticate users. It is not a production access-control system or an official assessment.

AI tools assisted with implementation, debugging, automated tests and documentation.

## Sources and permissions

The project draws on [public learning references](docs/LAHTEET.md). KiertoIAM is independent and is not affiliated with or endorsed by Microsoft. See [third-party notices](THIRD_PARTY_NOTICES.md) for the referenced lab material. The original KiertoIAM code is provided for review without an open-source licence. The third-party licence applies only to the material it covers.
