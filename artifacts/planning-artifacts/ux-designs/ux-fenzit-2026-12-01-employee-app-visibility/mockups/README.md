# Screen references

Stitch project: **Fenzit Console — Employee app availability**
`https://stitch.withgoogle.com/projects/15998304099482453880`

| Screen | Stitch screen | Purpose |
|---|---|---|
| Settings — Employee app (desktop) | `884ff0bc405442a1a601c1725701177d` | The tab: seven component rows, company switches, override counts, the Your team caution note |
| Settings — Employee app (mobile) | `c297738cb8cc481d8a7dd7b941072381` | The same tab at 390px; rows stack, the strip scrolls |
| Payslips exceptions sheet | `387228aa160e4328a194d9eda92ec23a` | The per-component override sheet with search and the three-way control |
| Meena Kulkarni — App access | `5c9dbd0847fb48a08cf9e54552753fd3` | The second door: the employee profile block |

These are references, not specifications. Where a mock and a spine disagree, `DESIGN.md` and `EXPERIENCE.md` win, and the built screen uses the Fenzit tokens (`fenzit-web/src/styles/tokens.css`), not the palette Stitch derived.

## Platform guidance used

- `switch` — the control is a `role="switch"` button with `aria-checked`, matching the existing `LeaveTypeEditor` switch. The platform's `<input type="checkbox" switch>` is not Baseline Widely (Safari only), so it is not used and no polyfill is added.
- `tabs` — the guide forbids ARIA tablists for page navigation; the Settings strip stays the house `<nav>` + links + `aria-current="page"` pattern, with a shape (2px underline) not colour alone.
- `form-factor-adaptation` — 44px touch targets, 16px inputs, no horizontal scroll at 360px, the sheet becomes full-screen below 768px.
