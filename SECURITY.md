# Data handling and responsible reporting

Use only fictional data in either build. Never submit passwords, real employee details, tenant identifiers, JSON backups, audit exports or private screenshots in an issue. Report unexpected behaviour using a fresh demo and synthetic steps. For a sensitive issue, use a private channel with the maintainer. Avoid public disclosure of personal data.

## Boundaries

- The demo keeps the exercise state in page memory. It does not read local backups or provide a file picker. Reloading starts over. A hosting provider can still record requests and visitor metadata.
- The portable edition saves to browser storage. The current directory and a same-tab reload copy may include draft report entries. Browser storage depends on origin and browser settings. URL paths are not a security boundary. Do not host the portable file alongside unrelated web apps.
- JSON exports are not encrypted. Restore only trusted training files. Export before replacing data. A reset cannot delete a downloaded copy, data from another browser profile or earlier storage schemas.
- If the page says **Session only**, keep any unsaved changes in a private export before reloading. Close other tabs, reload and inspect the state before retrying. The stale-state check helps avoid overwrites but does not implement transactional multi-user editing.
- The simulator performs no real authentication, sends no invitations and grants no actual privileges. Use a separate test profile on shared machines.
