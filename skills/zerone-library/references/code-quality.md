# Delivery checks

Apply these checks to the requested work in both editions. Follow existing project tooling and budgets. For reviews, report findings without changing files.

## Image optimization

1. Measure the actual image slots at mobile and desktop widths. Keep originals intact and generate appropriately sized derivatives with the project's image pipeline or available local tools. Avoid upscaling or uploading assets to external converters. If conversion is unavailable, report the unoptimized assets.
2. Compare AVIF and WebP with the original at equivalent display sizes. Choose the smallest supported result that preserves detail, color, transparency and readable text. Inspect crops and compression artifacts on high-density displays where possible. Preserve vector artwork as SVG and use lossless output where needed.
3. Serve responsive candidates with `srcset` and `sizes` or a framework equivalent. Provide a fallback where browser support requires it. Reserve dimensions to prevent layout shifts. Load the primary visible image promptly and lazy-load offscreen images. Check the selected source and bytes transferred on a fresh load at each width.

## SEO and page visibility

- Identify public, private and preview routes before changing indexing. Keep private data out of metadata and public HTML. Respect authentication and use `noindex` where appropriate for private and preview pages. Indexing directives cannot restrict access.
- For public pages, provide distinct titles and descriptions, the correct document language, semantic landmarks, a clear main heading, ordered subheadings and crawlable links. Give informative images meaningful alt text and decorative images empty alt text.
- Use confirmed production URLs for canonical links and Open Graph previews. Omit guessed domains. For separate localized URLs, verify alternate links and localized metadata. Include structured data only for facts present on the page.
- Inspect the initial production HTML and rendered page on direct navigation. Verify status codes, metadata and preview assets. For site-wide work, check robots rules and sitemap entries against intended public routes. Flag any deployment checks that still require a live URL.

## Lean code and performance

- Reuse existing components and styles. Keep app logic separate from managed files. Remove unused starter code introduced by the build, redundant wrappers and duplicate state. Follow the [implementation review](implementation-audit.md#inspect-the-implementation) before removing dependencies or assets. Avoid new abstractions or packages for isolated tasks.
- Run the project's available lint checks alongside its [build and tests](implementation-audit.md#verify-and-report). Inspect the production bundle and cold-load requests for affected routes. Compare initial JS, CSS, image and font sizes with a previous build or budget under equivalent conditions.
- Trace large chunks to [icon imports](icons.md), unused modules, duplicate packages and heavy features. Defer nonessential code where beneficial. Check unused font weights, duplicate requests, layout shifts and interaction delays. Verify that splitting code preserves navigation and loading states.
- Fix avoidable costs in scope, rebuild and repeat the measurements. Report material changes, remaining costs and unverified checks. Distinguish local measurements from real-user performance data.
