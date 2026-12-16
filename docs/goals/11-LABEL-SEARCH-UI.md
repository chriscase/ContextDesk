# Goal 11 UI reference: evidence label search control

Design reference for the opt-in label search control in the Investigation First
and Keystone collection views. It is authoritative for layout, copy, states,
keyboard order and the accessible names that tests query. Behaviour and
authority come from the [decision packet](11-CROSS-INVESTIGATION-LABEL-SEARCH.md)
(CLS-01 to CLS-04) and the
[`investigation-label-search` contract](../../collab/contracts/src/investigation-label-search.ts).
Where this page and the packet disagree, the packet wins and this page is fixed.

Built by story W2B (#1218) as
`collab/web/src/investigations/strategies/shared/EvidenceLabelSearchControl.tsx`
and mounted by W3A (#1219). War Room, Beacon, Overview and desktop get no
label controls in this goal.

## What the investigator sees

The control sits in the collection filter area, directly after the existing
`Collection filters` fieldset, as its own group. It is closed by default, so
ordinary discovery looks and behaves exactly as it does today.

```text
Collapsed (default)
┌───────────────────────────────────────────────────────────────┐
│ [ Search by evidence label ]                                   │
└───────────────────────────────────────────────────────────────┘

Open, no label selected, facet loaded
┌───────────────────────────────────────────────────────────────┐
│ Evidence label  [ disk-full________________ ] [Search] [Close]│
│ Exact match. Case matters: "Disk" and "disk" are different.    │
│                                                               │
│ Labels on investigations you can open                          │
│  Disk-full · 1    disk-full · 2    réseau · 1    …             │
│ Showing the first 32 labels in A–Z order. Type a label to find │
│ one that is not listed.                       (only if capped) │
└───────────────────────────────────────────────────────────────┘

Label selected
┌───────────────────────────────────────────────────────────────┐
│ Evidence label: disk-full  [× Clear label]                     │
│ 2 investigations with this label on evidence you can see       │
└───────────────────────────────────────────────────────────────┘
  (the collection list below shows only the matching investigations,
   with its usual rows, Load more and open behaviour)
```

Layout rules:

- One row on wide screens: input, Search, Close. At 560px and below the
  buttons wrap under the input; at 390px everything stacks in one column and
  facet buttons wrap as many lines as needed. No horizontal scroll.
- Facet buckets are buttons styled as compact chips: label text, a thin
  separator, the count. Order is exactly the server's (ascending code-unit
  order); the control never re-sorts, ranks or hides buckets.
- The selected label shows as a chip with a clear button. The input is hidden
  while a label is selected and returns, empty, on Clear label.
- Colors and spacing use existing tokens through
  `collab/web/src/styles/label-search.css`, matching
  `collection-discovery.css` (muted 0.75rem status text, the same field
  spacing). No new colors. Forced-colors mode keeps chip borders visible.
  No motion beyond the existing focus styles.

## Copy

Use these strings exactly. They live in the component next to the
neighbouring strings (the repo has no locale catalogs).

| Where | Text |
| --- | --- |
| Open button | Search by evidence label |
| Group accessible name | Evidence label search |
| Input label | Evidence label |
| Input hint | Exact match. Case matters: "Disk" and "disk" are different. |
| Submit button | Search |
| Close button | Close label search |
| Facet heading | Labels on investigations you can open |
| Facet chip accessible name | `{label}, {count} investigation(s)` |
| Capped note | Showing the first 32 labels in A–Z order. Type a label to find one that is not listed. |
| Selected chip | Evidence label: `{label}` |
| Clear button | Clear label |
| Result line, one | 1 investigation with this label on evidence you can see |
| Result line, many | `{n}` investigations with this label on evidence you can see |
| Result line, more pages | Add "so far" when more pages exist: "50 investigations so far with this label…" |

The result count is the number of rows loaded so far, never a total the server
did not send. The facet count for the selected label is shown only in the
facet, where it is the server's count.

## States

Each state replaces the facet or result area. The input and buttons stay put.

| State | When | Shows | Actions |
| --- | --- | --- | --- |
| Loading | Request in flight | "Loading labels…" or "Searching…" in the status line | Close |
| No labels | Facet complete, zero buckets | "No evidence labels on investigations you can open." | Close |
| Facet unavailable | `labelFacet.state === "unavailable"` | "Label counts are not available for this many investigations. You can still search for an exact label." | Search, Close |
| No visible matches | Label selected, zero items | "No investigations you can open have this label on evidence you can see." | Clear label |
| Invalid input | `parseEvidenceLabel` rejects the trimmed text | "Labels are 1 to 120 characters on one line." No request is sent. | Edit, Search |
| Denied | 401/403 or no `investigation:read` | Control is not rendered at all. Zero label requests. | None |
| Malformed response | Contract parse failure | "Label search returned something unexpected. Try again." | Try again |
| Network failure | Transport error, or a refresh failed | "Couldn't reach the server. Try again." Previous label results are removed, not kept as stale. | Try again |
| Restarted | Stale cursor, one automatic restart | Status line: "Results changed, so the list started again from the top." | None |

The visible text for "no visible matches", for a label that exists only on
hidden evidence, and for a label that exists nowhere is identical (CLS-02).

## Scope and privacy rules the UI must hold

- On identity, authority, private-read or query change, the first render after
  the change shows no previous label, facet, count, rows, cursor, error or
  action. Previous content is never visible for a frame.
- Label text never goes into the URL, history state, saved views,
  localStorage, sessionStorage, console output or telemetry.
- Opening a result calls the strategy's `onOpenInvestigation(caseId)`. The
  shell reauthorizes and owns navigation. The control never builds URLs.
- Closing the control clears the label and returns the collection to its
  ordinary query.

## Keyboard and focus

Tab order inside the open control: input, Search, Close, then facet chips in
order. Enter in the input submits. Escape in the input closes the control and
returns focus to the "Search by evidence label" button. Choosing a chip or
submitting moves focus to the selected chip's Clear label button. Clear label
returns focus to the input. After an automatic restart, focus stays where it
was. All targets are at least 44px tall on touch layouts.

## Accessible names tests rely on

Tests query by role and name, like the existing collection tests:

- `group` named "Evidence label search"
- `button` "Search by evidence label", "Search", "Close label search",
  "Clear label", "Try again"
- `textbox` "Evidence label"
- `button` per facet chip named `{label}, {count} investigation(s)`
- `status` live region (polite) carrying the result line and restart notice
- `alert` for malformed and network failure messages
