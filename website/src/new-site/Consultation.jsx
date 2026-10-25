import React, { useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import Dialog from './Dialog';
import { submitCallbackLead } from '../services/leadService';
import { contact, services } from './content';

export default function Consultation({ topic, policyOnly, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await submitCallbackLead({ ...Object.fromEntries(new FormData(event.currentTarget)), requestId: requestId.current }); setSent(true); }
    catch (err) { setError(err.message || 'Unable to submit your request right now. Please try again.'); }
    finally { setBusy(false); }
  }
  if (policyOnly) return <Dialog title="Your information" onClose={onClose}><div className="policy-copy"><p>When you request a consultation, we use your name, contact details and service preferences to respond to your enquiry. Do not include identity documents or financial account details in this form.</p><p>Your client account uses your email and password to sign you in. Your portal links your account to your service requests, documents and invoices. Never share your password or one-time codes.</p><p>For questions about your information, correction or deletion requests, contact <a href={`mailto:${contact.email}`}>{contact.email}</a>. Any service scope, charges and filing requirements are agreed separately with our team.</p></div></Dialog>;
  const standardTopics = ['Help choosing a service', ...services.map(service => service.title)];
  return <Dialog title={sent ? 'Request received' : 'Let’s talk about your needs'} onClose={onClose}>{sent ? <><div className="success-icon"><Check /></div><p role="status">Thank you. Your callback request has been received. Our team will contact you using the details you provided.</p><button className="button" onClick={onClose}>Back to the website</button></> : <><p>Leave your details. We’ll help you understand the next step.</p>{error && <p className="form-alert" role="alert">{error}</p>}<form onSubmit={submit}><input name="hp_field" type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" aria-hidden="true" /><label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label><label>Mobile number<input name="phone" type="tel" autoComplete="tel" placeholder="10-digit Indian mobile number" required pattern="(?:\+?91[\- ]?)?[6-9][0-9]{9}" /></label><label>Email <span className="password-help">Optional</span><input name="email" type="email" autoComplete="email" /></label><label>I need help with<select name="topic" defaultValue={topic}>{!standardTopics.includes(topic) && <option>{topic}</option>}{standardTopics.map(item => <option key={item}>{item}</option>)}</select></label><label>Preferred callback time<select name="preferredTime"><option>During business hours</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label><label className="checkbox"><input type="checkbox" name="consent" required /><span>I agree to be contacted about this enquiry.</span></label><button disabled={busy} className="button">{busy ? 'Sending your request…' : 'Request a consultation'}<ArrowRight size={17} /></button><p className="form-note">Prefer to call? <a href={contact.phoneHref}>{contact.phone}</a></p></form></>}</Dialog>;
}
