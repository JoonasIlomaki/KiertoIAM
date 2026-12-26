# Release checks · 1.7

The tests use Python, Playwright, Chromium and isolated training data. Run from the repository root after installing the dependencies in the README. To use a locally installed Chromium binary, set the CHROMIUM environment variable to its full path.

| Command | Scope |
|---|---|
| `python run_tests.py --quick` | Rebuild, check both editions, simulate storage failures, exercise report hints and test a synthetic round-trip. |
| `python run_tests.py` | Run the ten self-contained scripts, including directory checks, role denials, report layout and policy evaluation. |
| `python run_tests.py --legacy PATH` | Also use a trusted, unpacked 1.6.1 source folder with its original tests/fixtures subdirectory. This maintainer suite needs the historical versions, which are deliberately excluded from the public package. |

The runner copies source into a temporary directory, builds the two pages, compares the results to the distributed HTML when present and runs tests there. No personal backup is needed. The test scripts combine browser interactions with direct setup and inspection of synthetic state.

## Results on 26 December 2026

- The clean default suite passed on Linux with Chromium 143.0.7499.0. Both HTML files were reproducible.
- All 19 previous test programs passed against the final portable build in a separate run with legacy fixtures. The combined migration program was exercised in three variants. The earlier stale role-column expectation now checks the current column name and the original expected assignee.
- The portfolio test checked 18 local storage scenarios across file URLs and an intercepted HTTPS subpath. Conflicting tabs, denied removal and simulated quota exhaustion rejected the operation without showing success. The test also verified the demo's temporary state, invalid and valid batches, all 17 report guidance labels, three SSPR navigation targets and hidden hints in independent mode.
- A separate 1.6.1 export test used synthetic progress. The 1.7 portable build preserved both the complete exercise book and a second export with a draft and prior guided attempt. The demo grading functions accepted all 25 completed synthetic exercise states. These states were supplied by the test harness. The demo exposes no backup import.
- Desktop and narrow layouts received targeted checks, including report placement and 390-pixel guidance visibility. The app is designed primarily for desktop use.

These checks do not constitute a penetration test, exhaustive browser compatibility testing or Microsoft validation. A real hosting deployment, Windows Chrome and Edge, Firefox, Safari and personal backup files were not tested. No external assessment content was used.
