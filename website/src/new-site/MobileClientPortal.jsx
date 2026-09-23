import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpenCheck,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDollarSign,
  Cloud,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Gauge,
  KeyRound,
  LockKeyhole,
  LogOut,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  UploadCloud,
  UserRound,
  WalletCards,
} from 'lucide-react';
import './mobile-client-portal.css';

const serviceItems = [
  {
    title: 'ITR-1 (Sahaj) Filing',
    category: 'Direct tax',
    meta: 'AY 2026-27',
    text: 'Salary, single-house-property income, AIS and Form 26AS reconciliation.',
    price: '₹999',
    badge: '24h SLA',
  },
  {
    title: 'GST Registration',
    category: 'Indirect tax',
    meta: 'Portal API',
    text: 'TRN, Aadhaar OTP, document validation and jurisdiction submission.',
    price: '₹1,499',
    badge: 'Express',
  },
  {
    title: 'MSME Udyam Certificate',
    category: 'MCA & MSME',
    meta: 'Certificate',
    text: 'Entity profile capture, registration certificate and delivery vault dispatch.',
    price: '₹799',
    badge: 'Same day',
  },
];

const filingItems = [
  {
    id: 'sr_demo_101',
    title: 'ITR-1 (Sahaj) Filing',
    type: 'Income tax',
    status: 'Processing with Govt',
    progress: 55,
    stage: 'ITD Validation',
    officer: 'CA Rajesh Sharma',
  },
  {
    id: 'sr_demo_102',
    title: 'New GST Registration',
    type: 'GST services',
    status: 'Action Required',
    progress: 32,
    stage: 'Electricity Bill',
    officer: 'CA Neha Mehta',
  },
];

const vaultDocs = [
  ['ITR-V Ack (AY 2025-26)', 'Acknowledged on 12 Jul 2026', 'Verified'],
  ['Aadhaar & PAN Card Bundle', 'Verified via DigiLocker API', 'Verified'],
  ['GST Registration Certificate', 'Form GST REG-06', 'Certified Copy'],
];

const invoices = [
  ['INV-2026-0841', 'ITR-1 Filing Retainer', '12 Jun 2026', '₹1,179'],
  ['INV-2026-0723', 'GST Registration Retainer', '04 May 2026', '₹1,769'],
];

function Brand({ compact = false }) {
  return (
    <div className="mcp-brand">
      <img src="/new-site/logo-icon.png" alt="" />
      <span>vFinfit{!compact && <small>Client Portal</small>}</span>
    </div>
  );
}

function IconButton({ label, children, onClick }) {
  return <button className="mcp-icon-button" aria-label={label} onClick={onClick}>{children}</button>;
}

function Chip({ children, tone = 'blue' }) {
  return <span className={`mcp-chip mcp-chip-${tone}`}>{children}</span>;
}

function Header({ title, subtitle, onBack, onLogout, action }) {
  return (
    <header className="mcp-header">
      <div className="mcp-header-row">
        {onBack ? <IconButton label="Go back" onClick={onBack}><ArrowLeft size={21} /></IconButton> : <Brand compact />}
        <div className="mcp-header-title">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
        {action || <IconButton label="Notifications"><Bell size={20} /></IconButton>}
      </div>
      {onLogout && <button className="mcp-text-action" onClick={onLogout}><LogOut size={16} /> Sign out</button>}
    </header>
  );
}

function LoginScreen({ onLogin, onExit }) {
  return (
    <main className="mcp-login">
      <div className="mcp-login-card">
        <Brand />
        <div className="mcp-login-copy">
          <Chip tone="green"><ShieldCheck size={14} /> Bank-grade secure</Chip>
          <h1>Client portal</h1>
          <p>Track filings, upload documents, download invoices and keep statutory records in one verified workspace.</p>
        </div>
        <label>Email address<input defaultValue="client@vfinfit.com" type="email" /></label>
        <label>Password<input defaultValue="••••••••" type="password" /></label>
        <button className="mcp-primary-button" onClick={onLogin}>Sign in securely <ArrowRight size={18} /></button>
        <div className="mcp-login-links">
          <button>Use email code</button>
          <button>Forgot password?</button>
        </div>
      </div>
      <button className="mcp-back-site" onClick={onExit}>Back to website</button>
    </main>
  );
}

function ServicesScreen({ openDetail }) {
  return (
    <>
      <Header title="Makerspace" subtitle="Statutory filings direct to dispatch" />
      <main className="mcp-main">
        <div className="mcp-search"><Search size={18} /><span>Search statutory filing or code...</span></div>
        <div className="mcp-segments">
          {['Income Tax', 'GST', 'MCA', 'Compliance'].map((item, index) => <button key={item} aria-pressed={index === 0}>{item}</button>)}
        </div>
        <div className="mcp-section-head">
          <div><h1>Makerspace</h1><p>System active. Pick a service to start.</p></div>
          <Chip tone="green">System Active</Chip>
        </div>
        <div className="mcp-stack">
          {serviceItems.map((item, index) => (
            <article className="mcp-card mcp-service-card" key={item.title}>
              <div className="mcp-card-top">
                <div><Chip>{item.category} • {item.meta}</Chip><h2>{item.title}</h2></div>
                <Chip tone={index === 1 ? 'violet' : 'green'}>{item.badge}</Chip>
              </div>
              <p>{item.text}</p>
              <div className="mcp-price-row">
                <strong>{item.price}<small> + GST</small></strong>
                <button className={index === 1 ? 'mcp-secondary-button' : 'mcp-primary-button'} onClick={() => openDetail('intake')}>
                  {index === 1 ? 'Configure' : 'Start'} <ArrowRight size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}

function IntakeScreen({ onBack }) {
  return (
    <>
      <Header title="Configure ITR-1" subtitle="Step 1 of 3" onBack={onBack} action={<Chip>Step 1 of 3</Chip>} />
      <main className="mcp-main mcp-main-with-footer">
        <div className="mcp-section-head">
          <div><Chip><ShieldCheck size={14} /> Statutory Verification</Chip><h1>Taxpayer & Income Details</h1><p>Confirm permanent identity credentials and gross earnings bracket.</p></div>
        </div>
        <article className="mcp-card">
          <div className="mcp-card-top"><h2>Permanent Account Number</h2><Chip tone="green">CBDT Verified</Chip></div>
          <div className="mcp-locked-field"><BadgeCheck size={20} /> ABCPS1234F <LockKeyhole size={20} /></div>
        </article>
        <article className="mcp-card">
          <div className="mcp-card-top"><h2>Filing Cycle</h2><Chip>Statutory Window</Chip></div>
          <button className="mcp-choice active"><strong>FY 2025-26</strong><span>AY 2026-27 • Due 31 July 2026</span></button>
          <button className="mcp-choice" disabled><strong>FY 2024-25</strong><span>Archived Cycle</span></button>
        </article>
        <article className="mcp-card">
          <h2>Gross Annual Salary Bracket</h2>
          <div className="mcp-grid-2">
            {['₹0 - ₹5L', '₹5L - ₹10L', '₹10L - ₹25L', '₹25L - ₹50L'].map((item, index) => <button className={index === 2 ? 'active' : ''} key={item}>{item}<span>{index === 2 ? 'Rebate & 80C/D' : 'Standard slab'}</span></button>)}
          </div>
        </article>
        <article className="mcp-card mcp-sync">
          <RefreshCw size={28} />
          <div><h2>AIS & Form 26AS Auto-Sync</h2><p>Direct statutory API handshake pulls TDS credits and high-value transactions.</p><Chip tone="green">Last synced today 09:42</Chip></div>
        </article>
      </main>
      <div className="mcp-sticky-total"><div><span>Estimated statutory fee</span><strong>₹1,179</strong></div><button className="mcp-primary-button">Continue <ArrowRight size={18} /></button></div>
    </>
  );
}

function FilingsScreen({ openDetail }) {
  return (
    <>
      <Header title="Active Filings" subtitle="Real-time status tracking" />
      <main className="mcp-main">
        <div className="mcp-identity-row"><span>Active Identity</span><Chip tone="green">ABCPS1234F</Chip></div>
        <div className="mcp-segments">
          {['All 4', 'In Progress 2', 'Delivered 1', 'Archived 1'].map((item, index) => <button key={item} aria-pressed={index === 0}>{item}</button>)}
        </div>
        <div className="mcp-stack">
          {filingItems.map((item, index) => (
            <article className="mcp-card" key={item.id}>
              <div className="mcp-card-top"><div><Chip>{item.type}</Chip><h2>{item.title}</h2><p>Ref: {item.id}</p></div><Chip tone={index ? 'yellow' : 'violet'}>{item.status}</Chip></div>
              <div className="mcp-progress">
                <div><span>Statutory Lifecycle Progress</span><strong>{item.progress}%</strong></div>
                <span className="mcp-progress-track"><i style={{ width: `${item.progress}%` }} /></span>
              </div>
              <div className="mcp-officer"><span>{item.officer.split(' ').map((x) => x[0]).join('').slice(0, 2)}</span><div><small>Assigned Review Officer</small><strong>{item.officer}</strong></div></div>
              <div className="mcp-actions">
                <button className="mcp-secondary-button" onClick={() => openDetail('audit')}><Eye size={17} /> Summary</button>
                <button className="mcp-primary-button" onClick={() => openDetail('audit')}><Gauge size={17} /> Track</button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}

function AuditScreen({ onBack }) {
  const phases = ['Intake & 26AS Verification', 'CA Officer Review & Computation', 'ITD e-Filing API Transmission', 'Statutory ITR-V Delivery'];
  return (
    <>
      <Header title="Application sr_demo_101" subtitle="Filing docket" onBack={onBack} />
      <main className="mcp-main">
        <article className="mcp-card"><div className="mcp-card-top"><h1>ITR-1 Sahaj</h1><Chip tone="yellow">AY 2026-27</Chip></div><div className="mcp-grid-2 compact"><div><span>PAN Identifier</span><strong>ABCPS1234F</strong></div><div><span>Financial Period</span><strong>FY 2025-26</strong></div></div></article>
        <article className="mcp-card">
          <div className="mcp-card-top"><h2>Compliance Timeline</h2><Chip>Live Statutory Link</Chip></div>
          <div className="mcp-timeline">
            {phases.map((phase, index) => <div className={`mcp-phase ${index < 2 ? 'done' : index === 2 ? 'live' : ''}`} key={phase}><span>{index < 2 ? <Check size={16} /> : index + 1}</span><div><h3>Phase {index + 1}: {phase}</h3><Chip tone={index < 2 ? 'green' : index === 2 ? 'violet' : 'gray'}>{index < 2 ? 'Completed' : index === 2 ? 'In Progress' : 'Upcoming'}</Chip><p>{index === 2 ? 'Submitting encrypted payload to Income Tax Department gateway.' : 'Timestamped and audit-ready record available.'}</p></div></div>)}
          </div>
        </article>
        <article className="mcp-card mcp-officer-card"><div className="mcp-officer"><span>RS</span><div><strong>CA Rajesh Sharma</strong><small>Lead Tax Counsel • ICAI #409211</small></div></div><button className="mcp-whatsapp">WhatsApp CA Direct</button></article>
        <button className="mcp-primary-button wide"><Download size={18} /> Download Computation Draft</button>
      </main>
    </>
  );
}

function VaultScreen({ openDetail }) {
  return (
    <>
      <Header title="Vault" subtitle="Statutory compliance archive" action={<Chip><Cloud size={14} /> 1.2 GB / 10 GB</Chip>} />
      <main className="mcp-main">
        <button className="mcp-upload"><UploadCloud size={31} /><strong>Upload Tax Document</strong><span>PDF, JPG up to 25MB • Bank-grade encrypted</span></button>
        <div className="mcp-segments">{['All', 'Tax Returns', 'Govt KYC'].map((item, index) => <button key={item} aria-pressed={index === 0}>{item}</button>)}</div>
        <div className="mcp-stack">
          {vaultDocs.map(([title, text, status]) => <article className="mcp-doc-row" key={title}><FileText size={24} /><div><Chip tone="green">{status}</Chip><h2>{title}</h2><p>{text}</p></div><IconButton label="Download"><Download size={19} /></IconButton></article>)}
        </div>
        <button className="mcp-delivery-card" onClick={() => openDetail('delivery')}>
          <ShieldCheck size={24} />
          <div><span>Delivery Vault</span><strong>Government deliverables and certificates</strong></div>
          <ChevronRight size={19} />
        </button>
      </main>
    </>
  );
}

function DeliveryScreen({ onBack }) {
  return (
    <>
      <Header title="Delivery Vault" subtitle="Authenticated records" onBack={onBack} />
      <main className="mcp-main">
        <article className="mcp-card mcp-escrow"><ShieldCheck size={28} /><div><Chip>Statutory Security</Chip><h2>₹50 Lakh Escrow Custody Protection</h2></div><Chip tone="green">Active</Chip></article>
        {['Udyam MSME Registration', 'GST Registration Certificate'].map((title, index) => <article className="mcp-card" key={title}><div className="mcp-card-top"><div><Chip>{index ? 'State Jurisdiction MH' : 'Govt of India'}</Chip><h2>{title}</h2></div><Chip tone="green">{index ? 'Certified Copy' : 'Active'}</Chip></div><div className="mcp-grid-2 compact"><div><span>{index ? 'Format / Form' : 'Issued Date'}</span><strong>{index ? 'Form GST REG-06' : '01 Jul 2026'}</strong></div><div><span>{index ? 'GSTIN Entity' : 'Registration No.'}</span><strong>{index ? '27AAAAA0000A1Z5' : 'UDYAM-MH-03-9821'}</strong></div></div><div className="mcp-actions"><button className="mcp-primary-button"><Download size={17} /> Download PDF</button><button className="mcp-secondary-button"><Eye size={17} /></button></div></article>)}
      </main>
    </>
  );
}

function AccountScreen({ openDetail, onLogout }) {
  const prefs = [
    [KeyRound, 'Statutory Credentials & DSC Status', 'Token active'],
    [Building2, 'Bank Account Pre-validation', 'HDFC Bank ••••4012 Verified'],
    [ShieldCheck, 'Notice Defense Subscription', 'Active Guard coverage valid AY 26'],
    [LockKeyhole, 'Escrow Security & 2FA Authentication', 'Hardware token & SMS OTP enabled'],
    [UserRound, 'Assigned CA Contact', 'CA Rajesh Sharma'],
  ];
  return (
    <>
      <Header title="Taxpayer Profile" subtitle="CBDT verified" action={<IconButton label="Settings"><Settings size={20} /></IconButton>} />
      <main className="mcp-main">
        <article className="mcp-profile-card"><div className="mcp-avatar">U</div><div><h1>Rajesh K. Verma</h1><p>PAN: <strong>ABCPS1234F</strong></p></div><Chip tone="green">CBDT Verified</Chip></article>
        <button className="mcp-billing-card" onClick={() => openDetail('billing')}><ReceiptText size={24} /><div><span>Billing & Invoices</span><strong>₹12,450 billed • ₹0 escrow balance</strong></div><ChevronRight size={19} /></button>
        <div className="mcp-list-card">
          {prefs.map(([Icon, title, text]) => <button key={title}><Icon size={22} /><span><strong>{title}</strong><small>{text}</small></span><ChevronRight size={18} /></button>)}
        </div>
        <button className="mcp-signout" onClick={onLogout}><LogOut size={18} /> Sign out</button>
      </main>
    </>
  );
}

function BillingScreen({ onBack }) {
  return (
    <>
      <Header title="Billing & Invoices" subtitle="Statutory fees and GST invoices" onBack={onBack} />
      <main className="mcp-main">
        <article className="mcp-card"><div className="mcp-card-top"><Chip>FY 2025-26 Account Summary</Chip><ReceiptText size={22} /></div><div className="mcp-grid-2 compact"><div><span>Total billed</span><strong>₹12,450</strong></div><div><span>Escrow balance</span><strong>₹0</strong></div></div><button className="mcp-secondary-button wide"><Download size={17} /> Download Statement</button></article>
        {invoices.map(([id, title, date, amount]) => <article className="mcp-card" key={id}><div className="mcp-card-top"><Chip>{id}</Chip><Chip tone="green">Paid</Chip></div><h2>{title}</h2><p>{date}</p><div className="mcp-total-line"><span>Base + 18% GST</span><strong>{amount}</strong></div><button className="mcp-primary-button wide"><Download size={17} /> Download Tax Invoice</button></article>)}
        <article className="mcp-note"><CircleDollarSign size={22} /><p><strong>B2B GST Input Tax Credit</strong><br />Invoices are reported in GSTR-1 by the 11th of each filing month.</p></article>
      </main>
    </>
  );
}

const tabs = [
  ['services', 'Services', BookOpenCheck],
  ['filings', 'Filings', FileCheck2],
  ['vault', 'Vault', FolderOpen],
  ['account', 'Account', UserRound],
];

export default function MobileClientPortal({ onExit }) {
  const [signedIn, setSignedIn] = useState(false);
  const [tab, setTab] = useState('services');
  const [detail, setDetail] = useState(null);
  const openDetail = (next) => setDetail(next);
  const closeDetail = () => setDetail(null);
  const logout = () => { setSignedIn(false); setDetail(null); setTab('services'); };

  const screen = useMemo(() => {
    if (detail === 'intake') return <IntakeScreen onBack={closeDetail} />;
    if (detail === 'audit') return <AuditScreen onBack={closeDetail} />;
    if (detail === 'delivery') return <DeliveryScreen onBack={closeDetail} />;
    if (detail === 'billing') return <BillingScreen onBack={closeDetail} />;
    if (tab === 'filings') return <FilingsScreen openDetail={openDetail} />;
    if (tab === 'vault') return <VaultScreen openDetail={openDetail} />;
    if (tab === 'account') return <AccountScreen openDetail={openDetail} onLogout={logout} />;
    return <ServicesScreen openDetail={openDetail} />;
  }, [detail, tab]);

  if (!signedIn) return <LoginScreen onLogin={() => setSignedIn(true)} onExit={onExit} />;

  return (
    <div className="mcp-shell">
      <div className="mcp-phone">
        {screen}
        {!detail && (
          <nav className="mcp-tabbar" aria-label="Client portal">
            {tabs.map(([key, label, Icon]) => <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}><Icon size={21} /><span>{label}</span></button>)}
          </nav>
        )}
      </div>
    </div>
  );
}
