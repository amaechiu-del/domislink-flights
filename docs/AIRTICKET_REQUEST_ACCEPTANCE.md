# AirTicket public request safety

## Provenance and risk

On 1 January 2027 the canonical homepage at https://airticket.domislink.com/ returned HTTP 200 and the same public application source as main commit 9deb0c4dab0c063289c9d28c7da7a3b460816cc0, with Cloudflare's challenge and email decoding markup and email obfuscation as the only observed differences. The main source had a Cloudflare Pages success check for its existing domislink-flights project, while the separate GitHub deployment workflow and same-name Workers Builds check failed. A successful source check alone is not proof of a new hosted release.

The former flight search returned hard-coded schedules unrelated to entered dates and synthetic fares, advertised fluctuating random prices as live, and could start a browser-side payment with an unverified booking-success callback and passenger-contact message. Alert, AI, subscription and additional-service surfaces made unverified claims. The alternative HTML file also exposed an older public app. No actual airline inventory, ticket issuance, Central Pay authorization, automated communications or verified AI/provider contract was available in this source. Do not represent these features as operational.

## Candidate

The existing brand, canonical application, PWA and repository are retained. Its public landing is now a real flight enquiry form (route, dates, party and cabin) with validated local draft, explicit optional save/restore, export and user-initiated share/copy. It never fabricates fares or flight schedules and does not charge, book, reserve, send automatic messages or collect personal/contact/payment details. A saved draft remains local to the device; replacing or removing it requires confirmation. Old unrelated local-storage records are unchanged. The alternate entry safely forwards to the current planner; old implementation remains recoverable in Git history. Unverified live price, payment, account, subscription, airline, AI and delivery claims are removed from the public candidate until their existing shared services are actually connected and accepted.

The scoped service worker caches only five static same-origin resources and removes only the old AirTicket cache namespace. No API response, private record, or unrelated cache is changed. Offline reopening and local draft preparation work after initial successful online preparation. Cross-device synchronization and native device installation are not claimed.

## Evidence

- 5/5 Node contract checks: dates, routes, party, cabin, exact local draft, unsupported schema, no provider activation, alternate entry, manifest and fixed cache.
- 8/8 actual Chromium browser journeys: 320–1440 px, visible navigation, invalid-date/route handling, exact round-trip and one-way output, focus, persistence, native-share draft fixture/download, explicit overwrite decline, safe cache migration and offline reopening. No external requests or payment/API calls and no browser JavaScript errors.
- Production deployment and hosted candidate acceptance still require the existing Cloudflare Pages project and exact reviewed source mapping. No Cloudflare resources, transaction data, DNS, credentials or other applications changed.

Existing Cloudflare Pages project and prior main commit are the rollback reference. Promotion should retain the current project/custom domain and immutable candidate verification; never start a separate Pages/Workers project or override another application's mapping.

### Local comparison of alternative enquiries
The public planner supports up to three explicitly added, validated enquiry options in the separate versioned browser-local `domislink-flight-comparison-v1` key. It does not migrate, overwrite or expose the original single draft. It compares user-entered routes, dates, party and cabin only, not availability, price or reservation status. Duplicate/max-capacity handling, explicit removal/clear, corrupt-state preservation, offline persistence and text download are covered in the actual browser acceptance; no external service or outgoing message is used. The service worker version advances to v5 so existing installations receive the updated public-only static shell.

The older cached shell remains functional even if a newer script arrives before the HTML; new comparison controls begin disabled until matching markup and script are available.

### Native Pages release evidence
Native Cloudflare Pages integration is the established automatic production path, independently verified on exact public deployments aef76ca and 1fee36b. The separate historical GitHub direct upload workflow failed while native Pages deployed successfully. Automatic CI now checks the trusted exact-project native Pages production check and verifies the public Pages asset bytes against the exact checkout, instead of attempting a duplicate upload. The existing direct upload is retained as an explicit manual recovery path on main, requiring the operator to confirm a separately approved recovery. No Cloudflare settings, Worker mappings, credentials or production data are changed. Older separate Workers Builds results do not establish the state of this canonical Pages project.

### Planner control language (EN / FR / ES)

The optional device-local selector uses the existing shared Registry preference SDK from exact commit `62a2e11b03c16a0d5940e632c856935385c83c75` (adoption, preferences and locales), with reviewed app-owned controls. Route names, entered values, status messages, guidance and English downloadable enquiries are unchanged; the selector discloses that scope. The new key `domislink.airticket.language.v1` is independent of draft and comparison keys. Browser storage failure falls back to this visit. Mixed cached shells or missing optional language assets continue to operate the original planner. Cache v6 includes only the public static preference modules. Native Pages release verifier checks all eight exact static assets; the Worker Builds path is unchanged.
