# Bilim school site templates: handoff

Four designs that a school can pick for its microsite (`<slug>.bilim.biz`):

| Template id | Folder | Look |
|---|---|---|
| `classic` | `classic/` | Manrope, white, soft tint gradient hero, dark footer |
| `smart` | `smart/` | Inter Tight + Inter, grey background, dark bento hero, lime highlights |
| `prestige` | `prestige/` | Playfair Display + Source Sans 3, navy and cream, square corners, gold frame |
| `playful` | `playful/` | M PLUS Rounded 1c, pastel blobs, pill buttons, yellow footer |

**All four use the same pages, the same sections and the same HTML.** Only the theme differs: one CSS file plus four slot components (header, home hero, page header, footer). So you build **one** set of components and switch the theme.

Open any `*/home.html` in a browser to see it. The links between pages work, and the Menu button works at phone width.

## Folder

```
css/base.css            shared layout + component structure (grids, cards, spacing, mobile rules)
css/theme-<id>.css      everything visual for one template (fonts, colours, radii, header/hero/footer)
<id>/home.html          home
<id>/news.html          news list
<id>/article.html       one news post
<id>/events.html        events list
<id>/exams.html         exams list
<id>/gallery.html       albums
<id>/album.html         one album
<id>/contact.html       contact
```

## Pages and sections (identical in every template)

| Route | Content |
|---|---|
| `/` | Hero (logo, name, city, description, teacher count, exam count, buttons "See our exams" and "Contact the school", picture) → Latest news (3) → Upcoming events (3) → Exams (3) → Contact (address, email) → footer |
| `/news` | Page header "News / News and announcements from the school." → grid of all posts → pagination |
| `/news/[slug]` | Back link → title → `date · By author` → cover → body → More news (3) |
| `/events` | Page header "Events / What's coming up at the school." → list of events |
| `/exams` | Page header "Exams / Exams from this school's teachers. You take them on Bilim." → grid of exam cards |
| `/gallery` | Page header "Gallery / Photos from school life." → grid of albums |
| `/gallery/[id]` | Back link → album title → photo count → photo grid |
| `/contact` | Page header → address and email cards → "Write an email" button |

Header on every page: logo + name + city, nav (Home, News, Events, Exams, Gallery, Contact), Log in → `https://bilim.biz/login`. On phones the nav collapses into a Menu button.
Footer: school name, nav links, `© {year} · Powered by Bilim`.

## Data model (only fields the platform already has)

```ts
type TemplateId = 'classic' | 'smart' | 'prestige' | 'playful';

interface School {
  slug: string;
  name: string;
  city: string;
  logoUrl?: string;          // fallback: initials on the accent colour
  description?: string;      // hide the paragraph when empty; never show "hasn't added a description"
  accentColor: string;       // e.g. "#24EB8E"
  template: TemplateId;
  teacherCount: number;
  examCount: number;
  address?: string;
  email?: string;
}

interface NewsPost { slug: string; title: string; excerpt: string; body: string; coverUrl?: string; publishedAt: string; authorName: string; }
interface SchoolEvent { id: string; title: string; description?: string; location?: string; startsAt: string; endsAt?: string; }
interface Exam { id: string; title: string; description?: string; category: string; price: number | 'free'; closesAt?: string; questionCount: number; durationMin: number; level: 'Beginner' | 'Intermediate' | 'Advanced'; }
interface Album { id: string; title: string; coverUrl?: string; photoCount: number; photos: { url: string }[]; }
```

Hero picture: the platform has no cover-photo field, so templates use the **first photo of the latest album**. With no albums, hide the picture (`classic`, `prestige`, `playful`) or keep the empty tile colour (`smart`).

## Theming (school colour)

Every template reads four CSS variables, set on the root element from `school.accentColor`:

```
--accent   the school colour, decoration only (bars, dots, tiles)
--strong   accent darkened toward the template's ink until contrast with white >= 4.6 (buttons, links)
--tint     accent mixed 88% with white (backgrounds, pills)
--on       ink or white, whichever reads better on --accent
```

```ts
const INK: Record<TemplateId, string> = { classic: '#0B1F1A', smart: '#0A0F1F', prestige: '#0E1A33', playful: '#1F2A44' };

export function schoolTheme(hex: string, ink: string) {
  const rgb = (h: string) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const con = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  const hex6 = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const base = rgb(hex), inkC = rgb(ink), white = [255, 255, 255];
  let strong = base, t = 0;
  while (con(strong, white) < 4.6 && t < 1) { t += 0.04; strong = mix(base, inkC, t); }
  return { '--accent': hex6(base), '--strong': hex6(strong), '--tint': hex6(mix(base, white, 0.88)), '--on': con(base, inkC) >= con(base, white) ? ink : '#ffffff' };
}
```

## Component contract (class names in the HTML)

`t-wrap` container · `t-sec` section · `t-sechead` + `t-h2` + `t-link` section heading · `t-grid` card grid · `t-card` card · `t-cover` image · `t-body` card text · `t-title` · `t-text` · `t-meta` · `t-event` (`t-date` > `t-day`/`t-mon`, `t-evbody`, `t-loc`) · `t-exam` (`t-pills` > `t-pill`/`t-pill-free`, `t-facts`) · `t-album` (`t-count`) · `t-contact` > `t-ci` (`t-label`, `t-value`) · `t-btn`, `t-btn-primary`, `t-btn-ghost` · `t-article`, `t-prose`, `t-back` · `t-photos` > `t-photo` · `t-pager` > `t-pg`.

Template-specific slots: `Header`, `HomeHero`, `PageHeader`, `Footer` (see the top and bottom of each `*.html`).

## Rules

- Hide any section whose list is empty, and hide optional fields when they are empty.
- Format dates in the page language, the same everywhere (the live site mixes English pages with Russian dates).
- Exam category shows as a text label; "View exam" links to the exam on bilim.biz.
- Touch targets at least 44 px, visible focus ring, text contrast at least 4.5:1 (the theme function guarantees this for buttons and links).
