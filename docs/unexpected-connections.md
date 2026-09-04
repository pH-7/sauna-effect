# Unexpected Connections — implementation plan

## Purpose

Borrow a mechanism from an everyday object, name the limits of the analogy,
and test a small change in real life. An interesting comparison is a prompt,
not evidence of a correlation or a promise of improvement.

## First slice

1. Add an optional starting point inside the existing generator. Keep the
   original friction-based flow and the three seed methods unchanged.
2. Offer three authored, editable connections: ice maker / cash machine,
   book / compost bin, and routine / thermostat. Support a fully custom pair
   through guided fields, without pretending to infer a mechanism automatically.
3. Require a shared mechanism, an explicit limitation, a reversible action,
   an observable signal, and a stop/revision condition. Keep Notice / Try / Adapt.
4. Carry the connection through preview, library, JSON round-trip, and Markdown
   compilation. Keep the v1 storage key and accept complete legacy methods
   without connection metadata. Reject malformed imports atomically.
5. Verify pure functions and compatibility with Node tests; exercise the full
   browser workflow, both themes, keyboard controls, and narrow layouts.

## Consistency boundaries

- No backend, account, API key, production dependency, or external inference.
- No changes to the author text, photos, seed-method identities, or visual tokens.
- Switching starting points preserves form inputs. An explicit example button
  fills only empty common fields; changing a lens preserves its in-session edits.
- Methods remain experiments, not identities, prescriptions, or proven advice.
- No automatic version bump, release, or CI change in this slice. Commits and
  pushes are separate, explicitly requested steps.

## Acceptance criteria

- A user can build a complete example or a custom connection and save it once.
- The explanation and limitation remain visible in the preview and saved method.
- Editing a form invalidates its old preview so it cannot save stale content.
- JSON export/import and Markdown books preserve the connection and stop rule.
- Existing seed and saved v1 methods still render and compile unchanged.
- Failed storage writes do not claim a save or silently change the library.

## Later, after using the first slice

Consider an observation journal with explicit keep / adapt / retire decisions.
Do not rank a method as effective simply because someone saved or repeated it.

## Verification of the first slice

- `npm run check`: 17 tests pass, including all three authored lenses, custom
  inputs, missing boundaries, complete legacy v1 methods, atomic import
  validation, and JSON/Markdown preservation. Workflow lint and diff checks pass.
- Browser: generate, save, repeat save without duplication, reopen after reload,
  switch modes, retain lens edits, reveal invalid collapsed fields, and render
  markup as literal text. Keyboard radio switching works.
- Responsive review: 390px dark form and light preview have no page overflow;
  desktop saved-method dialog is readable. Existing author imagery is unchanged.
- Actual browser-exported JSON was inspected and reimported without duplicates.
  The downloaded Markdown book contains only the selected connection and keeps
  its explanation, limitation, and stop rule.
- Clipboard readback was unavailable in the browser harness despite the success
  notice. Downloaded artifacts and compiler tests verify portable output instead.
- These checks describe local verification, not proof of hosted CI or a release.
