# Foldform · WordPress quote repair

A buyer asked for a price on **750 rigid boxes**. The old form sent a stripped-down message to Studio. Sales received nothing.

I reproduced the failure in a WordPress plugin, then replayed the same request through a dedicated quote template. The Sales receipt matched all ten submitted fields. General enquiries still went to Studio.

[Watch the nine-second walkthrough](preview/routing.mp4) · [See the original failure](preview/before.jpg) · [Read the plugin](wordpress/enquiries.php) · [Inspect the replay test](tests/repair.spec.ts)

![The repaired Sales receipt beside the customer's original box specifications](preview/after.jpg)

This self-initiated [Second Render](https://secondrender.vercel.app/) project uses a fictional packaging studio, synthetic enquiries and local inboxes. The catalogue includes AI-generated WebP illustrations and an interactive 3D box configurator.

## Run locally

Use Bun 1.4.2 and PHP 8.4 with mbstring, ZIP, SQLite3, PDO SQLite and OPcache available. The development script is configured for the Windows PHP installation in this workspace.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [Foldform](http://127.0.0.1:4375/). The script creates a separate WordPress runtime in `.runtime` using cached local packages when available, with pinned WordPress 7.2 and SQLite Integration 3.2.1 download fallbacks. Restart after changes to rebuild and sync source files. Keep the development server running while testing.

## Walkthrough

### Reproduce the quote repair

Open [Before](http://127.0.0.1:4375/quote/?mode=before). Choose a non-default colour, enter an artwork reference and send the quote with test contact details. Follow **View received enquiry**, then **Run after**. Switch between the two receipts or expand **Inspect stored records**. You can also start with After and replay Before.

WordPress saves one validated form as a private `ff_intake` before mail mapping. The legacy path uses the contact template, defaults the colour to Clementine, discards the quantity, dimensions, finish and artwork, and routes to Studio. The repaired path uses the complete saved form and routes to Sales. Each execution produces a separate local `wp_mail` capture with a unique reference. Both inbox rows count as receipts for the same submission. Switching between existing receipts does not send again.

Replays are scoped to the browser session and cannot override the stored configuration. General messages always use Studio. Older records from before this feature have no original snapshot, so they remain visible without a reconstructed comparison. This is an intentionally reproduced failure in the local portfolio.

On the overview, **Before** and **After** choose the route for the next quote. Use **Inspect misrouted quote** on the overview or in All enquiries to open the most recent failure. Inside a comparison the switch selects a receipt. The customer brief stays the same. The Sales panel shows whether that quote reached Sales and which specifications arrived. On phones the Sales panel appears first.

Expand **Compare both receipts field by field** to see what Studio received alongside the original form and the Sales receipt. Unsaved notes stay separate while switching receipts.

The desk theme expands from the sun or moon button. The routing switch folds an envelope over the page, identifies the route, then reveals the selected version. Browsers with reduced motion enabled skip both effects. In browsers without View Transitions the controls still work without the envelope animation.

Use the stage filters above Recent enquiries to see the latest six receipts in that stage. View all carries the filter to the full list. Sales and Studio in the navigation open the corresponding inboxes.

### Other checks

The opening advances every eight seconds. Scroll to change chapters, pause, swipe or use the arrows. Reduced motion disables autoplay and sticky sequencing. The illustrated Sola story links to a rigid box with gold foil preselected. Its workshop and packaging scenes are generated illustrations for the portfolio.

1. Choose Mailers from Packaging. Configure a box, change its size and finish, enter an artwork reference, then continue.
2. Edit the quantity and return to the contact step. Check that the previous choices are still present.
3. Submit with synthetic details and follow the receipt to the [enquiry desk](http://127.0.0.1:4375/desk/). Compare the received brief with the selected values. Change the stage and refresh.
4. Send a general question using [Contact](http://127.0.0.1:4375/contact/). Check the Studio tab. The product request remains in Sales.
5. Visit [Process](http://127.0.0.1:4375/#process) for an interactive fold. The models show approximate proportions and simplified hinges. They are not manufacturing dielines.

## Implementation

### Staff dashboard

[Open the enquiry overview](http://127.0.0.1:4375/desk/). Leave it open and use New quote or Contact form in another tab in the same browser. The desk refreshes on a cross-tab change signal, on focus, and every 15 seconds while visible. The signal contains no enquiry content. New sessions begin with empty inboxes.

Search by name, reference or product and open a row to review the original brief. Each record has a stage and a log of internal notes and transitions saved in WordPress. The initial submission and receipt entries share the timestamp of the single local capture. The avatar name and appearance preference are tab-local. Each browser session has its own portfolio view.

### Storefront and delivery

- Bun bundles React and TypeScript. The theme serves the frontend on WordPress pages. The catalogue, page copy and navigation live in source. The WordPress admin is outside the preview.
- The quotation flow lazy-loads Three.js. Accessible buttons complement dragging. Reduced motion removes easing and a reference image is available without WebGL.
- The must-use plugin validates structured data server-side and selects the destination. The local `pre_wp_mail` hook captures WordPress mail as private enquiry records in SQLite. No SMTP connection, external delivery or actual artwork upload takes place.
- The desk filters records by a random browser-session cookie. Data remains on disk after the cookie expires. Use made-up contact details only. Production would require staff authentication, a retention policy and a real delivery service. Do not expose this runtime to the public.

## Verification

Use Chrome with the local site running.

```sh
bun run check
bun run test
```

The tests cover the two destinations, changed quantities, preserving special characters, status persistence, isolated visitor sessions, invalid inputs, page widths and 3D controls. For a visual check, inspect the first screen, carousel, folding motion, enquiry form and submitted record on desktop and phone sizes.
