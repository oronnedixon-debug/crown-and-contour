# Crown & Contour

First iteration of a mobile-first makeup and hair booking web app for Port Harcourt. Built with React 19 and Vite, using the editorial dark palette and booking flow described in `design.md` and `plan.md`.

## Run locally

Install dependencies and start Vite:

```sh
npm install
npm run dev
```

Build a static bundle with `npm run build` and preview it with `npm run preview`.

## Preview functionality

- Browse services, sample prices, and a filterable makeup/hair look gallery.
- Start a studio booking or submit a home-service request. The preview checks working hours, blocked times, service duration, existing bookings, and temporary checkout holds.
- Studio bookings use a simulated 10-minute payment hold. The demo phone verification code is `123456`; the deposit button simulates a successful payment.
- Home-service requests do not hold a time while awaiting a quote. Use **Studio controls → Bookings** to add a travel fee; the client can find the quote in **My bookings** and continue.
- Use **Studio controls** to edit services, weekly hours, blocked times, gallery entries, deposit percentage, and studio area. Data persists in this browser with `localStorage`.

## Before production

This MVP has no shared database, real client or owner authentication, Paystack checkout/webhooks/refunds, or email/SMS/WhatsApp delivery. The preview dashboard is not protected; do not use it for actual client data or real appointments. Configure Supabase, payment and message providers, the real studio address, hours, service pricing/durations, and Crown & Contour photography before accepting bookings.

The hero video/reel in the reference design belongs to the supplied Marcus Thorne reference. Replace it with Crown & Contour footage if it does not represent the business. Sample image URLs should also be replaced with licensed studio photos before launch.
