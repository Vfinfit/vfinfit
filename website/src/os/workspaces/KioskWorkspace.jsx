import React, { useState } from 'react';
import { useOS } from '../context/OSContext';
import {
  Store,
  UserPlus,
  FilePlus,
  CreditCard,
  Search,
  Wallet,
  CheckCircle2,
  Phone,
  ArrowRight,
  TrendingUp,
  MessageSquare,
  QrCode,
} from 'lucide-react';

export default function KioskWorkspace() {
  const {
    customers,
    services,
    registerCustomer,
    createApplication,
    dispatchEvent,
    setSelectedClientFor360,
  } = useOS();

  const [isNewCustomerModal, setIsNewCustomerModal] = useState(false);
  const [isNewAppModal, setIsNewAppModal] = useState(false);
  const [isPaymentModal, setIsPaymentModal] = useState(false);

  // New Customer State
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPan, setCustPan] = useState('');

  // New App State
  const [selectedCustId, setSelectedCustId] = useState(customers[0]?.id || '');
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id || '');

  // Payment State
  const [paymentAmount, setPaymentAmount] = useState('999');
  const [paymentMethod, setPaymentMethod] = useState('UPI_QR');

  const handleRegister = (e) => {
    e.preventDefault();
    if (!custName || !custPhone) return;
    const newCust = registerCustomer({
      name: custName,
      phone: custPhone,
      email: custEmail || `${custPhone.slice(-6)}@vfinfit.client`,
      panNumber: custPan || 'PENDING',
      referralSource: 'Patna Maurya Lok Kiosk Walk-in',
    });
    setCustName('');
    setCustPhone('');
    setCustEmail('');
    setCustPan('');
    setIsNewCustomerModal(false);
  };

  const handleCreateApp = (e) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === selectedCustId) || customers[0];
    createApplication({
      customerId: cust.id,
      customerName: cust.name,
      customerEmail: cust.email,
      customerPhone: cust.phone,
      serviceId: selectedServiceId,
      kioskId: 'ksk_patna_01',
      kioskName: 'Maurya Lok Main Kiosk (Patna)',
    });
    setIsNewAppModal(false);
  };

  const handleCollectPayment = (e) => {
    e.preventDefault();
    dispatchEvent('payment.received', {
      invoiceId: `inv_${Date.now()}`,
      appId: 'VF-APP-1024',
      amount: parseFloat(paymentAmount),
      method: paymentMethod,
      paymentRef: `UPI/TXN/${Date.now().toString().slice(-8)}`,
    });
    setIsPaymentModal(false);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Top Kiosk Header ─── */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-emerald-900/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full">
                Front-Line Kiosk Counter Terminal
              </span>
              <span className="text-xs text-slate-400">• Maurya Lok Hub (Patna)</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Rapid Customer Intake & Counter Terminal
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              1-click walk-in registration, instant application filing, QR payment collection, and commission wallet tracking.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-right">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block">Withdrawable Commission</span>
              <span className="text-lg font-extrabold text-emerald-400">₹34,140</span>
            </div>
          </div>
        </div>

        {/* Rapid Actions Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-emerald-900/40">
          <button
            onClick={() => setIsNewCustomerModal(true)}
            className="p-4 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-bold text-xs text-white flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/30 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ New Customer</span>
          </button>

          <button
            onClick={() => setIsNewAppModal(true)}
            className="p-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-xs text-white flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/30 transition-all"
          >
            <FilePlus className="w-4 h-4" />
            <span>+ File Application</span>
          </button>

          <button
            onClick={() => setIsPaymentModal(true)}
            className="p-4 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold text-xs text-white flex items-center justify-center space-x-2 shadow-lg shadow-purple-600/30 transition-all"
          >
            <QrCode className="w-4 h-4" />
            <span>Collect Payment</span>
          </button>

          <button
            onClick={() => setSelectedClientFor360(customers[0])}
            className="p-4 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-xs text-white flex items-center justify-center space-x-2 border border-slate-700 transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Lookup Customer</span>
          </button>
        </div>
      </div>

      {/* ─── Kiosk Customer Queue & Performance ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Recent Walk-in Customers */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Recent Kiosk Customers ({customers.length})
              </h3>
              <span className="text-xs text-slate-500">Patna Maurya Lok Terminal</span>
            </div>

            <div className="space-y-3">
              {customers.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedClientFor360(c)}
                  className="p-4 bg-slate-50 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-between cursor-pointer transition-all group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-sm">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{c.name}</h4>
                      <p className="text-xs text-slate-500">{c.phone} • PAN: {c.panNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold text-slate-900">₹{(c.totalSpent || 0).toLocaleString()}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Commission & Daily Stats */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2">
              <Wallet className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Commission & Ledger
              </h3>
            </div>

            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-1">
              <span className="text-xs text-emerald-800 font-medium">Earned This Month</span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-extrabold text-emerald-950">₹34,140</span>
              </div>
              <span className="text-[11px] text-emerald-700 font-semibold block">12% commission tier</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Today's Walk-in Filings</span>
                <span className="font-bold text-slate-900">4 Applications</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Total Counter Revenue</span>
                <span className="font-bold text-slate-900">₹3,996</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Payout Status</span>
                <span className="font-bold text-emerald-600">Settled Weekly via UPI</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Modal 1: New Customer Registration ─── */}
      {isNewCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Register New Customer</h3>
            <form onSubmit={handleRegister} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Chandra"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Mobile / WhatsApp Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 9876543210"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="ramesh@gmail.com"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">PAN Card Number</label>
                <input
                  type="text"
                  placeholder="ABCDE1234F"
                  value={custPan}
                  onChange={(e) => setCustPan(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono"
                />
              </div>
              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewCustomerModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">
                  Register Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal 2: File Application ─── */}
      {isNewAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Initiate Service Application</h3>
            <form onSubmit={handleCreateApp} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Customer</label>
                <select
                  value={selectedCustId}
                  onChange={(e) => setSelectedCustId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Service</label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — ₹{s.basePrice.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewAppModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl">
                  File Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal 3: Payment Collection ─── */}
      {isPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Collect Counter Payment</h3>
            <form onSubmit={handleCollectPayment} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Amount to Collect (₹)</label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="UPI_QR">UPI Dynamic QR Code (Instant)</option>
                  <option value="CASH">Cash at Counter</option>
                  <option value="CARD_POS">Card Swipe / POS Machine</option>
                </select>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <QrCode className="w-24 h-24 mx-auto text-slate-800 mb-2" />
                <span className="font-mono font-bold text-slate-700 block">UPI ID: 9155790632-5@ybl</span>
                <span className="text-[11px] text-slate-400">Scan via GPay / PhonePe / Paytm</span>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl">
                  Confirm Payment & Issue Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
