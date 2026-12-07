<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Heads Up Home: UK recall alerts for your home</title>
<meta name="description" content="Heads Up Home tells you when food, products, medicines or pet items in your home are recalled in the UK.">
<meta name="theme-color" content="#0E1A2B">
<link rel="canonical" href="https://headsuphome.co.uk/">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%230E1A2B'/%3E%3Cpath d='M50 17 84 47H75V82H25V47H16Z' fill='%23FB923C' stroke='%23FB923C' stroke-width='7' stroke-linejoin='round'/%3E%3Crect x='45.3' y='41' width='9.4' height='24' rx='4.7' fill='%230E1A2B'/%3E%3Ccircle cx='50' cy='73.5' r='5.3' fill='%230E1A2B'/%3E%3C/svg%3E">
<style>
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
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="bar">
    <a class="brand" href="/"><svg class="logo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <rect width="100" height="100" rx="22" fill="#0E1A2B"/>
  <path d="M50 17 84 47H75V82H25V47H16Z" fill="#FB923C" stroke="#FB923C" stroke-width="7" stroke-linejoin="round"/>
  <rect x="45.3" y="41" width="9.4" height="24" rx="4.7" fill="#0E1A2B"/>
  <circle cx="50" cy="73.5" r="5.3" fill="#0E1A2B"/>
</svg><span>Heads Up Home</span></a>
    <nav class="nav" aria-label="Main"><a href="/support.html">Help and support</a><a href="/privacy.html">Privacy</a></nav>
  </div>
</header>
<main id="main">

<section class="hero" aria-labelledby="hero-title">
  <div>
    <h1 id="hero-title">Know when something in your home is recalled</h1>
    <p class="lead">Heads Up Home collects UK recalls for food, products, medicines and pet items from official sources every hour, and tells you when one matches the allergies in your household, the things you care about, or something in your cupboard.</p>
    <p class="get"><a class="store" href="https://play.google.com/store/apps/details?id=uk.co.headsuphome.app" rel="noopener">Get it on Google Play</a><span>Free for Android phones</span></p>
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
      <svg class="logo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  <rect width="100" height="100" rx="22" fill="#0E1A2B"/>
  <path d="M50 17 84 47H75V82H25V47H16Z" fill="#FB923C" stroke="#FB923C" stroke-width="7" stroke-linejoin="round"/>
  <rect x="45.3" y="41" width="9.4" height="24" rx="4.7" fill="#0E1A2B"/>
  <circle cx="50" cy="73.5" r="5.3" fill="#0E1A2B"/>
</svg>
      <b>Possible recall in your cupboard</b>
      <span>Baby rice cereal may be affected. Tap to check your batch code.</span>
    </div>
  </figure>
</section>

<section class="band-section" aria-labelledby="why">
  <h2 id="why">Why it matters</h2>
  <p>A recall only keeps you safe if you hear about it. Most of the time, people don't.</p>
  <div class="why">
    <div class="why-card"><p class="why-figure">10–20%</p><p>Typically only 10–20% of recalled products are returned or fixed. The rest stay in people's homes.</p><p class="why-source">Source: <a href="https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/923601/recall-effectiveness-report.pdf">UK Government research (BEIS), 2020</a></p></div><div class="why-card"><p class="why-figure">54%</p><p>Only about half of UK adults had seen any product recall or safety warning in the past two years.</p><p class="why-source">Source: <a href="https://assets.publishing.service.gov.uk/media/657852770467eb001355f5d0/opss-product-safety-and-consumers-wave-5-main-report.pdf">Office for Product Safety and Standards survey, 2022</a></p></div><div class="why-card"><p class="why-figure">23%</p><p>Only 23% of adults always register new electrical appliances, which is how manufacturers find you when one is recalled.</p><p class="why-source">Source: <a href="https://www.electricalsafetyfirst.org.uk/press-and-media/nearly-three-quarters-of-consumers-risk-missing-dangerous-product-recalls/">Electrical Safety First and Ipsos MORI, 2017</a></p></div>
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
    <li><a href="https://www.food.gov.uk/about-us/recalls-and-alerts">Food Standards Agency</a><span>Food recalls and allergy alerts for England, Wales and Northern Ireland</span></li><li><a href="https://www.foodstandards.gov.scot/alerts">Food Standards Scotland</a><span>Food recalls and allergy alerts for Scotland</span></li><li><a href="https://www.gov.uk/product-safety-alerts-reports-recalls">Office for Product Safety and Standards</a><span>Recalls and safety warnings for products, from toys and baby items to electricals and tools</span></li><li><a href="https://www.gov.uk/drug-device-alerts">Medicines and Healthcare products Regulatory Agency (MHRA)</a><span>Medicine recalls and medical device safety alerts</span></li><li><a href="https://www.gov.uk/government/organisations/veterinary-medicines-directorate">Veterinary Medicines Directorate (VMD)</a><span>Recalls of medicines for pets and other animals</span></li><li><a href="https://www.hse.gov.uk/safetybulletins/index.htm">Health and Safety Executive (HSE)</a><span>Safety alerts about work equipment and protective gear</span></li><li><a href="https://ec.europa.eu/safety-gate-alerts/screen/webReport">EU Safety Gate (European Commission)</a><span>Dangerous products reported in the EU, shown in the app as EU warnings because many are also sold in the UK, especially online</span></li>
  </ul>
  <p class="small">Heads Up Home is independent and isn't connected to any of these organisations. For car, van and motorbike recalls, use the government's <a href="https://www.gov.uk/check-vehicle-recall">vehicle recall checker</a>.</p>
</section>

</main>
<footer class="foot">
  <div class="bar">
    <div class="links"><a href="/">Home</a><a href="/support.html">Help and support</a><a href="/privacy.html">Privacy policy</a><a href="/terms.html">Terms of service</a><a href="https://play.google.com/store/apps/details?id=uk.co.headsuphome.app" rel="noopener">Get the app</a><a href="mailto:support@headsuphome.co.uk">support@headsuphome.co.uk</a></div>
    <p>Heads Up Home is an independent app. It isn't run by, or connected to, the government, the Food Standards Agency, Food Standards Scotland, the Office for Product Safety and Standards, the MHRA, the Veterinary Medicines Directorate, the Health and Safety Executive or the European Commission. UK recall information comes from their public notices and contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. EU warnings come from the European Commission's Safety Gate open data.</p>
    <p>&copy; 2026 Heads Up Home</p>
  </div>
</footer>
</body>
</html>
