# Crown & Contour Booking Web App — Plan

## Summary

Build a mobile-first booking web app for Crown & Contour, a solo makeup and hair business in Port Harcourt. Clients can browse services and style photos, check live availability, book studio appointments, or request home service. The owner manages appointments, availability, services, pricing, gallery content, and home-service quotes from a private dashboard.

The current workspace contains a browser-only Vite MVP. This plan describes the production application; preview-only behavior and sample data must not be treated as live booking or payment functionality.

## Product decisions

- **Business and audience:** Crown & Contour, one bookable artist; English-language client and owner experiences, designed phone-first and usable on desktop.
- **Services and discovery:** Makeup, hair, and combined packages. Display service descriptions, fixed NGN prices, durations, and style inspiration photos. The owner maintains the catalogue and gallery.
- **Studio details:** Show the studio address and map before booking. The address, business name, hours, service list, prices, durations, and photos are owner-provided launch data.
- **Availability:** The app is the calendar source of truth at launch. The owner sets weekly hours and blocks unavailable time, and adds appointments taken outside the app. Offer any future open slot, including same-day availability. Do not sync Apple Calendar at launch.
- **Client accounts:** Require phone OTP sign-in. Clients can see upcoming and past bookings, payment status, and cancel online within the cancellation window. Online rescheduling is not supported.
- **Owner access:** Protect the dashboard with an owner email-and-password account.
- **Payments and cancellation:** Use Paystack for NGN deposits. The owner configures the percentage deposit. A studio booking is confirmed only after payment is verified. A client who cancels at least 48 hours before the appointment qualifies for a deposit refund.
- **Home service:** Collect the client’s address with the request. Show the service price and mark travel cost as pending. The owner reviews the request and sets the travel fee. Do not reserve the requested slot during review. After the client accepts the quote, recheck availability and reserve the slot for 10 minutes during payment.
- **Notifications:** Send email confirmations and reminders, and let clients choose SMS or WhatsApp for phone notifications.
- **Presentation:** Adapt the supplied editorial reference for a beauty studio: near-black surfaces, bone text, orange accents, Bodoni Moda display type, Hanken Grotesk body type, and prominent beauty photography.

## Client and owner flows

### Client studio booking

1. Browse the service catalogue and gallery, choose a service, and select a studio appointment.
2. Choose a date and an available start time. Availability must account for the service duration, weekly hours, existing appointments, temporary payment holds, and owner-blocked time.
3. Enter name, verified phone, email, optional style inspiration, and notes.
4. Hold the selected time for 10 minutes while the client completes Paystack checkout.
5. Confirm the booking only after the backend verifies successful payment. Release the hold when checkout expires or fails.
6. Show a booking reference and appointment details; send confirmation through email and the selected phone channel.

### Client home-service request

1. Choose a service, home-service appointment, requested date and time, and provide contact details and the home address.
2. Create a request with an “awaiting travel quote” status. Do not hold the slot. Show the fixed service price and explain that travel cost is pending.
3. The owner reviews the address and sets the travel fee. Notify the client that the quote is ready.
4. The client views the quote in their account and accepts it to continue.
5. Recheck the requested slot. If open, hold it for 10 minutes during deposit checkout. If it is no longer available, let the client select another open time before payment.
6. Confirm after verified payment and send the appointment details.

### Client account and cancellations

- Find upcoming and past appointments and see booking and payment status.
- Allow cancellation at least 48 hours before appointment time. Initiate the eligible deposit refund through Paystack and display the refund status.
- For cancellations inside the cutoff or requests to reschedule, direct clients to contact the studio.

### Owner dashboard

- Review, quote, confirm, and cancel bookings and home-service requests.
- Add appointments received by phone, chat, or in person so online availability stays current.
- Configure weekly opening hours, block time or full days, and manage service durations and prices.
- Add, edit, and remove services and style-gallery entries and photos.
- Set the business name, public studio address, deposit percentage, and other launch details.

## Technical approach and interfaces

- **MVP frontend:** React 19 with Vite. Keep the content structure, reveal animations, and interactions in reusable React code; the landing layout follows the provided editorial visual system.
- **Production backend:** Use Supabase for Postgres data, client phone authentication, owner account support, and image storage. Keep privileged keys and payment operations server-side. Deploy the production app after provider credentials and business data are supplied.
- Use Paystack for checkout, payment verification, webhooks, and eligible refunds. Verify webhook signatures and process repeated events safely before changing booking state.
- Connect email and phone notifications through configured providers. Use SMS for phone OTP; use email plus the client's selected SMS or WhatsApp channel for booking updates.
- Use the app database as the sole availability source at launch. Store all appointment times consistently in the Port Harcourt business timezone (`Africa/Lagos`).

Primary records:

- `Service`: name, category (`makeup`, `hair`, or `package`), description, NGN price, duration, active state, and optional image.
- `Style`: name, category, image, and active state.
- `Availability`: weekday opening state and start/end times; owner-created blocked date/time ranges.
- `Booking`: client, service snapshot, date/time, location, status, deposit amount, payment state, and cancellation/refund state.
- `HomeServiceRequest`: requested booking details, address, travel quote, quote status, and payment status. Once accepted and paid, it becomes a confirmed booking.
- `Payment`: Paystack reference, amount, currency, transaction status, and refund status.

Primary application interfaces:

- `GET /api/availability?serviceId=&date=` returns available start times for that service and date.
- `POST /api/bookings` creates a studio booking and 10-minute payment hold.
- `POST /api/home-service-requests` creates an unreserved home-service request.
- Owner-only actions update schedules, blocks, services, gallery, bookings, and travel quotes.
- Client-only actions accept an approved home quote, cancel an eligible booking, and retrieve the client’s own bookings.
- `POST /api/payments/paystack/webhook` verifies Paystack events and updates payment, booking, and refund state idempotently.

Enforce booking and payment transitions on the server. Availability checks and temporary holds must be atomic so simultaneous clients cannot confirm the same slot. A payment callback in the browser is not proof of payment.

## Acceptance scenarios

- Clients can browse and filter makeup and hair inspiration, view services and NGN prices, and see the studio address and map.
- Availability excludes closed hours, blocked periods, overlapping service durations, confirmed bookings, and unexpired checkout holds.
- Two clients attempting the same studio slot cannot both complete a confirmed booking.
- Successful Paystack verification confirms a booking; failed or expired checkout releases its 10-minute hold.
- A home-service request holds no slot while waiting for the owner’s quote. Accepting a quote rechecks availability before payment.
- Repeated or invalid Paystack webhooks cannot create duplicate payments, confirmations, or refunds.
- Eligible cancellations initiate a refund and show its status; cancellations inside 48 hours cannot be completed online.
- Owner changes to opening hours, blocked time, offline appointments, service duration, or price are reflected in availability and the client catalogue.
- Owner and client permissions prevent access to another user's booking data and restrict dashboard actions.
- Client and owner flows work at phone and desktop widths, including payment errors, expired holds, no available times, and unavailable home-request times.

## Launch setup and assumptions

- The owner will supply the real business name, full studio address, weekly hours, service menu, prices, durations, and gallery photos before launch. Demo values in the current preview are placeholders.
- The deposit percentage will be entered by the owner in the dashboard; no percentage was selected during planning.
- Home-service travel fees are quoted per request by the owner; distance-based automatic pricing is not included.
- Launch requires configured Supabase, Paystack, email, SMS/OTP, and WhatsApp Business credentials and verified production webhooks. No live credentials were available in the workspace during planning.
- The first Vite MVP stores demo data only in one browser and has no real authentication, shared database, payment processing, refunds, or message delivery. It is for demonstration only and must not be used to accept real bookings or client details.
