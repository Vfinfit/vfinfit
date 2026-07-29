// ============================================================
// Mr Finfit — Demo Database (sample data)
// Replace this file (or db.js) with your real database later.
// ============================================================

const employees = [
  { id: "E01", name: "Amit Ranjan",   role: "Senior Tax Consultant", phone: "+91 90000 11111" },
  { id: "E02", name: "Sneha Kumari",  role: "GST Specialist",        phone: "+91 90000 22222" },
  { id: "E03", name: "Rahul Verma",   role: "Compliance Executive",  phone: "+91 90000 33333" },
  { id: "E04", name: "Pooja Singh",   role: "Accounts Executive",    phone: "+91 90000 44444" }
];

const clients = [
  { id: "C001", name: "Rohit Sharma",        type: "Individual", pan: "ABCPS1234F", gstin: null,               phone: "+91 98765 10001", email: "rohit.s@gmail.com",      city: "Patna",      services: ["ITR Filing", "Tax Planning"],                 assignedTo: "E01", joined: "2024-06-12" },
  { id: "C002", name: "Priya Boutique",      type: "Business",   pan: "AAACP2345G", gstin: "10AAACP2345G1Z5",  phone: "+91 98765 10002", email: "priya.btq@gmail.com",    city: "Patna",      services: ["GST Returns", "ITR Filing"],                  assignedTo: "E02", joined: "2024-03-08" },
  { id: "C003", name: "Ankit Verma",         type: "Business",   pan: "AABCA3456H", gstin: "10AABCA3456H1Z2",  phone: "+91 98765 10003", email: "ankit@techstartup.in",   city: "Bengaluru",  services: ["Company Registration", "GST Returns", "DSC"], assignedTo: "E01", joined: "2025-01-20" },
  { id: "C004", name: "Sneha Mishra",        type: "Individual", pan: "AKJPM4567J", gstin: null,               phone: "+91 98765 10004", email: "sneha.m@outlook.com",    city: "Delhi",      services: ["ITR Filing", "Tax Planning"],                 assignedTo: "E03", joined: "2024-07-30" },
  { id: "C005", name: "Manish Jha",          type: "Individual", pan: "ALDPJ5678K", gstin: null,               phone: "+91 98765 10005", email: "manishjha@gmail.com",    city: "Patna",      services: ["TDS Refund", "ITR Filing"],                   assignedTo: "E01", joined: "2023-11-15" },
  { id: "C006", name: "Gupta Kirana Chain",  type: "Business",   pan: "AAGCG6789L", gstin: "10AAGCG6789L1Z8",  phone: "+91 98765 10006", email: "guptastores@gmail.com",  city: "Patna",      services: ["GST Returns", "Udyam Registration", "FSSAI"], assignedTo: "E02", joined: "2024-01-05" },
  { id: "C007", name: "Neha Kashyap",        type: "Business",   pan: "AANCK7890M", gstin: "07AANCK7890M1Z3",  phone: "+91 98765 10007", email: "neha@d2cbrand.com",      city: "Delhi",      services: ["Trademark Registration", "GST Returns"],      assignedTo: "E03", joined: "2025-04-18" },
  { id: "C008", name: "Vikram Singh (NRI)",  type: "Individual", pan: "AOPPS8901N", gstin: null,               phone: "+971 50 123 4567", email: "vikram.nri@gmail.com",  city: "Dubai",      services: ["NRI Taxation", "ITR Filing"],                 assignedTo: "E01", joined: "2025-02-10" },
  { id: "C009", name: "Das Restaurant",      type: "Business",   pan: "AADRD9012P", gstin: "10AADRD9012P1Z6",  phone: "+91 98765 10009", email: "dasfoods@gmail.com",     city: "Patna",      services: ["GST Returns", "FSSAI", "ITR Filing"],         assignedTo: "E02", joined: "2024-09-22" },
  { id: "C010", name: "Dr. Shalini Devi",    type: "Individual", pan: "AQBPD0123Q", gstin: null,               phone: "+91 98765 10010", email: "dr.shalini@gmail.com",   city: "Patna",      services: ["ITR Filing", "Tax Planning", "TDS Refund"],   assignedTo: "E04", joined: "2023-08-14" },
  { id: "C011", name: "Bihar Agro LLP",      type: "Business",   pan: "AACFB1234R", gstin: "10AACFB1234R1Z9",  phone: "+91 98765 10011", email: "info@biharagro.in",      city: "Muzaffarpur",services: ["LLP Registration", "GST Returns", "Audit"],   assignedTo: "E04", joined: "2025-06-02" },
  { id: "C012", name: "Kavita Textiles",     type: "Business",   pan: "AAKCT2345S", gstin: "10AAKCT2345S1Z1",  phone: "+91 98765 10012", email: "kavitatex@gmail.com",    city: "Bhagalpur",  services: ["GST Returns", "MSME Registration"],           assignedTo: "E02", joined: "2024-12-11" }
];

// status: Filed | In Progress | Pending
const filings = [
  { id: "F001", clientId: "C001", type: "ITR-1",           period: "AY 2025-26", status: "Filed",       dueDate: "2025-07-31", filedDate: "2025-06-28", refund: 12450 },
  { id: "F002", clientId: "C001", type: "ITR-1",           period: "AY 2026-27", status: "In Progress", dueDate: "2026-07-31", filedDate: null,         refund: 0 },
  { id: "F003", clientId: "C002", type: "GSTR-3B",         period: "Jun 2026",   status: "Filed",       dueDate: "2026-07-20", filedDate: "2026-07-14", refund: 0 },
  { id: "F004", clientId: "C002", type: "GSTR-1",          period: "Jul 2026",   status: "Pending",     dueDate: "2026-08-11", filedDate: null,         refund: 0 },
  { id: "F005", clientId: "C003", type: "GSTR-3B",         period: "Jun 2026",   status: "Filed",       dueDate: "2026-07-20", filedDate: "2026-07-16", refund: 0 },
  { id: "F006", clientId: "C003", type: "ROC AOC-4",       period: "FY 2025-26", status: "Pending",     dueDate: "2026-10-30", filedDate: null,         refund: 0 },
  { id: "F007", clientId: "C004", type: "ITR-2",           period: "AY 2026-27", status: "Pending",     dueDate: "2026-07-31", filedDate: null,         refund: 0 },
  { id: "F008", clientId: "C005", type: "TDS Refund Claim",period: "FY 2023-24", status: "Filed",       dueDate: "2026-03-31", filedDate: "2026-05-30", refund: 38200 },
  { id: "F009", clientId: "C005", type: "ITR-1",           period: "AY 2026-27", status: "In Progress", dueDate: "2026-07-31", filedDate: null,         refund: 0 },
  { id: "F010", clientId: "C006", type: "GSTR-3B",         period: "Jun 2026",   status: "Filed",       dueDate: "2026-07-20", filedDate: "2026-07-12", refund: 0 },
  { id: "F011", clientId: "C006", type: "GSTR-1",          period: "Jul 2026",   status: "Pending",     dueDate: "2026-08-11", filedDate: null,         refund: 0 },
  { id: "F012", clientId: "C007", type: "TM Application",  period: "2026",       status: "In Progress", dueDate: "2026-08-15", filedDate: null,         refund: 0 },
  { id: "F013", clientId: "C008", type: "ITR-2 (NRI)",     period: "AY 2026-27", status: "In Progress", dueDate: "2026-07-31", filedDate: null,         refund: 0 },
  { id: "F014", clientId: "C009", type: "GSTR-3B",         period: "Jun 2026",   status: "Pending",     dueDate: "2026-07-20", filedDate: null,         refund: 0 },
  { id: "F015", clientId: "C010", type: "ITR-2",           period: "AY 2026-27", status: "Filed",       dueDate: "2026-07-31", filedDate: "2026-07-05", refund: 21800 },
  { id: "F016", clientId: "C011", type: "GSTR-3B",         period: "Jun 2026",   status: "Filed",       dueDate: "2026-07-20", filedDate: "2026-07-15", refund: 0 },
  { id: "F017", clientId: "C011", type: "LLP Form 11",     period: "FY 2025-26", status: "Filed",       dueDate: "2026-05-30", filedDate: "2026-05-21", refund: 0 },
  { id: "F018", clientId: "C012", type: "GSTR-3B",         period: "Jun 2026",   status: "Pending",     dueDate: "2026-07-20", filedDate: null,         refund: 0 },
  { id: "F019", clientId: "C004", type: "Advance Tax Q2",  period: "FY 2026-27", status: "Pending",     dueDate: "2026-09-15", filedDate: null,         refund: 0 },
  { id: "F020", clientId: "C003", type: "DIR-3 KYC",       period: "FY 2026-27", status: "Pending",     dueDate: "2026-09-30", filedDate: null,         refund: 0 }
];

// status: Paid | Unpaid | Partial
const invoices = [
  { id: "INV-101", clientId: "C001", service: "ITR Filing AY 25-26",     amount: 999,   paid: 999,   status: "Paid",    date: "2025-06-28" },
  { id: "INV-102", clientId: "C002", service: "GST Returns (Q1 26-27)",  amount: 4500,  paid: 4500,  status: "Paid",    date: "2026-07-14" },
  { id: "INV-103", clientId: "C003", service: "Pvt Ltd Registration",    amount: 12999, paid: 12999, status: "Paid",    date: "2025-02-01" },
  { id: "INV-104", clientId: "C003", service: "GST Returns (Q1 26-27)",  amount: 6000,  paid: 3000,  status: "Partial", date: "2026-07-16" },
  { id: "INV-105", clientId: "C004", service: "Tax Planning FY 26-27",   amount: 2499,  paid: 0,     status: "Unpaid",  date: "2026-07-01" },
  { id: "INV-106", clientId: "C005", service: "TDS Refund Assistance",   amount: 1999,  paid: 1999,  status: "Paid",    date: "2026-05-30" },
  { id: "INV-107", clientId: "C006", service: "GST + FSSAI Annual Pack", amount: 15000, paid: 15000, status: "Paid",    date: "2026-04-10" },
  { id: "INV-108", clientId: "C007", service: "Trademark Registration",  amount: 7999,  paid: 4000,  status: "Partial", date: "2026-06-20" },
  { id: "INV-109", clientId: "C008", service: "NRI Tax Consultation",    amount: 5000,  paid: 5000,  status: "Paid",    date: "2026-06-25" },
  { id: "INV-110", clientId: "C009", service: "GST Returns (Jun 26)",    amount: 1500,  paid: 0,     status: "Unpaid",  date: "2026-07-10" },
  { id: "INV-111", clientId: "C010", service: "ITR + Tax Planning",      amount: 3499,  paid: 3499,  status: "Paid",    date: "2026-07-05" },
  { id: "INV-112", clientId: "C011", service: "LLP Annual Compliance",   amount: 9999,  paid: 9999,  status: "Paid",    date: "2026-05-21" },
  { id: "INV-113", clientId: "C012", service: "GST Returns (Jun 26)",    amount: 1500,  paid: 0,     status: "Unpaid",  date: "2026-07-11" },
  { id: "INV-114", clientId: "C002", service: "ITR Filing AY 26-27",     amount: 1499,  paid: 0,     status: "Unpaid",  date: "2026-07-15" },
  { id: "INV-115", clientId: "C006", service: "Udyam Registration",      amount: 999,   paid: 999,   status: "Paid",    date: "2024-01-20" }
];

module.exports = { employees, clients, filings, invoices };
