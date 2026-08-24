// ============================================================
// FinFit AI — Universal Document Intelligence Schemas
//
// Configurable field rules, label aliases, validation regexes,
// and sensitive data masking logic for supported identity and
// business documents.
// ============================================================

const DOCUMENT_SCHEMAS = {
  PAN_CARD: {
    documentType: "PAN_CARD",
    displayName: "Permanent Account Number (PAN Card)",
    primaryFields: ["pan_number", "full_name", "father_name", "date_of_birth"],
    aliases: ["pan", "pan card", "permanent account number", "income tax department"],
    fieldLabels: {
      pan_number: ["Permanent Account Number", "PAN", "PAN Card", "Account Number", "Govt of India"],
      full_name: ["Name", "Full Name", "Holder Name"],
      father_name: ["Father's Name", "Father Name"],
      date_of_birth: ["Date of Birth", "DOB", "Date"]
    },
    validation: {
      pan_number: /^[A-Z]{5}[0-9]{4}[A-Z]$/
    },
    masking: {
      pan_number: (val) => val && typeof val === "string" && val.length === 10
        ? val.slice(0, 2) + "XXXXXX" + val.slice(-1)
        : val
    }
  },

  AADHAAR_CARD: {
    documentType: "AADHAAR_CARD",
    displayName: "Aadhaar Card (UIDAI)",
    primaryFields: ["aadhaar_number", "full_name", "date_of_birth", "gender", "address"],
    aliases: ["aadhaar", "aadhar", "uidai", "aadhar card", "unique identification authority of india"],
    fieldLabels: {
      aadhaar_number: ["Aadhaar", "Aadhar", "UID", "Aadhaar No", "Aadhar No", "Enrolment No"],
      full_name: ["Name", "Full Name"],
      date_of_birth: ["DOB", "Date of Birth", "Year of Birth", "YOB"],
      gender: ["Male", "Female", "Transgender", "Gender"],
      address: ["Address", "S/O", "D/O", "W/O", "C/O"]
    },
    validation: {
      aadhaar_number: /^\d{4}\s?\d{4}\s?\d{4}$/
    },
    masking: {
      aadhaar_number: (val) => {
        if (!val) return null;
        const digits = String(val).replace(/\D/g, "");
        return digits.length >= 8 ? "XXXX XXXX " + digits.slice(-4) : val;
      }
    }
  },

  PASSPORT: {
    documentType: "PASSPORT",
    displayName: "Republic of India Passport",
    primaryFields: ["passport_number", "full_name", "date_of_birth", "nationality", "gender", "expiry_date"],
    aliases: ["passport", "republic of india passport", "indian passport"],
    fieldLabels: {
      passport_number: ["Passport No", "Passport Number", "Document No"],
      full_name: ["Given Name", "Surname", "Full Name"],
      date_of_birth: ["Date of Birth", "DOB"],
      nationality: ["Nationality"],
      expiry_date: ["Date of Expiry", "Expiry Date"]
    },
    validation: {
      passport_number: /^[A-Z][0-9]{7}$/
    },
    masking: {
      passport_number: (val) => val && typeof val === "string" && val.length === 8
        ? val.slice(0, 1) + "XXXXXX" + val.slice(-1)
        : val
    }
  },

  DRIVING_LICENSE: {
    documentType: "DRIVING_LICENSE",
    displayName: "Driving Licence",
    primaryFields: ["license_number", "full_name", "date_of_birth", "valid_till", "address"],
    aliases: ["dl", "driving license", "driving licence", "driver licence", "transport department"],
    fieldLabels: {
      license_number: ["DL No", "Licence No", "License No", "DL Number"],
      full_name: ["Name", "Holder Name"],
      date_of_birth: ["DOB", "Date of Birth"],
      valid_till: ["Valid Till", "Expiry", "Validity"]
    },
    validation: {
      license_number: /^[A-Z]{2}[0-9]{2,13}$/i
    },
    masking: {
      license_number: (val) => val && typeof val === "string" && val.length > 5
        ? val.slice(0, 4) + "XXXXXX" + val.slice(-2)
        : val
    }
  },

  VOTER_ID: {
    documentType: "VOTER_ID",
    displayName: "Elector's Photo Identity Card (Voter ID)",
    primaryFields: ["voter_id_number", "full_name", "relative_name", "gender", "date_of_birth"],
    aliases: ["voter id", "epic", "election card", "elector photo identity card"],
    fieldLabels: {
      voter_id_number: ["EPIC No", "Voter ID", "Card No", "Identity Card No"],
      full_name: ["Name", "Elector Name"],
      relative_name: ["Father's Name", "Husband's Name"]
    },
    validation: {
      voter_id_number: /^[A-Z]{3}[0-9]{7}$/
    },
    masking: {
      voter_id_number: (val) => val && typeof val === "string" && val.length === 10
        ? val.slice(0, 3) + "XXXXXX" + val.slice(-1)
        : val
    }
  },

  GSTIN: {
    documentType: "GSTIN",
    displayName: "GST Registration Certificate",
    primaryFields: ["gstin", "legal_name", "trade_name", "registration_date"],
    aliases: ["gst", "gstin", "gst certificate", "goods and services tax"],
    fieldLabels: {
      gstin: ["GSTIN", "Registration Number", "GST Identification Number"],
      legal_name: ["Legal Name", "Name of Business"],
      trade_name: ["Trade Name"]
    },
    validation: {
      gstin: /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}$/
    },
    masking: {
      gstin: (val) => val
    }
  },

  INVOICE: {
    documentType: "INVOICE",
    displayName: "Tax Invoice / Bill",
    primaryFields: ["invoice_number", "invoice_date", "total_amount", "vendor_name", "gstin"],
    aliases: ["bill", "invoice", "tax invoice", "commercial invoice"],
    fieldLabels: {
      invoice_number: ["Invoice No", "Bill No", "Invoice #", "Invoice Number"],
      invoice_date: ["Invoice Date", "Date"],
      total_amount: ["Total", "Total Amount", "Grand Total", "Amount Payable"]
    },
    validation: {},
    masking: {}
  },

  RECEIPT: {
    documentType: "RECEIPT",
    displayName: "Payment Receipt / Voucher",
    primaryFields: ["receipt_number", "payment_date", "amount_paid", "payment_method"],
    aliases: ["receipt", "payment receipt", "payment voucher", "ack receipt"],
    fieldLabels: {
      receipt_number: ["Receipt No", "Voucher No", "Receipt #"],
      payment_date: ["Date", "Paid On"],
      amount_paid: ["Amount Paid", "Amount"]
    },
    validation: {},
    masking: {}
  },

  CERTIFICATE: {
    documentType: "CERTIFICATE",
    displayName: "Compliance / Registration Certificate",
    primaryFields: ["certificate_number", "issue_date", "organization", "holder_name"],
    aliases: ["certificate", "msme certificate", "fssai certificate", "trade license"],
    validation: {},
    masking: {}
  },

  OTHER: {
    documentType: "OTHER",
    displayName: "General Financial / Compliance Document",
    primaryFields: ["document_number", "title", "date", "description"],
    aliases: ["document", "other", "file", "paper"],
    validation: {},
    masking: {}
  }
};

/**
 * Identify schema by document type string or query text alias
 */
function resolveSchema(typeOrQuery) {
  const q = String(typeOrQuery || "").toLowerCase().trim();
  if (!q) return DOCUMENT_SCHEMAS.OTHER;

  for (const schemaKey of Object.keys(DOCUMENT_SCHEMAS)) {
    const s = DOCUMENT_SCHEMAS[schemaKey];
    if (s.documentType.toLowerCase() === q) return s;
    if (s.aliases.some(alias => q.includes(alias))) return s;
  }
  return DOCUMENT_SCHEMAS.OTHER;
}

module.exports = { DOCUMENT_SCHEMAS, resolveSchema };
