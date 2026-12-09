import { page, titleCard, esc, lines, contact } from '../layout.js';
import { monogram } from '../monogram.js';
import { site } from '../data/site.js';
import { services, serviceBySlug } from '../data/services.js';
import { packages, rates, budgetNotes, fmt, rushPct, depositPct } from '../data/pricing.js';

/** The starting rates as JSON for the planner and the contact form (public/assets/js/quote.js reads it). */
const rateData = () => `<script type="application/json" id="rate-data">${JSON.stringify({
  rates: Object.fromEntries(services.map((s) => [s.slug, { title: s.title, from: rates[s.slug].from, unit: rates[s.slug].unit }])),
  rushPct, depositPct,
}).replace(/</g, '\\u003c')}</script>`;
const MINUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" stroke-width="1.8"/></svg>';
const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.8"/></svg>';
import { steps, faqs } from '../data/process.js';
import { testimonials } from '../data/testimonials.js';
import { ctaBand } from './shared.js';
import { pages } from '../data/pages.js';

/* ------------------------------------------------------------------ Process */
export function processPage() {
  const body = `
${titleCard({ backdrop: 'process', crumb: 'Process', title: pages.process.heading, lede: pages.process.lede })}
<section class="strip-scene" data-scene="strip" data-still="0" style="--length: 420">
  <div class="frame">
    <h2 class="sr-only">The six stages</h2>
    <div class="strip-wrap">
      <ol class="strip">
        ${steps.map((s, i) => `<li class="strip-frame">
          <span class="strip-n">${i + 1}</span>
          <h3>${s.title}</h3>
          <p class="strip-when">${s.when}</p>
          <p>${s.text}</p>
          <p class="strip-get"><b>You get</b> ${s.youGet}</p>
        </li>`).join('')}
      </ol>
    </div>
    <div class="strip-progress" aria-hidden="true"><i></i></div>
  </div>
</section>
<section class="faq" data-scene="faq" data-flow>
  <div class="frame wrap narrow">
    <h2 class="display-2">${pages.process.faqTitle}</h2>
    <div class="faq-list">
      ${faqs.map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}
    </div>
  </div>
</section>
${ctaBand(pages.process.ctaTitle, pages.process.ctaText)}`;
  return page({
    path: '/process/',
    title: pages.process.title,
    description: pages.process.description,
    body,
    script: 'process',
    bodyClass: 'page-process',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }],
  });
}

/* ------------------------------------------------------------------ Pricing */
export function pricingPage() {
  const body = `
${titleCard({ backdrop: 'pricing', crumb: 'Pricing', title: pages.pricing.heading, lede: pages.pricing.lede })}
<section class="packages" data-scene="packages" data-flow>
  <div class="frame wrap">
    <h2 class="sr-only">Packages</h2>
    <div class="pack-grid">
      ${packages.map((p) => `<article class="pack ${p.featured ? 'pack-featured' : ''}">
        <h3>${p.name}</h3>
        <p class="pack-for">${p.for}</p>
        <p class="pack-price"><span>From</span> <b>${fmt(p.from)}</b></p>
        <ul>${p.includes.map((x) => `<li>${x}</li>`).join('')}</ul>
        <p class="pack-time">${p.turnaround}</p>
        <a class="btn ${p.featured ? 'btn-gold' : 'btn-ghost'}" href="/contact/?package=${p.name.toLowerCase()}">Choose ${p.name}</a>
      </article>`).join('')}
    </div>
  </div>
</section>
<section class="planner" id="rates" data-scene="planner" data-flow>
  <div class="frame wrap">
    <div class="planner-head">
      <h2 class="display-2">${pages.pricing.ratesTitle}</h2>
      <p>${pages.pricing.ratesText}</p>
    </div>
    <form class="planner-form" data-planner>
      <fieldset>
        <legend class="sr-only">Services</legend>
        ${services.map((s) => `<div class="rate-row" data-row="${s.slug}">
          <label class="rate-main">
            <input type="checkbox" name="svc" value="${s.slug}" data-from="${rates[s.slug].from}">
            <span class="rate-box" aria-hidden="true"></span>
            <span class="rate-name">${s.title}</span>
            <span class="rate-unit">${rates[s.slug].unit}</span>
            <span class="rate-price">from ${fmt(rates[s.slug].from)}</span>
          </label>
          <div class="rate-more"><div class="rate-more-in">
            <span class="qty-label" id="q-${s.slug}">How many</span>
            <span class="qty" data-qty="${s.slug}">
              <button type="button" data-step="-" aria-label="One fewer">${MINUS}</button>
              <input type="number" inputmode="numeric" min="1" max="99" step="1" value="1" name="qty-${s.slug}" aria-labelledby="q-${s.slug}" aria-describedby="u-${s.slug}">
              <button type="button" data-step="+" aria-label="One more">${PLUS}</button>
            </span>
            <span class="sr-only" id="u-${s.slug}">${rates[s.slug].unit}, ${s.title}</span>
            <span class="rate-line" data-line></span>
          </div></div>
        </div>`).join('')}
      </fieldset>
      <div class="planner-total" id="planner-total">
        <span class="planner-label">Estimated starting total</span>
        <output class="planner-sum" data-sum>₱0</output>
        <ul class="planner-lines" data-lines><li class="planner-empty">Tick a service to start.</li></ul>
        <label class="rush">
          <input type="checkbox" name="rush">
          <span class="rush-switch" aria-hidden="true"></span>
          <span class="rush-text">Rush, under 72 hours <b>+${rushPct}%</b></span>
        </label>
        <p class="planner-deposit" data-deposit>A ${depositPct}% deposit books your dates.</p>
        <a class="btn btn-gold" href="/contact/" data-planner-cta>Get an exact quote</a>
        <p class="sr-only" aria-live="polite" data-said></p>
      </div>
      <a class="planner-dock" href="#planner-total" data-dock aria-hidden="true" tabindex="-1"><span>Estimate</span><b data-dock-sum>₱0</b><i>See the quote</i></a>
    </form>
  </div>
</section>
<section class="budget" data-scene="budget" data-flow>
  <div class="frame wrap">
    <h2 class="display-2">${pages.pricing.budgetTitle}</h2>
    <dl class="budget-list">
      ${budgetNotes.map((b) => `<div><dt>${b.title}</dt><dd>${b.text}</dd></div>`).join('')}
    </dl>
  </div>
</section>
${ctaBand(pages.pricing.ctaTitle, pages.pricing.ctaText)}
${rateData()}`;
  return page({
    path: '/pricing/',
    title: pages.pricing.title,
    description: pages.pricing.description,
    body,
    script: 'pricing',
    bodyClass: 'page-pricing',
  });
}

/* ------------------------------------------------------------------ Testimonials */
export function testimonialsPage() {
  const [lead, ...rest] = testimonials;
  const quote = (t, cls = '') => `<figure class="quote ${cls}">
    ${t.sample ? '<span class="tag tag-sample">Sample review</span>' : ''}
    <blockquote><p>${esc(t.quote)}</p></blockquote>
    <figcaption><b>${esc(t.name)}</b><span>${esc(t.role)}</span></figcaption>
  </figure>`;
  const body = `
${titleCard({ backdrop: 'testimonials', crumb: 'Testimonials', title: pages.testimonials.heading, lede: pages.testimonials.lede })}
<section class="voices" data-scene="voices" data-flow>
  <div class="frame wrap">
    ${testimonials.some((t) => t.sample) ? '<p class="note">Reviews marked “Sample review” show how client feedback will appear here. They are placeholders, not real clients.</p>' : ''}
    ${lead ? quote(lead, 'quote-lead') : ''}
    <div class="quote-grid">${rest.map((t) => quote(t)).join('')}</div>
    <div class="review-ask">
      <h2>${pages.testimonials.askTitle}</h2>
      <p>${pages.testimonials.askText}</p>
      <a class="btn btn-ghost" href="mailto:${site.email}?subject=${encodeURIComponent('A review for JJ Creatives')}">Send a review</a>
    </div>
  </div>
</section>
${ctaBand()}`;
  return page({
    path: '/testimonials/',
    title: pages.testimonials.title,
    description: pages.testimonials.description,
    body,
    script: 'basic',
    bodyClass: 'page-voices',
  });
}

/* ------------------------------------------------------------------ About */
export function aboutPage() {
  // ⚠️ Toolkit (pages.json → about.toolkit): confirm the software and gear actually used.
  const T = pages.about;
  const groups = [...new Set(services.map((s) => s.group))];
  const body = `
${titleCard({ backdrop: 'about', crumb: 'About', title: T.heading, lede: T.lede })}
<section class="about-intro" data-scene="intro" data-flow>
  <div class="frame wrap">
    <div class="about-cols">
      <div class="about-mark">${monogram({ id: 'aboutg' })}</div>
      <div class="about-text">
        <h2 class="display-2">${T.introTitle}</h2>
        ${T.intro.map((p) => `<p>${p}</p>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>
<section class="statement statement-about" data-scene="philosophy" data-still="1" style="--length: 190">
  <div class="frame wrap">
    <p class="statement-text" data-readfill>${T.statement}</p>
  </div>
</section>
<section class="about-skills" data-scene="skills" data-flow>
  <div class="frame wrap">
    <h2 class="display-2">${T.skillsTitle}</h2>
    <div class="skill-groups">
      ${groups.map((g) => `<div class="skill-group"><h3>${g}</h3><ul>${services.filter((s) => s.group === g).map((s) => `<li><a href="/services/#${s.slug}">${s.title}</a></li>`).join('')}</ul></div>`).join('')}
    </div>
    <h2 class="display-2 mt">${T.toolkitTitle}</h2>
    <dl class="toolkit">${T.toolkit.map((t) => `<div><dt>${t.area}</dt><dd>${t.tools}</dd></div>`).join('')}</dl>
    <h2 class="display-2 mt">${T.checkTitle}</h2>
    <ul class="proof-list">
      <li><a href="/case-studies/">Case studies</a> with the brief, process and deliverables behind each project.</li>
      <li><a href="/process/">A written process</a> with two included revision rounds and fixed quotes.</li>
      <li><a href="/pricing/">Published starting rates</a> for every service.</li>
      <li>Direct contact with the person doing the work: <a href="${contact.viberHref}">Viber ${site.phone}</a> or <a href="${contact.mailHref}">${site.email}</a>.</li>
    </ul>
  </div>
</section>
${ctaBand()}`;
  return page({
    path: '/about/',
    title: T.title,
    description: T.description,
    body,
    script: 'basic',
    bodyClass: 'page-about',
  });
}

/* ------------------------------------------------------------------ Contact */
export function contactPage() {
  const budgets = [['Under ₱5,000', 5000], ['₱5,000 – ₱15,000', 15000], ['₱15,000 – ₱30,000', 30000], ['₱30,000 – ₱60,000', 60000], ['Over ₱60,000', Infinity], ['Not sure yet']];
  const body = `
${titleCard({ backdrop: 'contact', crumb: 'Contact', title: pages.contact.heading, lede: pages.contact.lede })}
<section class="contact" data-scene="contact" data-flow>
  <div class="frame wrap">
    <div class="contact-grid">
      <form class="inquiry" data-inquiry novalidate>
        <div class="quote-card field-wide" data-quote hidden>
          <div class="quote-head"><h2>Your planner estimate</h2><a class="link-arrow" href="/pricing/#rates" data-quote-edit>Change it</a></div>
          <ul class="quote-lines" data-quote-lines></ul>
          <p class="quote-total"><span>Estimated starting total</span><b data-quote-total></b></p>
          <p class="quote-note" data-quote-note></p>
        </div>
        <div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" autocomplete="name" required></div>
        <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-phone">Phone or Viber <span>(optional)</span></label><input id="f-phone" name="phone" type="tel" autocomplete="tel"></div>
        <div class="field"><label for="f-service">Service</label>
          <select id="f-service" name="service">
            <option value="">Choose one</option>
            ${services.map((s) => `<option value="${s.slug}">${s.title}</option>`).join('')}
            ${packages.map((p) => `<option value="package-${p.name.toLowerCase()}">Package: ${p.name}</option>`).join('')}
            <option value="other">Something else / several</option>
          </select>
        </div>
        <div class="field"><label for="f-budget">Budget range</label>
          <select id="f-budget" name="budget"><option value="">Choose a range</option>${budgets.map(([b, upTo]) => `<option${upTo ? ` data-up-to="${upTo === Infinity ? 'any' : upTo}"` : ''}>${b}</option>`).join('')}</select>
        </div>
        <div class="field"><label for="f-date">Deadline <span>(optional)</span></label><input id="f-date" name="deadline" type="date"></div>
        <div class="field field-wide"><label for="f-msg">About the project</label><textarea id="f-msg" name="message" rows="6" required placeholder="What it is, where it will be used, anything you already have."></textarea></div>
        <div class="field-wide form-foot">
          <button class="btn btn-gold" type="submit">Send inquiry</button>
          <p class="form-hint" data-hint>${pages.contact.formHint}</p>
        </div>
        <div class="hp" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="form-result field-wide" data-sent hidden tabindex="-1">
          <h2>${pages.contact.sentTitle}</h2>
          <p>${pages.contact.sentText}</p>
          <div class="actions"><a class="link-arrow" href="${contact.viberHref}">Message on Viber</a><a class="link-arrow" href="/work/">See the work</a></div>
        </div>
        <div class="form-result field-wide" data-result hidden tabindex="-1">
          <h2>Your message is ready</h2>
          <p>If your email app did not open, copy the message below and send it to <a href="${contact.mailHref}">${site.email}</a>, or paste it into Viber.</p>
          <pre data-result-text></pre>
          <div class="actions"><button class="btn btn-ghost" type="button" data-copy>Copy message</button><a class="link-arrow" href="${contact.viberHref}">Open Viber</a></div>
        </div>
      </form>
      <aside class="contact-side">
        <div class="contact-block">
          <h2>Direct</h2>
          <a class="contact-big" href="${contact.mailHref}">${site.email}</a>
          <a class="contact-big" href="${contact.telHref}">${site.phone}</a>
          <a class="link-arrow" href="${contact.viberHref}">Message on Viber</a>
        </div>
        <div class="contact-block">
          <h2>Where and when</h2>
          <p>${site.country}<br>${site.tzLabel}</p>
          <p class="clock">It is <time data-clock>—</time> in Manila now.</p>
          <p>${pages.contact.remote}</p>
        </div>
        ${site.socials.filter((s) => s.url).length ? `<div class="contact-block"><h2>Elsewhere</h2>${site.socials.filter((s) => s.url).map((s) => `<a class="link-arrow" href="${esc(s.url)}" rel="me noopener">${esc(s.label)}</a>`).join('')}</div>` : ''}
      </aside>
    </div>
  </div>
</section>
${rateData()}`;
  return page({
    path: '/contact/',
    title: pages.contact.title,
    description: pages.contact.description,
    body,
    script: 'contact',
    bodyClass: 'page-contact',
  });
}

/* ------------------------------------------------------------------ 404 */
export function notFoundPage() {
  const body = `
<section class="title-card nf" data-scene="title" data-hold data-still="0" style="--length: 100">
  <div class="frame">
    <div class="title-copy">
      <p class="nf-code">404</p>
      <h1 class="display" data-slit>${lines(pages.notFound.heading)}</h1>
      <p class="lede">${pages.notFound.lede}</p>
      <div class="actions"><a class="btn btn-gold" href="/">Back to the start</a><a class="link-arrow" href="/work/">See the work</a></div>
    </div>
  </div>
</section>`;
  return page({ path: '/404/', title: 'Page not found', description: 'This page does not exist.', body, script: 'basic', bodyClass: 'page-404' });
}
