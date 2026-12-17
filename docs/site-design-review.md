# Site design refinement

> Historical review. The shell interaction recommendations below were superseded on 2026-12-17 by the user's explicit real-terminal requirement: no accordion/quick-command UI, viewport-bounded output, and bottom-follow after submission. See `spec/site-spec.md` for the current contract.

## Scope and contract

Refine the existing terminal portfolio and Simple document, not their visual identity or authored career claims. Preserve all commands and destinations. Keep shared header geometry identical between routes. Paperboat content and simulation are out of scope.

1. Initial terminal welcome stays at the top. New long output opens at its beginning; short output keeps the prompt visible. User scrolling cancels asynchronous following. A keyboard-accessible action returns to the prompt without clearing output.
2. Simple offers the existing CV download and Experience, Skills and Contact anchors before the long profile. Anchors only exist on the document route, not repeated terminal transcripts.
3. All terminal commands remain discoverable, grouped into Profile, Explore and Terminal. `whoami` explicitly means the full profile.
4. Shared mobile navigation stays at least 12px; supporting Simple metadata is 14px. Intentional ASCII art and terminal cell sizing are unchanged.
5. Simple experience and repository prose uses a 70ch maximum measure.
6. Contacts use existing authored display labels, retain original destinations and clipboard values, and provide 44px Copy targets.
7. A subtle separator and accessible description distinguish Paperboat from portfolio modes without changing header structure between routes.
8. Reduced-motion Atlas explains its stopped state and does not offer a disabled Pause action. Manual rotation remains available.

## Verification

- Browser regression reproduces the original mobile welcome scroll defect before the fix (scrollTop 58 instead of 0).
- `e2e/site-design.spec.ts` covers initial/long/short/cleared terminal output, prompt recovery, profile anchors and download discovery, contact targets, navigation sizing and reduced-motion controls in both themes.
- Existing terminal, Simple, shared-header, globe and accessibility coverage protects retained behavior.
- Re-run Impeccable critique independently after changes and inspect responsive rendering before merge.

## Final refinement after independent review

The post-fix review identified four non-blocking improvements: first-screen access to typing, touch targets for commands/theme, and missing keyboard documentation. A visible Type a command action now reaches and focuses the prompt; command and theme targets are at least 44px; the command hit area extends across its row without changing its accessible name; help documents completion/history and editing/cancellation shortcuts. Shared header Tab outlines are verified in both themes and viewport projects. Fourteen focused browser checks pass after these refinements.

Expanded help-state axe checks also exposed duplicate named command-group landmarks when welcome and help coexist. Command groups now use ordinary divs plus headings rather than repeated region landmarks. The final regression checks help with axe in both themes and viewport projects; all four cases pass.

The legacy Atlas browser scenario assumed every command scrolls to the bottom. Its assertions now check the new contract: first show the globe heading, then explicitly return to and focus the prompt. Desktop/mobile cases pass. A separate unit regression reproduces a late ResizeObserver update undoing a click on the external return button; interaction cancellation now covers the entire terminal body, including that button.
