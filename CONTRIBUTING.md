# Contributing to Trajetto

Follow the [local setup](README.md#run-locally) and create a branch from the latest main. For larger changes, describe the driver or dispatcher workflow in an issue first so others can discuss the approach.

## Reproduce a problem

Include the commit, browser, operating system, steps, expected result and actual result. For route issues, use fictional stops and include the initial order. For sensitive findings, follow [SECURITY.md](SECURITY.md).

## Check your change

1. Run `npm run lint` and `npm run build`. The lint command checks TypeScript types.
2. Start the app with `npm run dev` and check the [health endpoint](http://localhost:8787/api/v1/health).
3. For route changes, create a route with three fictional stops. Reorder them, reload and check that each stop appears once in the saved order. Try an empty destination as well.
4. For interface changes, check a narrow phone viewport and a desktop viewport.

Use a disposable data directory. Keep local records, credentials, uploads and real addresses out of commits and screenshots.

## Open a pull request

Describe the problem, the change and the checks you ran. Mention any skipped checks and link the relevant issue. Include before and after screenshots for visible changes. Preserve existing license headers and identify the source and license of any third-party material.
