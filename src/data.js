export const image = (id, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const serviceSeed = [
  { id: 'soft-glam', name: 'Soft Glam', category: 'makeup', price: 35000, duration: 90, description: 'Fresh, luminous skin and softly defined features for a look that still feels like you.', image: image('photo-1522335789203-aabd1fc54bc9', 1000) },
  { id: 'bridal-makeup', name: 'Bridal Makeup', category: 'makeup', price: 95000, duration: 150, description: 'A thoughtful bridal look, finished with care for the day you will always remember.', image: image('photo-1524250502761-1ac6f2e30d43', 1000) },
  { id: 'hair-styling', name: 'Hair Styling', category: 'hair', price: 30000, duration: 120, description: 'Beautiful shape, considered detail, and a finish made to move with you.', image: image('photo-1519699047748-de8e457a634e', 1000) },
  { id: 'makeup-hair', name: 'Makeup + Hair', category: 'package', price: 65000, duration: 180, description: 'Your full look, brought together in one calm, considered appointment.', image: image('photo-1485230895905-ec40ba36b9bc', 1000) },
];

export const lookSeed = [
  { id: 'look-soft', name: 'Soft & luminous', category: 'makeup', image: image('photo-1534528741775-53994a69daeb', 1000) },
  { id: 'look-defined', name: 'Defined glow', category: 'makeup', image: image('photo-1488426862026-3ee34a7d66df', 1000) },
  { id: 'look-bridal', name: 'The bridal edit', category: 'makeup', image: image('photo-1508214751196-bcfd4ca60f91', 1000) },
  { id: 'look-curls', name: 'Sculpted texture', category: 'hair', image: image('photo-1524504388940-b1c1722653e1', 1000) },
];

export const hoursSeed = [
  { day: 0, open: false, start: '09:00', end: '18:00' },
  { day: 1, open: true, start: '09:00', end: '18:00' },
  { day: 2, open: true, start: '09:00', end: '18:00' },
  { day: 3, open: true, start: '09:00', end: '18:00' },
  { day: 4, open: true, start: '09:00', end: '18:00' },
  { day: 5, open: true, start: '09:00', end: '18:00' },
  { day: 6, open: true, start: '09:00', end: '16:00' },
];

export const settingsSeed = { address: 'Port Harcourt, Rivers State', depositPercent: 30 };
export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const money = (value) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(value) || 0);
export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function createSiteMarkup({ services, looks, filter, settings, reducedMotion }) {
  const serviceCards = services.map((item, index) => `
    <article class="service-card js-reveal" style="--service-image:url('${escapeHtml(item.image)}')">
      <div class="service-card__shade"></div><span class="service-card__index">0${index + 1}</span>
      <div class="service-card__content"><p>${escapeHtml(item.category === 'hair' ? 'HAIR ARTISTRY' : item.category === 'package' ? 'SIGNATURE PACKAGE' : 'MAKEUP ARTISTRY')}</p>
        <h3>${escapeHtml(item.name)}</h3><span>${item.duration} min <i>·</i> ${money(item.price)}</span>
        <button class="nr-arrow-link" data-book-service="${escapeHtml(item.id)}">Choose this service <span class="nr-arrow" aria-hidden="true">↗</span></button>
      </div>
    </article>`).join('');
  const visibleLooks = looks.filter((look) => filter === 'all' || look.category === filter);
  const lookCards = visibleLooks.map((look, index) => `
    <button class="look-card js-reveal ${index % 2 ? 'look-card--offset' : ''}" data-full="${escapeHtml(look.image)}" data-look-name="${escapeHtml(look.name)}" aria-label="View ${escapeHtml(look.name)}">
      <span class="look-card__image" style="background-image:url('${escapeHtml(look.image)}')"></span>
      <span class="look-card__name">${escapeHtml(look.name)}</span><span class="look-card__type">${look.category === 'hair' ? 'HAIR' : 'MAKEUP'} <i>↗</i></span>
    </button>`).join('');
  const heroVideo = 'https://marcusthorne.titepomme913687.chatgpt.site/assets/new-ritual/hero-loop.mp4';
  const heroPoster = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=2000&q=88';
  return `
  <div class="preview-ribbon"><span></span> CROWN &amp; CONTOUR <i>·</i> MAKEUP &amp; HAIR <i>·</i> PORT HARCOURT</div>
  <header class="nr-header" id="top"><a class="nr-brand" href="#top" aria-label="Crown and Contour home"><span class="nr-brand__seal">C<span>&amp;</span>C</span><span class="nr-brand__word">CROWN <b>&amp; CONTOUR</b><small>BEAUTY, CONSIDERED</small></span></a>
    <nav class="nr-links" aria-label="Main navigation"><a href="#services">Services</a><a href="#looks">The looks</a><a href="#ritual">Our ritual</a><a href="#visit">Visit</a></nav>
    <div class="nr-right"><button class="nr-text-button" data-open-account>My bookings</button><button class="nr-menu-button" data-menu aria-label="Open menu"><span></span><span></span></button><button class="nr-btn nr-btn--small" data-book>Book your look <span class="nr-btn__disc">↗</span></button></div>
    <nav class="nr-mobile-nav" aria-label="Mobile navigation"><a href="#services">Services</a><a href="#looks">The looks</a><a href="#ritual">Our ritual</a><a href="#visit">Visit the studio</a><button data-open-account>My bookings</button><button class="nr-btn" data-book>Book your look <span class="nr-btn__disc">↗</span></button></nav>
  </header>
  <main>
    <section class="nr-hero" aria-labelledby="hero-title">
      <video class="hero-film" ${reducedMotion ? '' : 'autoplay'} muted loop playsinline poster="${heroPoster}" aria-hidden="true"><source src="${heroVideo}" type="video/mp4" /></video>
      <div class="hero-shade"></div>
      <img class="float-photo float-photo--one" src="${lookSeed[0].image}" alt="Soft luminous makeup inspiration" />
      <img class="float-photo float-photo--two" src="${lookSeed[3].image}" alt="Natural textured hair inspiration" />
      <div class="nr-hero__copy js-reveal"><p class="nr-kicker"><span></span> PORT HARCOURT · MAKEUP &amp; HAIR</p>
        <h1 id="hero-title">A look that<br />feels like <em>you.</em></h1>
        <p class="nr-hero__intro">Makeup and hair artistry for the moments you’ll remember — and the way you want to feel in them.</p>
        <div class="nr-hero__actions"><button class="nr-btn" data-book>Find your appointment <span class="nr-btn__disc">↗</span></button><a class="nr-underlink" href="#services">Explore services <span>↓</span></a></div>
      </div>
      <div class="nr-hero__foot"><span>STUDIO OR AT YOUR DOOR</span><a href="#statement">SCROLL TO DISCOVER <span>↓</span></a><span>PORT HARCOURT · NIGERIA</span></div>
      <span class="hero-index">01 <i></i> 06</span>
    </section>

    <section class="nr-section nr-statement" id="statement"><div class="nr-wrap nr-statement__grid"><div class="nr-statement__aside js-reveal"><p class="nr-kicker"><span></span> A LITTLE TIME FOR YOU</p><span class="nr-section-index">01 / WHO WE ARE</span></div><div class="nr-statement__body js-reveal"><h2>Beauty begins where<br />your story <em>does.</em></h2><p>We create makeup and hair that feels considered, personal, and completely your own. From the first brush to the final detail, this time is yours.</p><button class="nr-underlink" data-book>Make time for yourself <span>↗</span></button></div></div></section>

    <section class="nr-section nr-services" id="services"><div class="nr-wrap"><div class="nr-section-head js-reveal"><div><p class="nr-kicker"><span></span> OUR SERVICES · 02</p><h2>The art of<br /><em>feeling like you.</em></h2></div><p>Choose a service, then a time that works. Home appointments are welcome — we’ll confirm your travel fee with you.</p></div><div class="service-grid">${serviceCards}</div><div class="nr-services__note"><span>01 — 04</span><span>Preview prices · update in Studio controls</span><button data-book>View available times <b>↗</b></button></div></div></section>

    <section class="nr-section nr-gallery" id="looks"><div class="nr-wrap"><div class="nr-section-head nr-gallery__head js-reveal"><div><p class="nr-kicker"><span></span> THE LOOKS · 03</p><h2>Find your <em>inspiration.</em></h2></div><div class="nr-filters" role="group" aria-label="Filter style gallery"><button data-filter="all" class="${filter === 'all' ? 'is-active' : ''}">ALL LOOKS</button><button data-filter="makeup" class="${filter === 'makeup' ? 'is-active' : ''}">MAKEUP</button><button data-filter="hair" class="${filter === 'hair' ? 'is-active' : ''}">HAIR</button></div></div><div class="look-grid">${lookCards || '<p class="nr-empty">More looks are on the way.</p>'}</div></div></section>

    <section class="nr-section nr-results" id="results"><div class="nr-wrap nr-results__grid"><div class="nr-results__media js-reveal"><img data-result-media src="${lookSeed[0].image}" alt="Crown and Contour makeup artistry" /><span class="nr-results__media-label">THE CROWN &amp; CONTOUR FINISH</span><button class="nr-play" data-reel aria-label="Play studio reel"><span></span></button></div><div class="nr-results__copy"><p class="nr-kicker"><span></span> THE DETAILS MATTER · 04</p><h2>Made with<br /><em>intention.</em></h2><div class="result-list"><article class="result-item is-on" data-result-src="${lookSeed[0].image}"><span>01</span><div><h3>Skin that still looks like skin.</h3><p>Soft, luminous makeup, shaped around your features and the finish you love.</p></div></article><article class="result-item" data-result-src="${lookSeed[3].image}"><span>02</span><div><h3>Hair with movement and meaning.</h3><p>Texture, shape, and detail — thoughtfully styled to feel like you.</p></div></article><article class="result-item" data-result-src="${lookSeed[2].image}"><span>03</span><div><h3>A calm, personal experience.</h3><p>Time to talk through your look and enjoy the getting-ready moment.</p></div></article></div></div></div></section>

    <section class="nr-section nr-ritual" id="ritual"><div class="nr-wrap"><div class="nr-section-head js-reveal"><div><p class="nr-kicker"><span></span> YOUR APPOINTMENT · 05</p><h2>Three steps to<br /><em>your moment.</em></h2></div><p>Choose your service and place. We’ll help you take it from there.</p></div><div class="ritual-steps"><article class="ritual-step" style="--step-image:url('${serviceSeed[0].image}')"><span class="ritual-step__num">01</span><div><p>FIRST, THE LOOK</p><h3>Choose your service.</h3><span>Explore makeup, hair, or a full-look package.</span></div></article><article class="ritual-step" style="--step-image:url('${serviceSeed[1].image}')"><span class="ritual-step__num">02</span><div><p>THEN, THE TIME</p><h3>Find your opening.</h3><span>Choose an available studio time or request a home visit.</span></div></article><article class="ritual-step" style="--step-image:url('${serviceSeed[2].image}')"><span class="ritual-step__num">03</span><div><p>AND, THE MOMENT</p><h3>Arrive as you are.</h3><span>We’ll take care of the details, together.</span></div></article></div></div></section>

    <section class="nr-section nr-about" id="about"><div class="nr-wrap nr-about__grid"><div class="nr-about__visual js-reveal"><img class="nr-about__main" src="${lookSeed[1].image}" alt="A finished Crown and Contour beauty look" /><img class="nr-about__inset" src="${lookSeed[3].image}" alt="Hair styling detail" /><span class="nr-about__stamp">C&amp;C<br /><i>Port Harcourt</i></span></div><div class="nr-about__copy js-reveal"><p class="nr-kicker"><span></span> A NOTE FROM THE STUDIO · 06</p><h2>Your beauty.<br />Your <em>rules.</em></h2><p>There’s no one way to feel beautiful. Crown &amp; Contour is a space for your own style — where every detail is considered, and the final look feels unmistakably yours.</p><div class="nr-about__signature">Crown &amp; Contour <span>MAKEUP · HAIR · YOU</span></div><button class="nr-underlink" data-book>Let’s create your look <span>↗</span></button></div></div></section>

    <section class="nr-visit" id="visit"><div class="nr-wrap nr-visit__grid"><div class="nr-visit__copy js-reveal"><p class="nr-kicker"><span></span> COME AS YOU ARE</p><h2>Studio or<br /><em>at your door.</em></h2><p>Visit Crown &amp; Contour in Port Harcourt, or request a home appointment. Home-service travel fees are confirmed with you before you pay.</p><div class="nr-visit__location"><span class="nr-pin">⌖</span><span><b>${escapeHtml(settings.address)}</b><small>Rivers State, Nigeria · By appointment</small></span></div><div class="nr-visit__actions"><button class="nr-btn" data-book>Book your visit <span class="nr-btn__disc">↗</span></button><a class="nr-underlink" href="https://maps.google.com/?q=${encodeURIComponent(settings.address)}" target="_blank" rel="noreferrer">Open map <span>↗</span></a></div></div><a class="nr-map" href="https://maps.google.com/?q=${encodeURIComponent(settings.address)}" target="_blank" rel="noreferrer" aria-label="Open map to Crown and Contour"><span class="nr-map__field"></span><span class="nr-map__road nr-map__road--one"></span><span class="nr-map__road nr-map__road--two"></span><span class="nr-map__label">PORT HARCOURT</span><span class="nr-map__pin">⌖</span><span class="nr-map__card"><b>Crown &amp; Contour</b><small>${escapeHtml(settings.address)}</small></span></a></div></section>
  </main>
  <footer class="nr-footer"><div class="nr-footer__ribbon"><div>YOUR MOMENT · YOUR LOOK · YOUR MOMENT · YOUR LOOK ·&nbsp;</div><div aria-hidden="true">YOUR MOMENT · YOUR LOOK · YOUR MOMENT · YOUR LOOK ·&nbsp;</div></div><div class="nr-wrap nr-footer__main"><div><p class="nr-kicker">CROWN &amp; CONTOUR · PORT HARCOURT</p><h2>Ready when<br /><em>you are.</em></h2><button class="nr-btn nr-btn--ink" data-book>Book an appointment <span class="nr-btn__disc">↗</span></button></div><div class="nr-footer__side"><button data-open-account>Manage a booking ↗</button><a href="#services">Services</a><a href="#looks">Style gallery</a><a href="#visit">Studio &amp; home service</a></div></div><div class="nr-wrap nr-footer__bottom"><span>Beauty, considered. © ${new Date().getFullYear()} Crown &amp; Contour</span><span class="nr-foot-mark">CROWN &amp; CONTOUR</span><span>PORT HARCOURT, NIGERIA</span></div><button class="nr-admin-trigger" data-admin>Studio controls</button></footer>`;
}
