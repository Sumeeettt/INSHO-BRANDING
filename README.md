# Insho by Pavonine

Insho is an event design intelligence studio. This website presents its event design, visualization, production documentation, and print services. It also showcases wedding, corporate, conference, hospitality, and print work.

The site uses Astro to generate static pages. Interactive sections use browser scripts and React components for scroll animations, 3D scenes, galleries, and video reels.

## Getting started

Use Node.js 22.23.4 or newer and npm 9.6.5 or newer, as required by the locked Astro version. Git is needed to clone the repository.

If you already have the project open, run the commands from the project root. For a fresh checkout, use the configured GitHub repository with an account that has access.

```sh
git clone git@github.com:Sumeeettt/INSHO-BRANDING.git
cd INSHO-BRANDING
npm ci
npm run dev
```

Open <http://localhost:4321>. Astro prints the actual URL if the default port is unavailable. The current static site runs without an environment file, database, or API credentials.

This README describes the current workspace. A fresh clone contains the files committed to the branch you clone, so additional pages and media described here will appear there once their changes are committed and pushed.

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the exact dependency versions in `package-lock.json`. |
| `npm run dev` | Starts the development server with live updates. |
| `npm run check` | Checks Astro and TypeScript diagnostics. |
| `npm run build` | Generates the production site in `dist/`. |
| `npm run preview` | Serves the production build locally after `npm run build`. |

## Pages

| Route | Content |
| --- | --- |
| `/` | Animated opening, architectural plan, 3D venue visualization, event types, and service navigation. |
| `/about/` | Studio story, moodboard, and design principles. |
| `/services/` | Event design studio, premium print and invitations, design intelligence, and production workflow. |
| `/features/` | Visual direction, visualization, documentation, approvals, and production collaboration. |
| `/showcase/` | Portfolio categories and the design journey from brief to outcome. |
| `/showcase/weddings/`, `/showcase/corporate/`, `/showcase/conferences/`, `/showcase/hospitality/`, `/showcase/print-collateral/` | Category detail pages with tailored content and media. |
| `/client-tally/` | Client and collaborator logos in five scrolling rows. |
| `/contact/` | Project enquiry form with category selection, input validation, and attachment selection. |
| `/design-slideshow.html` | Generated HTML document for the embedded design slideshow on Features. |

## Stack and project structure

- Astro and TypeScript define routes, layouts, page sections, and content. React handles selected interactive components.
- Tailwind CSS and custom CSS provide styling. Shared colours, typography, and spacing live in `src/styles/tokens.css`.
- GSAP, Lenis, Framer Motion, and Swiper support animation, smooth scrolling, and carousels.
- Three.js, React Three Fiber, and Drei support 3D interactions. The device-tier helper uses reduced-motion preference and device capabilities to select rendering settings where applied.

```text
astro.config.mjs     Astro, React and Tailwind configuration
public/images/       Static branding assets, photos, models and media
src/
  assets/            Assets imported into the build
  components/        Page sections, shared UI and interactive components
  data/              Copy, navigation, service options and showcase data
  layouts/           Shared document layout, metadata, header and footer
  lib/               Browser logic for scrolling, graphics and the contact form
  licenses/          Third-party component license notices
  pages/             File-based routes and the generated slideshow endpoint
  styles/            Design tokens, shared CSS and page-specific styles
review/              Local desktop and mobile review screenshots
dist/                Generated production files
```

## Updating the site

| To update | Start here |
| --- | --- |
| Navigation, branding, or shared metadata | [Navigation](src/data/navigation.ts) and [base layout](src/layouts/base-layout.astro), with the shared header and footer in `src/components/common/`. |
| Home plan annotations, event types, or venue configuration | [Hero marks](src/data/hero-marks.ts), [event types](src/data/event-types.ts), and [venue scene](src/data/venue-scene.ts). |
| About, Services, or Features content | The corresponding page in `src/pages/`, section components in `src/components/`, and matching file in `src/data/`. |
| Showcase categories or detail content | [Showcase data](src/data/showcase.ts), [detail data](src/data/showcase-details.ts), and the dynamic category page in `src/pages/showcase/`. |
| Showcase reels | [Reel data](src/data/showcase-reels.ts) and `public/images/showcase/reels/`. |
| Enquiry categories and file limits | [Contact data](src/data/contact.ts) and [form behaviour](src/lib/contact-form.ts). |
| Shared typography, colour, or spacing | [Design tokens](src/styles/tokens.css) and [base styles](src/styles/base.css). |

Showcase detail routes are generated from the keys in `showcaseDetails`. Keep each key aligned with its showcase link and media folder under `public/images/showcase/`. Reel IDs map to matching `.jpg` posters and `.mp4` videos under `public/images/showcase/reels/`. For files in `public/`, use root-relative URLs such as `/images/insho-logo.png`.

### Contact enquiries

The form requires a name, email, at least one enquiry category, and a project description. Company and phone are optional. A link such as `/contact/?service=SERVICE_ID#enquiry` can preselect a category using an ID from `src/data/contact.ts`. The form accepts up to five JPG, JPEG, PNG, WebP, or PDF files at up to 10 MiB each.

Enquiry delivery is pending. The [submission handler](src/lib/contact-enquiry.ts) returns an unavailable status, so valid details and selected files stay in the browser. Connect delivery through this handler when a submission endpoint is available.

## Build and deployment

```sh
npm run check
npm run build
npm run preview
```

Preview the home page, navigation, showcase detail pages, slideshow, and contact form before publishing. Check media on mobile and desktop, and exercise reduced-motion behaviour in the animated sections.

The Astro configuration uses static output. Publish the contents of `dist/` at the site root so URLs such as `/images/…` resolve. For Cloudflare Pages, set the project root to the directory containing `package.json`, the build command to `npm run build`, and the output directory to `dist`. Use a Node.js version that meets the project requirements. Several pages reference `insho-branding.pages.dev` in canonical URLs. Update those declarations if the production domain changes.

## Project history and third-party notices

The Git history starts on December 21, 2026, with commit `66fb777` (`Initial Insho Branding website`). That snapshot includes Home and About. The current workspace expands the site with Services, Features, Showcase and its category pages, Client Tally, Contact, and the embedded design slideshow.

See [third-party notices](src/licenses/) for the bundled Codrops slideshow, Skiper carousel, Focus Pull Carousel, and Gravity Wall component notices.
