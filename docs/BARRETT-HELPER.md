# Manual desktop helper

For user-triggered one-click form filling, see [Barrett autofill setup](BARRETT-AUTOFILL.md). The manual helper below remains available separately. The extension fills a new official tab and leaves review and Calculate to the user.

In Case workspace or Lens planning, select Barrett Universal II and click **Manual copy helper** (previously “Open desktop helper”). Allow the app's popup. For extension autofill, click **Go to autofill in Lens planning** in this window; missing input guidance appears above the copy tables. For manual transfer, position the helper beside your browser, read the provider terms, and open the official calculator. Copy individual values into the corresponding fields yourself. Review measurement definitions, eye, target, exact lens and Barrett-specific constant before using the provider. Missing inputs stay missing. Results remain on the official site; this helper does not import them.

This is a separate browser window, not a packaged native executable. It works with the existing local app (`pnpm dev`). Case edits disable copy buttons in the old window; reopen for updated values. Starting a new case or locking the vault closes it. No identifiers or source files are included. The system clipboard is outside the vault and is not automatically cleared.

## Terms boundary, checked 12 October 2026

Source: https://www.apacrs.org/disclaimer.asp?info=6 (page last updated 14 May 2019).

The published terms permit educational and internal business/clinical use; prohibit reverse engineering, modification, derivative works, service-bureau and SaaS provision based on the formula; and restrict transfer, sublicensing and reproduction. The calculator is an adjunct requiring independent physician judgment.

Our design choice is a manual local input aid: fixed links without case data in URLs, explicit per-field clipboard actions, no embedded provider, scraping, browser injection, automated submission, server proxy, numerical Barrett implementation or result collection. This does not constitute a legal conclusion that every deployment is permitted. A customer-facing or distributed Barrett service needs rights-holder review and appropriate written authorization. Merely packaging a service as a desktop app does not remove the restrictions. No public API authorization was established from these pages.

The existing clinical validation gates remain in place. No new Barrett numerical results are generated or added to reports.
