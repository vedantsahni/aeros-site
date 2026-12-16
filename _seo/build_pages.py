#!/usr/bin/env python3
"""Builds the aeros.site service pages and sitemap.xml from the data below.

Run from the repository root:  python3 _seo/build_pages.py
Folders starting with "_" are not published by GitHub Pages, so this script and
the plan next to it stay out of the live site. Edit the copy here, run it, commit.
"""
import html
import json
import os
import re

SITE = "https://aeros.site"
WA = "https://wa.me/919322256021?text="
PHONE = "+91 93222 56021"
TODAY = "2026-12-15"

FILMS = {
    "canopy": {
        "name": "Tensile sports canopy, 3D build-up film",
        "desc": "A tensile sports canopy going up part by part from the drawings, then a walk under the canopy and the court at dusk.",
        "hls": "/media/work-canopy/index.m3u8", "poster": "/media/poster-canopy.jpg",
        "dur": "PT41S", "date": "2026-12-13",
        "title": "Tensile canopy over a basketball court",
        "line": "Masts, arches and membrane in erection order, then the court under the canopy at dusk",
        "tag": "Tensile structure", "ask": "tensile canopy", "client": "Client under NDA",
        "facts": "PVC membrane, 1050 GSM · PU-finish basketball court · 40 LED high-bay lights",
    },
    "camp": {
        "name": "Prefab labour camp, 3D build-up film and walkthrough",
        "desc": "A prefab labour camp built from the floor plan: two blocks assembled in erection order, then a walk inside the dorms.",
        "hls": "/media/work-2/index.m3u8", "poster": "/media/poster-camp.jpg",
        "dur": "PT40S", "date": "2026-12-13",
        "title": "Labour camp for 500 workers",
        "line": "Two mirrored G+1 blocks with three toilet blocks, going up in the real erection order.",
        "tag": "Prefab · labour camp", "ask": "labour camp", "client": "Client: Tata",
        "facts": "66.0 × 8.25 m blocks · 44 rooms of 12 berths · 54 toilet cubicles · 32 build stages",
    },
    "rooftop": {
        "name": "Rooftop court canopy, one-shot 3D film",
        "desc": "One unbroken shot from the city skyline down to a steel and fabric canopy over a rooftop court: 18.9 m clear span, monsoon rain, dusk.",
        "hls": "/media/work-rooftop/index.m3u8", "poster": "/media/poster-rooftop.jpg",
        "dur": "PT35S", "date": "2026-12-16",
        "title": "Rooftop court canopy, one unbroken shot",
        "line": "From the city skyline down to a rooftop court: an 18.9 m clear span, monsoon rain running off the fabric, then dusk",
        "tag": "Steel + fabric · rooftop canopy", "ask": "rooftop canopy", "client": "Client under NDA",
        "facts": "18.9 m clear span · 3.6 to 8.1 m clear under the trusses · about 600 m² of fabric roof",
    },
    "jetty": {
        "name": "Prefab site office on a jetty, 3D build-up film",
        "desc": "A prefab site office whose frame, walls and roof rise off the plan, then a walk through the furnished offices.",
        "hls": "/media/work-3/index.m3u8", "poster": "/media/poster-jetty.jpg",
        "dur": "PT39S", "date": "2026-12-13",
        "title": "Site office on a sea wall",
        "line": "A steel shed on a sea wall: frame, wall panels and roof, then every room fitted out.",
        "tag": "Steel frame · site office", "ask": "site office", "client": "Client: VSL",
        "facts": "37.27 × 8.6 m steel shed · 13 rooms and 7 cubicles · 11-seat conference hall · 11 build stages",
    },
}

# scroll-to-build films (the page's scroll drives the film; site.js "watch it build"). One per page at most.
SCROLLS = {
    "camp": {"base": "/media/scroll-camp", "title": "Labour camp for 500 workers",
             "intro": "Two mirrored G+1 blocks, built part by part.",
             "lead": "Two mirrored G+1 blocks, 44 rooms and three toilet blocks, shown going up in the real erection order, straight from the drawings.",
             "name": "Prefab labour camp, scroll-to-build film", "dur": "PT41S",
             "client": "Client: Tata", "tag": "Prefab · labour camp", "film": "camp",
             "line": "Two mirrored G+1 blocks with three toilet blocks, going up in the real erection order.",
             "facts": "66.0 × 8.25 m blocks · 44 rooms of 12 berths · 54 toilet cubicles · 32 build stages"},
    "office": {"base": "/media/scroll-office", "title": "Site office on a sea wall",
               "intro": "One steel shed, built part by part.",
               "lead": "Frame, wall panels and roof go up in order, then every room is fitted out: thirteen rooms, seven cubicles and a conference hall.",
               "name": "Prefab site office, scroll-to-build film", "dur": "PT43S",
               "client": "Client: VSL", "tag": "Steel frame · site office", "film": "jetty",
               "line": "A steel shed on a sea wall: frame, wall panels and roof, then every room fitted out.",
               "facts": "37.27 × 8.6 m steel shed · 13 rooms and 7 cubicles · 11-seat conference hall · 11 build stages"},
}

INR_OFFER = ("Starter package, first project only: <b>&#8377;20,000 for a 2-minute film + 7 stills</b>. "
             "The same film at our standard rate of &#8377;40,000 per minute is &#8377;80,000. "
             "From your second project: <b>&#8377;40,000 per minute</b> of film.")

PAGES = [
    {
        "slug": "peb-construction-animation",
        "nav": "PEB construction animation",
        "title": "PEB Construction Animation & Erection Sequence | AerOS",
        "desc": "3D animation of your pre-engineered building going up in erection order: columns, rafters, purlins, bracing, sheeting. From your STAAD or GA drawings.",
        "eyebrow": "Pre-engineered buildings",
        "h1": "PEB construction animation, made from your drawings",
        "lead": "A 3D film of your pre-engineered building going up in the real erection order, for tenders, client approvals and sales. Send a GA drawing or STAAD file and get a fixed quote within 12 hours.",
        "scroll": "office", "films": [],
        "body": """
<p>Pre-engineered buildings are hard to sell from a set of drawings. A <b>PEB construction animation</b> shows your client the finished shed, and how your team will put it up, before a single member is fabricated.</p>
<h3>What the film shows</h3>
<ul>
<li>Anchor bolts and pedestals, then main frame columns and rafters lifted into place</li>
<li>Purlins, girts, bracing and flange braces, piece by piece</li>
<li>Roof and wall sheeting, skylights, ridge vents, gutters and downpipes</li>
<li>Mezzanines, crane girders, canopies and fascia where your design has them</li>
<li>A finished walk-around and a walk inside, lit as you want it shown</li>
</ul>
<h3>Who it is for</h3>
<p>PEB manufacturers showing a design in a tender, EPC contractors explaining an <b>erection sequence</b> to a client, and owners who want to see their factory or warehouse before they sign.</p>
<h3>What we need</h3>
<p>One general-arrangement drawing is enough for a quote. For the film we work from your STAAD.Pro model, Tekla, Revit, IFC, or AutoCAD and PDF drawings, so member sizes and the erection order match your design.</p>
""",
        "faq": [
            ("Can you show our erection methodology step by step?", "Yes. We follow the order your team will erect in, and can label each stage on screen for a tender or method statement."),
            ("Do you need the full STAAD model?", "No. A GA drawing is enough to quote. The model helps us get every member right in the film."),
        ],
        "related": ["steel-structure-erection-animation", "3d-construction-animation-mumbai", "3d-construction-animation-cost"],
    },
    {
        "slug": "steel-structure-erection-animation",
        "nav": "Steel structure erection animation",
        "title": "Steel Structure Erection Animation | AerOS 3D Works",
        "desc": "A 3D film of your steel structure erected part by part in the right order, for tenders, method statements and client approvals. Quote in 12 hours.",
        "eyebrow": "Steel structures",
        "h1": "Steel structure erection animation and construction sequence videos",
        "lead": "Show how your steel structure goes up, member by member and stage by stage. Made from your drawings, ready in 5-7 working days.",
        "scroll": "office", "films": ["rooftop"],
        "body": """
<p>A <b>construction sequence animation</b> turns your erection plan into a short film anyone in the room can follow: the client, the consultant, or the tender committee.</p>
<h3>Where contractors use it</h3>
<ul>
<li><b>Tenders and bids:</b> show your method and sequence, not just a price</li>
<li><b>Method statements:</b> explain lifts, stages and temporary works to site teams</li>
<li><b>Client approvals:</b> let the owner see the finished structure before fabrication</li>
<li><b>Marketing:</b> a film of real work for your website, LinkedIn and WhatsApp</li>
</ul>
<h3>What we build up</h3>
<p>Industrial sheds, warehouses, mezzanines, canopies, sports structures and prefab buildings. If it is built from steel members, we can show it going up in order.</p>
""",
        "faq": [
            ("Is this the same as 4D construction simulation?", "It covers the same idea, the building shown growing in the order it will be built, as a finished film. We do not link it to your project schedule unless you send the stages you want shown."),
        ],
        "related": ["peb-construction-animation", "tensile-structure-3d-animation", "3d-construction-animation-mumbai"],
    },
    {
        "slug": "tensile-structure-3d-animation",
        "nav": "Tensile structure 3D animation",
        "title": "Tensile Structure 3D Animation & Walkthrough | AerOS 3D Works",
        "desc": "3D animation of tensile and membrane structures: masts, arches, cables and fabric going up, then a walk under the canopy. For fabricators and contractors.",
        "eyebrow": "Tensile and membrane structures",
        "h1": "Tensile structure 3D animation",
        "lead": "Masts, arches, cables and membrane going up in order, then a walk under the finished canopy. A film your client understands at first look.",
        "scroll": None, "films": ["rooftop", "canopy"],
        "body": """
<p>Tensile and fabric structures are hard to picture from a 2D drawing. A <b>tensile structure 3D animation</b> shows the steel going up, the membrane going on, and how the space feels underneath, by day or at dusk.</p>
<h3>What we make films of</h3>
<ul>
<li>Sports court and stadium canopies</li>
<li>Car park shades, walkway covers and entrance canopies</li>
<li>Amphitheatre, landscape and poolside shade structures</li>
<li>Steel-and-membrane facades and roofs</li>
</ul>
<h3>Who it is for</h3>
<p>Tensile fabricators pitching a design, architects presenting to a client, and contractors who need to show the build sequence in a tender.</p>
""",
        "faq": [
            ("Can you show the canopy at night with lighting?", "Yes. We can light the finished structure and show it at dusk or night, as in the films on this page."),
        ],
        "related": ["steel-structure-erection-animation", "peb-construction-animation", "3d-construction-animation-mumbai"],
    },
    {
        "slug": "prefab-labour-camp-3d-walkthrough",
        "nav": "Prefab, labour camp and site office walkthroughs",
        "title": "Labour Camp & Prefab Site Office 3D Walkthrough | AerOS",
        "desc": "Build-up films and walkthroughs of prefab labour camps, porta cabins and site offices: blocks assembled in order, then a walk through the rooms.",
        "eyebrow": "Prefab buildings",
        "h1": "3D walkthroughs of labour camps, porta cabins and prefab site offices",
        "lead": "Show your client the whole camp or site office before it is built: blocks assembled in order, then a walk through the dorms, toilets, canteen and offices.",
        "scroll": "camp", "films": ["jetty"],
        "body": """
<p>Prefab camps and site offices are often bought on a layout drawing alone. A <b>labour camp 3D walkthrough</b> lets the client see room sizes, circulation and finishes, and approve faster.</p>
<h3>What we make films of</h3>
<ul>
<li>Labour camps and worker accommodation: dorms, toilet blocks, canteens and kitchens</li>
<li>Prefab and porta cabin site offices, including G+1 blocks</li>
<li>Security cabins, stores and modular classrooms</li>
<li>Furnished interiors, walked through room by room</li>
</ul>
<h3>What we need</h3>
<p>A floor plan or layout drawing with sizes. A hand sketch with dimensions works too.</p>
""",
        "faq": [
            ("Can you show the inside of the rooms?", "Yes. After the build-up we walk through the furnished rooms, as in the films on this page."),
        ],
        "related": ["peb-construction-animation", "3d-construction-animation-mumbai", "3d-construction-animation-cost"],
    },
    {
        "slug": "staad-tekla-model-to-3d-animation",
        "nav": "STAAD, Tekla and Revit model to 3D animation",
        "title": "STAAD, Tekla or Revit Model to 3D Animation | AerOS 3D Works",
        "desc": "Turn your STAAD.Pro, Tekla, Revit or IFC model into a realistic 3D build-up film and walkthrough, with true member sizes and erection order.",
        "eyebrow": "From your model",
        "h1": "From your STAAD, Tekla or Revit model to a 3D animation",
        "lead": "You already have the structural model. We turn it into a realistic film of the building going up, with the same members, sizes and order.",
        "scroll": "office", "films": ["canopy"],
        "body": """
<p>Most visualisation studios start from an architect's sketch. We start from the <b>engineering model</b>, so the film shows what will actually be fabricated and erected.</p>
<h3>Files we work from</h3>
<ul>
<li>STAAD.Pro models</li>
<li>Tekla Structures, Revit, IFC and Navisworks</li>
<li>SketchUp and ArchiCAD</li>
<li>AutoCAD (DWG/DXF) and PDF drawings, or a hand sketch with dimensions</li>
</ul>
<h3>What you get</h3>
<p>A build-up film in erection order, a finished walkthrough and stills, plus a walkable 3D version your client can explore on a laptop.</p>
""",
        "faq": [
            ("Will you change our design?", "No. We show the structure as modelled. If something in the model is unclear, we ask before we render."),
            ("Is our model kept confidential?", "Yes. We can sign an NDA, and your drawings are never shown without your OK."),
        ],
        "related": ["peb-construction-animation", "steel-structure-erection-animation", "3d-construction-animation-cost"],
    },
    {
        "slug": "3d-construction-animation-mumbai",
        "nav": "3D build-up films for builders in Mumbai",
        "title": "3D Build-up Films for Builders in Mumbai | AerOS 3D Works",
        "desc": "3D construction animation in Mumbai: build-up films of PEB, steel and prefab projects for builders and contractors, made from your drawings.",
        "eyebrow": "3D construction animation · Mumbai",
        "h1": "3D build-up films for builders in Mumbai",
        "lead": "A 3D film of your building going up in the real erection order, made from your drawings. For builders, contractors, PEB makers and EPC firms in Mumbai, Thane, Navi Mumbai and Pune.",
        "no_days": True,
        "scroll": "office", "films": ["camp"],
        "body": """
<p>Mumbai projects are sold and approved long before the first column goes up. A <b>3D build-up film</b> shows your client, your lender or a tender committee the finished building and how it will be put up, from your own drawings, so nobody has to picture it from a GA sheet.</p>
<h3>PEB and steel projects</h3>
<p>Industrial sheds, warehouses and factory buildings around Bhiwandi, Taloja, Thane and Navi Mumbai are mostly <a href="/peb-construction-animation/">pre-engineered buildings</a> and <a href="/steel-structure-erection-animation/">steel structures</a>. We show them going up member by member: anchor bolts, columns and rafters, purlins and bracing, then sheeting, with the true member sizes from your STAAD, Tekla or GA drawings.</p>
<h3>Site offices, labour camps and canopies</h3>
<p>For contractors setting up a site, we make films of <a href="/prefab-labour-camp-3d-walkthrough/">labour camps and site offices</a> assembled block by block, and of <a href="/tensile-structure-3d-animation/">tensile canopies</a> over courts and walkways, with a walk through the finished rooms.</p>
<h3>Working with us</h3>
<ul>
<li>Send a drawing on WhatsApp and get a fixed price and a delivery date within 12 hours</li>
<li>7 revisions are included, so the film matches your drawings before it goes to your client</li>
<li>Reviews happen on WhatsApp and video calls, so you do not need to come to us</li>
</ul>
""",
        "faq": [
            ("Do you need to visit the site?", "No. Your drawings are enough. A location pin or a few site photos help if you want the real surroundings in the film."),
            ("Can you work from a STAAD or Tekla model?", "Yes. A model gives the exact member sizes. Without one, a general-arrangement drawing is enough to quote."),
            ("Do you work outside Mumbai?", "Yes. Drawings and reviews happen online, so we work with clients across India and in the Gulf."),
        ],
        "related": ["peb-construction-animation", "steel-structure-erection-animation", "3d-construction-animation-cost"],
    },
    {
        "slug": "3d-construction-animation-uae",
        "nav": "3D construction animation for UAE and Gulf",
        "title": "3D Construction Animation for UAE & Gulf | AerOS 3D Works",
        "desc": "3D build-up films and construction sequence animations for steel, PEB and prefab projects in Dubai, Abu Dhabi and the Gulf. Starter package AED 800.",
        "eyebrow": "UAE and the Gulf",
        "h1": "3D construction animation for contractors in the UAE and the Gulf",
        "lead": "Build-up films of steel, PEB, tensile and prefab structures for contractors in Dubai, Abu Dhabi and across the GCC. Made in Mumbai, delivered online in 5-7 working days.",
        "scroll": "camp", "films": ["canopy", "jetty"],
        "offer": "Starter package, first project only: <b>AED 800 for a 2-minute film + 7 stills</b>. The same film at our standard rate of AED 1,600 per minute is AED 3,200. From your second project: <b>AED 1,600 per minute</b> of film. Send a drawing for a fixed quote within 12 hours.",
        "body": """
<p>We make <b>construction sequence animations</b> for Gulf contractors, steel fabricators and PEB suppliers who need a clear film for a tender, a consultant review or a client presentation.</p>
<h3>How it works from the UAE</h3>
<ul>
<li>Send your drawings or model on WhatsApp</li>
<li>Get a fixed price and delivery date within 12 hours</li>
<li>Review drafts online, with 7 revisions included</li>
</ul>
<h3>What we make films of</h3>
<p>Steel and PEB warehouses, labour accommodation, site offices, tensile shades and canopies, and industrial structures.</p>
""",
        "faq": [
            ("Do you have an office in the UAE?", "No. We are based in Mumbai and work with Gulf clients online."),
        ],
        "related": ["steel-structure-erection-animation", "prefab-labour-camp-3d-walkthrough", "tensile-structure-3d-animation"],
    },
    {
        "slug": "3d-construction-animation-cost",
        "nav": "3D construction animation cost",
        "title": "3D Construction Animation Cost per Minute, India | AerOS",
        "desc": "What a 3D construction animation costs: Rs 40,000 per minute standard, starter package Rs 20,000 for a 2-minute film and 7 stills on your first project. Fixed quote in 12 hours.",
        "eyebrow": "Pricing",
        "h1": "What does a 3D construction animation cost?",
        "lead": "Starter package: \u20b920,000 for a 2-minute film + 7 stills on your first project. Standard rate: \u20b940,000 per minute of finished film. Every quote is fixed before we start.",
        "scroll": "office", "films": [],
        "body": """
<h3>What changes the price</h3>
<ul>
<li><b>Length:</b> most build-up films run between 30 seconds and 2 minutes</li>
<li><b>Detail:</b> a full interior walkthrough takes more work than an exterior build-up</li>
<li><b>Surroundings:</b> a plain site is quicker than a detailed setting</li>
</ul>
<h3>What every film includes</h3>
<ul>
<li>A build-up film made from your drawings, in the real erection order</li>
<li>Delivery in 5-7 working days</li>
<li>7 revisions</li>
<li>Full rights to use the film for tenders, approvals and marketing</li>
</ul>
<p>Clients in the UAE and the Gulf: see <a href="/3d-construction-animation-uae/">our Gulf page</a> for AED pricing.</p>
""",
        "faq": [
            ("How do I get an exact price?", "Send one general-arrangement drawing on WhatsApp. You get a fixed price and a delivery date within 12 hours."),
            ("Who gets the starter package?", "Every new client, on their first project: a 2-minute film and 7 stills for \u20b920,000."),
            ("Why is the starter package so much lower?", "It is our introduction price, so you can judge our work on one real project of your own. From your second project the standard rate of \u20b940,000 per minute applies."),
        ],
        "related": ["peb-construction-animation", "3d-construction-animation-mumbai", "prefab-labour-camp-3d-walkthrough"],
    },
]

BY_SLUG = {p["slug"]: p for p in PAGES}

# page heroes: our own blueprint / hologram stills, no watermark (Vedant 17 Dec: "hero without watermarks, just a plain blueprint or a blueprint hologram")
# every service page opens on the school drawing as a hologram: that project is shown nowhere else, so nothing appears twice
BLUEPRINT = {}

def _wa_icon():
    # the WhatsApp icon, taken from the floating button on the home page so the two stay identical
    with open("index.html", encoding="utf-8") as fh:
        m = re.search(r'<a class="wa"[^>]*>(<svg.*?</svg>)</a>', fh.read(), re.S)
    return m.group(1)


WA_ICON = _wa_icon()
PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>'


def wa_link(msg):
    from urllib.parse import quote
    return WA + quote(msg)


def video_ld(key):
    f = FILMS[key]
    return {
        "@type": "VideoObject",
        "name": f["name"],
        "description": f["desc"],
        "thumbnailUrl": SITE + f["poster"],
        "uploadDate": f["date"],
        "duration": f["dur"],
        "contentUrl": SITE + f["hls"],
    }


# 7 stills per project, shown under the card text; the viewer is in assets/motion.js
STILL_ALT = {'rooftop': ['Canopy from the side at sunset', 'Under the canopy: steel trusses over the court', 'Canopy between the towers, from above', 'Monsoon rain over the rooftop', 'Rooftop terrace before the canopy', 'City view from the air', 'City at night'], 'camp': ['Finished blocks from the air', 'Walkway between the two blocks', 'Dormitory room with bunk beds', 'Rooms with the roof off', 'Both blocks framed up', 'Floor panels going down on the steel frame', 'Drawing rising into a 3D frame'], 'office': ['Finished office from the sea wall', 'Open office with workstations', 'Conference room', 'Roof sheeting on, from the air', 'Steel frame going up', 'Base and first columns on the sea wall', 'Drawing rising into a 3D frame'], 'canopy': ['Finished court from the air', 'Court and hoop under the canopy', 'Canopy lit at dusk', 'Under the canopy, court level', 'Canopy with store room and screen wall', 'Membrane fixed over the arches', 'Steel arches going up']}
STILL_TITLE = {'rooftop': 'the rooftop canopy film', 'camp': 'the labour camp film', 'office': 'the site office film', 'canopy': 'the tensile canopy film'}
STILL_OF = {"canopy": "canopy", "camp": "camp", "rooftop": "rooftop", "jetty": "office", "office": "office"}


def stills(key):
    k = STILL_OF[key]
    items = "".join(f'<a href="/media/stills/{k}-{i}.jpg" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="/media/stills/{k}-{i}-t.jpg" width="160" height="90" alt="{html.escape(a)}"></a>' for i, a in enumerate(STILL_ALT[k], 1))
    return f'<div class="stills" role="group" aria-label="7 stills from {STILL_TITLE[k]}"><span class="sl">7 stills from this project · tap to enlarge</span><div class="sr">{items}</div></div>'


def card(key):
    f = FILMS[key]
    return (f'<div class="card"><div class="player" data-hls="{f["hls"]}"><video preload="none" playsinline '
            f'poster="{f["poster"]}"></video><button type="button" class="playbtn" aria-label="Play: {html.escape(f["title"])}">'
            f'{PLAY}</button></div><div class="t"><span class="client">{html.escape(f["client"])}</span><span class="tag">{html.escape(f["tag"])}</span><b>{html.escape(f["title"])}</b><span>{html.escape(f["line"])}</span><span class="pf">{html.escape(f["facts"])}</span>{stills(key)}'
            f'<a class="like" href="{html.escape(wa_link("Hi AerOS 3D Works, I saw your " + f["ask"] + " film and would like a film like this for my project."))}" target="_blank" rel="noopener">Want a film like this? Send a drawing</a></div></div>')



SCROLL_TPL = '<section id="build" class="film" aria-label="Watch it build" data-base="media/scroll-camp" data-lo="build-480.mp4" data-hi="build-720.mp4" data-slow="1.6" data-after="#work">\n  <a class="skiplink" href="#work" data-film-skip>Skip the film and go to our work</a>\n  <div class="film-wrap" id="filmWrap">\n    <div class="film-stage" id="filmStage">\n      <video class="fv lo" muted playsinline preload="auto" aria-label="Labour camp: watch it build"></video>\n      <video class="fv hi" muted playsinline preload="auto" aria-hidden="true"></video>\n      <div class="film-shade"></div>\n      <div class="film-info" hidden>\n        <div class="wrap">\n          <div class="eyebrow">Watch it build</div>\n          <h2>Labour camp for 500 workers</h2>\n          <p class="lead">Two mirrored G+1 blocks, 44 rooms and three toilet blocks, shown going up in the real erection order, straight from the drawings.</p>\n          <div class="facts" data-stats></div>\n          <p class="more">Want a film like this for your building? Send us your drawings or STAAD file.</p>\n          <div class="cta"><a class="btn primary" href="#contact">Get a quote</a><button type="button" class="btn" data-again>Watch it build again <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div>\n        </div>\n      </div>\n      <div class="film-load" role="status" aria-live="polite">\n        <div><div class="pct">0%</div><div class="bar"><i></i></div><b>Loading the build film</b><span>You can scroll on and read meanwhile</span></div>\n      </div>\n      <div class="film-text">\n        <div class="wrap">\n          <div class="film-left" aria-live="polite">\n            <div class="film-intro">\n              <div class="eyebrow">Watch it build · scroll</div>\n              <h2>Labour camp for 500 workers</h2>\n              <p data-stat0>Two mirrored G+1 blocks, built part by part.</p>\n              <div class="cta"><a class="btn primary" href="#contact">Get a quote</a><button type="button" class="btn" data-play-intro hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg> Play the film</button></div>\n            </div>\n            <div class="film-block" hidden><div class="eyebrow"></div><h3></h3><p></p></div>\n          </div>\n          <div class="film-right">\n            <a class="btn primary fup" href="#contact" data-film-quote hidden>Get a quote</a>\n            <div class="film-pct" hidden><div><span>Erection</span><b>0%</b></div><div class="bar"><i></i></div></div>\n          </div>\n        </div>\n      </div>\n      <nav class="film-rail" aria-label="Film chapters" hidden></nav>\n      <div class="film-prog"></div>\n      <div class="film-hint" hidden><div>Scroll to watch it build <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m7 6 5 5 5-5M7 13l5 5 5-5"/></svg></div></div>\n      <div class="film-ctl">\n        <button type="button" class="pill" data-play hidden aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg><span>Play</span></button>\n        <button type="button" class="pill" data-film-skip>Skip <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg></button>\n      </div>\n    </div>\n  </div>\n</section>\n<section id="build-lite" class="film-lite" hidden><div class="wrap grid">\n  <img src="media/scroll-camp/last.jpg" alt="Labour camp for 500 workers, the finished building" loading="lazy">\n  <div>\n    <div class="eyebrow">Watch it build</div>\n    <h2>Labour camp for 500 workers</h2>\n    <p class="lead">Two mirrored G+1 blocks, 44 rooms and three toilet blocks, shown going up in the real erection order.</p>\n    <div class="facts" data-stats></div>\n    <div class="cta"><a class="btn primary" href="#contact">Get a quote</a><button type="button" class="btn" data-watch><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg> Watch it build</button></div>\n    <p class="note" data-net hidden>The build film is a 12 MB download, so it only loads when you ask for it.</p>\n  </div>\n</div></section>'
TICKER = '<div class="ticker" aria-hidden="true"><div class="ticker-in">\n  <span>PEB buildings</span><span>Labour camps</span><span>Site offices</span><span>Tensile canopies</span><span>Warehouses</span><span>Factories</span><span>Porta cabins</span><span>Sports courts</span><span>Steel structures</span>\n  <span>PEB buildings</span><span>Labour camps</span><span>Site offices</span><span>Tensile canopies</span><span>Warehouses</span><span>Factories</span><span>Porta cabins</span><span>Sports courts</span><span>Steel structures</span>\n</div></div>'


def scroll_section(key):
    if not key:
        return ""
    f = SCROLLS[key]
    t = SCROLL_TPL[:SCROLL_TPL.index('<section id="build-lite"')].rstrip("\n")  # the card is pick_card() in the work list
    t = t.replace('id="build" class="film"', 'id="build" class="film" hidden')
    t = t.replace('data-base="media/scroll-camp"', f'data-base="{f["base"]}"').replace('data-after="#work"', 'data-after="#about"')
    t = t.replace('href="#work"', 'href="#about"').replace("Skip the film and go to our work", "Skip the film")
    t = t.replace('src="media/scroll-camp/last.jpg"', f'src="{f["base"]}/last.jpg"')
    t = t.replace("Labour camp for 500 workers", html.escape(f["title"]))
    t = t.replace("Two mirrored G+1 blocks, built part by part.", html.escape(f["intro"]))
    t = t.replace("Two mirrored G+1 blocks, 44 rooms and three toilet blocks, shown going up in the real erection order, straight from the drawings.", html.escape(f["lead"]))
    t = t.replace('aria-label="Labour camp: watch it build"', f'aria-label="{html.escape(f["title"])}: watch it build"')
    return t + "\n"


def pick_card(key):
    f = SCROLLS[key]
    v = FILMS[f["film"]]  # the project's short film plays in the card; the scroll film opens below on request
    t = html.escape(f["title"])
    return (f'<div class="card pick" data-for="build"><div class="player" data-hls="{v["hls"]}"><video preload="none" playsinline '
            f'poster="{v["poster"]}"></video><button type="button" class="playbtn" aria-label="Play: {t}">{PLAY}</button></div>'
            f'<div class="t"><span class="client">{html.escape(f["client"])}</span>'
            f'<span class="tag">{html.escape(f["tag"])}</span><b>{t}</b><span>{html.escape(f["line"])}</span><span class="pf">{html.escape(f["facts"])}</span>{stills(key)}'
            f'<button type="button" class="btn pick-go" data-watch>{PLAY} <span>Watch it build as you scroll</span></button>'
            f'<p class="note" data-net hidden>Your connection looks slow, so the film waits for your tap.</p></div></div>')


def scroll_ld(key):
    f = SCROLLS[key]
    return {"@type": "VideoObject", "name": f["name"], "description": f["lead"], "thumbnailUrl": SITE + f["base"] + "/last.jpg",
            "uploadDate": "2026-12-16", "duration": f["dur"], "contentUrl": SITE + f["base"] + "/build-720.mp4"}


def footer_nav():
    links = "".join(f'<a href="/{p["slug"]}/">{html.escape(p["nav"])}</a>' for p in PAGES)
    return f'<nav aria-label="Services">{links}</nav>'


def page(p):
    url = f'{SITE}/{p["slug"]}/'
    msg = f'Hi AerOS 3D Works, I saw your page on {p["nav"]} and would like a quote.'
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Service",
                "@id": url + "#service",
                "name": p["h1"],
                "serviceType": p["nav"],
                "description": p["desc"],
                "url": url,
                "provider": {"@id": SITE + "/#business"},
                "areaServed": (["United Arab Emirates", "Saudi Arabia", "Qatar", "Oman", "Bahrain", "Kuwait"]
                               if p["slug"].endswith("-uae") else ["India", "United Arab Emirates"]),
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "AerOS 3D Works", "item": SITE + "/"},
                    {"@type": "ListItem", "position": 2, "name": p["nav"], "item": url},
                ],
            },
        ] + [video_ld(k) for k in p["films"]] + ([scroll_ld(p["scroll"])] if p.get("scroll") else []),
    }
    films = ""
    items = ([pick_card(p["scroll"])] if p.get("scroll") else []) + [card(k) for k in p["films"]]
    if items:
        cls = {1: "work one", 2: "work"}.get(len(items), "work three")
        sub = ("Tap play for the short film, or watch the whole build as you scroll, part by part; nothing loads until you tap."
               if p.get("scroll") else "Short previews. Tap play.")
        films = (f'<section id="work"><div class="wrap"><div class="eyebrow">Our work</div><h2>{"One of our projects" if len(items) == 1 else "Clients and projects"}</h2>'
                 f'<p class="sub">{sub}</p><div class="{cls}">' + "".join(items) + "</div></div></section>")
    offer = p.get("offer", INR_OFFER + " Send one drawing for a fixed quote within 12 hours.")
    faq = "".join(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q, a in p["faq"])
    related = "".join(f'<a href="/{s}/">{html.escape(BY_SLUG[s]["nav"])}</a>' for s in p["related"])
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(p["title"])}</title>
<meta name="description" content="{html.escape(p["desc"])}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="AerOS 3D Works">
<meta property="og:title" content="{html.escape(p["title"])}">
<meta property="og:description" content="{html.escape(p["desc"])}">
<meta property="og:image" content="{SITE}/media/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/media/fonts/sg-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%232d6cdf'/%3E%3Cpath d='M7 24 16 8l9 16' fill='none' stroke='white' stroke-width='3'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/motion.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<header><div class="wrap">
  <a class="logo" href="/"><i>▲</i> AerOS 3D Works</a>
  <nav><a href="/#work">Work</a><a href="/#make">What we make</a><a href="/3d-construction-animation-cost/">Pricing</a><a class="btn primary" style="margin-left:22px;padding:9px 16px" href="#contact">Get a quote</a></nav>
  <details class="mnav"><summary aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><div><a href="/#work">Work</a><a href="/3d-construction-animation-cost/">Pricing</a><a href="/#how">How it works</a><a href="#contact">Contact</a></div></details>
</div></header>

<div class="wrap crumbs"><a href="/">AerOS 3D Works</a> › {html.escape(p["nav"])}</div>
<div class="hero svc-hero"><img class="svc-bg" src="/media/blueprint-school.jpg" alt="" aria-hidden="true"><div class="wrap">
  <div class="eyebrow">{html.escape(p["eyebrow"])}</div>
  <h1>{html.escape(p["h1"])}</h1>
  <p class="lead">{html.escape(p["lead"])}</p>
  <div class="facts">
    <div class="fact"><b>12 hours</b><span>to your quote</span></div>
{"" if p.get("no_days") else '    <div class="fact"><b>5-7 days</b><span>working days to your film</span></div>\n'}    <div class="fact"><b>7 revisions</b><span>included in every film</span></div>
  </div>
  <div class="cta"><a class="btn wa-btn big" href="{html.escape(wa_link(msg))}" target="_blank" rel="noopener">Get a quote on WhatsApp</a><a class="btn" href="tel:+919322256021">Call {PHONE}</a></div>
</div></div>

{TICKER}

{films}{scroll_section(p.get("scroll"))}

<section id="about"><div class="wrap prose">
{p["body"].strip()}
</div></section>

<section id="price"><div class="wrap">
  <div class="eyebrow">Price</div>
  <h2>A fixed price before we start</h2>
  <div class="pricebox"><p>{offer}</p></div>
</div></section>

<section id="faq"><div class="wrap">
  <div class="eyebrow">FAQ</div>
  <h2>Questions</h2>
  <div class="faq">{faq}</div>
  <p class="sub" style="margin:26px 0 6px">More from AerOS 3D Works:</p>
  <div class="related">{related}</div>
</div></section>

<section id="contact" style="border-top:none"><div class="wrap">
  <div class="contact">
    <div><h2>Send us a drawing.</h2><p class="sub" style="margin:0">We'll reply with a quote within 12 hours.</p><p class="who">Your WhatsApp and calls go straight to Vedant, who leads the studio.</p></div>
    <div class="cta"><a class="btn wa-btn" href="{html.escape(wa_link(msg))}" target="_blank" rel="noopener">WhatsApp {PHONE}</a><a class="btn" href="tel:+919322256021">Call {PHONE}</a></div>
  </div>
  <p class="where">AerOS 3D Works · Worli, Mumbai, India</p>
</div></section>

<footer><div class="wrap">{footer_nav()}© 2026 AerOS 3D Works, Worli, Mumbai · <a href="/">aeros.site</a></div></footer>
<div class="mbar"><a class="w" href="{html.escape(wa_link(msg))}" target="_blank" rel="noopener">WhatsApp a drawing</a><a class="c" href="tel:+919322256021">Call</a></div>
<a class="wa" href="{html.escape(wa_link(msg))}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">{WA_ICON}</a>
<script src="/site.js"></script>
<script src="/assets/motion.js"></script>
</body>
</html>
"""


def sitemap():
    urls = [SITE + "/"] + [f'{SITE}/{p["slug"]}/' for p in PAGES]
    rows = "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "</urlset>\n")


def main():
    for p in PAGES:
        os.makedirs(p["slug"], exist_ok=True)
        with open(os.path.join(p["slug"], "index.html"), "w", encoding="utf-8") as fh:
            fh.write(page(p))
    with open("sitemap.xml", "w", encoding="utf-8") as fh:
        fh.write(sitemap())
    print(f"wrote {len(PAGES)} pages and sitemap.xml")


if __name__ == "__main__":
    main()
