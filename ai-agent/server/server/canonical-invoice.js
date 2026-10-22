/**
 * CANONICAL INVOICE DOCUMENT SERVICE
 *
 * One Invoice — One Authoritative Data Source — One Canonical PDF Generator — One Canonical Template
 *
 * Authoritative Visual Layout: Vfinfit "BILL OF SUPPLY"
 * Consumed identically by:
 *   1. Admin Invoice Register -> View / Download PDF
 *   2. Client Portal -> Invoices & Receipts -> Download PDF
 *   3. Email Dispatch Worker -> PDF Attachment
 */

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

// Standard Vfinfit Corporate Information (Authoritative)
const COMPANY_INFO = {
  legalName: 'VFINFIT FINANCIAL SERVICES PRIVATE LIMITED',
  cin: 'U66190BR2023PTC063717',
  gstin: '10AAHCV9131L1Z9',
  regAddress: 'Ward No-23, Subhash Nagar, Saharsa, Bihar - 852201',
  corpAddress: 'Sector 73, SAS Nagar, Mohali, Punjab - 160055',
  phone: '+91 9155790632',
  email: 'support@vfinfit.com'
};

const BANK_INFO = {
  bankName: 'State Bank of India (SBI)',
  accountType: 'Current Account',
  accountNumber: '20530601838',
  ifscCode: 'SBIN0008652',
  upiId: process.env.UPI_PAYEE_VPA || '9155790632-5@ybl'
};

const TERMS_AND_CONDITIONS = [
  'Payment due upon receipt of this invoice.',
  'Fees are non-refundable once work has commenced.',
  'Government fees and third-party charges, if any, are extra unless specified.',
  'Services are limited to the scope mentioned in this invoice.',
  'Delays due to incomplete documents or government authorities are beyond our control.',
  'All disputes are subject to Patna, Bihar jurisdiction.',
  'This is a computer-generated invoice and does not require a physical signature.'
];

function numToWords(n) {
  n = Math.round(Number(n || 0) * 100) / 100;
  let whole = Math.floor(n);
  if (whole === 0) return 'INR Zero Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function two(x) {
    if (x < 20) return ones[x];
    return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
  }
  function three(x) {
    if (x > 99) return ones[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + two(x % 100) : '');
    return two(x);
  }

  let parts = [];
  const crore = Math.floor(whole / 10000000); whole %= 10000000;
  const lakh = Math.floor(whole / 100000); whole %= 100000;
  const thousand = Math.floor(whole / 1000); whole %= 1000;
  const rest = whole;

  if (crore) parts.push(three(crore) + ' Crore');
  if (lakh) parts.push(three(lakh) + ' Lakh');
  if (thousand) parts.push(three(thousand) + ' Thousand');
  if (rest) parts.push(three(rest));

  const paise = Math.round((n - Math.floor(n)) * 100);
  if (paise > 0) {
    return 'INR ' + parts.join(' ') + ' and ' + two(paise) + ' Paise Only';
  }
  return 'INR ' + parts.join(' ') + ' Only';
}

function formatDate(isoOrDate) {
  if (!isoOrDate) return '—';
  try {
    const d = new Date(isoOrDate);
    if (isNaN(d.getTime())) return String(isoOrDate);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch (_) {
    return String(isoOrDate);
  }
}

function formatCurrency(val) {
  return '₹' + Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Builds the single authoritative Canonical Invoice Data Object from database records.
 * Can be called with:
 * - (invoiceId, { store, user, role })
 * - (invoiceObject, receiptObject)
 */
async function buildCanonicalInvoiceData(invoiceIdOrObject, receiptOrOptions = {}) {
  let invoice = null;
  let receipt = null;
  let store = null;

  if (typeof invoiceIdOrObject === 'object' && invoiceIdOrObject !== null) {
    invoice = invoiceIdOrObject;
    if (receiptOrOptions && typeof receiptOrOptions === 'object' && (receiptOrOptions.number || receiptOrOptions.amount_minor != null || receiptOrOptions.method)) {
      receipt = receiptOrOptions;
    } else if (receiptOrOptions?.receipt) {
      receipt = receiptOrOptions.receipt;
    }
    if (receiptOrOptions?.store) {
      store = receiptOrOptions.store;
    }
  } else {
    const id = String(invoiceIdOrObject || '').trim();
    if (!id) throw new Error('Invoice identifier is required.');
    store = receiptOrOptions?.store || require('./store').createStore();
    let rows = await store.rows(`billing_invoices?id=eq.${encodeURIComponent(id)}&select=*`);
    if (!rows[0]) {
      rows = await store.rows(`billing_invoices?number=eq.${encodeURIComponent(id)}&select=*`);
    }
    if (!rows[0]) {
      throw new Error(`Invoice not found for identifier "${id}".`);
    }
    invoice = rows[0];
    if (receiptOrOptions?.receiptId) {
      const rcptRows = await store.rows(`billing_receipts?id=eq.${encodeURIComponent(receiptOrOptions.receiptId)}&invoice_id=eq.${invoice.id}&select=*`);
      receipt = rcptRows[0] || null;
    }
  }

  // Authoritative Customer Snapshot
  const custSnap = invoice.customer_snapshot || {};
  const customer = {
    name: custSnap.name || invoice.customerName || invoice.customer?.name || 'Valued Client',
    email: custSnap.email || invoice.customerEmail || invoice.customer?.email || '',
    phone: custSnap.phone || invoice.customerPhone || invoice.customer?.phone || '',
    address: custSnap.address || invoice.customerAddress || '',
    city: custSnap.city || invoice.customerCity || '',
    pincode: custSnap.pincode || custSnap.pin || '',
    state: custSnap.state || 'Bihar'
  };

  // Consignee defaults to customer
  const consignee = { ...customer };

  // Parse items
  const rawItems = Array.isArray(invoice.items) && invoice.items.length > 0
    ? invoice.items
    : [{ description: invoice.serviceName || invoice.service_name || 'Tax & Compliance Filing', quantity: 1, unit_minor: invoice.total_minor || 149900 }];

  const items = rawItems.map((item, idx) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = item.unit_minor != null
      ? Number(item.unit_minor) / 100
      : item.rate != null
        ? Number(item.rate)
        : Number(item.unitPrice || 0);
    const itemAmount = item.amount != null
      ? Number(item.amount)
      : Math.round(qty * unitPrice * 100) / 100;

    return {
      sNo: idx + 1,
      description: String(item.description || item.desc || 'Service / Product').trim(),
      hsnSac: String(item.hsn_sac || item.hsnSac || item.hsn || '998311').trim(),
      quantity: qty,
      unit: String(item.unit || 'NOS').trim(),
      rate: unitPrice,
      amount: itemAmount
    };
  });

  // Calculate authoritative financials
  const subtotalMinor = invoice.subtotal_minor != null
    ? Number(invoice.subtotal_minor)
    : Math.round(items.reduce((sum, it) => sum + it.amount, 0) * 100);
  const discountMinor = Number(invoice.discount_minor || 0);
  const taxMinor = Number(invoice.tax_minor || 0);
  const roundOffMinor = Number(invoice.roundoff_minor || 0);
  const totalMinor = invoice.total_minor != null
    ? Number(invoice.total_minor)
    : Math.max(0, subtotalMinor - discountMinor + taxMinor + roundOffMinor);

  const subtotal = subtotalMinor / 100;
  const discount = discountMinor / 100;
  const tax = taxMinor / 100;
  const roundOff = roundOffMinor / 100;
  const grandTotal = totalMinor / 100;

  // Hydrate receipts if store available and receipts not already provided
  let receipts = Array.isArray(invoice.receipts) ? [...invoice.receipts] : [];
  if (store && receipts.length === 0 && invoice.id) {
    try {
      receipts = await store.rows(`billing_receipts?invoice_id=eq.${encodeURIComponent(invoice.id)}&select=*&order=created_at.asc`);
    } catch (_) {
      receipts = [];
    }
  }

  const totalReceiptsPaidMinor = receipts.reduce((sum, r) => sum + Number(r.amount_minor || 0), 0);
  let paidAmount = 0;
  if (receipt) {
    paidAmount = receipt.amount_minor != null ? Number(receipt.amount_minor) / 100 : Number(receipt.amount || grandTotal);
  } else if (invoice.paid_minor != null) {
    paidAmount = Number(invoice.paid_minor) / 100;
  } else if (totalReceiptsPaidMinor > 0) {
    paidAmount = totalReceiptsPaidMinor / 100;
  } else if (invoice.status === 'PAID') {
    paidAmount = grandTotal;
  }

  const balanceDue = Math.max(0, Math.round((grandTotal - paidAmount) * 100) / 100);
  const status = balanceDue <= 0.001 ? 'PAID' : (paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

  const invNumber = String(invoice.number || invoice.invoiceNumber || invoice.id || 'INV-2026-001');
  const issueDateFormatted = formatDate(invoice.created_at || invoice.issued_date || invoice.issuedDate || new Date());

  const upiId = BANK_INFO.upiId;
  const paymentQrUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=VFINFIT%20FINANCIAL%20SERVICES%20PVT%20LTD&am=${grandTotal.toFixed(2)}&cu=INR&tn=Invoice%20${encodeURIComponent(invNumber)}`;

  return {
    invoiceId: invoice.id || invNumber,
    invoiceNumber: invNumber,
    documentTitle: receipt ? 'BILL OF SUPPLY & PAYMENT RECEIPT' : 'BILL OF SUPPLY',
    isReceipt: !!receipt,
    receipt: receipt ? {
      id: receipt.id,
      number: receipt.number,
      method: receipt.method || 'Online Payment',
      reference: receipt.reference || '—',
      amount: paidAmount,
      dateFormatted: formatDate(receipt.created_at || new Date())
    } : null,
    issueDate: issueDateFormatted,
    issueDateIso: invoice.created_at || new Date().toISOString(),
    dueDate: formatDate(invoice.due_at || invoice.created_at || new Date()),
    deliveryNote: '—',
    termsOfPayment: 'Immediate / Online',
    referenceNo: '—',
    otherReferences: 'Vfinfit Online Portal',
    buyersOrderNo: '—',
    buyersOrderDate: '—',
    dispatchDocNo: '—',
    deliveryNoteDate: '—',
    dispatchedThrough: 'Online / Digital',
    destination: 'India',
    termsOfDelivery: 'Digital Delivery',
    company: COMPANY_INFO,
    customer,
    consignee,
    items,
    subtotal,
    discount,
    tax,
    roundOff,
    grandTotal,
    paidAmount,
    balanceDue,
    status,
    amountInWords: numToWords(grandTotal),
    termsAndConditions: TERMS_AND_CONDITIONS,
    bankDetails: BANK_INFO,
    paymentQrUri
  };
}

/**
 * Resolves the company logo image path safely across environments.
 */
function resolveLogoPath() {
  const candidates = [
    path.join(__dirname, '..', '..', '..', 'logo.jpg'),
    path.join(__dirname, '..', '..', '..', 'logo.png'),
    path.join(process.cwd(), 'logo.jpg'),
    path.join(process.cwd(), 'logo.png'),
    path.join(__dirname, '..', '..', '..', 'website', 'public', 'logo.png')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

/**
 * Generates the Canonical Invoice PDF buffer using vector PDFKit.
 * Matches pixel-perfect layout of Admin Bill of Supply.
 */
async function generateCanonicalInvoicePdf(canonicalData) {
  const startTime = Date.now();
  if (!canonicalData || !canonicalData.invoiceNumber) {
    throw new Error('Invalid canonical invoice data provided to PDF generator.');
  }

  // Pre-generate QR code buffer
  let qrBuffer = null;
  try {
    qrBuffer = await QRCode.toBuffer(canonicalData.paymentQrUri, {
      type: 'png',
      width: 140,
      margin: 1,
      color: { dark: '#0a4a3f', light: '#ffffff' }
    });
  } catch (err) {
    console.warn('QR code generation notice:', err.message);
  }

  const logoPath = resolveLogoPath();

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 24,
        info: {
          Title: `${canonicalData.documentTitle} - ${canonicalData.invoiceNumber}`,
          Author: 'Vfinfit Financial Services Private Limited',
          Subject: `Bill of Supply / Invoice ${canonicalData.invoiceNumber} for ${canonicalData.customer.name}`,
          Creator: 'Vfinfit Canonical Invoice Engine v2.0'
        }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('error', reject);
      doc.on('end', () => {
        const duration = Date.now() - startTime;
        console.log(`[CanonicalInvoice] Generated PDF for ${canonicalData.invoiceNumber} in ${duration}ms (${Buffer.concat(chunks).length} bytes)`);
        resolve(Buffer.concat(chunks));
      });

      // Palette
      const brand = '#0f6b5c';
      const brandInk = '#0a4a3f';
      const ink = '#1a1f1e';
      const muted = '#5b6664';
      const line = '#c9d0ce';
      const tableHeaderBg = '#eef3f1';
      const danger = '#b3261e';

      const pageLeft = 24;
      const pageTop = 24;
      const pageWidth = 547.28;
      const pageBottom = 817.89;
      const contentHeight = pageBottom - pageTop;

      // 1. Outer Frame Border
      doc.rect(pageLeft, pageTop, pageWidth, contentHeight)
        .lineWidth(1.5)
        .strokeColor(brand)
        .stroke();

      let y = pageTop + 10;

      // 2. Document Title
      doc.fontSize(16)
        .font('Helvetica-Bold')
        .fillColor(brandInk)
        .text(canonicalData.documentTitle, pageLeft, y, { width: pageWidth, align: 'center' });

      y += 24;

      // 3. Header Frame Table (Company Identity + Invoice Metadata)
      const frameY = y;
      const frameHeight = 94;
      const col1Width = 260;
      const col2Width = pageWidth - col1Width; // 287.28
      const col2SubWidth = col2Width / 2; // 143.64

      // Outer box for header grid
      doc.rect(pageLeft, frameY, pageWidth, frameHeight)
        .lineWidth(0.8)
        .strokeColor(line)
        .stroke();

      // Divider between Company and Metadata
      doc.moveTo(pageLeft + col1Width, frameY)
        .lineTo(pageLeft + col1Width, frameY + frameHeight)
        .strokeColor(line)
        .stroke();

      // Company Left Box
      let compX = pageLeft + 6;
      let compY = frameY + 6;

      if (logoPath) {
        try {
          doc.image(logoPath, compX, compY, { width: 44, height: 44 });
          compX += 50;
        } catch (_) {}
      }

      const compTextWidth = (pageLeft + col1Width) - compX - 6;
      doc.fontSize(8.5)
        .font('Helvetica-Bold')
        .fillColor(brandInk)
        .text(COMPANY_INFO.legalName, compX, compY, { width: compTextWidth, lineGap: 1 });

      compY = doc.y + 2;
      doc.fontSize(6.8)
        .font('Helvetica')
        .fillColor(muted)
        .text(`CIN: ${COMPANY_INFO.cin} | GSTIN: ${COMPANY_INFO.gstin}`, compX, compY, { width: compTextWidth })
        .text(`Reg. Add: ${COMPANY_INFO.regAddress}`, { width: compTextWidth })
        .text(`Corp. Add: ${COMPANY_INFO.corpAddress}`, { width: compTextWidth })
        .text(`Mobile: ${COMPANY_INFO.phone} | E-Mail: ${COMPANY_INFO.email}`, { width: compTextWidth });

      // Metadata Right Grid (4 rows x 2 cols)
      const metaRowH = frameHeight / 4; // 23.5
      const metaRows = [
        [
          { label: 'Invoice No.', val: canonicalData.invoiceNumber, bold: true },
          { label: 'Invoice Date', val: canonicalData.issueDate }
        ],
        [
          { label: 'Delivery Note', val: canonicalData.deliveryNote },
          { label: 'Terms of Payment', val: canonicalData.termsOfPayment }
        ],
        [
          { label: 'Reference No. & Date', val: canonicalData.referenceNo },
          { label: 'Other References', val: canonicalData.otherReferences }
        ],
        [
          { label: "Buyer's Order No.", val: canonicalData.buyersOrderNo },
          { label: "Buyer's Order Date", val: canonicalData.buyersOrderDate }
        ]
      ];

      for (let r = 0; r < 4; r++) {
        const rowY = frameY + r * metaRowH;
        if (r > 0) {
          doc.moveTo(pageLeft + col1Width, rowY)
            .lineTo(pageLeft + pageWidth, rowY)
            .strokeColor(line)
            .stroke();
        }

        // Mid-column divider
        doc.moveTo(pageLeft + col1Width + col2SubWidth, rowY)
          .lineTo(pageLeft + col1Width + col2SubWidth, rowY + metaRowH)
          .strokeColor(line)
          .stroke();

        for (let c = 0; c < 2; c++) {
          const cellX = pageLeft + col1Width + c * col2SubWidth + 4;
          const cellY = rowY + 3;
          const item = metaRows[r][c];

          doc.fontSize(7)
            .font('Helvetica')
            .fillColor(muted)
            .text(item.label, cellX, cellY);

          doc.fontSize(7.5)
            .font(item.bold ? 'Helvetica-Bold' : 'Helvetica')
            .fillColor(ink)
            .text(item.val || '—', cellX, cellY + 9, { width: col2SubWidth - 8 });
        }
      }

      y = frameY + frameHeight;

      // 4. Consignee / Buyer & Dispatch Info Grid
      const partyGridH = 76;
      doc.rect(pageLeft, y, pageWidth, partyGridH)
        .lineWidth(0.8)
        .strokeColor(line)
        .stroke();

      // Vertical divider between Buyer and Dispatch info
      doc.moveTo(pageLeft + col1Width, y)
        .lineTo(pageLeft + col1Width, y + partyGridH)
        .strokeColor(line)
        .stroke();

      // Buyer (Bill to) / Consignee Details on Left
      const custBoxX = pageLeft + 6;
      const custBoxY = y + 5;
      const custBoxW = col1Width - 12;

      doc.fontSize(7.5)
        .font('Helvetica')
        .fillColor(muted)
        .text('Buyer (Bill to) & Consignee (Ship to)', custBoxX, custBoxY);

      doc.fontSize(8.5)
        .font('Helvetica-Bold')
        .fillColor(ink)
        .text(canonicalData.customer.name, custBoxX, custBoxY + 10, { width: custBoxW });

      let custAddr = [
        canonicalData.customer.address,
        [canonicalData.customer.city, canonicalData.customer.pincode].filter(Boolean).join(' - ')
      ].filter(Boolean).join(', ');
      if (!custAddr) custAddr = 'Patna, Bihar';

      doc.fontSize(7)
        .font('Helvetica')
        .fillColor(muted)
        .text(custAddr, custBoxX, doc.y + 1, { width: custBoxW })
        .text(`State: ${canonicalData.customer.state || '10/Bihar'} | Mobile: ${canonicalData.customer.phone || '—'}`, custBoxX, doc.y + 1, { width: custBoxW });

      // Dispatch Metadata on Right (3 rows)
      const dispatchRowH = partyGridH / 3;
      const dispatchRows = [
        [
          { label: 'Dispatch Doc No.', val: canonicalData.dispatchDocNo },
          { label: 'Delivery Note Date', val: canonicalData.deliveryNoteDate }
        ],
        [
          { label: 'Dispatched through', val: canonicalData.dispatchedThrough },
          { label: 'Destination', val: canonicalData.destination }
        ],
        [
          { label: 'Terms of Delivery', val: canonicalData.termsOfDelivery, span: 2 }
        ]
      ];

      for (let r = 0; r < 3; r++) {
        const drY = y + r * dispatchRowH;
        if (r > 0) {
          doc.moveTo(pageLeft + col1Width, drY)
            .lineTo(pageLeft + pageWidth, drY)
            .strokeColor(line)
            .stroke();
        }

        const cols = dispatchRows[r];
        if (cols[0].span === 2) {
          const cX = pageLeft + col1Width + 4;
          doc.fontSize(7).font('Helvetica').fillColor(muted).text(cols[0].label, cX, drY + 3);
          doc.fontSize(7.5).font('Helvetica').fillColor(ink).text(cols[0].val, cX, drY + 12);
        } else {
          doc.moveTo(pageLeft + col1Width + col2SubWidth, drY)
            .lineTo(pageLeft + col1Width + col2SubWidth, drY + dispatchRowH)
            .strokeColor(line)
            .stroke();

          for (let c = 0; c < 2; c++) {
            const cX = pageLeft + col1Width + c * col2SubWidth + 4;
            doc.fontSize(7).font('Helvetica').fillColor(muted).text(cols[c].label, cX, drY + 3);
            doc.fontSize(7.5).font('Helvetica').fillColor(ink).text(cols[c].val || '—', cX, drY + 12);
          }
        }
      }

      y += partyGridH;

      // 5. Line Items Table
      const colWidths = {
        sNo: 26,
        desc: 236.28,
        hsn: 55,
        qty: 35,
        unit: 35,
        rate: 75,
        amount: 85
      };

      const tableHeaderH = 18;
      doc.rect(pageLeft, y, pageWidth, tableHeaderH)
        .fillAndStroke(tableHeaderBg, line);

      // Table Header Text
      let curX = pageLeft;
      const headers = [
        { label: 'S no.', w: colWidths.sNo, align: 'center' },
        { label: 'Description of Goods / Services', w: colWidths.desc, align: 'left' },
        { label: 'HSN/SAC', w: colWidths.hsn, align: 'left' },
        { label: 'Qty', w: colWidths.qty, align: 'right' },
        { label: 'Unit', w: colWidths.unit, align: 'center' },
        { label: 'Rate (₹)', w: colWidths.rate, align: 'right' },
        { label: 'Amount (₹)', w: colWidths.amount, align: 'right' }
      ];

      for (const h of headers) {
        doc.fontSize(7.5)
          .font('Helvetica-Bold')
          .fillColor(brandInk)
          .text(h.label, curX + 3, y + 5, { width: h.w - 6, align: h.align });

        curX += h.w;
        if (curX < pageLeft + pageWidth) {
          doc.moveTo(curX, y)
            .lineTo(curX, y + tableHeaderH)
            .strokeColor(line)
            .stroke();
        }
      }

      y += tableHeaderH;

      // Items Data Rows
      const minTableHeight = 130;
      let itemsTableStartY = y;

      for (const it of canonicalData.items) {
        const descHeight = Math.max(18, doc.heightOfString(it.description, { width: colWidths.desc - 8, fontSize: 8 }) + 6);
        const rowH = descHeight;

        curX = pageLeft;

        // Draw cells
        doc.fontSize(7.5).font('Helvetica').fillColor(ink)
          .text(String(it.sNo), curX + 2, y + 4, { width: colWidths.sNo - 4, align: 'center' });
        curX += colWidths.sNo;

        doc.fontSize(8).font('Helvetica-Bold').fillColor(ink)
          .text(it.description, curX + 4, y + 4, { width: colWidths.desc - 8, align: 'left' });
        curX += colWidths.desc;

        doc.fontSize(7.5).font('Helvetica').fillColor(ink)
          .text(it.hsnSac, curX + 4, y + 4, { width: colWidths.hsn - 8, align: 'left' });
        curX += colWidths.hsn;

        doc.fontSize(7.5).font('Helvetica').fillColor(ink)
          .text(String(it.quantity), curX + 2, y + 4, { width: colWidths.qty - 6, align: 'right' });
        curX += colWidths.qty;

        doc.fontSize(7.5).font('Helvetica').fillColor(ink)
          .text(it.unit, curX + 2, y + 4, { width: colWidths.unit - 4, align: 'center' });
        curX += colWidths.unit;

        doc.fontSize(7.5).font('Helvetica').fillColor(ink)
          .text(it.rate.toFixed(2), curX + 2, y + 4, { width: colWidths.rate - 6, align: 'right' });
        curX += colWidths.rate;

        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(ink)
          .text(it.amount.toFixed(2), curX + 2, y + 4, { width: colWidths.amount - 6, align: 'right' });

        y += rowH;

        // Row bottom line
        doc.moveTo(pageLeft, y)
          .lineTo(pageLeft + pageWidth, y)
          .strokeColor(line)
          .stroke();
      }

      // Ensure minimum items table box height for visual elegance
      const currentItemsH = y - itemsTableStartY;
      if (currentItemsH < minTableHeight) {
        y = itemsTableStartY + minTableHeight;
        doc.moveTo(pageLeft, y)
          .lineTo(pageLeft + pageWidth, y)
          .strokeColor(line)
          .stroke();
      }

      // Draw all vertical column lines down to y
      let vX = pageLeft;
      for (const h of headers) {
        vX += h.w;
        if (vX < pageLeft + pageWidth) {
          doc.moveTo(vX, itemsTableStartY - tableHeaderH)
            .lineTo(vX, y)
            .strokeColor(line)
            .stroke();
        }
      }

      // 6. Totals & Chargeable Amount
      const totalsBoxY = y;
      const totalsW = 200;
      const totalsX = pageLeft + pageWidth - totalsW;

      const totalsRows = [
        { label: 'Subtotal', val: formatCurrency(canonicalData.subtotal) },
        ...(canonicalData.discount > 0 ? [{ label: 'Discount', val: '-' + formatCurrency(canonicalData.discount), color: brand }] : []),
        ...(canonicalData.tax > 0 ? [{ label: 'Tax', val: formatCurrency(canonicalData.tax) }] : []),
        { label: 'Round Off', val: formatCurrency(canonicalData.roundOff) },
        { label: 'Grand Total', val: formatCurrency(canonicalData.grandTotal), bold: true, borderTop: true },
        { label: 'Paid', val: formatCurrency(canonicalData.paidAmount) },
        { label: 'Balance Due', val: formatCurrency(canonicalData.balanceDue), bold: true, color: danger, borderTop: true }
      ];

      let tY = totalsBoxY + 4;
      for (const t of totalsRows) {
        if (t.borderTop) {
          doc.moveTo(totalsX, tY)
            .lineTo(pageLeft + pageWidth, tY)
            .strokeColor(line)
            .stroke();
          tY += 2;
        }

        doc.fontSize(7.5)
          .font(t.bold ? 'Helvetica-Bold' : 'Helvetica')
          .fillColor(muted)
          .text(t.label, totalsX + 4, tY, { width: 90, align: 'left' });

        doc.fontSize(7.5)
          .font(t.bold ? 'Helvetica-Bold' : 'Helvetica')
          .fillColor(t.color || (t.bold ? brandInk : ink))
          .text(t.val, totalsX + 90, tY, { width: totalsW - 96, align: 'right' });

        tY += 12;
      }

      // Left of totals: Chargeable Amount in Words
      const wordsBoxW = totalsX - pageLeft - 10;
      doc.fontSize(7.5)
        .font('Helvetica-Bold')
        .fillColor(brandInk)
        .text('Chargeable Amount (in words):', pageLeft + 6, totalsBoxY + 6);

      doc.fontSize(8)
        .font('Helvetica-Bold')
        .fillColor(ink)
        .text(canonicalData.amountInWords, pageLeft + 6, totalsBoxY + 18, { width: wordsBoxW, lineGap: 2 });

      if (canonicalData.receipt) {
        doc.fontSize(7.5)
          .font('Helvetica-Bold')
          .fillColor(brandInk)
          .text(`Confirmed Payment: Receipt ${canonicalData.receipt.number} (${canonicalData.receipt.method} · Ref ${canonicalData.receipt.reference})`, pageLeft + 6, totalsBoxY + 36, { width: wordsBoxW });
      }

      y = Math.max(tY + 4, totalsBoxY + 84);

      // 7. Footer Grid (Terms on left, Bank Details & QR on right)
      const footGridH = 88;
      const footGridY = y;
      const footLeftW = 285;
      const footRightW = pageWidth - footLeftW;

      doc.rect(pageLeft, footGridY, pageWidth, footGridH)
        .lineWidth(0.8)
        .strokeColor(line)
        .stroke();

      // Divider between Terms and Bank
      doc.moveTo(pageLeft + footLeftW, footGridY)
        .lineTo(pageLeft + footLeftW, footGridY + footGridH)
        .strokeColor(line)
        .stroke();

      // Left: Terms & Conditions
      doc.fontSize(7.5)
        .font('Helvetica-Bold')
        .fillColor(brandInk)
        .text('*Terms & Conditions', pageLeft + 6, footGridY + 5);

      let termY = footGridY + 16;
      for (let i = 0; i < canonicalData.termsAndConditions.length; i++) {
        doc.fontSize(6)
          .font('Helvetica')
          .fillColor(muted)
          .text(`${i + 1}. ${canonicalData.termsAndConditions[i]}`, pageLeft + 6, termY, { width: footLeftW - 12 });
        termY += 9;
      }

      // Right: Bank Details & QR
      const bankX = pageLeft + footLeftW + 8;
      doc.fontSize(7.5)
        .font('Helvetica-Bold')
        .fillColor(brandInk)
        .text("Company's Bank Details", bankX, footGridY + 5);

      let bY = footGridY + 16;
      const bItems = [
        ['Bank', canonicalData.bankDetails.bankName],
        ['Account No.', canonicalData.bankDetails.accountNumber],
        ['Account Type', canonicalData.bankDetails.accountType],
        ['IFSC Code', canonicalData.bankDetails.ifscCode],
        ['UPI ID', canonicalData.bankDetails.upiId]
      ];

      for (const [lbl, val] of bItems) {
        doc.fontSize(6.8).font('Helvetica').fillColor(muted).text(`${lbl}: `, bankX, bY, { continued: true });
        doc.font('Helvetica-Bold').fillColor(ink).text(val);
        bY += 9.5;
      }

      // QR Code Box on far right
      if (qrBuffer) {
        const qrSize = 54;
        const qrX = pageLeft + pageWidth - qrSize - 10;
        const qrY = footGridY + 10;
        try {
          doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });
          doc.fontSize(6)
            .font('Helvetica-Bold')
            .fillColor(brandInk)
            .text('SCAN TO PAY', qrX - 5, qrY + qrSize + 2, { width: qrSize + 10, align: 'center' });
        } catch (_) {}
      }

      y = footGridY + footGridH + 8;

      // 8. Signatory & Bottom Computer-Generated Note
      const signX = pageLeft + pageWidth - 180;
      doc.fontSize(7.5)
        .font('Helvetica-Bold')
        .fillColor(ink)
        .text('For VFINFIT FINANCIAL SERVICES PVT LTD', signX, y, { width: 175, align: 'right' });

      doc.fontSize(7)
        .font('Helvetica')
        .fillColor(muted)
        .text('Authorised Signatory', signX, y + 26, { width: 175, align: 'right' });

      // Note at bottom
      const noteY = pageBottom - 14;
      doc.moveTo(pageLeft + 10, noteY - 3)
        .lineTo(pageLeft + pageWidth - 10, noteY - 3)
        .dash(3, { space: 3 })
        .strokeColor(line)
        .stroke();
      doc.undash();

      doc.fontSize(6.5)
        .font('Helvetica')
        .fillColor(muted)
        .text('This is a Computer Generated Tax Bill of Supply & Invoice — Vfinfit Financial Services Private Limited', pageLeft, noteY, { width: pageWidth, align: 'center' });

      doc.end();
    } catch (err) {
      console.error('[CanonicalInvoice] Generation error:', err);
      reject(new Error(`Canonical invoice PDF generation failed: ${err.message}`));
    }
  });
}

/**
 * Renders the Canonical Invoice HTML markup matching invoice-generator.html.
 */
function renderCanonicalInvoiceHtml(canonicalData) {
  const itemsHtml = canonicalData.items.map(it => `
    <tr>
      <td>${it.sNo}</td>
      <td><b>${escapeHtml(it.description)}</b></td>
      <td>${escapeHtml(it.hsnSac)}</td>
      <td class="num">${it.quantity}</td>
      <td>${escapeHtml(it.unit)}</td>
      <td class="num">${it.rate.toFixed(2)}</td>
      <td class="num">${it.amount.toFixed(2)}</td>
    </tr>
  `).join('');

  const custAddr = [
    canonicalData.customer.address,
    [canonicalData.customer.city, canonicalData.customer.pincode].filter(Boolean).join(' - ')
  ].filter(Boolean).join(', ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(canonicalData.documentTitle)} - ${escapeHtml(canonicalData.invoiceNumber)}</title>
<style>
  :root { --ink:#1a1f1e; --muted:#5b6664; --line:#c9d0ce; --bg:#f4f6f5; --brand:#0f6b5c; --brand-ink:#0a4a3f; --paper:#ffffff; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px; font-family: Arial, Helvetica, sans-serif; background: var(--bg); color: var(--ink); }
  .sheet { max-width: 900px; margin: 0 auto; background: var(--paper); border: 2px solid var(--brand); border-radius: 8px; padding: 20px 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
  .inv-title { text-align: center; font-size: 20px; font-weight: 800; margin: 0 0 12px; color: var(--brand-ink); }
  table.frame { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; }
  table.frame td { border: 1px solid var(--line); padding: 4px 6px; vertical-align: top; }
  .co-header { display: flex; gap: 10px; align-items: flex-start; }
  .co-name { font-weight: 700; font-size: 10.5px; color: var(--brand-ink); }
  .co-block { font-size: 8px; color: var(--muted); line-height: 1.4; margin-top: 3px; }
  .label { font-size: 8.5px; color: var(--muted); }
  .val { font-size: 9px; margin-top: 1px; font-weight: 500; }
  .party-name { font-weight: 700; font-size: 9.5px; color: var(--ink); margin-top: 2px; }
  table.items { width: 100%; border-collapse: collapse; margin-top: -1px; font-size: 9.5px; }
  table.items th { background: #eef3f1; border: 1px solid var(--line); padding: 5px 6px; font-size: 9px; color: var(--brand-ink); text-align: left; }
  table.items td { border: 1px solid var(--line); padding: 5px 6px; }
  table.items td.num, table.items th.num { text-align: right; }
  .totals-row td { border: none; padding: 1px 6px; font-size: 10px; }
  .totals-row td:first-child { text-align: right; color: var(--muted); }
  .totals-row td:last-child { text-align: right; font-weight: 600; }
  .grand td { font-weight: 800; border-top: 1px solid var(--line); }
  .words { margin-top: 7px; font-size: 10px; }
  .words b { font-weight: 700; color: var(--brand-ink); }
  .foot-grid { display: grid; grid-template-columns: 1.4fr 1fr; margin-top: 12px; border: 1px solid var(--line); }
  .foot-grid > div { padding: 6px 8px; font-size: 8.5px; color: var(--muted); line-height: 1.45; }
  .foot-grid > div:first-child { border-right: 1px solid var(--line); }
  .foot-grid ol { margin: 3px 0 0; padding-left: 14px; font-size: 7.5px; }
  .sign { margin-top: 12px; text-align: right; font-size: 9px; color: var(--muted); }
  .sign-label { margin-top: 24px; font-weight: 600; }
  .gen-note { text-align: center; font-size: 8px; color: var(--muted); margin-top: 8px; border-top: 1px dashed var(--line); padding-top: 4px; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: 1.5px solid var(--brand); box-shadow: none; padding: 8mm 9mm; } }
</style>
</head>
<body>
<div class="sheet">
  <p class="inv-title">${escapeHtml(canonicalData.documentTitle)}</p>
  <table class="frame">
    <tr>
      <td rowspan="4" style="width:48%">
        <div class="co-header">
          <div class="co-text">
            <div class="co-name">${escapeHtml(COMPANY_INFO.legalName)}</div>
            <div class="co-block">
              CIN: ${escapeHtml(COMPANY_INFO.cin)} | GSTIN: ${escapeHtml(COMPANY_INFO.gstin)}<br>
              Reg. Add: ${escapeHtml(COMPANY_INFO.regAddress)}<br>
              Corp. Add: ${escapeHtml(COMPANY_INFO.corpAddress)}<br>
              Mobile: ${escapeHtml(COMPANY_INFO.phone)} | E-Mail: ${escapeHtml(COMPANY_INFO.email)}
            </div>
          </div>
        </div>
      </td>
      <td style="width:26%"><span class="label">Invoice No.</span><div class="val" style="font-weight:700">${escapeHtml(canonicalData.invoiceNumber)}</div></td>
      <td style="width:26%"><span class="label">Invoice Date</span><div class="val">${escapeHtml(canonicalData.issueDate)}</div></td>
    </tr>
    <tr><td><span class="label">Delivery Note</span><div class="val">${escapeHtml(canonicalData.deliveryNote)}</div></td><td><span class="label">Terms of Payment</span><div class="val">${escapeHtml(canonicalData.termsOfPayment)}</div></td></tr>
    <tr><td><span class="label">Reference No. &amp; Date.</span><div class="val">${escapeHtml(canonicalData.referenceNo)}</div></td><td><span class="label">Other References</span><div class="val">${escapeHtml(canonicalData.otherReferences)}</div></td></tr>
    <tr><td><span class="label">Buyer's Order No.</span><div class="val">${escapeHtml(canonicalData.buyersOrderNo)}</div></td><td><span class="label">Buyer's Order Date</span><div class="val">${escapeHtml(canonicalData.buyersOrderDate)}</div></td></tr>
    <tr>
      <td>
        <div class="label">Consignee (Ship to)</div>
        <div class="party-name">${escapeHtml(canonicalData.consignee.name)}</div>
        <div class="val">${escapeHtml(custAddr)}<br>State: ${escapeHtml(canonicalData.consignee.state)} | Mobile: ${escapeHtml(canonicalData.consignee.phone || '—')}</div>
      </td>
      <td><span class="label">Dispatch Doc No.</span><div class="val">${escapeHtml(canonicalData.dispatchDocNo)}</div></td>
      <td><span class="label">Delivery Note Date</span><div class="val">${escapeHtml(canonicalData.deliveryNoteDate)}</div></td>
    </tr>
    <tr>
      <td rowspan="2">
        <div class="label">Buyer (Bill to)</div>
        <div class="party-name">${escapeHtml(canonicalData.customer.name)}</div>
        <div class="val">${escapeHtml(custAddr)}<br>State: ${escapeHtml(canonicalData.customer.state)} | Mobile: ${escapeHtml(canonicalData.customer.phone || '—')}</div>
      </td>
      <td><span class="label">Dispatched through</span><div class="val">${escapeHtml(canonicalData.dispatchedThrough)}</div></td>
      <td><span class="label">Destination</span><div class="val">${escapeHtml(canonicalData.destination)}</div></td>
    </tr>
    <tr><td colspan="2"><span class="label">Terms of Delivery</span><div class="val">${escapeHtml(canonicalData.termsOfDelivery)}</div></td></tr>
  </table>

  <table class="items">
    <thead>
      <tr>
        <th style="width:5%">S no.</th>
        <th>Description of Goods / Services</th>
        <th style="width:12%">HSN/SAC</th>
        <th class="num" style="width:9%">Qty</th>
        <th style="width:7%">Unit</th>
        <th class="num" style="width:14%">Rate (₹)</th>
        <th class="num" style="width:16%">Amount (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml}
    </tbody>
  </table>

  <table style="width:100%;border-collapse:collapse;margin-top:6px;">
    <tr>
      <td style="width:50%;vertical-align:top;">
        <div class="words">Chargeable Amount (in words):<br><b>${escapeHtml(canonicalData.amountInWords)}</b></div>
      </td>
      <td style="width:50%">
        <table style="width:100%;">
          <tr class="totals-row"><td>Subtotal</td><td>${formatCurrency(canonicalData.subtotal)}</td></tr>
          ${canonicalData.discount > 0 ? `<tr class="totals-row"><td>Discount</td><td style="color:var(--brand)">-${formatCurrency(canonicalData.discount)}</td></tr>` : ''}
          ${canonicalData.tax > 0 ? `<tr class="totals-row"><td>Tax</td><td>${formatCurrency(canonicalData.tax)}</td></tr>` : ''}
          <tr class="totals-row"><td>Round Off</td><td>${formatCurrency(canonicalData.roundOff)}</td></tr>
          <tr class="totals-row grand"><td>Grand Total</td><td>${formatCurrency(canonicalData.grandTotal)}</td></tr>
          <tr class="totals-row"><td>Paid</td><td>${formatCurrency(canonicalData.paidAmount)}</td></tr>
          <tr class="totals-row grand" style="color:#b3261e;"><td>Balance Due</td><td>${formatCurrency(canonicalData.balanceDue)}</td></tr>
        </table>
      </td>
    </tr>
  </table>

  <div class="foot-grid">
    <div>
      <b>*Terms &amp; Conditions</b>
      <ol>
        ${canonicalData.termsAndConditions.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
      </ol>
    </div>
    <div>
      <b>Company's Bank Details</b><br>
      Bank: <b>${escapeHtml(canonicalData.bankDetails.bankName)}</b><br>
      Account No: <b>${escapeHtml(canonicalData.bankDetails.accountNumber)}</b><br>
      Account Type: <b>${escapeHtml(canonicalData.bankDetails.accountType)}</b><br>
      IFSC Code: <b>${escapeHtml(canonicalData.bankDetails.ifscCode)}</b><br>
      UPI ID: <b>${escapeHtml(canonicalData.bankDetails.upiId)}</b>
    </div>
  </div>

  <div class="sign">
    For VFINFIT FINANCIAL SERVICES PVT LTD
    <div class="sign-label">Authorised Signatory</div>
  </div>
  <div class="gen-note">This is a Computer Generated Tax Bill of Supply &amp; Invoice — Vfinfit Financial Services Private Limited</div>
</div>
</body>
</html>`;
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = {
  COMPANY_INFO,
  BANK_INFO,
  TERMS_AND_CONDITIONS,
  numToWords,
  formatDate,
  formatCurrency,
  buildCanonicalInvoiceData,
  generateCanonicalInvoicePdf,
  renderCanonicalInvoiceHtml
};
