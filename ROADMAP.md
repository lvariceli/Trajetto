# Trajetto roadmap

These proposals are open for discussion. Dates and release targets are undecided.

## First priority — protect driver data

- Replace the prototype driver header with authenticated sessions. Verify that one driver cannot access another driver's routes or uploads.
- Restrict browser origins and protect proof-of-delivery files. Test that unauthorized requests cannot retrieve photos or signatures.
- Separate build cleanup from data removal. Confirm that a routine rebuild preserves saved routes.

## Next — measure route planning quality

- Publish fictional delivery sets with fixed start points, duplicate addresses and unreachable stops.
- Compare the suggested order with the input order using the same distance model. Report distance, runtime and any skipped stops.
- Add regression checks for route edits and persistence after reload.

## Later — improve field use

- Test interrupted connections during delivery confirmation. Show pending uploads and prevent duplicate records on retry.
- Evaluate accessibility on small screens with keyboard navigation and screen readers.

See [CONTRIBUTING.md](CONTRIBUTING.md) to propose a change.
