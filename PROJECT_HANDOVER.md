# INSHO project handover

Last verified: **29 December 2026**. This describes the files in the current working directory, including uncommitted and untracked work. It is a continuation guide, not a claim that everything is deployed or committed.

## 1. Start here

- **Product:** INSHŌ / Insho by Pavonine, an event design intelligence studio. The website markets design direction, styling, visualization, production documentation, premium print/invitations, and collaborations, and presents an event portfolio.
- **Current stage:** A substantial static marketing frontend is implemented. A separate enquiry backend has reached the attachment-management stage called **Phase 5** in its README and tests. The two are **not connected**.
- **Main unfinished workflow:** The Contact page collects a creative brief and files but deliberately sends nothing. Backend creation, retrieval, editing, and attachment APIs exist; email delivery, return-link delivery/recovery, and the frontend editing experience do not.
- **Architecture:** Static Astro pages plus selected React islands and browser scripts; a separate Node HTTP server with local SQLite and private filesystem uploads. There is no CMS, user-account system, or implemented AI generation service. “Design intelligence” sections currently describe studio capabilities rather than running an AI workflow.
- **Repository state:** Branch `main`; the only recorded commit is `66fb777` (`Initial Insho Branding website`, 21 December 2026). Many later changes are local, including the entire `backend/`, new routes, component libraries, and media. A fresh clone of that commit is not equivalent to this workspace.
- **Working-tree precaution:** Preserve existing changes. Do not reset, clean, overwrite, or stage the whole repository indiscriminately. The old `src/components/home/enables-drum.astro` and `src/data/site-footer.ts` are already deleted in the current work; their absence is intentional in the present implementation.
- **Confidential files:** `backend/.env` and `backend/data/` exist locally. Their contents were not inspected for this handover. Do not put environment values, database records, raw edit tokens, or uploaded files in documentation, chat, commits, or public assets.

For most continuation tasks, read the relevant section below and the small set of files in the change map in section 11. There is no need to begin with a complete codebase scan.

## 2. Runtime, stack, and commands

The root and backend are independent npm packages with separate lockfiles; there is no npm workspace configuration or combined start script.

| Layer | Current implementation |
| --- | --- |
| Frontend | Astro **7.5.2**, TypeScript **6.0.3**, React/React DOM **19.3.1**, `@astrojs/react` **7.1.11** |
| Styling | Tailwind CSS **4.3.5** via `@tailwindcss/vite`, shared CSS variables, scoped Astro styles, page CSS; `clsx` and `tailwind-merge` are available |
| Animation | GSAP **3.15.1** / ScrollTrigger / CustomEase, Lenis **1.3.30**, Framer Motion **15.0.3**, Swiper **14.5.0** |
| Graphics | Three.js **0.188.0**, React Three Fiber **9.8.2**, Drei **10.7.9**, custom WebGL and Canvas code |
| Icons/fonts | Lucide React, Hugeicons, locally bundled Anton for the home footer; main text uses the Aptos/system font stack |
| Backend | Node built-in `node:http`, `node:sqlite` / `DatabaseSync`, filesystem and crypto APIs; ESM TypeScript **7.1.2** compiled with `tsc` |
| Uploads/email | Busboy **1.6.0** handles uploads; Nodemailer **11.4.1** is installed but no mail transport or delivery code is implemented |
| Verification | Astro check/build; backend TypeScript check and native `node:test` HTTP integration tests |

Versions above are the installed/locked versions at handover. Use the lockfiles with `npm ci`; package manifests use version ranges.

The frontend's locked Astro requires **Node >=22.23.4** and **npm >=9.6.5**. The backend also needs a runtime providing `node:sqlite` and `process.loadEnvFile()`. This workspace was verified with **Node v26.15.1 / npm 11.21.3**; no runtime version file or backend `engines` constraint pins that version.

Frontend, from the project root:

```sh
npm ci
npm run dev       # default http://localhost:4321; check printed port
npm run check
npm run build     # writes dist/
npm run preview   # serves the built static site
```

Backend, in a separate terminal:

```sh
cd backend
npm ci
# Only on a fresh setup without .env; do not overwrite an existing file:
test -f .env || cp .env.example .env
npm run typecheck
npm run build
npm start         # default http://127.0.0.1:3001
```

`npm run dev` inside `backend/` runs `tsx watch src/server.ts`. Keep the watcher attached to its terminal; the backend README explicitly says not to use it as a detached server. `npm test` inside `backend/` builds and runs isolated integration tests.

The frontend runs without an environment file or backend connection. Starting only the frontend does not enable enquiry delivery.

## 3. Folder structure

```text
/
├── PROJECT_HANDOVER.md           This continuation guide
├── README.md                     Frontend setup guide; some content is stale (section 10)
├── package.json / package-lock.json
├── astro.config.mjs              Static output, React integration, Tailwind Vite plugin
├── tsconfig.json                 Astro strict config, React JSX, @/* -> src/*
├── components.json               Component-import tooling configuration
├── public/images/
│   ├── about/                    Studio images and paper amphitheatre
│   ├── clients/                  Six client logo PNGs
│   ├── contact/                  Contact hero and footer artwork
│   ├── features/                 Feature scenes, approvals, visualization images
│   ├── home/                     Hero plan, event objects, venue, older footer assets
│   ├── services/                 Service imagery and print/ collateral images
│   ├── showcase/                 Category images, videos, portfolio files, reels/, lanyard/
│   └── insho-*.png, loader-logo.png
├── src/
│   ├── assets/                   Build-imported slideshow PNGs and client filmstrip
│   ├── pages/                    Astro file routes; showcase/[category].astro
│   │                             also design-slideshow.html.ts static HTML endpoint
│   ├── layouts/base-layout.astro Shared document, metadata, header/footer, smooth scroll
│   ├── data/                     Copy, service lists, categories, media IDs, geometry data
│   ├── lib/                      Contact behavior, scrolling, WebGL/Canvas, diagram logic
│   ├── components/
│   │   ├── common/               Header, footer, shared service drum
│   │   ├── home/, about/         Original pages and graphics
│   │   ├── services/, features/  Marketing page sections; services/craftsman/ diagram parts
│   │   ├── showcase/             Portfolio sections, reels, masonry, optional lanyard
│   │   ├── contact/, client-tally/
│   │   ├── react-bits/           LogoLoop and Masonry implementations
│   │   ├── codrops/              Embedded slideshow, standalone scene, upstream references
│   │   ├── skiper/               Approval carousel and upstream reference
│   │   └── podie/                Focus Pull Carousel, Gravity Wall, demos/originals
│   ├── styles/                   Tokens, base/utilities, page styles, craftsman, glass icons
│   └── licenses/                 Imported third-party component/dependency notices
├── backend/
│   ├── README.md                 Detailed Phase 5 attachment API and recovery notes
│   ├── package.json / package-lock.json / tsconfig.json
│   ├── .env.example              Non-secret database/upload path example
│   ├── .env                      Local private configuration; ignored
│   ├── src/
│   │   ├── server.ts             Environment loading, routing, startup/shutdown
│   │   ├── config/database.ts    SQLite connection and automatic schema creation
│   │   ├── config/limits.ts      Upload/JSON limits, service IDs, token lifetime
│   │   ├── routes/enquiry.routes.ts
│   │   ├── services/enquiry.service.ts
│   │   ├── types/enquiry.ts
│   │   └── utils/                JSON/multipart parsing, auth/token helpers, private storage
│   ├── test/attachments.test.mjs Isolated HTTP, database, filesystem integration suite
│   ├── data/                     Private live/local SQLite and uploads; ignored
│   └── dist/                     Generated backend JavaScript/maps; ignored
├── review/                       Existing desktop/mobile screenshot references
├── dist/                         Generated static site; ignored
├── .astro/                       Generated Astro state/types; ignored
└── .wrangler/                    Local Cloudflare tooling state; currently untracked
```

Do not edit generated `dist/` or `.astro/` files. Third-party `originals/`, `upstream/`, and `*.txt` snapshots are reference material; the adjacent live `.tsx`/`.jsx`/`.astro` files are what the site imports. Preserve the notices in `src/licenses/` when modifying imported components.

## 4. Routes and completed frontend work

All routes are statically generated. The current build produces **14 pages plus `/design-slideshow.html`**.

| Route | Implemented content and interactions | Main files |
| --- | --- | --- |
| `/` | Session-aware loader, plan unroll/scroll annotations, illustrated venue scene, five-event tab carousel with perspective interaction, service drum, home-only particle footer wordmark | `src/pages/index.astro`, `components/home/`, `data/hero-marks.ts`, `data/event-types.ts`, `data/enables.ts` |
| `/about/` | Studio opening and paper amphitheatre image, moodboard story, principles, animated closing portal | `src/pages/about.astro`, `components/about/`, `data/about.ts`, `data/about-portal.ts` |
| `/services/` | Hero/navigation, design studio, print-image selector synchronized with an embedded service drum, Custom Craftsman diagram, production stages, closing | `components/services/`, `data/services.ts`, `data/craftsman.ts`, `styles/services.css`, `styles/craftsman.css` |
| `/features/` | Reference-to-direction slideshow, visualization views, documentation, approval carousel, production collaboration, reference-led workflow, closing | `components/features/`, `data/features.ts`, `styles/features.css` |
| `/showcase/` | Category navigation, wedding/corporate/conference/hospitality/live-entertainment sections, two further category teasers, seven-step design journey, closing | `components/showcase/`, `data/showcase.ts`, `styles/showcase.css` |
| `/showcase/[category]/` | Seven generated category routes, tailored hero layouts, highlights, reel carousel/player, filterable masonry portfolio/lightbox, related categories, enquiry CTA, media dialog | `src/pages/showcase/[category].astro`, `data/showcase-details.ts`, `data/showcase-reels.ts`, `styles/showcase-detail.css` |
| `/client-tally/` | Filmstrip artwork and five alternating scrolling logo rows using six client brands | `src/pages/client-tally.astro`, `components/client-tally/client-logo-wall.jsx`, `react-bits/logo-loop/` |
| `/contact/` | Contact hero, creative brief fields, optional primary service division, required-field validation, attachment selection/removal, honest unavailable-delivery message, disabled recovery control | `components/contact/`, `lib/contact-form.ts`, `lib/contact-enquiry.ts`, `data/contact.ts`, `styles/contact.css` |
| `/design-slideshow.html` | Self-contained slideshow document with three build-inlined images, used in a sandboxed iframe on Features | `src/pages/design-slideshow.html.ts`, `components/codrops/slideshow-animations/` |

### Category and media mapping

`getStaticPaths()` uses the keys of `src/data/showcase-details.ts`. Keep navigation, keys, media paths, category labels, and contact category options aligned.

| Route slug | Current displayed title | Media folder / fallback |
| --- | --- | --- |
| `weddings` | Weddings | `weddings` |
| `corporate` | Corporate | `corporate` |
| `conferences` | Conferences | `conferences` |
| `hospitality` | Hospitality | `hospitality` |
| `lifestyle-experiential-entertainment` | Lifestyle, Experiential & Entertainment Events | Reuses `hospitality` images, video, and reel IDs through `mediaCategory` |
| `private-cultural-community` | Private, Cultural & Community Events | Reuses `weddings` images, video, and reel IDs through `mediaCategory` |
| `print-collateral` | Concerts, Festivals & Live Entertainment | Still uses `print-collateral` assets and substantial print-oriented copy |

Category media normally contains `category.webp`, `cover.jpg`, `video.mp4`, and `portfolio-1.jpg` through `portfolio-4.jpg`, plus hero-specific images. Reel IDs in `showcase-reels.ts` map to matching `.jpg` and `.mp4` files in `public/images/showcase/reels/`. Categories without a reel list use category video/portfolio fallbacks.

The active detail gallery is `showcase-masonry-gallery.jsx` using React Bits Masonry. The Gravity Wall wrapper and its imported implementation remain in the repository but are not used by the current category page. The Lanyard component remains imported behind a hero branch that none of the seven current categories reaches. Do not assume either is currently visible.

Home event objects currently have **no `modelUrl` configured**. They use images transformed by `lib/event-art-viewer.ts`. Its optional dynamic `ModelViewer.jsx` path supports GLTF/GLB, FBX, and OBJ when a URL is supplied; this does not mean the current home venue is a live 3D model. The venue section is an image with CSS scroll effects.

## 5. Frontend design rules to preserve

These rules describe the implemented visual language and behavior. There is no separate formal design specification or `AGENTS.md` in the inspected project; do not treat inferred design choices as undocumented user mandates.

### Brand, typography, and layout

- Use `src/styles/tokens.css` as the primary source of shared values. Core colors: navy/deep **`#000142`**, cyan **`#84d4f0`**, pearl **`#e6e8ec`**, lilac **`#c9c3f2`**, iris cyan **`#62bfe6`**, script blue **`#2e7be6`**, white, and soft ice/footer gradients.
- The global body defaults to navy/white; most page wrappers explicitly use white/deep text. Keep page-specific background transitions into the pale blue footer.
- Main font: **`'Aptos', 'Segoe UI', system-ui, sans-serif`**. Aptos is not bundled, so rendering varies by platform. Anton is bundled for the home particle wordmark; serif accents exist locally. Do not replace the main font system accidentally when editing a vendor component.
- Global `h1`/`h2` use light weight `300`, line-height `1.08`, and tight negative tracking. Local section headings use fluid `clamp()` sizes; small labels use uppercase and wider tracking. Preserve the large editorial hierarchy and generous whitespace.
- Desktop gutter: `--gutter: clamp(1.5rem, 9vw, 10rem)`; `--header-inset` follows it, changing to `3vw` at <=48rem. Most page wrappers add a minimum inset of `1.25rem`. Align new sections with existing page inset variables.
- Artwork is central: pale blue florals, sketches, architectural arches, paper/material imagery, and soft masks blending images into white. Keep aspect ratios, intrinsic dimensions, intentional crop/mask treatment, and responsive image sources.
- Shared fixed white header uses the wordmark and text navigation, a subtle hover magnification effect, and active-link underline. It wraps navigation on narrow screens rather than using a hamburger. It hides near the footer and remains visible when focused.
- Shared footer contains brand, Explore, and conversation links. The particle “inshō” and Back to top control appear only on Home. Contact adds its own floral closing treatment.
- Favor scoped component CSS and page CSS under the existing page wrapper. Tailwind is available, but existing pages are primarily custom CSS. Avoid introducing global vendor styles that change unrelated routes.

### Responsive behavior and accessibility

- Existing mobile layout changes commonly occur at **720px / 760px**, with component-specific intermediate breakpoints. Stack overlapping hero art/copy and multi-column forms/grids appropriately; do not force one breakpoint across all components.
- Existing screenshots cover desktop **1440px** and mobile **375/390/393/430px** for Services, Features, Showcase, and Contact, depending on the page. Use `review/` as a visual reference, not proof of a current browser test.
- Preserve semantic headings, image alt text, button/link labels, focus outlines, live status announcements, `aria-selected`/`aria-current`/`aria-pressed`, and the hidden accessible lists in animated controls. Inactive event panels are made inert.
- Keep touch controls usable and vertical scrolling available; existing interactive viewers use `touch-action: pan-y`. Keep native form and dialog keyboard behavior.
- Respect `prefers-reduced-motion` in both CSS and JavaScript. Global CSS shortens animations/transitions, but it does not disable GSAP, WebGL, or video automatically. Existing helpers check the preference explicitly; retain usable static fallbacks.
- Treat support for CSS masks, `:has()`, `svh`/`dvh`, view timelines, WebGL, and fullscreen as progressive enhancements. The venue view-timeline animation is guarded by `@supports`.

### Animation and interaction contracts

- `lib/smooth-scroll.ts` owns the singleton Lenis instance (`lerp: 0.085`, `wheelMultiplier: 0.9`, `syncTouch: false`) and integrates it with the GSAP ticker/ScrollTrigger. `holdScroll()` coordinates scroll locking. Reuse it rather than adding a second scrolling controller.
- Home loader uses session key `insho:loader-seen` and signals completion through `lib/loader-signal.ts` (`insho:loader-done` and a root data attribute). Hero intro waits for it before releasing the scroll lock. To review the initial loader, clear that key or use a fresh browser session.
- Home hero dynamically imports the custom plan cloth shader, skips it on low-tier devices, and falls back to image/CSS animation. `device-tier.ts` considers reduced motion, memory, CPU cores, and pointer type; DPR limits are high=2, mid=1.5, low=1 where applied.
- `common/service-drum.astro` is shared by Home and Services. Its `embedded` mode drives the print selector via bubbling `servicechange` events with `{ index, name }` and `data-active-index`. Preserve this contract when changing either side.
- Custom Craftsman is independent HTML/SVG over cropped image regions, not a single flattened screenshot. Crops live in `data/craftsman.ts`; connectors use layout offsets and `lib/craftsman-geometry.ts`, so hover transforms do not move endpoints. Desktop assembles during scroll entry **without pinning**; mobile uses brief reveals and hides connectors. Resize/font changes refresh geometry. Keep cleanup in `initCraftsman()`.
- Features slideshow uses a static iframe with `sandbox="allow-scripts"`, lazy loading, and `no-referrer`. Its three PNGs are imported with `?inline` and substituted into the HTML at build time, allowing the sandboxed document to render without same-origin access. The apparent `/images/features/design-slide-*.png` placeholders are replaced; they are not missing public assets to recreate.
- Showcase overview videos load on selection, expand the section, expose sound/back controls, and coordinate playback/scroll state. Detail reels use Focus Pull Carousel plus `reel-player.tsx`, which attempts playback, falls back to muted playback if blocked, and pauses on vertical scroll. Preserve visibility, exit, focus, and autoplay fallback behavior when adjusting media.
- For new observers, animation loops, or GPU resources, provide lifecycle cleanup and fallbacks. Some older helpers are page-lifetime scripts; the app currently uses ordinary document navigation, not Astro's ClientRouter. Adding client navigation requires a separate lifecycle audit.

## 6. Backend configuration and persistence

### Configuration actually read by the server

`backend/src/server.ts` calls `loadEnvFile()` before dynamically importing database/routes. Run from `backend/` so the expected `.env` and relative paths resolve correctly. The current startup expects a `.env` file to exist; setting shell variables alone does not skip that call.

| Variable | Default in code | Notes |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Local-only binding unless explicitly configured otherwise |
| `PORT` | `3001` | Separate from Astro's dev server |
| `DATABASE_PATH` | `./data/enquiries.db` | Resolved against the backend process working directory |
| `UPLOAD_DIRECTORY` | `./data/uploads` | Resolved against the backend process working directory; must stay private |

`.env.example` contains only the two non-secret data/upload path defaults. No SMTP variables are currently consumed by source code. Configure future credentials privately; never add them to frontend code, public build variables, or this file.

The HTTP server has request timeout **120s**, headers timeout **15s**, keepalive timeout **5s**, default JSON responses with `no-store` and `nosniff`, and SIGINT/SIGTERM shutdown that closes HTTP then SQLite. It logs method/path without query strings or authorization. Health checks query SQLite.

### Database schema

`config/database.ts` opens a synchronous SQLite connection, creates the containing directory, enables **WAL**, **foreign keys**, and **5000ms busy timeout**, then creates missing tables/indexes on startup. There is no migration framework or external database service.

| Table | Purpose / important columns |
| --- | --- |
| `enquiries` | UUID `id`, `client_email`, JSON-valid `form_data`, unique `edit_token_hash`, expiry epoch milliseconds, integer `revision`, creation/update timestamps |
| `attachments` | UUID `id`, `enquiry_id` FK with cascade delete, original/stored names, MIME, byte size, private storage path, creation timestamp; stored filename unique |
| `attachment_cleanup` | Stored filename/path queue for durable deletion after metadata removal; created automatically without rewriting existing records |

Indexes exist on attachment enquiry ID and client email. Preserve existing databases and uploads together; the database stores file paths, so moving the upload directory alone can invalidate downloads. With WAL enabled, use a consistent SQLite backup method or stop the service for a coordinated database/files backup; do not copy only a live main DB file and assume it is complete.

### Enquiry validation and compatibility

Backend `ContactEnquiry` requires `name`, `email`, and `message`. Company/phone, enquiry types, event details, and additional fields are optional. Name max=150 characters, email=254, message=20,000, company=200, phone=50. Strings are trimmed where applicable and email format is checked.

Flexible JSON permits nested finite numbers, booleans, null, strings, arrays, and plain objects. Limits: string length 20,000, 100 keys per object, 100 items per array, depth 8, total nodes 5,000, serialized enquiry <=1 MiB. Prototype-related/invalid keys are rejected. Unknown top-level fields are preserved under `additionalFields`; do not discard these when editing existing records.

`enquiryTypes` accepts up to 20 nonempty strings, each <=100 characters, deduplicated. Although `config/limits.ts` declares the seven frontend service IDs, backend validation currently does **not** enforce membership in that list or require a selection. This permissiveness is current behavior, not an undocumented guarantee that a category is mandatory.

### Edit authorization and revisions

- Each creation generates one random 32-byte token represented as 64 hex characters; only its SHA-256 hash is stored. Expiry is **30 days**, represented as epoch milliseconds.
- Public creation responses deliberately omit the token. The service returns it internally for a future email step; do not expose it in the API or logs to make frontend integration easier.
- All edit/attachment operations authenticate using `Authorization: Bearer <edit-token>`. The enquiry UUID is not authorization. Missing, malformed, unknown, or expired tokens return 401.
- Editing requires the complete `{ enquiry, revision }`, not a partial field patch. The email owner cannot change; case-only changes normalize back to the stored address. Creation time, UUID, token, and attachments are preserved.
- Successful form edits, attachment additions, and removals share and increment the same revision. A stale revision returns 409. Retrieve current data and reconcile before retrying; a rejected attachment upload must be uploaded again.
- Attachment mutation rechecks authorization, revision, and aggregate limits within synchronous `BEGIN IMMEDIATE` transactions. Do not introduce `await` work while these transactions are open.

## 7. API contract and uploads

There is no frontend API proxy, CORS configuration, or API base-URL environment variable yet. These routes belong to the separate backend server, not Astro.

| Method | Path | Request / success |
| --- | --- | --- |
| GET | `/api/health` | 200 with status/database/timestamp; 503 if DB check fails |
| POST | `/api/enquiry` | JSON enquiry directly, or multipart as below; 201 with `success`, `message`, `enquiryId`, `revision: 1`, `createdAt`, `attachmentCount`; no token |
| GET | `/api/enquiry/edit` | Bearer token; 200 with `enquiryId`, complete `enquiry`, attachment summaries, `revision`, timestamps, `tokenExpiresAt`, `success` |
| PATCH | `/api/enquiry/edit` | Bearer token; JSON `{ "enquiry": { ...completeEnquiry }, "revision": 1 }`; 200 with updated ID/revision/time and message |
| GET | `/api/enquiry/attachments/:id` | Bearer token; streams owned file as download |
| POST | `/api/enquiry/attachments` | Bearer token; multipart `revision` plus one or more `attachments`; 200 with updated attachment summaries/revision/time |
| DELETE | `/api/enquiry/attachments/:id` | Bearer token; JSON `{ "revision": 2 }`; 200 with remaining attachments/revision/time |

Multipart creation has exactly one text field **`enquiry` containing JSON**, plus repeated **`attachments`** file fields. Multipart attachment addition instead has exactly one text field **`revision` containing a JSON positive integer**, plus repeated `attachments`. Passing each visual form input as an individual multipart field will fail. Let browser `FormData` set its own multipart boundary.

Example creation payload shape, using fictional data only:

```json
{
  "name": "Example Client",
  "email": "client@example.test",
  "message": "Event design brief",
  "enquiryTypes": ["event-design"],
  "eventDetails": {
    "eventName": "Example celebration",
    "eventTheme": "Blue garden",
    "setting": "Indoor",
    "eventDate": "2027-02-01",
    "eventType": "Personal",
    "eventTime": "Night",
    "eventCategory": "weddings",
    "eventFormat": "Reception",
    "deliveryApproach": "Custom Crafted"
  }
}
```

Attachment summaries expose only `id`, `originalName`, `mimeType`, `size`. Limits are **five total files**, **10 MiB each**, **50 MiB aggregate**; supported extensions JPG/JPEG, PNG, WebP, PDF. JSON bodies/fields max=1 MiB; multipart total request allowance adds 64 KiB overhead. Extension, MIME, nonzero size, and basic magic-byte signatures are checked server-side. These checks are not a malware scanner or complete document decoder.

Private upload directories are created with mode `0700`, files with exclusive creation and mode `0600`, using UUID filenames. Never publish the directory through Astro or a static route. Downloads validate ownership, UUID, managed filename/path, no final symlink, matching descriptor/inode, and regular-file status. They use sanitized ASCII plus UTF-8 download filenames, actual file length, stored MIME, `no-store`, and `nosniff`; disconnects close descriptors/streams.

Common failures: 400 invalid data/revision/multipart contract; 401 edit authorization; 404 unknown/unowned/unavailable attachment; 409 revision conflict; 413 size/count; 415 content/file type/signature; 405 unsupported methods with `Allow` on enquiry/edit/attachment routes. Unexpected failures return generic 500 responses without storage details. A streaming failure after headers closes the connection instead of returning JSON.

Removal atomically deletes metadata, queues cleanup, and increments revision before unlinking the physical file. Failed physical deletions remain queued and retry at startup and after later removals. Missing files count as cleaned. Never unlink a still-referenced file manually. Rejected uploads are cleaned immediately, but abrupt process termination during an unfinished upload can leave unreferenced files; the cleanup queue intentionally does not sweep arbitrary files.

## 8. Previous technical decisions and their evidence

Only the initial site snapshot is committed, and there is no separate decision log. The following are decisions embodied in current source or explicit comments/READMEs; earlier conversations and additional historical rationale are unavailable.

| Decision | Consequence / source |
| --- | --- |
| Keep the marketing site static | `astro.config.mjs` uses `output: 'static'`; no SSR adapter or Astro API runtime. The `.html.ts` slideshow endpoint is generated at build time. |
| Use Astro for content and React selectively | Page composition stays in `.astro`; carousels, galleries, logos, and optional 3D use islands (`client:load` / `client:visible`) or dynamic imports. |
| Keep content and media metadata in typed data modules | Edit those modules for copy/category changes rather than duplicating values across templates. Some section copy remains inline; inspect its component when absent from data. |
| Consolidate the drum and footer | Shared `common/service-drum.astro` replaces the deleted home-only drum. The current footer owns its content and navigation; deleted `data/site-footer.ts` is no longer its source. |
| Use image-based event previews with an optional model extension | Current event data supplies no model URLs; optional 3D can be enabled later without replacing the image fallback architecture. |
| Keep the third-party slideshow isolated and self-contained | Sandboxed iframe plus inline images/dependencies prevents its global CSS/JS from affecting the page. Preserve license/reference files. |
| Compose Custom Craftsman from live layout elements | HTML cards/SVG connectors remain responsive, focusable, and independently animated; no desktop pin spacer is used. |
| Preserve flexible future enquiry fields | Backend validates bounded JSON and stores unknown fields under `additionalFields`; full edits must round-trip them. |
| Use local SQLite and private files | The backend needs a persistent Node host and storage, not a static-only host or an ephemeral filesystem. |
| Hash edit tokens and withhold them from creation responses | Email is the planned delivery channel. The missing delivery phase does not authorize public token exposure. |
| Use one revision across form and attachment changes | Optimistic concurrency protects both surfaces; the UI must handle 409 and refresh/reconcile. |
| Commit metadata before physical deletion, with a durable queue | Database failures leave referenced files intact; filesystem failures can be retried safely. See backend README. |

`components.json` is import-tool configuration, not evidence of a complete shadcn component system. Aliases such as `@/lib/utils`, `@/components/ui`, and `@/hooks` are declared there but those paths are not currently implemented.

## 9. Pending work and suggested continuation order

This is a source-derived backlog, not an external issue tracker or a new implementation authorization. Resolve product choices with the user when undertaking them.

1. **Complete enquiry delivery integration.** Start with `lib/contact-enquiry.ts`; replace the preview-only `submitEnquiry()` return contract, then update `contact-form.ts` to handle 201, validation errors, attachment errors, network failures, and success without losing user input on failure. Use the JSON/multipart contract in section 7. The current `Promise<{ available: false }>` type cannot express a success response and must change along with its caller.
2. **Choose API hosting/origin and connect it.** A same-origin reverse proxy for `/api/*` fits the static frontend; another origin needs explicit CORS/preflight and deployment configuration. Local `4321` and `3001` are different origins. No current proxy/CORS configuration makes a direct cross-origin fetch work automatically.
3. **Implement email delivery and edit-link delivery.** Nodemailer is only installed. Add private transport configuration and agreed recipient/templates, then deliver the internally generated token through the intended private return-link flow. Decide failure/retry behavior: enquiry creation commits before a future mail step, so blindly retrying public POST after a mail failure could create duplicates.
4. **Implement return-link editing and recovery.** No frontend edit route, token-consuming UI, recovery/resend API, or token rotation/reissue flow exists. “Resend my link” is visibly disabled. Build retrieval, full-object edits, attachment download/add/remove, expiry messaging, and revision-conflict handling against the existing APIs.
5. **Reconcile form requirements and contracts.** Decide whether primary service selection is optional, whether multiple categories return, and whether company/phone inputs return. Align frontend, backend, and README rather than restoring the old description by assumption. Add frontend max lengths/user-facing server-error handling when integrating.
6. **Finish category content/media.** Resolve the `print-collateral` live-entertainment naming/content mismatch and replace shared inspiration media for the two new categories if distinct portfolios are intended. Preserve working slugs until redirects and asset migration are deliberately planned.
7. **Prepare deployment operations.** Select final domains, configure canonical metadata, persistent backend storage, private backups, service supervision, TLS/reverse proxy, and recovery procedures. Decide public enquiry abuse controls before exposing the create endpoint. None of those operational features is implemented here.
8. **Review performance and browser behavior.** Measure network/media cost, large graphics chunks, mobile scrolling, reduced motion, video/fullscreen interactions, and optional graphics fallbacks. Optimize based on current route usage before removing apparently unused libraries/components.
9. **Preserve and commit local work deliberately.** Include intended source/assets/licenses and lockfiles; exclude private configuration/data, generated builds, local tooling state, and any review images not intended for version control. Update README after behavior is settled.

## 10. Known issues, gaps, and verification status

### Confirmed behavior/gaps

- **No frontend delivery:** `submitEnquiry()` always resolves `{ available: false }` and performs no request. Files remain only in the in-memory browser selection and are lost on navigation/reload. There is no draft persistence or success/edit-link screen.
- **Frontend README is partially outdated:** It still describes a required category checkbox group, optional company/phone inputs, and only five showcase detail categories. The actual form has an **optional single service-division select**, no mounted `contact-service-options.astro` checkbox component, no company/phone inputs, and requires **Event Name** through native form validation. The serializer still supports company/phone and the old checkbox pattern, and the site generates seven categories.
- **Frontend/backend required-field difference:** The browser requires Event Name; the backend requires name/email/message but treats event details as optional. Service IDs are filtered by the frontend while the backend accepts other bounded strings. Decide which requirements to standardize before enforcing more fields server-side.
- **Backend email gap blocks normal client editing:** The public create response does not reveal the edit token, and no email delivers it yet. Integration tests provision tokens only in their isolated fixture DB; do not copy that mechanism into the application.
- **Category content mismatch/reuse:** `print-collateral` displays a live-entertainment title while retaining print assets, portfolio entries, and CTA copy. Two additional categories intentionally use `mediaCategory` aliases. Treat these as content follow-up, not broken route generation.
- **Production domain/SEO incomplete:** Services, Features, Showcase, and Contact contain `insho-branding.pages.dev` canonical declarations/fallbacks. Astro `site` is unset. Shared metadata includes title/description; full canonical/OG coverage is not global, and no sitemap/robots implementation is present in source. Centralize/configure this when the production domain is confirmed.
- **Large build/media footprint:** Production build warns about chunks over 500 kB. The current largest minified JS file is the Three.js module at roughly **736 KiB**, with ModelViewer about **354 KiB**; these are file sizes, not measured initial-route transfer sizes. Local `public/images/` uses about **206 MiB**, of which Showcase is about **195 MiB** and reels about **130 MiB**. Static hosting/media limits need checking against the chosen deployment.
- **Testing coverage limits:** No frontend automated browser/unit suite, lint script, or checked-in CI workflow is configured. Type checking/building do not prove animations, mobile layouts, uploads through the future frontend, or email work in a browser.
- **Lifecycle and platform follow-up:** Some older page scripts retain observers/listeners for the document lifetime. Optional Drei environment presets/model loading may need external resources if enabled. Aptos depends on system availability. Fullscreen, WebGL, masking, and viewport effects need target-browser review.
- **Backend operational gaps:** No CORS/OPTIONS implementation, rate limiting, CAPTCHA, mail delivery/retry queue, idempotency key, upload crash-orphan sweep, scheduled cleanup, retention policy, or admin interface is implemented. Cleanup retries are startup/removal-triggered. Existing signature checks inspect headers only.
- **Tooling noise:** Root TypeScript includes backend files because its include is broad. `.wrangler/` and `review/` are untracked in the current workspace and are not explicitly ignored by the root rules. Check contents before any future commit; local tool state can contain data unsuitable for version control.

### Checks run for this handover

| Check | Result |
| --- | --- |
| Root `npm run check` | Passed: 129 files, **0 errors, 0 warnings, 3 hints** |
| Root `npm run build` | Passed: **14 pages** plus generated slideshow HTML; large-chunk warning described above |
| Backend `npm run typecheck` | Passed |
| Backend `npm test` | Passed: **21 tests**, 0 failures, including the parent integration test |

The three Astro hints are an unused `writeFileSync` import in `backend/test/attachments.test.mjs` and two suggestions to convert promise-based functions to async in `home-loader.astro`. They were not changed during this documentation task.

The backend suite builds the server, binds temporary localhost ports, uses a temporary SQLite DB/uploads directory, seeds test-only authorization, and removes its own temporary data. It does not modify `backend/data/`. In a restricted execution environment, localhost binding may require permission: the initial sandboxed run failed with `listen EPERM`; rerunning with permitted localhost access passed. This was an environment restriction, not an API failure.

Covered scenarios include JSON creation/editing, token expiry/ownership, PNG/PDF byte integrity, safe filename headers, traversal/symlink/non-regular-file rejection, upload type/size/count limits, concurrent modifications, injected DB failures, rollback cleanup, durable deletion recovery on restart, aborted uploads, disconnected downloads, and DB/filesystem consistency.

No new browser or visual QA was performed for this handover. Existing screenshots in `review/` predate this check; no production deployment, email send, or real enquiry submission was performed. Verification regenerated ignored build artifacts but did not change application source or private data.

## 11. Fast change map and continuation checklist

| Intended change | Read/edit first |
| --- | --- |
| Connect submission | `src/lib/contact-enquiry.ts`, `src/lib/contact-form.ts`, `backend/src/routes/enquiry.routes.ts`, sections 6–7 above |
| Change enquiry UI/fields | `src/components/contact/contact-enquiry-form.astro`, `src/data/contact.ts`, serializer, backend types/validator |
| Change file limits/types | `src/data/contact.ts`, `backend/src/config/limits.ts`, `backend/src/utils/multipartParser.ts` (has its own extension/MIME map), tests |
| Add email/link workflow | Backend route's internal `CreatedEnquiry`, `utils/token.ts`, `services/enquiry.service.ts`, new private mail configuration/service |
| Change edit or attachment behavior | `backend/src/services/enquiry.service.ts`, routes, `utils/attachmentStorage.ts`, `test/attachments.test.mjs`, backend README |
| Change navigation/brand/footer | `src/data/navigation.ts`, `components/common/site-header.astro`, `site-footer.astro`, `data/contact.ts` for enquiry links |
| Change global look | `src/styles/tokens.css`, `base.css`, then relevant scoped/page styles |
| Change Home intro/graphics | `components/home/home-loader.astro`, `hero-plan-scroll.astro`, `lib/loader-signal.ts`, `plan-scroll-cloth.ts`, `data/hero-marks.ts` |
| Change event objects/carousel | `data/event-types.ts`, `components/home/event-types.astro`, `lib/event-art-viewer.ts`; ModelViewer only if model URLs are added |
| Change print selector | `data/services.ts`, `services/premium-print-invites.astro`, `common/service-drum.astro` |
| Change Craftsman diagram | `data/craftsman.ts`, `services/craftsman/`, `lib/craftsman.ts`, `lib/craftsman-geometry.ts`, `styles/craftsman.css` |
| Change Features slideshow | `features/design-intelligence.astro`, `codrops/slideshow-animations/index.tsx`, `scene-document.ts`, `pages/design-slideshow.html.ts`, `assets/features/` |
| Change approval carousel | `components/features/approval-intelligence.astro`, `components/skiper/skiper48/`, `data/features.ts` |
| Add/change showcase category | `data/showcase.ts`, `data/showcase-details.ts`, `data/showcase-reels.ts`, `pages/showcase/[category].astro`, corresponding public media directory |
| Change portfolio/reels | `showcase-masonry-gallery.jsx`, `react-bits/masonry/`, `showcase-reels.tsx`, `reel-player.tsx`, Focus Pull Carousel implementation |
| Change client logos | `components/client-tally/client-logo-wall.jsx`, its CSS, `public/images/clients/` |
| Change hosting/metadata | `astro.config.mjs`, page head slots/canonical declarations, backend host/data config; no current deploy pipeline to update |

Before editing, inspect `git status --short` and the focused files above. Keep frontend and backend payload/limit changes synchronized. After a frontend change, run the root check/build and review affected routes at desktop/mobile sizes and reduced motion. After a backend change, run its typecheck/tests against temporary data. Read the backend README before changing storage or cleanup semantics.

For the static frontend, the existing deployment guide suggests Cloudflare Pages with build command `npm run build`, output directory `dist`, and project root containing the frontend `package.json`. That is documented guidance, not evidence of a verified live deployment. The backend requires separate persistent Node hosting and private writable storage; do not publish `backend/data/` with the static site or assume this Node/SQLite server runs unchanged as a Cloudflare Worker.

Keep this handover updated when delivery becomes real, category naming changes, hosting is chosen, or local work is committed. In particular, remove the preview-only status only after the actual end-to-end workflow has been implemented and verified.
