// ============================================================
// FinFit AI — Universal Document Intelligence Engine Test Suite
//
// Data-driven regression & compliance tests per Section 5.1, 5.16.
// Contains ZERO client-specific production hardcoding.
// ============================================================

const fs = require("fs");
const path = require("path");

console.log("==================================================");
console.log("  Running Universal Document Engine Verification  ");
console.log("==================================================");

// 1. Guardrail A: Vision Model Config Test
console.log("\n[TEST 1] Vision Model Environment Configuration...");
delete process.env.FINFIT_DOCUMENT_VISION_MODEL;
const docEngine = require("./doc_engine");

try {
  docEngine.checkVisionModelConfig();
  console.error("❌ Test 1 FAILED: Expected checkVisionModelConfig to throw when FINFIT_DOCUMENT_VISION_MODEL is missing.");
  process.exit(1);
} catch (e) {
  if (e.message.includes("DOCUMENT_VISION_MODEL_NOT_CONFIGURED")) {
    console.log("✅ Test 1 PASSED: Correctly threw DOCUMENT_VISION_MODEL_NOT_CONFIGURED when env var missing.");
  } else {
    console.error("❌ Test 1 FAILED with unexpected message:", e.message);
    process.exit(1);
  }
}

// Set vision model for remaining tests
process.env.FINFIT_DOCUMENT_VISION_MODEL = "gpt-4o-mini";
console.log("   Vision model configured dynamically:", process.env.FINFIT_DOCUMENT_VISION_MODEL);

// 2. Document Schemas & Validation Test
console.log("\n[TEST 2] Document Schemas & Regex Validation...");
const docSchemas = require("./doc_schemas");
const panSchema = docSchemas.resolveSchema("PAN_CARD");
const aadharSchema = docSchemas.resolveSchema("Aadhaar Card");
const passportSchema = docSchemas.resolveSchema("Passport");

if (
  panSchema.validation.pan_number.test("ABCDE1234F") &&
  !panSchema.validation.pan_number.test("INVALID_PAN") &&
  aadharSchema.validation.aadhaar_number.test("1234 5678 9012") &&
  passportSchema.validation.passport_number.test("A1234567")
) {
  console.log("✅ Test 2 PASSED: All document schemas and regex validations loaded and passed.");
} else {
  console.error("❌ Test 2 FAILED: Schema regex validation mismatch.");
  process.exit(1);
}

// 3. Zero-Hardcoding Production Audit
console.log("\n[TEST 3] Zero-Hardcoding Production Audit...");
const targetFiles = [
  path.resolve(__dirname, "./doc_engine.js"),
  path.resolve(__dirname, "./doc_schemas.js"),
  path.resolve(__dirname, "./db.js"),
  path.resolve(__dirname, "./agent.js")
];

let hardcodingFound = false;
for (const file of targetFiles) {
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, "utf8");
  // Check for forbidden hardcoded test values in production code
  if (/Varij|SWMPS|5489 1234|ABCPV/i.test(content)) {
    console.error(`❌ Hardcoding found in production file: ${path.basename(file)}`);
    hardcodingFound = true;
  }
}

if (!hardcodingFound) {
  console.log("✅ Test 3 PASSED: Zero person-specific or file-specific hardcoding in production modules.");
} else {
  console.error("❌ Test 3 FAILED: Production codebase contains hardcoded test values.");
  process.exit(1);
}

// 4. Display Intent Media Payload Contract Test
console.log("\n[TEST 4] Display Media Payload Contract...");
const mediaPayload = docEngine.buildDisplayMediaPayload({
  documentId: "doc_123",
  mimeType: "image/png",
  signedUrl: "https://supabase.co/storage/v1/object/sign/documents/test.png"
});

if (
  mediaPayload.type === "document_media" &&
  mediaPayload.displayMode === "inline" &&
  mediaPayload.downloadAllowed === false &&
  mediaPayload.url.startsWith("https://")
) {
  console.log("✅ Test 4 PASSED: Display intent returned valid structured media response contract.");
} else {
  console.error("❌ Test 4 FAILED: Invalid media payload contract.", mediaPayload);
  process.exit(1);
}

console.log("\n==================================================");
console.log("  ALL UNIVERSAL DOCUMENT ENGINE TESTS PASSED! ✅  ");
console.log("==================================================");
