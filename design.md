service | other | service
Deal: Near-black, warm bone, and signal orange give beauty photography an editorial frame and make the booking action unmistakable.

# Crown & Contour — Design Specification

## Design direction

Adapt the Marcus Thorne reference’s cinematic layout and high-contrast editorial typography for Crown & Contour, a Port Harcourt makeup and hair business. Keep the supplied dark surfaces, orange emphasis, floating photography, responsive composition, and restrained motion. Replace Marcus Thorne portfolio content with the services, style inspiration, appointment, and owner information in `plan.md`.

The main action is **Book your look**. The page should feel calm and considered while making the next booking step obvious. Use beauty and hair imagery; do not show unrelated agency or product work. Current image URLs are stand-ins until Crown & Contour supplies its own portfolio photographs and videos.

## Design system

```css
:root {
  --nr-ink: #0b0b0c;
  --nr-bone: #ecebe6;
  --nr-orange: #ff6a2b;
  --nr-muted: #858582;
  --nr-line: #29292a;
  --nr-display: "Bodoni Moda", Georgia, serif;
  --nr-sans: "Hanken Grotesk", Arial, sans-serif;
}
```

- Load the specified Bodoni Moda and Hanken Grotesk Google Fonts.
- Use Hanken Grotesk at `15px / 1.7` for body text with antialiasing. Use Bodoni Moda for editorial headings; H2 uses `clamp(44px, 6.4vw, 104px) / .96`.
- Keep the ink background and bone foreground dominant. Reserve orange for emphasis, controls, section markers, and the closing footer.
- Use thin borders, generous space, cinematic photography, a restrained glass header, and dark gradient overlays on image-led service cards.
- Maintain equal page edges and make the booking action visible in the header, booking sections, and close.

## Page structure

1. **Fixed header:** Crown & Contour monogram and wordmark; pill navigation to Services, The Looks, Our Ritual, and Visit; My Bookings and Book Your Look actions. Use a floating translucent surface at `z-index: 50`. Hide on downward scroll and reveal on upward scroll. At mobile widths, open a fixed menu at `inset: 80px 16px auto` with `z-index: 60`.
2. **Hero — 100svh:** Use the supplied hero video with a poster and a dark left-to-right shade. Position the main copy in the foreground, with the highlighted word in orange italics. Float one editorial beauty photo at `left: 24px; top: 15%` and a second at `right: 24px; bottom: -8%`; hide both on mobile. Use an in-hero booking CTA and a clear Port Harcourt service/location label.
3. **Studio statement — 01:** Two-column `1fr 2fr` editorial statement. Pair an orange eyebrow and section marker with a large Bodoni statement, short studio introduction, and booking link.
4. **Services — 02:** Image-led flex cards for makeup, hair, and combined packages. Each card presents the real service name, duration, NGN price, and a direct booking action. Hover expands a card from `flex: 1` to `flex: 1.9`; mobile cards remain fully readable without hover.
5. **Style gallery — 03:** Filterable Makeup, Hair, and All Looks collection with staggered two-column imagery. Selecting a look opens an HTML `<dialog>` with the full image. Each look can be used as optional inspiration during booking.
6. **Results / artistry — 04:** Sticky media on the left at `76vh`; explanatory artistry rows on the right. At 12% reveal, elements receive `.is-in`. An `IntersectionObserver` toggles `.is-on` on the active result and swaps its associated media; inactive rows use `.28` opacity and the active row reaches full opacity. On mobile, move media inline and remove sticky positioning.
7. **Booking ritual — 05:** Three horizontal photo-backed steps: choose a service, choose a time/location, and arrive for the appointment. Hover expands a step to `flex-grow: 2.6`; stack steps on touch layouts.
8. **About — 06:** Two-column artist/studio section with a primary portrait and overlapping secondary image, using a `10px solid #000` outline. Keep copy about personal artistry and the Crown & Contour experience.
9. **Visit and close:** Present Port Harcourt studio location and home-service option with a map link. End in an orange footer with ink-colored CTA, an infinite ribbon, and oversized `CROWN & CONTOUR` mark at `14.6vw`.

## Assets and media

- Hero: supplied `hero-loop.mp4`, with `hero_main.jpg` poster where the assets are available. Use the `reel-1.mp4` / `service_motion.jpg` pair for the optional studio reel only after confirming the footage suits Crown & Contour.
- Beauty placeholder photography: use the current makeup and hair image URLs in `src/data.js` for the MVP. Replace these with licensed Crown & Contour photos before launch.
- Each video has `muted`, `loop`, and `playsinline`. Hero autoplay is enabled only when `prefers-reduced-motion` is not set. Always retain a poster fallback.
- Do not substitute custom icon artwork. Use the reference’s 45-degree arrow and play-icon paths when those paths are available. Until then, use text/CSS arrow and play treatments rather than inventing replacement SVG paths.

## React, interaction, and accessibility

- Implement with React 19 and Vite. Preserve the literal landing-page DOM structure through the requested `dangerouslySetInnerHTML` approach; bind behavior with delegated events on a stable root and clean up observers/listeners in effects.
- Booking dialog flow: service and location → date and available time → client details and home address when needed → demo phone verification. A studio slot is held for 10 minutes during demo checkout. A home request holds no time until the owner quotes travel and the client accepts.
- The MVP’s OTP and deposit are simulated and must be visibly identified as preview behavior. Store prototype bookings and owner settings in browser storage only.
- Use native `<dialog>` for style images, the reel, booking, client lookup, and studio controls. Close image dialogs from the close control, Escape, or backdrop click. Keep focus indicators, accessible names, labels, and a useful keyboard path.
- Respect `prefers-reduced-motion`: disable nonessential reveals, scrolling transitions, ribbon motion, and hero autoplay. Keep all content visible when motion is reduced.
- Use the header tuck, modest card/CTA response, `.js-reveal` transitions, active gallery filters, result-image changes, and step expansion as the page’s motion layer. Avoid adding unrelated animation effects.

## Responsive behavior and review

- **Above 1100px:** full editorial hero, floating photos, split statement, flex services, staggered gallery, and two-column results/about.
- **At 1100px:** reduce side gutters and card/image dimensions while preserving the cinematic hero.
- **At 810px:** simplify header links, stack statement/about, reduce grid gaps and portfolio offsets.
- **At 600px:** use the mobile overlay, hide hero float photos, stack services/steps/about, convert results media to inline, and keep controls touch-sized.
- Review at desktop and phone sizes around `1100px`, `810px`, and `600px`; verify image fallbacks, booking and gallery dialogs, availability states, keyboard interaction, reduced motion, and no horizontal overflow.
