# aeros.site search plan (15 Dec 2026)

Goal: get AerOS 3D Works onto page 1 or 2 of Google for the searches that contractors,
PEB makers and EPC firms in India and the Gulf actually make.

This folder starts with `_`, so GitHub Pages does not publish it.

## What we found

- **Broad terms are crowded.** "3D walkthrough Mumbai", "architectural animation" and
  "3D rendering Mumbai" are held by IndiaMART listings, Clutch lists and real-estate
  render studios with years of pages. A new one-page site will not reach page 1 there soon.
- **Niche build-up terms are wide open.** For "PEB 3D animation", "steel structure erection
  animation", "construction sequence animation India", "industrial warehouse walkthrough" and
  "tensile structure 3D animation", the results are mostly Fiverr gigs, IndiaMART product
  listings, YouTube explainers and outsourcing pages. Almost no Indian studio has a real page
  on these. That is where aeros.site can rank, and these searchers are the buyers we want.
- **Before this branch** the site was one page with no sitemap, no robots file, no
  canonical tag, no structured data, and films that Google could not see (HLS players with
  no video data). The title led with the brand, not with what people search for.
- Search results here were checked from a US-based search tool, so treat positions as a
  guide. Exact Indian volumes need Google Keyword Planner (free, see step 5 below).

## Keyword map: one page per search intent

| Page | Main keyword | Also targets |
|---|---|---|
| `/` (home) | 3D construction animation | build-up film, 3D walkthrough for contractors, Mumbai |
| `/peb-construction-animation/` | PEB construction animation | pre-engineered building 3D animation, PEB erection sequence video, PEB 3D walkthrough |
| `/steel-structure-erection-animation/` | steel structure erection animation | construction sequence animation, erection methodology video for tender, 4D construction sequence |
| `/tensile-structure-3d-animation/` | tensile structure 3D animation | membrane structure walkthrough, sports canopy 3D |
| `/prefab-labour-camp-3d-walkthrough/` | labour camp 3D walkthrough | porta cabin 3D animation, prefab site office walkthrough, worker accommodation 3D |
| `/staad-tekla-model-to-3d-animation/` | STAAD to 3D animation | Tekla model animation, Revit to walkthrough, IFC to animation |
| `/3d-construction-animation-mumbai/` | 3D construction animation Mumbai | 3D walkthrough studio Mumbai, Thane, Navi Mumbai, Pune |
| `/3d-construction-animation-uae/` | 3D construction animation Dubai / UAE | steel structure animation UAE, GCC construction sequence |
| `/3d-construction-animation-cost/` | 3D construction animation cost per minute India | 3D walkthrough price, construction animation price |

Realistic order of wins: the niche pages (PEB, steel erection, STAAD, labour camp, tensile)
first, in roughly 1 to 3 months after Google indexes them; the Mumbai and cost pages later,
once there are reviews and a few links; the UAE page is a long shot until there is a Gulf
project to show.

## What this branch changes on the site

1. **Home page:** title and description lead with "3D construction animation"; canonical tag;
   eyebrow and lead line use the main keyword; business and video data (schema.org
   `ProfessionalService`, `WebSite`, three `VideoObject` entries) so Google can list the
   films; the four "What we make" tiles now link to their pages; footer links to every
   service page. Also includes the new client rate patch (Rs 20,000 per minute, 5-7 working
   days, 7 revisions, call button) prepared on 15 Dec.
2. **Eight service pages** (list above), each with its own title, description, H1, copy,
   film, price box, questions, breadcrumb and `Service` + `VideoObject` data. Each WhatsApp
   button names the page, so incoming chats show which page brought the lead.
3. **`robots.txt` and `sitemap.xml`.**
4. **`assets/site.css`:** the home page styles shared with the service pages. If you change
   the inline styles in `index.html`, copy the change here too.
5. **`_seo/build_pages.py`:** edit page copy there and run `python3 _seo/build_pages.py`
   from the repo root to rebuild the pages and sitemap.

Nothing here is live until the branch is merged into `master`.

## Steps only Vedant can do (in this order)

1. **Merge the branch** `seo-2026-12` into `master` once you have looked at the pages.
2. **Google Search Console:** add `aeros.site` as a Domain property, verify it with the TXT
   record Google gives you at your domain registrar, then submit
   `https://aeros.site/sitemap.xml` and request indexing for the home page and the PEB page.
3. **Google Business Profile:** create "AerOS 3D Works" as a service-area business (you can
   hide the street address), category "Video production service" or "Animation studio",
   service areas Mumbai, Thane, Navi Mumbai, Pune; website aeros.site; add the three films
   and stills. Ask real clients and partners for reviews once work is delivered. Never post
   reviews yourself.
4. **YouTube:** upload each film (canopy, labour camp, site office) with keyword titles, for
   example "PEB / steel construction animation: tensile sports canopy build-up | AerOS 3D
   Works", a description that links to the matching aeros.site page, and chapters. YouTube
   results show inside Google for these searches, and they are the quickest win.
5. **Google Keyword Planner** (free with a Google Ads account, no spend needed): set
   location to India, then Maharashtra, and pull volumes for the keywords above. Swap any
   page's main keyword if a close variant has clearly more searches.
6. **Listings that link back to aeros.site:** IndiaMART (free tier), Justdial, Sulekha,
   Clutch and GoodFirms. Use the same name, phone and website everywhere.
7. **LinkedIn company page** for AerOS 3D Works, with the films and a link to the site.
   Once it exists, add its address to `sameAs` in the home page data.

## Later, when there is work to show

- One case study page per finished project (no client name unless the client agrees in
  writing): the brief, the drawing type, the film, the turnaround.
- A short guide that answers a buyer question, for example "How to show a PEB erection
  sequence in a tender". These earn links and rank for questions.
- Compress the poster images (some are 180-450 KB) to WebP to speed up the first load.

## Rules for every page

- No client names in copy, file names or commits.
- The discount is the "new client rate".
- No invented claims, reviews, client logos or project counts.
