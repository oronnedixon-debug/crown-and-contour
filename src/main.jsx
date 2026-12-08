import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createSiteMarkup, dayNames, escapeHtml, hoursSeed, lookSeed, money, serviceSeed, settingsSeed } from './data.js';
import './styles.css';

const keys = { services: 'cc.services.v1', looks: 'cc.looks.v1', bookings: 'cc.bookings.v1', hours: 'cc.hours.v1', blocks: 'cc.blocks.v1', settings: 'cc.settings.v1' };
function useStored(key, fallback) {
  const [value, setValue] = useState(() => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Preview storage can fill; do not break the booking screen. */ } }, [key, value]);
  return [value, setValue];
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dateLabel = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = (value) => { const [h, m] = value.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' }); };
const minOf = (value) => { const [h, m] = value.split(':').map(Number); return h * 60 + m; };
const uid = (prefix = 'CC') => `${prefix}-${Date.now().toString().slice(-7)}`;
const serviceFor = (services, id) => services.find((item) => item.id === id);
const depositOf = (service, percent) => Math.round((Number(service?.price) || 0) * (Number(percent) || 0) / 100);
const activeBooking = (item) => item.status === 'confirmed' || (item.status === 'awaiting_payment' && item.holdUntil > Date.now());
const statusText = (status) => ({ confirmed: 'Confirmed', awaiting_payment: 'Deposit due', awaiting_quote: 'Travel quote pending', awaiting_client_payment: 'Quote ready', payment_expired: 'Payment window expired', cancelled: 'Cancelled' })[status] || status;
const statusClass = (status) => ['awaiting_quote', 'awaiting_client_payment', 'awaiting_payment'].includes(status) ? 'status-pending' : status === 'cancelled' ? 'status-cancelled' : 'status-confirmed';

function getAvailability(date, serviceId, services, bookings, hours, blocks, excludeId = '') {
  const service = serviceFor(services, serviceId);
  if (!date || !service) return [];
  const weekday = new Date(`${date}T12:00:00`).getDay();
  const open = hours.find((day) => day.day === weekday);
  if (!open?.open) return [];
  const startMin = minOf(open.start);
  const endMin = minOf(open.end);
  const duration = Number(service.duration) || 60;
  const result = [];
  for (let minute = startMin; minute + duration <= endMin; minute += 30) {
    const start = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
    const startMs = new Date(`${date}T${start}:00`).getTime();
    if (startMs <= Date.now()) continue;
    const finish = minute + duration;
    const collision = bookings.some((item) => {
      if (item.id === excludeId || item.date !== date || !activeBooking(item)) return false;
      const otherStart = minOf(item.time);
      const otherEnd = otherStart + (Number(item.duration) || 60);
      return minute < otherEnd && finish > otherStart;
    });
    const blocked = blocks.some((item) => item.date === date && (item.allDay || (minute < minOf(item.end) && finish > minOf(item.start))));
    if (!collision && !blocked) result.push(start);
  }
  return result;
}

const blankBooking = (serviceId = '') => ({ step: 1, serviceId, location: 'studio', date: '', time: '', name: '', phone: '', email: '', address: '', notes: '', lookId: '', channel: 'email' });

function App() {
  const [services, setServices] = useStored(keys.services, serviceSeed);
  const [looks, setLooks] = useStored(keys.looks, lookSeed);
  const [bookings, setBookings] = useStored(keys.bookings, []);
  const [hours, setHours] = useStored(keys.hours, hoursSeed);
  const [blocks, setBlocks] = useStored(keys.blocks, []);
  const [settings, setSettings] = useStored(keys.settings, settingsSeed);
  const [filter, setFilter] = useState('all');
  const [booking, setBooking] = useState(blankBooking(serviceSeed[0].id));
  const [dialogMode, setDialogMode] = useState('');
  const [activeBookingId, setActiveBookingId] = useState('');
  const [lookup, setLookup] = useState('');
  const [notice, setNotice] = useState('');
  const [adminTab, setAdminTab] = useState('overview');
  const [serviceDraft, setServiceDraft] = useState(null);
  const [lookDraft, setLookDraft] = useState(null);
  const [quoteDrafts, setQuoteDrafts] = useState({});
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [now, setNow] = useState(Date.now());
  const rootRef = useRef(null);
  const bookingDialog = useRef(null);
  const accountDialog = useRef(null);
  const adminDialog = useRef(null);
  const imageDialog = useRef(null);
  const reelDialog = useRef(null);
  const timerRef = useRef(null);

  const markup = useMemo(() => createSiteMarkup({ services, looks, filter, settings, reducedMotion }), [services, looks, filter, settings, reducedMotion]);
  const selectedService = serviceFor(services, booking.serviceId);
  const availableTimes = useMemo(() => getAvailability(booking.date, booking.serviceId, services, bookings, hours, blocks), [booking.date, booking.serviceId, services, bookings, hours, blocks, now]);
  const activeBooking = bookings.find((item) => item.id === activeBookingId);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handle = () => setReducedMotion(query.matches);
    query.addEventListener?.('change', handle);
    return () => query.removeEventListener?.('change', handle);
  }, []);

  useEffect(() => {
    const refreshClock = () => {
      const timestamp = Date.now();
      setNow(timestamp);
      setBookings((list) => {
        let changed = false;
        const updated = list.map((item) => {
          if (item.status !== 'awaiting_payment' || !item.holdUntil || item.holdUntil > timestamp) return item;
          changed = true;
          return { ...item, status: item.origin === 'home' ? 'awaiting_client_payment' : 'payment_expired', holdUntil: null };
        });
        return changed ? updated : list;
      });
    };
    const ticker = window.setInterval(refreshClock, 30000);
    return () => window.clearInterval(ticker);
  }, []);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setNotice(''), 3500);
  }, []);

  const openDialog = useCallback((ref, mode) => {
    setDialogMode(mode);
    window.requestAnimationFrame(() => { if (ref.current && !ref.current.open) ref.current.showModal(); });
  }, []);
  const closeDialog = (ref) => { if (ref.current?.open) ref.current.close(); };

  const startBooking = useCallback((serviceId = '') => {
    setBooking(blankBooking(serviceId || services[0]?.id || ''));
    openDialog(bookingDialog, 'booking');
  }, [openDialog, services]);

  const openAccount = useCallback((email = '') => {
    setLookup(email);
    openDialog(accountDialog, 'account');
  }, [openDialog]);

  const runPay = (id) => {
    const current = bookings.find((item) => item.id === id);
    if (!current) return;
    const expires = current.holdUntil && current.holdUntil < Date.now();
    const free = !expires && getAvailability(current.date, current.serviceId, services, bookings, hours, blocks, current.id).includes(current.time);
    if (!free) {
      setBookings((list) => list.map((item) => item.id === id ? { ...item, status: item.origin === 'home' ? 'awaiting_client_payment' : 'payment_expired', holdUntil: null } : item));
      showNotice(expires ? 'That 10-minute payment window expired. Please choose a time again.' : 'That time is no longer available. Please choose another.');
      closeDialog(bookingDialog);
      return;
    }
    setBookings((list) => list.map((item) => item.id === id ? { ...item, status: 'confirmed', paymentStatus: 'demo_paid', paidAt: new Date().toISOString(), holdUntil: null } : item));
    setDialogMode('confirmed');
  };

  const createAppointment = () => {
    const item = serviceFor(services, booking.serviceId);
    if (!item) { showNotice('Choose a service first.'); return; }
    if (!getAvailability(booking.date, item.id, services, bookings, hours, blocks).includes(booking.time)) {
      setBooking((current) => ({ ...current, step: 2, time: '' }));
      showNotice('That time has just been taken. Choose another open time.');
      return;
    }
    const home = booking.location === 'home';
    const record = {
      id: uid(), serviceId: item.id, serviceName: item.name, duration: Number(item.duration), servicePrice: Number(item.price),
      deposit: depositOf(item, settings.depositPercent), date: booking.date, time: booking.time, location: booking.location,
      status: home ? 'awaiting_quote' : 'awaiting_payment', paymentStatus: 'unpaid', origin: home ? 'home' : 'studio',
      holdUntil: home ? null : Date.now() + 10 * 60 * 1000, createdAt: new Date().toISOString(),
      customer: { name: booking.name.trim(), phone: booking.phone.trim(), email: booking.email.trim().toLowerCase(), address: booking.address.trim(), notificationChannel: booking.channel },
      lookId: booking.lookId, notes: booking.notes.trim(), travelFee: null, refundStatus: null,
    };
    setBookings((list) => [...list, record]);
    setActiveBookingId(record.id);
    if (home) {
      closeDialog(bookingDialog);
      showNotice('Your home-service request is in. We’ll confirm the travel fee with you.');
      openAccount(record.customer.email);
    } else setDialogMode('payment');
  };

  const advanceBooking = () => {
    if (booking.step === 1) {
      if (!selectedService) return showNotice('Please choose a service.');
      setBooking((current) => ({ ...current, step: 2 })); return;
    }
    if (booking.step === 2) {
      if (!booking.date || !booking.time) return showNotice('Choose an available date and time.');
      if (!availableTimes.includes(booking.time)) return showNotice('That time is no longer open. Please choose another.');
      setBooking((current) => ({ ...current, step: 3 })); return;
    }
    if (booking.step === 3) {
      if (!booking.name.trim() || !booking.phone.trim() || !/^\S+@\S+\.\S+$/.test(booking.email.trim()) || (booking.location === 'home' && !booking.address.trim())) {
        return showNotice('Enter your name, phone, a valid email, and a home address when needed.');
      }
      setBooking((current) => ({ ...current, step: 4 })); return;
    }
    if (booking.step === 4) {
      if (booking.otp !== '123456') return showNotice('For this preview, enter the demo code 123456.');
      createAppointment();
    }
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const click = (event) => {
      const target = event.target.closest('button, a');
      if (!target) return;
      if (target.matches('[data-book]')) { event.preventDefault(); startBooking(); }
      if (target.matches('[data-book-service]')) { event.preventDefault(); startBooking(target.dataset.bookService); }
      if (target.matches('[data-open-account]')) { event.preventDefault(); openAccount(); }
      if (target.matches('[data-admin]')) { event.preventDefault(); setAdminTab('overview'); openDialog(adminDialog, 'admin'); }
      if (target.matches('[data-filter]')) { event.preventDefault(); setFilter(target.dataset.filter); }
      if (target.matches('[data-menu]')) { event.preventDefault(); root.querySelector('.nr-header')?.classList.toggle('menu-open'); }
      if (target.matches('[data-reel]')) { event.preventDefault(); openDialog(reelDialog, 'reel'); }
      if (target.matches('[data-full]')) {
        event.preventDefault();
        const image = imageDialog.current?.querySelector('img');
        const caption = imageDialog.current?.querySelector('[data-image-title]');
        if (image) { image.src = target.dataset.full; image.alt = target.dataset.lookName || 'Crown & Contour look'; }
        if (caption) caption.textContent = target.dataset.lookName || '';
        openDialog(imageDialog, 'image');
      }
      if (target.matches('.nr-mobile-nav a')) root.querySelector('.nr-header')?.classList.remove('menu-open');
    };
    root.addEventListener('click', click);
    const nodes = root.querySelectorAll('.js-reveal');
    let observer;
    if (reducedMotion || !('IntersectionObserver' in window)) nodes.forEach((node) => node.classList.add('is-in'));
    else {
      observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.intersectionRatio >= 0.12) { entry.target.classList.add('is-in'); observer.unobserve(entry.target); }
      }), { threshold: [0, 0.12] });
      nodes.forEach((node) => observer.observe(node));
    }
    const resultRows = root.querySelectorAll('[data-result-src]');
    const resultMedia = root.querySelector('[data-result-media]');
    let resultObserver;
    if ('IntersectionObserver' in window && resultRows.length) {
      resultObserver = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
          resultRows.forEach((row) => row.classList.toggle('is-on', row === entry.target));
          if (resultMedia && resultMedia.src !== entry.target.dataset.resultSrc) resultMedia.src = entry.target.dataset.resultSrc;
        }
      }), { threshold: [0.35, 0.6] });
      resultRows.forEach((row) => resultObserver.observe(row));
    }
    let lastY = window.scrollY;
    let frame = 0;
    const header = root.querySelector('.nr-header');
    const scroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        if (currentY < 80) header?.classList.remove('is-tucked');
        else if (currentY > lastY + 8) header?.classList.add('is-tucked');
        else if (currentY < lastY - 8) header?.classList.remove('is-tucked');
        lastY = currentY; frame = 0;
      });
    };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      root.removeEventListener('click', click); window.removeEventListener('scroll', scroll);
      observer?.disconnect(); resultObserver?.disconnect(); if (frame) window.cancelAnimationFrame(frame);
    };
  }, [markup, reducedMotion, startBooking, openAccount, openDialog]);

  useEffect(() => {
    const dialog = bookingDialog.current;
    const close = () => { setDialogMode(''); setActiveBookingId(''); };
    dialog?.addEventListener('close', close);
    return () => dialog?.removeEventListener('close', close);
  }, []);

  const closeWithBackdrop = (event, ref) => { if (event.target === ref.current) closeDialog(ref); };
  const currentPayment = activeBooking;
  const resultText = dialogMode === 'confirmed' ? 'Your appointment is confirmed.' : '';
  const matchBookings = useMemo(() => {
    const needle = lookup.trim().toLowerCase();
    if (!needle) return [];
    return bookings.filter((item) => item.customer.email.toLowerCase() === needle || item.customer.phone.replace(/\s/g, '') === needle.replace(/\s/g, '')).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  }, [bookings, lookup]);

  const cancelBooking = (id) => {
    const item = bookings.find((record) => record.id === id);
    if (!item) return;
    if (new Date(`${item.date}T${item.time}:00`).getTime() - Date.now() < 48 * 60 * 60 * 1000) return showNotice('Online cancellation closes 48 hours before the appointment. Contact the studio for help.');
    if (!window.confirm('Cancel this appointment? The deposit will be marked for refund.')) return;
    setBookings((list) => list.map((record) => record.id === id ? { ...record, status: 'cancelled', cancelledAt: new Date().toISOString(), refundStatus: record.paymentStatus === 'demo_paid' ? 'Demo refund initiated' : 'No payment collected' } : record));
    showNotice('Appointment cancelled. Refund status updated.');
  };

  const acceptQuote = (item) => {
    const free = getAvailability(item.date, item.serviceId, services, bookings, hours, blocks, item.id).includes(item.time);
    if (!free) return showNotice('That requested time has been taken. Contact the studio to choose another.');
    setBookings((list) => list.map((record) => record.id === item.id ? { ...record, status: 'awaiting_payment', origin: 'home', holdUntil: Date.now() + 10 * 60 * 1000 } : record));
    setActiveBookingId(item.id); setDialogMode('payment'); closeDialog(accountDialog); openDialog(bookingDialog, 'payment');
  };

  const saveService = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const existing = serviceDraft?.id;
    const value = { id: existing || `service-${Date.now()}`, name: String(form.get('name')).trim(), category: form.get('category'), price: Number(form.get('price')), duration: Number(form.get('duration')), description: String(form.get('description')).trim(), image: String(form.get('image')).trim() || serviceDraft?.image || serviceSeed[0].image };
    if (!value.name || value.price < 0 || value.duration < 15) return showNotice('Check the service name, price, and duration.');
    setServices((list) => existing ? list.map((item) => item.id === existing ? value : item) : [...list, value]); setServiceDraft(null); showNotice('Service saved.');
  };

  const saveLook = (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const value = { id: lookDraft?.id || `look-${Date.now()}`, name: String(form.get('name')).trim(), category: form.get('category'), image: String(form.get('image')).trim() };
    if (!value.name || !value.image) return showNotice('Enter a style name and image URL.');
    setLooks((list) => lookDraft?.id ? list.map((item) => item.id === lookDraft.id ? value : item) : [...list, value]); setLookDraft(null); showNotice('Style saved.');
  };

  const todayBookings = bookings.filter((item) => item.date === today() && item.status === 'confirmed').length;
  const waitingQuotes = bookings.filter((item) => item.status === 'awaiting_quote').length;
  const confirmedCount = bookings.filter((item) => item.status === 'confirmed').length;

  return <>
    <div className="demo-notice"><span className="demo-notice__dot"></span> PREVIEW · Booking and settings data stay in this browser · No real payments</div>
    <div ref={rootRef} id="site-template" dangerouslySetInnerHTML={{ __html: markup }} />

    <dialog className="app-dialog booking-dialog" ref={bookingDialog} onClick={(event) => closeWithBackdrop(event, bookingDialog)}>
      <button className="dialog-close" onClick={() => closeDialog(bookingDialog)} aria-label="Close booking">×</button>
      {dialogMode === 'payment' && currentPayment && <div className="dialog-inner">
        <p className="modal-kicker">{currentPayment.origin === 'home' ? 'QUOTE ACCEPTED' : 'YOUR TIME IS HELD'}</p><h2>Make it <em>official.</em></h2>
        <p className="modal-lede">{currentPayment.origin === 'home' ? 'Your requested time is held for 10 minutes while you complete the deposit.' : 'Your appointment is held for 10 minutes while you complete the deposit.'}</p>
        <div className="booking-receipt"><div><span>{currentPayment.serviceName}</span><b>{money(currentPayment.servicePrice)}</b></div><div><span>{dateLabel(currentPayment.date)} · {timeLabel(currentPayment.time)}</span><span>{currentPayment.location === 'studio' ? settings.address : 'Home appointment'}</span></div>{currentPayment.travelFee != null && <div><span>Travel fee</span><b>{money(currentPayment.travelFee)}</b></div>}<div className="receipt-total"><span>Deposit due now · {settings.depositPercent}%</span><b>{money(currentPayment.deposit)}</b></div></div>
        <div className="preview-callout"><b>Preview payment only</b><span>Paystack is not connected yet. This button simulates a successful deposit and confirmation.</span></div>
        <button className="nr-btn nr-btn--full" onClick={() => runPay(currentPayment.id)}>Complete demo deposit <span className="nr-btn__disc">↗</span></button><p className="modal-footnote">A live launch needs verified Paystack checkout and a server-side payment webhook.</p>
      </div>}
      {dialogMode === 'confirmed' && <div className="dialog-inner confirmation-view"><span className="confirmation-mark">✓</span><p className="modal-kicker">IT’S IN THE DIARY</p><h2>We’ll see you <em>soon.</em></h2><p className="modal-lede">{resultText} Your reference is <b>{activeBookingId}</b>.</p><div className="booking-receipt"><div><span>Service</span><b>{activeBooking?.serviceName}</b></div><div><span>When</span><b>{activeBooking ? `${dateLabel(activeBooking.date)} · ${timeLabel(activeBooking.time)}` : ''}</b></div><div><span>Where</span><b>{activeBooking?.location === 'studio' ? settings.address : activeBooking?.customer.address}</b></div><div className="receipt-total"><span>Demo deposit received</span><b>{money(activeBooking?.deposit)}</b></div></div><button className="nr-btn nr-btn--full" onClick={() => { closeDialog(bookingDialog); openAccount(activeBooking?.customer.email || ''); }}>View my booking <span className="nr-btn__disc">↗</span></button><p className="modal-footnote">This preview does not send SMS, WhatsApp, or email reminders.</p></div>}
      {dialogMode === 'booking' && <div className="dialog-inner">
        <p className="modal-kicker">CROWN &amp; CONTOUR · BOOKING</p>
        <h2>{booking.step === 1 ? <>Choose your <em>service.</em></> : booking.step === 2 ? <>Find a <em>time.</em></> : booking.step === 3 ? <>A few <em>details.</em></> : <>Verify your <em>phone.</em></>}</h2>
        <p className="modal-lede">{booking.step === 1 ? 'Start with the look you have in mind.' : booking.step === 2 ? `${selectedService?.name || 'Your service'} · ${selectedService?.duration || 0} minutes` : booking.step === 3 ? 'We’ll use these details to keep you updated.' : `We’ll send a one-time code to ${booking.phone}.`}</p>
        <div className="step-track" aria-label={`Step ${booking.step} of 4`}>{[1, 2, 3, 4].map((step) => <span key={step} className={step <= booking.step ? 'is-done' : ''}></span>)}</div>
        {booking.step === 1 && <>
          <label className="field-label">Choose a service</label><div className="service-pick-list">{services.map((item) => <button key={item.id} className={`service-pick ${booking.serviceId === item.id ? 'is-selected' : ''}`} onClick={() => setBooking((current) => ({ ...current, serviceId: item.id }))}><span><b>{item.name}</b><small>{item.duration} min · {item.category === 'hair' ? 'Hair' : item.category === 'package' ? 'Makeup + hair' : 'Makeup'}</small></span><strong>{money(item.price)}</strong><i>{booking.serviceId === item.id ? '✓' : ''}</i></button>)}</div>
          <label className="field-label field-label--spaced">Where would you like your appointment?</label><div className="choice-grid"><button className={`choice-tile ${booking.location === 'studio' ? 'is-selected' : ''}`} onClick={() => setBooking((current) => ({ ...current, location: 'studio' }))}><b>At the studio</b><small>{settings.address}</small></button><button className={`choice-tile ${booking.location === 'home' ? 'is-selected' : ''}`} onClick={() => setBooking((current) => ({ ...current, location: 'home' }))}><b>At my home</b><small>Travel fee confirmed after request</small></button></div>
        </>}
        {booking.step === 2 && <>
          <div className="booking-summary-inline"><b>{selectedService?.name}</b><span>{money(selectedService?.price)} · {booking.location === 'studio' ? 'Studio' : 'Home service'}</span></div>
          <label className="field-label" htmlFor="booking-date">Choose a date</label><input id="booking-date" className="field-control" type="date" min={today()} value={booking.date} onChange={(event) => setBooking((current) => ({ ...current, date: event.target.value, time: '' }))} />
          <label className="field-label field-label--spaced">Available times</label>
          {!booking.date && <div className="inline-note">Choose a date to see open appointments.</div>}
          {booking.date && availableTimes.length === 0 && <div className="inline-note">No open times for this date. Try another day.</div>}
          <div className="time-grid">{availableTimes.map((time) => <button key={time} className={`time-choice ${booking.time === time ? 'is-selected' : ''}`} onClick={() => setBooking((current) => ({ ...current, time }))}>{timeLabel(time)}</button>)}</div>
          {booking.location === 'home' && <div className="inline-note inline-note--muted">Home requests do not reserve the time until your travel quote is accepted and the deposit is paid.</div>}
        </>}
        {booking.step === 3 && <>
          <div className="two-fields"><label><span className="field-label">Full name</span><input className="field-control" autoComplete="name" value={booking.name} onChange={(event) => setBooking((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" /></label><label><span className="field-label">Phone number</span><input className="field-control" autoComplete="tel" value={booking.phone} onChange={(event) => setBooking((current) => ({ ...current, phone: event.target.value }))} placeholder="+234 …" /></label></div>
          <label className="field-label field-label--spaced" htmlFor="booking-email">Email address</label><input id="booking-email" className="field-control" type="email" autoComplete="email" value={booking.email} onChange={(event) => setBooking((current) => ({ ...current, email: event.target.value }))} placeholder="you@example.com" />
          {booking.location === 'home' && <><label className="field-label field-label--spaced" htmlFor="home-address">Home-service address</label><textarea id="home-address" className="field-control field-control--area" value={booking.address} onChange={(event) => setBooking((current) => ({ ...current, address: event.target.value }))} placeholder="Street and neighbourhood in Port Harcourt" /></>}
          <label className="field-label field-label--spaced" htmlFor="inspiration">Style inspiration (optional)</label><select id="inspiration" className="field-control" value={booking.lookId} onChange={(event) => setBooking((current) => ({ ...current, lookId: event.target.value }))}><option value="">I’ll decide with my artist</option>{looks.map((look) => <option key={look.id} value={look.id}>{look.name}</option>)}</select>
          <label className="field-label field-label--spaced" htmlFor="booking-notes">A note for your artist (optional)</label><textarea id="booking-notes" className="field-control field-control--area" value={booking.notes} onChange={(event) => setBooking((current) => ({ ...current, notes: event.target.value }))} placeholder="Occasion, preferences, or anything we should know" />
          <label className="field-label field-label--spaced">Booking updates</label><div className="channel-choice">{[['email', 'Email'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp']].map(([value, label]) => <button type="button" key={value} className={booking.channel === value ? 'is-selected' : ''} onClick={() => setBooking((current) => ({ ...current, channel: value }))}>{label}</button>)}</div>
          <div className="booking-summary-inline"><b>{booking.date && `${dateLabel(booking.date)} · ${booking.time ? timeLabel(booking.time) : ''}`}</b><span>Service {money(selectedService?.price)} · Deposit {money(depositOf(selectedService, settings.depositPercent))}</span></div>
        </>}
        {booking.step === 4 && <><div className="preview-callout"><b>Preview verification code: 123456</b><span>Live phone OTP isn’t connected. Enter this demo code to continue.</span></div><label className="field-label" htmlFor="otp">One-time code</label><input id="otp" className="field-control" inputMode="numeric" maxLength="6" value={booking.otp || ''} onChange={(event) => setBooking((current) => ({ ...current, otp: event.target.value }))} placeholder="123456" /><p className="modal-footnote">By continuing, you agree to receive appointment updates by your selected channel.</p></>}
        <div className="dialog-actions"><button className="back-link" onClick={() => booking.step > 1 ? setBooking((current) => ({ ...current, step: current.step - 1 })) : closeDialog(bookingDialog)}>{booking.step > 1 ? '← Back' : 'Close'}</button><button className="nr-btn" onClick={advanceBooking}>{booking.step === 4 ? (booking.location === 'home' ? 'Send home request' : 'Continue to deposit') : booking.step === 3 ? 'Verify phone' : booking.step === 2 ? 'Your details' : 'Choose a time'} <span className="nr-btn__disc">↗</span></button></div>
      </div>}
    </dialog>

    <dialog className="app-dialog account-dialog" ref={accountDialog} onClick={(event) => closeWithBackdrop(event, accountDialog)}>
      <button className="dialog-close" onClick={() => closeDialog(accountDialog)} aria-label="Close bookings">×</button><div className="dialog-inner">
        <p className="modal-kicker">YOUR CROWN &amp; CONTOUR VISITS</p><h2>My <em>bookings.</em></h2><p className="modal-lede">Look up your appointments with the email address or phone number you booked with.</p>
        <form className="lookup-form" onSubmit={(event) => event.preventDefault()}><input className="field-control" value={lookup} onChange={(event) => setLookup(event.target.value)} placeholder="Email or phone number" /><button className="nr-btn nr-btn--small">Find bookings <span className="nr-btn__disc">↗</span></button></form>
        {!lookup && <div className="empty-bookings"><b>Your next lovely moment starts here.</b><span>Enter your booking details above, or choose a service to get started.</span></div>}
        {lookup && matchBookings.length === 0 && <div className="empty-bookings"><b>No bookings found.</b><span>Check the email or phone number you used when booking.</span></div>}
        {matchBookings.map((item) => <article className="account-booking" key={item.id}><div className="account-booking__head"><h3>{item.serviceName}</h3><span className={`status-pill ${statusClass(item.status)}`}>{statusText(item.status)}</span></div><p>{dateLabel(item.date)} · {timeLabel(item.time)}<br />{item.location === 'studio' ? settings.address : item.customer.address}<br />Ref {item.id} · Deposit {money(item.deposit)} · {item.paymentStatus}</p>
          {item.status === 'awaiting_quote' && <div className="inline-note inline-note--muted">Your request is with the studio. We’ll add your travel quote here.</div>}
          {item.status === 'awaiting_client_payment' && <><div className="quote-box"><span>Service {money(item.servicePrice)} + travel {money(item.travelFee)} · Deposit {money(item.deposit)}</span></div><button className="nr-btn nr-btn--small" onClick={() => acceptQuote(item)}>Accept quote &amp; pay deposit <span className="nr-btn__disc">↗</span></button></>}
          {item.status === 'awaiting_payment' && item.holdUntil > Date.now() && <button className="nr-btn nr-btn--small" onClick={() => { setActiveBookingId(item.id); setDialogMode('payment'); closeDialog(accountDialog); openDialog(bookingDialog, 'payment'); }}>Continue payment <span className="nr-btn__disc">↗</span></button>}
          {item.status === 'confirmed' && new Date(`${item.date}T${item.time}:00`).getTime() - Date.now() >= 48 * 60 * 60 * 1000 && <button className="text-button" onClick={() => cancelBooking(item.id)}>Cancel appointment</button>}
          {item.status === 'confirmed' && new Date(`${item.date}T${item.time}:00`).getTime() - Date.now() < 48 * 60 * 60 * 1000 && <small className="booking-help">For changes inside 48 hours, contact the studio.</small>}
          {item.status === 'cancelled' && item.refundStatus && <small className="booking-help">Deposit refund: {item.refundStatus}</small>}
        </article>)}
      </div>
    </dialog>

    <dialog className="app-dialog admin-dialog" ref={adminDialog} onClick={(event) => closeWithBackdrop(event, adminDialog)}>
      <button className="dialog-close" onClick={() => closeDialog(adminDialog)} aria-label="Close studio controls">×</button><div className="admin-inner">
        <p className="modal-kicker">CROWN &amp; CONTOUR · PREVIEW DASHBOARD</p><h2>Studio <em>controls.</em></h2><p className="modal-lede">Manage the appointments and details saved in this browser.</p>
        <div className="admin-tabs">{[['overview', 'Overview'], ['bookings', 'Bookings'], ['services', 'Services'], ['hours', 'Hours'], ['gallery', 'Gallery'], ['settings', 'Settings']].map(([id, label]) => <button key={id} className={adminTab === id ? 'is-active' : ''} onClick={() => { setAdminTab(id); setServiceDraft(null); setLookDraft(null); }}>{label}</button>)}</div>
        {adminTab === 'overview' && <><div className="stat-grid"><div><span>Confirmed visits</span><b>{confirmedCount}</b></div><div><span>Home requests to quote</span><b>{waitingQuotes}</b></div><div><span>Today</span><b>{todayBookings}</b></div></div><div className="admin-subhead"><h3>Next in the diary</h3><button className="text-button" onClick={() => setAdminTab('bookings')}>All bookings ↗</button></div>{bookings.length ? [...bookings].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 8).map((item) => <AdminBooking key={item.id} item={item} settings={settings} quoteDrafts={quoteDrafts} setQuoteDrafts={setQuoteDrafts} onSaveQuote={(id, value) => saveQuote(id, value)} onCancel={adminCancel} />) : <EmptyState title="The diary is open." text="New appointments and requests will appear here." />}</>}
        {adminTab === 'bookings' && <><div className="admin-subhead"><h3>Appointments &amp; requests</h3><button className="text-button" onClick={() => setAdminTab('new-booking')}>+ Add offline booking</button></div>{bookings.length ? [...bookings].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).map((item) => <AdminBooking key={item.id} item={item} settings={settings} quoteDrafts={quoteDrafts} setQuoteDrafts={setQuoteDrafts} onSaveQuote={(id, value) => saveQuote(id, value)} onCancel={adminCancel} />) : <EmptyState title="The diary is open." text="Appointments and home requests will appear here." />}</>}
        {adminTab === 'new-booking' && <ManualBookingForm services={services} bookings={bookings} hours={hours} blocks={blocks} settings={settings} onSave={(record) => { setBookings((list) => [...list, record]); setAdminTab('bookings'); showNotice('Offline appointment added to availability.'); }} />}
        {adminTab === 'services' && <>{serviceDraft ? <form className="admin-form" onSubmit={saveService}><div className="admin-subhead"><h3>{serviceDraft.id ? 'Edit service' : 'New service'}</h3><button type="button" className="text-button" onClick={() => setServiceDraft(null)}>Cancel</button></div><label>Service name<input name="name" required defaultValue={serviceDraft.name || ''} /></label><div className="form-pair"><label>Category<select name="category" defaultValue={serviceDraft.category || 'makeup'}><option value="makeup">Makeup</option><option value="hair">Hair</option><option value="package">Makeup + hair</option></select></label><label>Price (NGN)<input name="price" type="number" min="0" defaultValue={serviceDraft.price ?? ''} required /></label></div><label>Duration (minutes)<input name="duration" type="number" min="15" step="15" defaultValue={serviceDraft.duration ?? 90} required /></label><label>Description<textarea name="description" defaultValue={serviceDraft.description || ''} rows="3" /></label><label>Image URL<input name="image" type="url" defaultValue={serviceDraft.image || ''} /></label><button className="nr-btn nr-btn--small">Save service <span className="nr-btn__disc">↗</span></button></form> : <><div className="admin-subhead"><h3>Service menu</h3><button className="text-button" onClick={() => setServiceDraft({})}>+ Add service</button></div>{services.map((item) => <div className="manage-row" key={item.id}><div><b>{item.name} · {money(item.price)}</b><small>{item.duration} min · {item.category}</small></div><div className="manage-actions"><button onClick={() => setServiceDraft(item)}>Edit</button><button onClick={() => { if (bookings.some((bookingItem) => bookingItem.serviceId === item.id && ['confirmed', 'awaiting_payment', 'awaiting_quote', 'awaiting_client_payment'].includes(bookingItem.status))) return showNotice('This service has active bookings and cannot be removed.'); setServices((list) => list.filter((serviceItem) => serviceItem.id !== item.id)); }}>Remove</button></div></div>)}</>}</>}
        {adminTab === 'hours' && <HoursManager hours={hours} setHours={setHours} blocks={blocks} setBlocks={setBlocks} showNotice={showNotice} />}
        {adminTab === 'gallery' && <>{lookDraft ? <form className="admin-form" onSubmit={saveLook}><div className="admin-subhead"><h3>{lookDraft.id ? 'Edit look' : 'Add a look'}</h3><button type="button" className="text-button" onClick={() => setLookDraft(null)}>Cancel</button></div><label>Look name<input name="name" required defaultValue={lookDraft.name || ''} /></label><label>Category<select name="category" defaultValue={lookDraft.category || 'makeup'}><option value="makeup">Makeup</option><option value="hair">Hair</option></select></label><label>Image URL<input name="image" type="url" required defaultValue={lookDraft.image || ''} /></label><button className="nr-btn nr-btn--small">Save look <span className="nr-btn__disc">↗</span></button></form> : <><div className="admin-subhead"><h3>Style gallery</h3><button className="text-button" onClick={() => setLookDraft({})}>+ Add look</button></div>{looks.map((look) => <div className="manage-row" key={look.id}><div className="manage-look"><img src={look.image} alt="" /><span><b>{look.name}</b><small>{look.category}</small></span></div><div className="manage-actions"><button onClick={() => setLookDraft(look)}>Edit</button><button onClick={() => setLooks((list) => list.filter((entry) => entry.id !== look.id))}>Remove</button></div></div>)}</>}</>}
        {adminTab === 'settings' && <form className="admin-form" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); setSettings({ address: String(data.get('address')).trim(), depositPercent: Number(data.get('deposit')) }); showNotice('Studio settings saved.'); }}><div className="admin-subhead"><h3>Studio details</h3></div><label>Business name<input value="Crown & Contour" readOnly /></label><label>Public studio area<input name="address" defaultValue={settings.address} required /></label><label>Deposit percentage<input name="deposit" type="number" min="1" max="100" defaultValue={settings.depositPercent} required /></label><div className="inline-note inline-note--muted">The owner-provided street address, service menu, weekly hours, photos, and payment credentials still need to be finalized before launch.</div><button className="nr-btn nr-btn--small">Save details <span className="nr-btn__disc">↗</span></button></form>}
        <p className="admin-disclaimer">This MVP dashboard is not authenticated and only changes data in this browser. Do not use it for real client information.</p>
      </div>
    </dialog>

    <dialog className="image-dialog" ref={imageDialog} onClick={(event) => closeWithBackdrop(event, imageDialog)}><button className="image-dialog__close" onClick={() => closeDialog(imageDialog)}>Close ×</button><img src="" alt="" /><span data-image-title></span></dialog>
    <dialog className="app-dialog reel-dialog" ref={reelDialog} onClick={(event) => closeWithBackdrop(event, reelDialog)}><button className="dialog-close" onClick={() => closeDialog(reelDialog)} aria-label="Close reel">×</button><video controls autoPlay={!reducedMotion} muted loop playsInline poster={serviceSeed[3].image}><source src="https://marcusthorne.titepomme913687.chatgpt.site/assets/new-ritual/reel-1.mp4" type="video/mp4" /></video><p className="modal-footnote">Studio reel preview · Replace with Crown &amp; Contour footage before launch.</p></dialog>
    <div className={`toast ${notice ? 'is-visible' : ''}`} role="status" aria-live="polite">{notice}</div>
  </>;

  function saveQuote(id, amount) {
    const fee = Number(amount);
    if (!Number.isFinite(fee) || fee < 0) return showNotice('Enter a valid travel fee.');
    setBookings((list) => list.map((item) => item.id === id ? { ...item, travelFee: fee, status: 'awaiting_client_payment', quoteSentAt: new Date().toISOString() } : item));
    setQuoteDrafts((drafts) => ({ ...drafts, [id]: '' })); showNotice('Travel quote saved for the client.');
  }

  function adminCancel(id) {
    if (!window.confirm('Cancel this appointment or request?')) return;
    setBookings((list) => list.map((item) => item.id === id ? { ...item, status: 'cancelled', refundStatus: item.paymentStatus === 'demo_paid' ? 'Demo refund initiated' : 'No payment collected' } : item));
    showNotice('Appointment cancelled.');
  }
}

function EmptyState({ title, text }) { return <div className="empty-bookings"><b>{title}</b><span>{text}</span></div>; }

function AdminBooking({ item, settings, quoteDrafts, setQuoteDrafts, onSaveQuote, onCancel }) {
  return <article className="admin-booking"><div className="admin-booking__top"><div><h4>{item.serviceName}</h4><p>{dateLabel(item.date)} · {timeLabel(item.time)}<br />{item.customer.name} · {item.customer.phone}<br />{item.location === 'studio' ? settings.address : item.customer.address}</p></div><span className={`status-pill ${statusClass(item.status)}`}>{statusText(item.status)}</span></div>
    {item.status === 'awaiting_quote' && <div className="quote-form"><label>Travel fee (NGN)<input type="number" min="0" value={quoteDrafts[item.id] ?? ''} onChange={(event) => setQuoteDrafts((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Enter fee" /></label><button className="text-button" onClick={() => onSaveQuote(item.id, quoteDrafts[item.id])}>Save quote ↗</button></div>}
    {item.status === 'awaiting_client_payment' && <small className="booking-help">Quote: {money(item.travelFee)} · Service {money(item.servicePrice)} · Deposit {money(item.deposit)}</small>}
    {item.status === 'confirmed' && <small className="booking-help">{item.paymentStatus === 'demo_paid' ? `Deposit paid · ${money(item.deposit)}` : 'Added outside the app'}</small>}
    {['confirmed', 'awaiting_quote', 'awaiting_client_payment', 'awaiting_payment'].includes(item.status) && <button className="text-button text-button--danger" onClick={() => onCancel(item.id)}>Cancel</button>}
  </article>;
}

function ManualBookingForm({ services, bookings, hours, blocks, settings, onSave }) {
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const item = serviceFor(services, data.get('service'));
    const date = String(data.get('date')), time = String(data.get('time'));
    if (!getAvailability(date, item?.id, services, bookings, hours, blocks).includes(time)) return setError('That time is closed or already occupied.');
    onSave({ id: uid('OFF'), serviceId: item.id, serviceName: item.name, duration: item.duration, servicePrice: item.price, deposit: 0, date, time, location: data.get('location'), status: 'confirmed', paymentStatus: 'logged_offline', origin: 'manual', holdUntil: null, createdAt: new Date().toISOString(), customer: { name: String(data.get('name')).trim(), phone: String(data.get('phone')).trim(), email: String(data.get('email')).trim().toLowerCase(), address: String(data.get('address')).trim() }, travelFee: null, notes: 'Added by owner' });
  };
  return <form className="admin-form" onSubmit={submit}><div className="admin-subhead"><h3>Add an offline booking</h3></div><div className="inline-note inline-note--muted">Record a phone, chat, or in-person booking to keep online availability accurate.</div><label>Service<select name="service">{services.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="form-pair"><label>Date<input type="date" name="date" min={today()} required /></label><label>Start time<input type="time" name="time" required /></label></div><div className="form-pair"><label>Client name<input name="name" required /></label><label>Phone<input name="phone" required /></label></div><label>Email (optional)<input name="email" type="email" /></label><label>Location<select name="location"><option value="studio">Studio</option><option value="home">Home service</option></select></label><label>Address if home service<input name="address" /></label>{error && <p className="form-error">{error}</p>}<button className="nr-btn nr-btn--small">Add appointment <span className="nr-btn__disc">↗</span></button></form>;
}

function HoursManager({ hours, setHours, blocks, setBlocks, showNotice }) {
  const [newBlock, setNewBlock] = useState({ date: '', allDay: true, start: '12:00', end: '14:00' });
  const saveBlock = (event) => { event.preventDefault(); if (!newBlock.date) return showNotice('Choose a date to block.'); if (!newBlock.allDay && minOf(newBlock.start) >= minOf(newBlock.end)) return showNotice('The end time must be after the start time.'); setBlocks((list) => [...list, newBlock]); setNewBlock({ date: '', allDay: true, start: '12:00', end: '14:00' }); showNotice('Unavailable time added.'); };
  return <><div className="admin-subhead"><h3>Weekly availability</h3></div><div className="hours-list">{hours.map((day) => <div className="hours-row" key={day.day}><label className="day-toggle"><input type="checkbox" checked={day.open} onChange={(event) => setHours((list) => list.map((entry) => entry.day === day.day ? { ...entry, open: event.target.checked } : entry))} /><b>{dayNames[day.day]}</b></label><input type="time" disabled={!day.open} value={day.start} onChange={(event) => setHours((list) => list.map((entry) => entry.day === day.day ? { ...entry, start: event.target.value } : entry))} /><span>to</span><input type="time" disabled={!day.open} value={day.end} onChange={(event) => setHours((list) => list.map((entry) => entry.day === day.day ? { ...entry, end: event.target.value } : entry))} /></div>)}</div><form className="admin-form block-form" onSubmit={saveBlock}><div className="admin-subhead"><h3>Block time</h3></div><label>Date<input type="date" min={today()} value={newBlock.date} onChange={(event) => setNewBlock((current) => ({ ...current, date: event.target.value }))} required /></label><label className="checkbox-line"><input type="checkbox" checked={newBlock.allDay} onChange={(event) => setNewBlock((current) => ({ ...current, allDay: event.target.checked }))} /> Block the whole day</label>{!newBlock.allDay && <div className="form-pair"><label>From<input type="time" value={newBlock.start} onChange={(event) => setNewBlock((current) => ({ ...current, start: event.target.value }))} /></label><label>Until<input type="time" value={newBlock.end} onChange={(event) => setNewBlock((current) => ({ ...current, end: event.target.value }))} /></label></div>}<button className="nr-btn nr-btn--small">Save blocked time <span className="nr-btn__disc">↗</span></button></form><div className="block-list">{blocks.map((block, index) => <div className="manage-row" key={`${block.date}-${index}`}><div><b>{dateLabel(block.date)}</b><small>{block.allDay ? 'All day' : `${timeLabel(block.start)} – ${timeLabel(block.end)}`}</small></div><button className="text-button text-button--danger" onClick={() => setBlocks((list) => list.filter((_, i) => i !== index))}>Remove</button></div>)}</div></>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
