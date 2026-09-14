import React, { useState } from 'react';
import { ArrowRight, Check, Star } from 'lucide-react';
import { subscriptionPlans } from './content';

const money = value => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);

export default function SubscriptionPlans({ onSelect }) {
  const [annual, setAnnual] = useState(false);

  return <section className="subscription-section" id="pricing" aria-labelledby="pricing-heading">
    <div className="container section">
      <div className="subscription-heading">
        <div><p className="eyebrow">ONGOING SUPPORT PLANS</p><h2 id="pricing-heading">Choose the support<br />that fits your needs.</h2></div>
        <div className="billing-control">
          <span id="billing-label">Billing cycle</span>
          <div className="billing-tabs" role="group" aria-labelledby="billing-label">
            <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
            <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>Annual <small>Save 20%</small></button>
          </div>
        </div>
      </div>
      <div className="subscription-grid">
        {subscriptionPlans.map(plan => {
          const price = annual ? plan.annualMonthlyPrice : plan.monthlyPrice;
          const topic = `${plan.name} subscription — ${annual ? 'annual billing' : 'monthly billing'}`;
          return <article className={`subscription-card ${plan.popular ? 'is-popular' : ''}`} key={plan.name}>
            {plan.popular && <div className="popular-label"><Star size={13} fill="currentColor" /> Most popular</div>}
            <h3>{plan.name}</h3>
            <p className="plan-description">{plan.description}</p>
            <div className="plan-price"><span>₹</span><strong>{money(price)}</strong><small>/ month</small></div>
            <p className="billing-note">{annual ? `₹${money(price * 12)} billed annually` : 'Billed monthly'}</p>
            <ul>{plan.features.map(feature => <li key={feature}><Check size={15} /> <span>{feature}</span></li>)}</ul>
            <button type="button" className={`button ${plan.popular ? '' : 'button-outline'}`} onClick={() => onSelect(topic)}>Discuss this plan <ArrowRight size={17} /></button>
          </article>;
        })}
      </div>
      <p className="pricing-disclosure">Plan scope is confirmed before activation. Government fees, taxes and work outside the agreed plan may be charged separately. No online payment is collected on this website.</p>
    </div>
  </section>;
}
