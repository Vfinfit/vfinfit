export const contact = {
  phone: '+91 9155790632',
  phoneHref: 'tel:+919155790632',
  email: 'support@finfit.in',
  address: '54/Bhub, 5th Floor, Maurya Lok Complex, Block C, Patna, Bihar 800001',
};

export const services = [
  { title: 'Income tax', category: 'Individuals', description: 'ITR filing, tax planning, capital gains and help with income tax notices.', includes: ['Salaried & self-employed returns', 'Capital gains & tax planning', 'Notice response assistance'], icon: 'file' },
  { title: 'GST compliance', category: 'Businesses', description: 'Registration, return filing and reconciliation, with a clear view of what comes next.', includes: ['GST registration', 'Return preparation & filing', 'Reconciliation & notice support'], icon: 'receipt' },
  { title: 'Accounting & bookkeeping', category: 'Businesses', description: 'Organised books and understandable reports that help you run your business.', includes: ['Bookkeeping & reconciliation', 'Financial statements', 'Ongoing accounting support'], icon: 'book' },
  { title: 'Start & register a business', category: 'Startups', description: 'Help choosing your business structure and getting the right registrations in place.', includes: ['Company & LLP incorporation', 'Business registrations', 'Initial compliance guidance'], icon: 'building' },
  { title: 'Business compliance', category: 'Businesses', description: 'Practical support for recurring filings, documentation and statutory obligations.', includes: ['ROC & annual compliance', 'Business documentation', 'Compliance coordination'], icon: 'shield' },
  { title: 'Payroll & TDS', category: 'Businesses', description: 'Support with salary processing, deductions and regular TDS compliance.', includes: ['Payroll preparation', 'TDS return filing', 'Salary & deduction records'], icon: 'users' },
];

export const subscriptionPlans = [
  {
    name: 'Basic',
    monthlyPrice: 999,
    annualMonthlyPrice: 799,
    description: 'For individuals and salaried professionals.',
    features: ['ITR filing for one return', 'Basic tax planning and deductions', 'Email and portal support', 'Form 16 and 26AS assistance', 'Secure document vault'],
  },
  {
    name: 'Growth',
    monthlyPrice: 2999,
    annualMonthlyPrice: 2399,
    description: 'For growing businesses, startups and MSMEs.',
    popular: true,
    features: ['Monthly GST compliance (GSTR-1 and 3B)', 'Business income-tax return support', 'Quarterly TDS and TCS returns', 'ITC 2B reconciliation support', 'Dedicated tax specialist support'],
  },
  {
    name: 'Enterprise',
    monthlyPrice: 9999,
    annualMonthlyPrice: 7999,
    description: 'For companies needing broader, ongoing compliance support.',
    features: ['ROC and MCA compliance support', 'Dedicated CA and virtual CFO desk', 'ERP and billing coordination', 'Multi-state GST filing support', 'Dedicated account manager'],
  },
];

export const questions = [
  ['Where should I start?', 'Request a consultation and tell us what you need help with. Our team will explain the documents, scope of work and fees before you decide to proceed.'],
  ['How much will my service cost?', 'Fees depend on the service, the complexity of your situation and the documents involved. Ask for a quote so the scope, service fee and any applicable taxes or government charges are clear before work begins.'],
  ['Can I work with you online?', 'Yes. You can create a client account, share documents and follow service requests through the portal. You can also speak with our team about support from our Patna office.'],
  ['How do I access my client portal?', 'Create an account using your own email address and complete any required email verification. Then sign in with your registered email and password or an email code. Your portal is linked to your account.'],
  ['What documents will I need?', 'The list depends on the service and your situation. We will confirm the relevant documents with you before filing. Please share PAN, Aadhaar, bank records and other sensitive files only through your authenticated portal.'],
];
