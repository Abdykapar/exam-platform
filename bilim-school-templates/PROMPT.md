Paste this into Claude Code in VS Code (from the repo root, after unzipping this folder into `design/bilim-school-templates/`):

---

Read `design/bilim-school-templates/HANDOFF.md` and look at the HTML and CSS in that folder. Implement the school microsite templates in this Next.js + Tailwind app.

1. Find where the school microsite (`<slug>.bilim.biz`) is rendered now and how school, news, events, exams and gallery data is loaded. Reuse the existing data fetching; do not change the API.
2. Add `template: 'classic' | 'smart' | 'prestige' | 'playful'` to the school settings (default `classic`) and let the school admin pick it in the dashboard, with a small preview of each.
3. Build ONE set of page components for the routes in HANDOFF.md (home, news, news/[slug], events, exams, gallery, gallery/[id], contact), matching the HTML structure and class contract. Put the four look-specific parts (Header, HomeHero, PageHeader, Footer) in `templates/<id>/`, and the theme styles in one CSS module or Tailwind layer per template.
4. Apply the school colour with `schoolTheme()` from HANDOFF.md as CSS variables on the root element.
5. Follow the rules section: hide empty sections and empty optional fields, format dates in the page language, use the first photo of the latest album as the hero picture, and make the mobile menu work.
6. Load each template's Google Font with `next/font`.
7. When done, run the app and compare each page against the matching HTML file at 1440 px and 390 px, then list anything that differs.

Work on a new branch. Show me the plan (files to add or change) before writing code.
