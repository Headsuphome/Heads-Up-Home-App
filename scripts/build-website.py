"""Builds the Heads Up Home website (home, privacy policy, help and support) into website/.

Run: python3 scripts/build-website.py
Then upload the three files inside website/ to the site's web folder (on IONOS: /public).

Each page is a single self-contained file: the styles and logo are inside it, and nothing
is loaded from any other company (no fonts, scripts, cookies or trackers).
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "website"
UPDATED = "8 November 2026"
EMAIL = "support@headsuphome.co.uk"
SITE = "https://headsuphome.co.uk"

# The person responsible for the app (the data "controller" in UK data protection law).
CONTROLLER = "Connor J Cronin"
# Registration with the Information Commissioner's Office (data protection fee paid November 2026).
ICO_NUMBER = "ZC292698"
PLAY_URL = "https://play.google.com/store/apps/details?id=uk.co.headsuphome.app"
TERMS_UPDATED = "8 November 2026"

# Switch to True (and update the dates above) on the day Premium goes on sale in Google Play.
PREMIUM_ON_SALE = False
# Switch to True (and update the dates above) when the app with receipt scanning and the recall
# history (1.4.0) is out.
RECEIPTS_LIVE = False
PREMIUM_PRICE = "£1.99 a month or £14.99 a year"
MANAGE_STEPS = "Play Store, then your profile picture, then <strong>Payments and subscriptions</strong>, then <strong>Subscriptions</strong>"
if PREMIUM_ON_SALE:
    PRIVACY_PAYMENTS = ("Payment details. Premium is paid for through Google Play, so Google takes the payment and we never see "
                        "your card details or your Google account. The app asks Google Play, on your phone, whether you have Premium, "
                        "and that answer stays on your phone.")
    FAQ_PREMIUM_ADDS = ("An unlimited cupboard, receipt scanning, a recall history with step-by-step refund help, a second-hand "
                        "checker for prams, car seats, toys and chargers, and household sharing: one Premium covers up to 6 people "
                        "who share a cupboard.")
    FAQ_PRICE = (f"<h3>How much is Premium?</h3>\n  <p>{PREMIUM_PRICE}, paid through Google Play. The app shows the exact price "
                 "before you confirm. Changed phone? Sign in to Google Play with the same account, then tap "
                 "<strong>Restore your purchase</strong> on the Premium page.</p>\n  ")
    FAQ_MANAGE = f"To change or cancel a subscription, go to Google Play ({MANAGE_STEPS})."
    TERMS_INCLUDES = ("At the moment it's an unlimited cupboard, receipt scanning, a recall history with refund help, a "
                      "second-hand checker and household sharing for up to 6 people. New features are added at no extra cost. "
                      "If the Premium paying for a household ends, the household keeps sharing for 7 days, then each person goes "
                      "back to their own cupboard and alerts until it's renewed.")
    TERMS_BUYING = ("<strong>You buy Premium in the app through Google Play</strong>, monthly or yearly (or through the App Store on an "
                    "iPhone, once that's available). The price, how often you pay and the renewal terms are shown before you confirm. "
                    "If the price ever changes, Google Play tells you before it applies, and you can cancel.")
else:
    PRIVACY_PAYMENTS = ("Payment details. Paid plans aren't on sale yet. When they are, payments will be handled by Google Play or the "
                        "App Store, and we'll never see your card details.")
    FAQ_PREMIUM_ADDS = "An unlimited cupboard now, with receipt scanning and family sharing on the way."
    FAQ_PRICE = ""
    FAQ_MANAGE = f"Paid plans aren't on sale yet. When they are, you'll manage or cancel your subscription in Google Play ({MANAGE_STEPS})."
    TERMS_INCLUDES = "At the moment it's an unlimited cupboard."
    TERMS_BUYING = ("<strong>Paid plans aren't on sale yet.</strong> When they are, you'll buy them through Google Play (or the App Store "
                    "on an iPhone). The price, how often you pay and the renewal terms are shown before you buy.")

if RECEIPTS_LIVE:
    PRIVACY_CAMERA = ("If you choose to scan a barcode or snap a receipt, the app uses your camera only for that, and never at any other "
                      "time. Barcodes are read straight from the camera and nothing is recorded. A receipt photo is read on your phone "
                      "by Google's ML Kit text reader, which is built into the app, and the photo is deleted straight after. The photo "
                      "and its text are never sent to us, to Google or to anyone else. Only the item names and brands you choose to add "
                      "are saved, to your cupboard.")
    PRIVACY_MLKIT_ROW = ("<tr><td>Google (ML Kit)</td><td>Reads receipt photos on your phone. The photo and its text stay on your phone. "
                         "ML Kit sends Google technical information about how it's working, such as your phone's model, the app version "
                         "and how quickly it read the receipt, to fix and improve it.</td></tr>\n      ")
    FAQ_RECEIPT = ("<h3>How do I snap a receipt?</h3>\n  <p>With Premium, tap <strong>Snap a receipt</strong> in your cupboard. Lay the "
                   "receipt flat in good light and fill the frame, then take a photo. For a long receipt, do the top first, then tap "
                   "<strong>Scan more of this receipt</strong> for the rest. Tills shorten names, so check each item reads like the "
                   "product before you add it: clear names match recalls better. The photo is read on your phone and deleted straight "
                   "after.</p>\n  ")
    PRIVACY_HISTORY = ", the recalls you've said you have and how you sorted them (your recall history, which stays on your phone)"
    PRIVACY_HOUSEHOLD_ROW = ("      <tr><td>If you start or join a household: which household you're in, the name you give it, and whether the "
                             "person who started it has Premium (and when that was last checked)</td><td>Sharing your cupboard with the people in your household: they see your "
                             "name and the items in your cupboard, and get alerts about them. Your allergy and category choices stay private. "
                             "Leaving the household, or deleting your data, removes you from it.</td></tr>\n")
    PRIVACY_MLKIT_NOTE = (" When you snap a receipt, Google's ML Kit text reader sends Google basic technical information, like your "
                          "phone's model and how quickly it worked, but never the photo or its text (see the table below).")
else:
    PRIVACY_CAMERA = ("If you choose to scan a barcode, the app uses your camera only to read it. Nothing is recorded or saved, and the "
                      "camera is never used at any other time.")
    PRIVACY_MLKIT_ROW = ""
    FAQ_RECEIPT = ""
    PRIVACY_HISTORY = ""
    PRIVACY_MLKIT_NOTE = ""
    PRIVACY_HOUSEHOLD_ROW = ""

LOGO = """<svg class="logo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <rect width="100" height="100" rx="22" fill="#0E1A2B"/>
  <path d="M50 17 84 47H75V82H25V47H16Z" fill="#FB923C" stroke="#FB923C" stroke-width="7" stroke-linejoin="round"/>
  <rect x="45.3" y="41" width="9.4" height="24" rx="4.7" fill="#0E1A2B"/>
  <circle cx="50" cy="73.5" r="5.3" fill="#0E1A2B"/>
</svg>"""

FAVICON = (
    "data:image/svg+xml,"
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E"
    "%3Crect width='100' height='100' rx='22' fill='%230E1A2B'/%3E"
    "%3Cpath d='M50 17 84 47H75V82H25V47H16Z' fill='%23FB923C' stroke='%23FB923C' stroke-width='7' stroke-linejoin='round'/%3E"
    "%3Crect x='45.3' y='41' width='9.4' height='24' rx='4.7' fill='%230E1A2B'/%3E"
    "%3Ccircle cx='50' cy='73.5' r='5.3' fill='%230E1A2B'/%3E%3C/svg%3E"
)

CSS = """
:root {
  --ink: #0E1A2B;
  --signal: #FB923C;
  --rust: #C2410C;
  --rust-ink: #7C2D12;
  --wash: #F3F5F7;
  --paper: #FFFFFF;
  --line: #E2E6EB;
  --muted: #4B5563;
  --teal: #0F766E;
  --serif: Charter, "Bitstream Charter", "Sitka Text", Cambria, "Noto Serif", "Droid Serif", Georgia, serif;
  --sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--wash); color: var(--ink); font: 400 1.0625rem/1.6 var(--serif); }
a { color: var(--rust); text-decoration-thickness: 1px; text-underline-offset: 0.18em; }
a:hover { color: var(--rust-ink); }
a:focus-visible, summary:focus-visible { outline: 3px solid var(--signal); outline-offset: 3px; border-radius: 2px; }
.skip { position: absolute; left: -999px; top: 0; background: var(--paper); padding: 0.5rem 1rem; z-index: 2; font-family: var(--sans); }
.skip:focus { left: 1rem; top: 1rem; }
mark.fill { background: #FEF08A; color: var(--ink); padding: 0 0.2em; }

/* Header and footer */
.top { background: var(--ink); color: #fff; }
.top .bar { max-width: 72rem; margin: 0 auto; padding: 0.875rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.brand { display: flex; align-items: center; gap: 0.625rem; color: #fff; text-decoration: none; font: 700 1.125rem/1 var(--sans); letter-spacing: -0.01em; }
.brand:hover { color: #fff; }
.logo { width: 2.25rem; height: 2.25rem; flex: none; }
.top .logo rect:first-child { fill: #16263C; }
.nav { display: flex; gap: 1.25rem; font: 500 0.9375rem/1 var(--sans); }
.nav a { color: #E2E8F0; text-decoration: none; padding: 0.375rem 0; border-bottom: 2px solid transparent; }
.nav a:hover { color: #fff; }
.nav a[aria-current="page"] { color: #fff; border-bottom-color: var(--signal); }
.foot { border-top: 1px solid var(--line); margin-top: 4rem; }
.foot .bar { max-width: 72rem; margin: 0 auto; padding: 2rem 1.25rem 3rem; font: 400 0.875rem/1.6 var(--sans); color: var(--muted); display: grid; gap: 0.75rem; }
.foot p { margin: 0; max-width: 46rem; }
.foot .links { display: flex; gap: 1.25rem; flex-wrap: wrap; }

/* Long-form pages (privacy, support) */
.doc { max-width: 44rem; margin: 0 auto; padding: 2.75rem 1.25rem 0; }
.doc h1 { font: 700 clamp(2rem, 6vw, 2.75rem)/1.1 var(--serif); letter-spacing: -0.015em; margin: 0 0 0.5rem; }
.updated { font: 400 0.9375rem/1.4 var(--sans); color: var(--muted); margin: 0 0 2rem; }
.lead { font-size: 1.1875rem; margin: 0 0 2rem; }
.doc h2 { font: 700 1.5rem/1.25 var(--serif); margin: 2.75rem 0 0.75rem; scroll-margin-top: 1.5rem; }
.doc h3 { font: 700 1.125rem/1.35 var(--serif); margin: 1.75rem 0 0.375rem; scroll-margin-top: 1.5rem; }
.doc p, .doc li { max-width: 68ch; }
.doc p { margin: 0 0 1rem; }
.doc ul, .doc ol { padding-left: 1.4rem; margin: 0 0 1rem; }
.doc li { margin: 0 0 0.45rem; }
.doc li::marker { color: var(--rust); }
.doc strong { font-weight: 700; }

/* The recall-notice motif: a paper card with an orange band, like the notices shops pin up */
.notice { background: var(--paper); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; box-shadow: 0 1px 0 rgba(14, 26, 43, 0.04), 0 18px 40px -24px rgba(14, 26, 43, 0.35); }
.notice > .band { background: var(--signal); color: var(--ink); font: 700 0.9375rem/1 var(--sans); padding: 0.75rem 1.25rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.notice > .body { padding: 1.25rem 1.25rem 1.375rem; }
.notice > .body > :last-child { margin-bottom: 0; }
.summary ul { margin: 0; padding-left: 1.2rem; }
.summary li { margin: 0 0 0.6rem; }
.summary li:last-child { margin-bottom: 0; }
.contents { font: 400 0.9688rem/1.5 var(--sans); background: var(--paper); border: 1px solid var(--line); border-radius: 6px; padding: 1rem 1.25rem; margin: 1.5rem 0 0; }
.contents p { margin: 0 0 0.5rem; font-weight: 600; }
.contents ol, .contents ul { margin: 0; padding-left: 1.3rem; columns: 2 15rem; column-gap: 2rem; }
.contents li { margin: 0 0 0.3rem; break-inside: avoid; }
.callout { background: #FFF7ED; border: 1px solid #FED7AA; border-top: 4px solid var(--signal); border-radius: 6px; padding: 1.25rem 1.25rem 0.5rem; margin: 1rem 0 1.25rem; }
.callout h2, .callout h3 { margin-top: 0; }
.mail { display: inline-block; font: 600 1.0625rem/1.2 var(--sans); background: var(--ink); color: #fff; text-decoration: none; padding: 0.875rem 1.25rem; border-radius: 10px; margin: 0.25rem 0 0.75rem; }
.mail:hover { color: #fff; background: #1C2E47; }
.small { font: 400 0.9375rem/1.55 var(--sans); color: var(--muted); }
table.data { width: 100%; border-collapse: collapse; font: 400 0.9688rem/1.5 var(--sans); background: var(--paper); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; margin: 0 0 1.25rem; }
table.data th, table.data td { text-align: left; vertical-align: top; padding: 0.75rem 0.875rem; border-bottom: 1px solid var(--line); }
table.data tr:last-child td { border-bottom: 0; }
table.data th { background: #F8FAFC; font-weight: 600; }
table.data td:first-child { font-weight: 600; width: 34%; }
@media (max-width: 560px) {
  table.data, table.data tbody, table.data tr, table.data td { display: block; width: 100%; }
  table.data thead { display: none; }
  table.data td { border-bottom: 0; padding: 0.25rem 0.875rem; }
  table.data td:first-child { padding-top: 0.875rem; width: 100%; }
  table.data tr { border-bottom: 1px solid var(--line); padding-bottom: 0.75rem; }
  table.data tr:last-child { border-bottom: 0; }
}

/* Home page */
.hero { max-width: 72rem; margin: 0 auto; padding: 3.5rem 1.25rem 1rem; display: grid; gap: 3rem; align-items: center; }
@media (min-width: 860px) { .hero { grid-template-columns: 1.05fr 1fr; padding-top: 5rem; } }
.hero h1 { font: 700 clamp(2.4rem, 6.4vw, 4rem)/1.04 var(--serif); letter-spacing: -0.02em; margin: 0 0 1.25rem; max-width: 14ch; }
.hero .lead { font-size: 1.25rem; max-width: 34rem; margin-bottom: 1.5rem; }
.get { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; }
.get span { font: 500 0.9375rem/1.3 var(--sans); opacity: 0.8; }
.store { display: inline-flex; align-items: center; min-height: 48px; font: 700 1.0625rem/1.2 var(--sans); background: var(--ink); color: #fff; text-decoration: none; padding: 0.875rem 1.375rem; border-radius: 12px; }
.store::after { content: "→"; margin-left: 0.6rem; }
.store:hover, .store:focus-visible { background: #1d3150; }
.example { position: relative; max-width: 30rem; width: 100%; justify-self: center; padding-bottom: 2.5rem; margin: 0; }
.example .notice > .body { padding-bottom: 5rem; }
.example .tag { font: 500 0.8125rem/1 var(--sans); color: var(--ink); opacity: 0.75; }
.example h2 { font: 700 1.5rem/1.2 var(--serif); margin: 0 0 0.25rem; }
.example .from { font: 400 0.875rem/1.4 var(--sans); color: var(--muted); margin: 0 0 1rem; }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin: 0 0 1rem; }
.facts div { background: var(--wash); border-radius: 8px; padding: 0.55rem 0.7rem; }
.facts dt { font: 400 0.75rem/1.3 var(--sans); color: var(--muted); }
.facts dd { margin: 0; font: 700 1rem/1.3 var(--sans); }
.todo { font-size: 0.9688rem; margin: 0; }
.ping { position: absolute; left: -1.25rem; right: 2.5rem; bottom: 0; background: var(--ink); color: #fff; border-radius: 18px; padding: 0.875rem 1rem; display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 0.75rem; align-items: start; box-shadow: 0 16px 36px -14px rgba(14, 26, 43, 0.55); font-family: var(--sans); }
.ping .logo { width: 2rem; height: 2rem; grid-row: span 2; }
.ping .logo rect:first-child { fill: #23364F; }
.ping b { font: 600 0.9375rem/1.3 var(--sans); }
.ping span { font: 400 0.875rem/1.4 var(--sans); color: #CBD5E1; }
@media (max-width: 520px) { .ping { left: 0.5rem; right: 0.5rem; } .facts { grid-template-columns: 1fr 1fr; } }
.band-section { max-width: 72rem; margin: 0 auto; padding: 3.5rem 1.25rem 0; }
.band-section h2 { font: 700 1.75rem/1.2 var(--serif); margin: 0 0 0.75rem; letter-spacing: -0.01em; }
.band-section > p { max-width: 40rem; margin: 0 0 1.25rem; }
.watch { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0; margin: 0; list-style: none; font: 500 0.9688rem/1 var(--sans); }
.watch li { display: inline-flex; align-items: center; gap: 0.5rem; background: var(--paper); border: 1px solid var(--line); border-radius: 999px; padding: 0.55rem 0.9rem; }
.watch i { width: 0.625rem; height: 0.625rem; border-radius: 50%; display: inline-block; }
.sources { display: grid; gap: 0; padding: 0; margin: 0 0 1rem; list-style: none; background: var(--paper); border: 1px solid var(--line); border-radius: 6px; max-width: 46rem; }
.sources li { padding: 0.9rem 1.1rem; border-bottom: 1px solid var(--line); }
.sources li:last-child { border-bottom: 0; }
.sources a { font: 600 1rem/1.4 var(--sans); }
.sources span { display: block; font: 400 0.9063rem/1.45 var(--sans); color: var(--muted); }
.why { display: grid; gap: 1rem; margin: 0 0 1rem; }
@media (min-width: 760px) { .why { grid-template-columns: repeat(3, 1fr); } }
.why-card { background: var(--paper); border: 1px solid var(--line); border-top: 4px solid var(--signal); border-radius: 6px; padding: 1.1rem 1.25rem 1.25rem; }
.why-card p { margin: 0 0 0.5rem; }
.why-card .why-figure { font: 800 2.5rem/1 var(--sans); color: var(--rust); letter-spacing: -0.02em; margin-bottom: 0.6rem; }
.why-card .why-source { font: 400 0.8125rem/1.45 var(--sans); color: var(--muted); margin: 0.75rem 0 0; }
.three { display: grid; gap: 1.5rem; max-width: 72rem; }
@media (min-width: 760px) { .three { grid-template-columns: repeat(3, 1fr); } }
.three h3 { font: 700 1.1875rem/1.3 var(--serif); margin: 0 0 0.375rem; }
.three p { margin: 0; }
@media (prefers-reduced-motion: no-preference) {
  .ping { animation: arrive 700ms cubic-bezier(.2, .8, .2, 1) 350ms both; }
  @keyframes arrive { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
}
"""


def page(*, path, title, description, current, body):
    nav_items = [("/support.html", "Help and support", "support"), ("/privacy.html", "Privacy", "privacy")]
    here = ' aria-current="page"'
    nav = "".join(
        f'<a href="{href}"{here if key == current else ""}>{label}</a>'
        for href, label, key in nav_items
    )
    html = f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#0E1A2B">
<link rel="canonical" href="{SITE}{path}">
<link rel="icon" href="{FAVICON}">
<style>{CSS}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="bar">
    <a class="brand" href="/">{LOGO}<span>Heads Up Home</span></a>
    <nav class="nav" aria-label="Main">{nav}</nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
  <div class="bar">
    <div class="links"><a href="/">Home</a><a href="/support.html">Help and support</a><a href="/privacy.html">Privacy policy</a><a href="/terms.html">Terms of service</a><a href="{PLAY_URL}" rel="noopener">Get the app</a><a href="mailto:{EMAIL}">{EMAIL}</a></div>
    <p>Heads Up Home is an independent app. It isn't run by, or connected to, the government, the Food Standards Agency, Food Standards Scotland, the Office for Product Safety and Standards, the MHRA, the Veterinary Medicines Directorate, the Health and Safety Executive or the European Commission. UK recall information comes from their public notices and contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. EU warnings come from the European Commission's Safety Gate open data.</p>
    <p>&copy; 2026 Heads Up Home</p>
  </div>
</footer>
</body>
</html>
"""
    out = ROOT / (path.strip("/") or "index.html")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    return out


# Research on why recalls so often fail to reach people. Keep in step with src/screens/WhyScreen.js.
FACTS = [
    ("10–20%", "Typically only 10–20% of recalled products are returned or fixed. The rest stay in people's homes.",
     "UK Government research (BEIS), 2020",
     "https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/923601/recall-effectiveness-report.pdf"),
    ("54%", "Only about half of UK adults had seen any product recall or safety warning in the past two years.",
     "Office for Product Safety and Standards survey, 2022",
     "https://assets.publishing.service.gov.uk/media/657852770467eb001355f5d0/opss-product-safety-and-consumers-wave-5-main-report.pdf"),
    ("23%", "Only 23% of adults always register new electrical appliances, which is how manufacturers find you when one is recalled.",
     "Electrical Safety First and Ipsos MORI, 2017",
     "https://www.electricalsafetyfirst.org.uk/press-and-media/nearly-three-quarters-of-consumers-risk-missing-dangerous-product-recalls/"),
]

# (name, link, what they publish: written to follow "for" / start a sentence once capitalised)
SOURCES = [
    ("Food Standards Agency", "https://www.food.gov.uk/about-us/recalls-and-alerts", "food recalls and allergy alerts for England, Wales and Northern Ireland"),
    ("Food Standards Scotland", "https://www.foodstandards.gov.scot/alerts", "food recalls and allergy alerts for Scotland"),
    ("Office for Product Safety and Standards", "https://www.gov.uk/product-safety-alerts-reports-recalls", "recalls and safety warnings for products, from toys and baby items to electricals and tools"),
    ("Medicines and Healthcare products Regulatory Agency (MHRA)", "https://www.gov.uk/drug-device-alerts", "medicine recalls and medical device safety alerts"),
    ("Veterinary Medicines Directorate (VMD)", "https://www.gov.uk/government/organisations/veterinary-medicines-directorate", "recalls of medicines for pets and other animals"),
    ("Health and Safety Executive (HSE)", "https://www.hse.gov.uk/safetybulletins/index.htm", "safety alerts about work equipment and protective gear"),
    ("EU Safety Gate (European Commission)", "https://ec.europa.eu/safety-gate-alerts/screen/webReport", "dangerous products reported in the EU, shown in the app as EU warnings because many are also sold in the UK, especially online"),
]


def cap(text):
    return text[:1].upper() + text[1:]

HOME = f"""
<section class="hero" aria-labelledby="hero-title">
  <div>
    <h1 id="hero-title">Know when something in your home is recalled</h1>
    <p class="lead">Heads Up Home collects UK recalls for food, products, medicines and pet items from official sources every hour, and tells you when one matches the allergies in your household, the things you care about, or something in your cupboard.</p>
    <p class="get"><a class="store" href="{PLAY_URL}" rel="noopener">Get it on Google Play</a><span>Free for Android phones</span></p>
  </div>
  <figure class="example" aria-label="An example of what Heads Up Home shows you">
    <div class="notice">
      <div class="band"><span>Product recall</span><span class="tag">Example</span></div>
      <div class="body">
        <h2>Organic baby rice cereal, 200g</h2>
        <p class="from">An example of a food recall</p>
        <dl class="facts">
          <div><dt>Pack size</dt><dd>200g</dd></div>
          <div><dt>Batch code</dt><dd>L4521</dd></div>
          <div><dt>Best before</dt><dd>Mar 2027</dd></div>
        </dl>
        <p class="todo"><strong>What to do:</strong> don't eat it. Take it back to the shop for a full refund, with or without a receipt.</p>
      </div>
    </div>
    <div class="ping" role="img" aria-label="Phone alert: possible recall in your cupboard">
      {LOGO}
      <b>Possible recall in your cupboard</b>
      <span>Baby rice cereal may be affected. Tap to check your batch code.</span>
    </div>
  </figure>
</section>

<section class="band-section" aria-labelledby="why">
  <h2 id="why">Why it matters</h2>
  <p>A recall only keeps you safe if you hear about it. Most of the time, people don't.</p>
  <div class="why">
    {"".join(f'<div class="why-card"><p class="why-figure">{figure}</p><p>{text}</p><p class="why-source">Source: <a href="{url}">{source}</a></p></div>' for figure, text, source, url in FACTS)}
  </div>
  <p class="small">Know someone who should have this? Parents, grandparents, anyone with allergies in the family: send them <a href="/">headsuphome.co.uk</a>.</p>
</section>

<section class="band-section" aria-labelledby="how">
  <h2 id="how">Made for busy homes</h2>
  <div class="three">
    <div><h3>Allergy alerts</h3><p>Choose the allergens in your household and hear straight away when a food is recalled for them.</p></div>
    <div><h3>Your cupboard</h3><p>Scan the things you've bought, from baby food to chargers, and we'll check every new recall against them.</p></div>
    <div><h3>Free safety alerts</h3><p>Recall alerts that keep you safe are free for everyone. No sign-up form: your account is private and needs no email.</p></div>
  </div>
</section>

<section class="band-section" aria-labelledby="what">
  <h2 id="what">What it watches</h2>
  <ul class="watch">
    <li><i style="background:#C2410C"></i>Food and drink</li>
    <li><i style="background:#BE185D"></i>Baby and children</li>
    <li><i style="background:#0F766E"></i>Medicines and health</li>
    <li><i style="background:#8A4B1F"></i>Pets and animals</li>
    <li><i style="background:#B45309"></i>Electrical</li>
    <li><i style="background:#6D28D9"></i>Toys</li>
    <li><i style="background:#0369A1"></i>Trades and tools</li>
    <li><i style="background:#15803D"></i>Home and furniture</li>
    <li><i style="background:#BE123C"></i>Cosmetics</li>
    <li><i style="background:#4338CA"></i>Clothing</li>
  </ul>
</section>

<section class="band-section" aria-labelledby="sources">
  <h2 id="sources">Where recalls come from</h2>
  <p>We check these public sources every hour and always link to the original notice, so you can see it for yourself.</p>
  <ul class="sources">
    {"".join(f'<li><a href="{url}">{name}</a><span>{cap(what)}</span></li>' for name, url, what in SOURCES)}
  </ul>
  <p class="small">Heads Up Home is independent and isn't connected to any of these organisations. For car, van and motorbike recalls, use the government's <a href="https://www.gov.uk/check-vehicle-recall">vehicle recall checker</a>.</p>
</section>
"""

PRIVACY = f"""
<article class="doc">
  <h1>Privacy policy</h1>
  <p class="updated">Last updated {UPDATED}</p>

  <section class="notice summary" aria-labelledby="short">
    <h2 id="short" class="band" style="margin:0;font:700 0.9375rem/1 var(--sans)">The short version</h2>
    <div class="body">
      <ul>
        <li>We collect as little as we can. We don't ask for your name, email or location, and there are no adverts or tracking.</li>
        <li>If you turn on alerts, the app creates a private account for you with no email or password. Your choices and cupboard are copied to it, so we can tell you about recalls while the app is closed.</li>
        <li>Allergies you choose are health information. We only use them to find recalls for you.</li>
        <li>We never sell your information or use it for advertising.</li>
        <li>You can delete everything at any time in the app: <strong>My alerts</strong>, then <strong>Delete my data</strong>.</li>
      </ul>
    </div>
  </section>

  <nav class="contents" aria-label="On this page">
    <p>On this page</p>
    <ol>
      <li><a href="#who">Who we are</a></li>
      <li><a href="#what">What we collect and why</a></li>
      <li><a href="#allergies">Allergy information</a></li>
      <li><a href="#legal">Our legal reasons</a></li>
      <li><a href="#sharing">Who helps us run the app</a></li>
      <li><a href="#abroad">Information outside the UK</a></li>
      <li><a href="#keep">How long we keep it</a></li>
      <li><a href="#delete-your-data">Deleting your data</a></li>
      <li><a href="#rights">Your rights</a></li>
      <li><a href="#security">Keeping it safe</a></li>
      <li><a href="#children">Children</a></li>
      <li><a href="#website">This website</a></li>
      <li><a href="#changes">Changes to this policy</a></li>
      <li><a href="#contact">Contact us</a></li>
    </ol>
  </nav>

  <h2 id="who">1. Who we are</h2>
  <p>Heads Up Home is an app that tells people in the UK about recalls of food, products, medicines and pet items. It's run by Mr {CONTROLLER}, a sole trader based in the United Kingdom, trading as Heads Up Home. In this policy, "we" and "us" mean Mr {CONTROLLER}.</p>
  <p>Under UK data protection law we're the "controller" of the personal information described here, which means we decide how it's used and we're responsible for looking after it. We're registered with the Information Commissioner's Office (ICO), registration number <a href="https://ico.org.uk/ESDWebPages/Entry/{ICO_NUMBER}">{ICO_NUMBER}</a>. You can contact us at <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>

  <h2 id="what">2. What we collect and why</h2>
  <h3>On your phone</h3>
  <p>Everything you choose in the app is saved on your phone: the categories you watch, the allergens in your household, the items in your cupboard{PRIVACY_HISTORY}, and whether you're on a free trial. If you never turn on alerts, this information stays on your phone and isn't sent to us.</p>

  <h3>If you turn on alerts</h3>
  <p>Alerts need to reach you while the app is closed, so when you turn them on the app creates a private account for you and copies the following to it:</p>
  <table class="data">
    <thead><tr><th scope="col">Information</th><th scope="col">What it's used for</th></tr></thead>
    <tbody>
      <tr><td>A random account number</td><td>Telling your information apart from everyone else's. It isn't linked to your name, email or phone number.</td></tr>
      <tr><td>Your choices: the categories you watch, the allergens in your household, and whether you want alerts straight away or as a daily summary</td><td>Deciding which new recalls to tell you about, and when.</td></tr>
      <tr><td>Your cupboard: the product names, brands and barcodes you add, and any recalls you've marked as "Not mine"</td><td>Checking each new recall against the things you own, and not alerting you again about something you've ruled out.</td></tr>
      <tr><td>Your phone's alert address (a code that lets notifications reach this phone) and whether it's an Android phone or an iPhone</td><td>Sending alerts to your phone.</td></tr>
      <tr><td>Your alert history: which recalls we've alerted you about, and why</td><td>Making sure you never get the same alert twice, and sending daily summaries.</td></tr>
{PRIVACY_HOUSEHOLD_ROW}    </tbody>
  </table>
  <p>Changes you make in the app are copied to your account a moment later. If you remove an allergen or a cupboard item, it's removed from your account too.</p>

  <h3>Technical information</h3>
  <p>When the app or this website connects to our servers, our providers automatically record technical details such as your IP address, the type of device and the time. They keep these logs for a short time, to keep the service secure and fix problems.</p>
  <p>When you search for a recall or scan a barcode, the words or barcode are sent to our servers so we can check every recall, including older ones. They aren't saved to your account, but they may appear in those short-lived logs.</p>

  <h3>Our shared product list</h3>
  <p>If you scan a barcode that none of the product databases know and type the product's name to add it to your cupboard, that barcode, name and brand are added to Heads Up Home's shared product list. Then the next person who scans it can see what it is. Nothing about you is added with it, and it isn't linked to your account. Please don't type personal information into product names.</p>

  <h3>Your camera</h3>
  <p>{PRIVACY_CAMERA}</p>

  <h3>What we don't collect</h3>
  <ul>
    <li>Your name, email address, phone number or postal address.</li>
    <li>Your location, contacts or photos.</li>
    <li>Advertising IDs or analytics. The app has no adverts and no tracking.{PRIVACY_MLKIT_NOTE}</li>
    <li>{PRIVACY_PAYMENTS}</li>
  </ul>

  <h2 id="allergies">3. Allergy information</h2>
  <p>The allergens you choose could say something about your health, or the health of people you live with. UK law treats this as "special category" health information, so we're especially careful with it:</p>
  <ul>
    <li>We only use it to find recalls that matter to your household. We don't use it for anything else and never share it for marketing.</li>
    <li>We only hold it if you choose allergens yourself. Choosing them is how you give us your explicit consent.</li>
    <li>You can withdraw your consent at any time by clearing your allergens in <strong>My alerts</strong>. They're removed from your account straight away.</li>
  </ul>

  <h2 id="legal">4. Our legal reasons</h2>
  <p>Data protection law says we need a lawful reason (a "lawful basis") for each use of your information:</p>
  <ul>
    <li><strong>Running the app and sending the alerts you ask for:</strong> this is necessary to provide the service you've asked for (contract).</li>
    <li><strong>Allergy information:</strong> your explicit consent, which you can withdraw at any time.</li>
    <li><strong>Notifications:</strong> your permission, given on your phone. You can turn notifications off in your phone's settings at any time.</li>
    <li><strong>Technical logs and security:</strong> our legitimate interest in keeping the service safe and working properly.</li>
  </ul>

  <h2 id="sharing">5. Who helps us run the app</h2>
  <p>We use a small number of trusted companies to run Heads Up Home. They only handle your information to provide their service to us, and we never sell your information or share it for advertising.</p>
  <table class="data">
    <thead><tr><th scope="col">Company</th><th scope="col">What they do</th></tr></thead>
    <tbody>
      <tr><td>Supabase</td><td>Hosts our database and private accounts. Your account and choices are stored in London, UK.</td></tr>
      <tr><td>Expo (650 Industries, Inc., USA)</td><td>Passes alerts from our servers to your phone. It receives your phone's alert address and the text of each alert, which may include the name of a cupboard item.</td></tr>
      <tr><td>Google (Firebase Cloud Messaging) and, on iPhones, Apple</td><td>Deliver notifications to Android phones and iPhones.</td></tr>
      <tr><td>Open Food Facts (France)</td><td>Free, shared product databases: Open Food Facts, Open Beauty Facts, Open Pet Food Facts and Open Products Facts. When you scan a barcode, the app asks them what the product is, and when you open a food recall that has a barcode but no official photo, it asks for a photo. Only the barcode is sent, nothing about you, though like any website they'll see your IP address.</td></tr>
      {PRIVACY_MLKIT_ROW}<tr><td>IONOS</td><td>Hosts this website.</td></tr>
    </tbody>
  </table>
  <p>When you download the app from Google Play or the App Store, Google's or Apple's own privacy policy also applies. We may also share information if the law requires it, for example with the police or a court.</p>

  <h2 id="abroad">6. Information outside the UK</h2>
  <p>Your account and choices are stored in the UK. Some of our providers, such as Expo and Google, may process information in other countries, including the USA, when they deliver your alerts. When this happens, your information is protected by safeguards approved under UK law, such as the UK-US data bridge or standard contractual clauses.</p>

  <h2 id="keep">7. How long we keep it</h2>
  <ul>
    <li><strong>On your phone:</strong> until you delete the app or use <strong>Delete my data</strong>.</li>
    <li><strong>Your account and everything linked to it:</strong> until you delete it, in the app or by emailing us.</li>
    <li><strong>Your phone's alert address:</strong> deleted automatically if we're told it no longer works, for example after the app has been uninstalled.</li>
    <li><strong>Technical logs:</strong> kept by our providers for a short time and then deleted automatically.</li>
  </ul>
  <p>Uninstalling the app doesn't delete your account by itself. To remove everything, use <strong>Delete my data</strong> before you uninstall, or email us.</p>

  <section class="callout" aria-labelledby="delete-your-data">
    <h2 id="delete-your-data">8. Deleting your data</h2>
    <p><strong>In the app:</strong> open Heads Up Home, go to <strong>My alerts</strong>, scroll down and tap <strong>Delete my data</strong>, then <strong>Delete</strong>. This immediately deletes your account and everything linked to it from our servers (your choices, allergens, cupboard, alert history and your phone's alert address) and resets the app on your phone.</p>
    <p><strong>By email:</strong> if you can't use the app, email <a href="mailto:{EMAIL}?subject=Delete%20my%20Heads%20Up%20Home%20data">{EMAIL}</a> with the subject "Delete my Heads Up Home data". Accounts don't have names or emails, so please include your account number, which you'll find in <strong>My alerts</strong>. We'll delete your data within 30 days and let you know when it's done.</p>
  </section>

  <h2 id="rights">9. Your rights</h2>
  <p>Under UK data protection law you have the right to:</p>
  <ul>
    <li>ask for a copy of the information we hold about you</li>
    <li>ask us to correct it</li>
    <li>ask us to delete it</li>
    <li>ask us to limit how we use it, or object to how we use it</li>
    <li>ask for your information in a format you can take elsewhere</li>
    <li>withdraw your consent at any time, where we rely on it</li>
  </ul>
  <p>To use any of these rights, email <a href="mailto:{EMAIL}">{EMAIL}</a> with your account number from <strong>My alerts</strong>. We'll reply within one month.</p>
  <p>If you're unhappy with how we've handled your information, please tell us first so we can put it right. You can also complain to the Information Commissioner's Office (ICO) at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a> or on 0303 123 1113.</p>

  <h2 id="security">10. Keeping it safe</h2>
  <p>Information is encrypted while it travels between the app and our servers. Our database is set up so that each account can only see its own information, and only the people who run Heads Up Home can manage it. We also keep what we collect to a minimum: the safest information is the information we never hold.</p>

  <h2 id="children">11. Children</h2>
  <p>Heads Up Home is designed for adults looking after a household. It isn't aimed at children.</p>

  <h2 id="website">12. This website</h2>
  <p>This website doesn't use cookies, analytics or adverts, and it doesn't load anything from other companies. Our web host keeps the standard technical logs described above.</p>

  <h2 id="changes">13. Changes to this policy</h2>
  <p>If we change how we use your information, we'll update this page and the date at the top. If a change is important, we'll also tell you in the app.</p>

  <h2 id="contact">14. Contact us</h2>
  <p>Questions about this policy or your information? Email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
</article>
"""

SUPPORT = f"""
<article class="doc">
  <h1>Help and support</h1>
  <p class="updated">Last updated {UPDATED}</p>
  <p class="lead">Questions about Heads Up Home? You'll find most answers here. If not, email us and we'll help.</p>
  <a class="mail" href="mailto:{EMAIL}?subject=Heads%20Up%20Home%20help">Email {EMAIL}</a>
  <p class="small">It helps to tell us what happened. If your question is about your data, include your account number from <strong>My alerts</strong>.</p>

  <nav class="contents" aria-label="On this page">
    <p>On this page</p>
    <ul>
      <li><a href="#alerts">Alerts</a></li>
      <li><a href="#not-getting-alerts">Not getting alerts?</a></li>
      <li><a href="#cupboard">Your cupboard</a></li>
      <li><a href="#recalled">If you have a recalled product</a></li>
      <li><a href="#recalls">Where recalls come from</a></li>
      <li><a href="#premium">Premium and the free trial</a></li>
      <li><a href="#data">Your data and privacy</a></li>
      <li><a href="#delete-your-data">Delete your data</a></li>
    </ul>
  </nav>

  <h2 id="alerts">Alerts</h2>
  <h3>How do alerts work?</h3>
  <p>Every hour, Heads Up Home checks for new recalls from the UK's food, product and medicine safety organisations. When a new recall matches something you've told us about, we send an alert to your phone:</p>
  <ul>
    <li><strong>Allergy alerts</strong> when a food is recalled because of an allergen in your household. Choose from the 14 allergens food labels must show, tap <strong>All 14 allergens</strong> to follow them all, or add anything else your household avoids, like kiwi.</li>
    <li><strong>Cupboard alerts</strong> when a recall may match something in your cupboard.</li>
    <li><strong>Category alerts</strong> for the kinds of recall you watch, like baby products or electricals.</li>
  </ul>
  <p>Allergy and cupboard alerts always come straight away, because they're about safety. Category alerts can come straight away or as one daily summary. You can choose in <strong>My alerts</strong>.</p>
  <h3>Do I need an account?</h3>
  <p>The app creates a private account for you when you turn on alerts. It doesn't need an email address or password. You can browse every recall without turning alerts on.</p>

  <h2 id="not-getting-alerts">Not getting alerts?</h2>
  <ol>
    <li>Open <strong>My alerts</strong> and check it says <strong>Alerts are on</strong>. If not, tap <strong>Turn on alerts</strong> and allow notifications.</li>
    <li>Check your phone allows notifications from Heads Up Home. On Android, go to <strong>Settings</strong>, then <strong>Apps</strong>, then <strong>Heads Up Home</strong>, then <strong>Notifications</strong>, and make sure <strong>Recall alerts</strong> is switched on.</li>
    <li>Some phones pause apps to save battery. On a Samsung phone, go to <strong>Settings</strong>, then <strong>Battery</strong>, then <strong>Background usage limits</strong>, and make sure Heads Up Home isn't listed under <strong>Sleeping apps</strong> or <strong>Deep sleeping apps</strong>.</li>
    <li>Tap <strong>Send me a test alert</strong> in My alerts to see an alert on your phone.</li>
  </ol>
  <p>Still nothing? Email us and we'll help.</p>

  <h2 id="cupboard">Your cupboard</h2>
  <h3>What is the cupboard?</h3>
  <p>It's a list of things you have at home, like baby food, chargers or toys. Scan each item's barcode or type its name and brand, and we'll check every new recall against your list. The free cupboard holds 10 items; Premium has no limit.</p>
  <h3>How do I scan a barcode?</h3>
  <p>To add something to your cupboard, tap <strong>Scan a barcode</strong> in your cupboard. To check a product, for example while you're shopping, tap <strong>Check a product</strong> on the home screen. Allow the camera when your phone asks, then point it at the barcode and hold it steady for a moment. The frame turns green while it reads, which takes about a second. If the camera won't read it, you can type the numbers under the barcode instead.</p>
  {FAQ_RECEIPT}<h3>The scanner didn't know my product</h3>
  <p>We look products up in several free product databases, covering food, toiletries, cosmetics, pet food and household goods, but none of them knows everything. If yours isn't found, type its name and brand and it's added to your cupboard as normal. Your name for it then helps the next person who scans it.</p>
  <h3>What does "possible match" mean?</h3>
  <p>Most recalls only affect certain batches, so a name match doesn't always mean your pack is affected. When you see a possible match, open the recall and compare the batch code, best before date and pack size with your product. If yours doesn't match, tap <strong>Not mine</strong> and we won't alert you about it again.</p>

  <h2 id="recalled">If you have a recalled product</h2>
  <ul>
    <li>Stop using it, and follow the <strong>What to do</strong> advice on the recall.</li>
    <li>Most shops give a full refund for recalled products, usually with or without a receipt.</li>
    <li>Tap <strong>I have this</strong> to keep it on your list until it's sorted.</li>
    <li>For medicines, don't stop taking a prescribed medicine without talking to your pharmacist, doctor or nurse first.</li>
    <li>For pet medicines, talk to your vet before stopping or changing your pet's treatment.</li>
    <li>If someone has become ill or been hurt, get medical advice straight away. Call 999 in an emergency, or 111 for urgent advice.</li>
  </ul>

  <h2 id="recalls">Where recalls come from</h2>
  <p>We collect the public recall notices published by:</p>
  <ul>
    {"".join(f'<li><a href="{url}">{name}</a>, for {what}</li>' for name, url, what in SOURCES)}
  </ul>
  <p>We check for new notices every hour, and every recall in the app links to the original notice so you can check it for yourself.</p>
  <h3>Is Heads Up Home an official government app?</h3>
  <p>No. Heads Up Home is an independent app. It isn't run by, or connected to, the government or any of the organisations above. Their notices contain public sector information licensed under the Open Government Licence v3.0.</p>
  <h3>Does it include every recall?</h3>
  <p>It includes every notice these organisations publish. Some recalls are only announced by a shop or manufacturer, and car, van and motorbike recalls are on the government's <a href="https://www.gov.uk/check-vehicle-recall">vehicle recall checker</a>. We can't promise to catch every recall, so always follow official advice.</p>
  <h3>Something in a recall looks wrong</h3>
  <p>Please email us with the recall's name and what looks wrong, and we'll check it against the original notice.</p>

  <h2 id="premium">Premium and the free trial</h2>
  <h3>What's free?</h3>
  <p>Every recall, every safety alert, barcode scanning and a cupboard of up to 10 items. Safety alerts will always be free.</p>
  <h3>What does Premium add?</h3>
  <p>{FAQ_PREMIUM_ADDS}</p>
  {FAQ_PRICE}<h3>How does the free trial work?</h3>
  <p>The 14-day trial doesn't need any payment details. When it ends, you go back to the free plan and keep your cupboard. {FAQ_MANAGE}</p>

  <h2 id="data">Your data and privacy</h2>
  <p>We collect as little as we can: no name, no email, no location and no tracking. Our <a href="/privacy.html">privacy policy</a> explains exactly what we hold and why.</p>
  <h3>I've got a new phone</h3>
  <p>For now, a new phone starts fresh. Linking an email address, so you can move your cupboard to a new phone, is coming soon.</p>

  <section class="callout" aria-labelledby="delete-your-data">
    <h2 id="delete-your-data">Delete your data</h2>
    <p>You can delete your Heads Up Home account and all the data linked to it at any time.</p>
    <p><strong>In the app:</strong></p>
    <ol>
      <li>Open Heads Up Home and go to <strong>My alerts</strong>.</li>
      <li>Scroll down and tap <strong>Delete my data</strong>.</li>
      <li>Tap <strong>Delete</strong> to confirm.</li>
    </ol>
    <p>This immediately deletes your account, choices, allergens, cupboard, alert history and your phone's alert address from our servers, and resets the app on your phone.</p>
    <p><strong>By email:</strong> if you no longer have the app, email <a href="mailto:{EMAIL}?subject=Delete%20my%20Heads%20Up%20Home%20data">{EMAIL}</a> with the subject "Delete my Heads Up Home data", and include your account number if you have it (it's shown in My alerts). We'll delete your data within 30 days and confirm when it's done.</p>
    <p>We don't keep any of your data after it's deleted, apart from short-lived technical logs held by our providers, which are deleted automatically.</p>
  </section>
</article>
"""


TERMS = f"""
<article class="doc">
  <h1>Terms of service</h1>
  <p class="updated">Last updated {TERMS_UPDATED}</p>
  <p class="lead">These terms cover the Heads Up Home app and this website. Please read section 3: Heads Up Home helps you hear about recalls, but it can't promise to catch every one.</p>

  <nav class="contents" aria-label="On this page">
    <p>On this page</p>
    <ol>
      <li><a href="#who">Who we are</a></li>
      <li><a href="#what">What Heads Up Home does</a></li>
      <li><a href="#limits">What it can't do</a></li>
      <li><a href="#using">Using the app</a></li>
      <li><a href="#premium">Premium and the free trial</a></li>
      <li><a href="#content">Recall information and other content</a></li>
      <li><a href="#privacy">Your information</a></li>
      <li><a href="#changes">Changes, and if the service stops</a></li>
      <li><a href="#responsibility">Our responsibility to you</a></li>
      <li><a href="#law">Complaints and the law</a></li>
    </ol>
  </nav>

  <h2 id="who">1. Who we are</h2>
  <p>Heads Up Home is run by Mr {CONTROLLER}, a sole trader based in the United Kingdom, trading as Heads Up Home. In these terms, "we", "us" and "our" mean Mr {CONTROLLER}. You can contact us at <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
  <p>By using the app you agree to these terms. Our <a href="/privacy.html">privacy policy</a> explains how we look after your information.</p>

  <h2 id="what">2. What Heads Up Home does</h2>
  <p>Heads Up Home collects the public recall and safety notices published by the UK's food, product, medicine, veterinary medicine and workplace safety organisations, and product safety warnings published by the European Commission. It tells you about the ones that match the categories, allergens and cupboard items you choose.</p>
  <p>Heads Up Home is independent. It isn't run by, or connected to, any of those organisations.</p>

  <section class="callout" aria-labelledby="limits">
    <h2 id="limits">3. What it can't do</h2>
    <ul>
      <li><strong>It can't promise to catch every recall, or to tell you straight away.</strong> We check for new notices every hour and match them as carefully as we can. But notices can be published late, changed, or worded in ways we can't match. Alerts also depend on your phone, its settings, your internet connection and the companies that deliver notifications.</li>
      <li><strong>Don't rely on it as your only way of hearing about recalls.</strong> Always check the official notice, which we link to, and the product's own label and packaging.</li>
      <li><strong>If you have an allergy, keep checking every label.</strong> No alert doesn't mean a product is safe for you.</li>
      <li><strong>It doesn't give medical, veterinary or legal advice.</strong> Before stopping or changing a medicine, talk to your pharmacist, doctor or nurse. For pet medicines, talk to your vet. In an emergency, call 999, or 111 for urgent medical advice.</li>
      <li><strong>Product details can be wrong.</strong> When you scan a barcode, product names and photos come from shared databases such as Open Food Facts, and from names other Heads Up Home users have typed in. Anyone can add to them.</li>
    </ul>
  </section>

  <h2 id="using">4. Using the app</h2>
  <ul>
    <li>Heads Up Home is free to download. The free plan includes every recall and safety alert, barcode scanning and a cupboard of up to 10 items.</li>
    <li>It's designed for adults looking after a household.</li>
    <li>Please don't misuse the app or our servers. That includes trying to get into anyone else's account, copying our recall database in bulk, overloading our systems, or taking the app apart, except where the law allows it.</li>
  </ul>

  <h2 id="premium">5. Premium and the free trial</h2>
  <ul>
    <li><strong>What Premium includes</strong> is described in the app before you buy. {TERMS_INCLUDES}</li>
    <li><strong>The free trial</strong> lasts 14 days and doesn't need any payment details. When it ends, you go back to the free plan.</li>
    <li>{TERMS_BUYING}</li>
    <li><strong>Subscriptions renew automatically</strong> until you cancel. You can cancel at any time in Google Play: Play Store, then your profile picture, then <strong>Payments and subscriptions</strong>, then <strong>Subscriptions</strong>. You keep Premium until the end of the period you've paid for.</li>
    <li><strong>Payments and refunds</strong> are handled by Google (or Apple) under their own terms. We never see your card details. If something goes wrong with a payment, email us as well and we'll help.</li>
  </ul>
  <p>None of this affects your legal rights as a consumer.</p>

  <h2 id="content">6. Recall information and other content</h2>
  <ul>
    <li>UK recall information comes from public notices and contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>.</li>
    <li>EU warnings come from the European Commission's Safety Gate open data.</li>
    <li>Product names and photos come from <a href="https://world.openfoodfacts.org/">Open Food Facts</a> and its sister databases (Open Beauty Facts, Open Pet Food Facts and Open Products Facts), available under the Open Database Licence, with photos under Creative Commons licences.</li>
    <li>If you type a name for a barcode no database knows, you let us add that name and barcode to our shared product list, so others can see what the product is. Please only type the product's name and brand.</li>
    <li>We sometimes shorten or reformat notices so they're easier to read. The official notice is always the one to follow.</li>
    <li>The Heads Up Home name, logo and app, and the text we write ourselves, belong to us.</li>
  </ul>

  <h2 id="privacy">7. Your information</h2>
  <p>Our <a href="/privacy.html">privacy policy</a> explains what we collect, why, and your rights. You can delete all your data at any time in the app: <strong>My alerts</strong>, then <strong>Delete my data</strong>.</p>

  <h2 id="changes">8. Changes, and if the service stops</h2>
  <ul>
    <li>We may update the app, change its features or update these terms, for example to add new features or because the law changes. If a change is important, we'll tell you in the app, and the date at the top of this page will change.</li>
    <li>If a change makes Premium significantly worse for you, tell us and we'll put it right, which may include a refund for time you haven't used.</li>
    <li>We may pause the service for maintenance or because a source changes how it publishes notices. If we ever close Heads Up Home, we'll tell you in the app where we can, and refund any Premium time you've paid for but not used.</li>
    <li>We may suspend an account that breaks these terms.</li>
  </ul>

  <h2 id="responsibility">9. Our responsibility to you</h2>
  <ul>
    <li>If we break these terms or don't use reasonable care and skill, we're responsible for loss or damage you suffer that was a foreseeable result. We're not responsible for loss that wasn't foreseeable.</li>
    <li>Heads Up Home is for personal and household use. We're not responsible for any business losses.</li>
    <li>We're not responsible for delays or problems caused by things outside our reasonable control, such as a source publishing a notice late or with mistakes, errors in shared product databases, or problems with your phone, your network or notification services.</li>
    <li>Nothing in these terms limits our responsibility for death or personal injury caused by our negligence, for fraud, or for anything else the law doesn't allow us to limit. Your legal rights, including under the Consumer Rights Act 2015, aren't affected.</li>
  </ul>

  <h2 id="law">10. Complaints and the law</h2>
  <p>If you're unhappy with anything, please email <a href="mailto:{EMAIL}">{EMAIL}</a> and we'll try to put it right. We aim to reply within a week.</p>
  <p>These terms are governed by the law of England and Wales. If you live in Scotland or Northern Ireland, you can also bring legal proceedings in your local courts.</p>
</article>
"""


def main():
    written = [
        page(path="/", title="Heads Up Home: UK recall alerts for your home",
             description="Heads Up Home tells you when food, products, medicines or pet items in your home are recalled in the UK.",
             current="home", body=HOME),
        page(path="/privacy.html", title="Privacy policy | Heads Up Home",
             description="How Heads Up Home collects, uses and protects your information.",
             current="privacy", body=PRIVACY),
        page(path="/support.html", title="Help and support | Heads Up Home",
             description="Answers to common questions about Heads Up Home, and how to contact us or delete your data.",
             current="support", body=SUPPORT),
        page(path="/terms.html", title="Terms of service | Heads Up Home",
             description="The terms for using the Heads Up Home app and website.",
             current="terms", body=TERMS),
    ]
    # On IONOS the site sits beside a sample WordPress install, whose index.php would answer
    # first. A copy of the home page named index.php takes its place.
    php = ROOT / "index.php"
    php.write_text((ROOT / "index.html").read_text(encoding="utf-8"), encoding="utf-8")
    written.append(php)
    for p in written:
        print(p.relative_to(ROOT.parent), p.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
