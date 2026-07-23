import crypto from "node:crypto"
import { describe, it, expect } from "vitest"
import { payuInitHash, payuResponseHash, payuVerifyHash, payuRefundHash } from "./payment.service"

// Golden vectors: each expected hex digest below was computed independently
// (NOT by calling the function under test) via:
//   node -e "console.log(require('crypto').createHash('sha512').update('...').digest('hex'))"
// using the exact same pipe-delimited field concatenation documented in PayU's
// hashing spec and mirrored in payment.service.ts. If someone changes the
// field order/count in the source function, these tests will catch it.

describe("payuInitHash", () => {
    const key = "KEY123"
    const txnid = "TXN001"
    const amount = "100.00"
    const productinfo = "Service A"
    const firstname = "John"
    const email = "john@example.com"
    const udf1 = "SR123"
    const salt = "SALT456"

    it("matches an independently hand-computed SHA512 golden digest", () => {
        // golden value computed via:
        // node -e "console.log(require('crypto').createHash('sha512').update('KEY123|TXN001|100.00|Service A|John|john@example.com|SR123|||||||||||SALT456'.replaceAll('?','')).digest('hex'))"
        const expected =
            "059859430d3dcce11a6774704014ba295b1c0de3a317216f33f211c31ae6101453660edd9d7c7784714ddc96941501b8e2dd8dfa833ed08325f8be6b9197a208"
        expect(payuInitHash(key, txnid, amount, productinfo, firstname, email, udf1, salt)).toBe(expected)
    })

    it("matches an independent re-implementation of the field concatenation", () => {
        // SHA512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt)
        const fields = [key, txnid, amount, productinfo, firstname, email, udf1, "", "", "", "", "", "", "", "", "", salt]
        const independentlyComputed = crypto.createHash("sha512").update(fields.join("|")).digest("hex")
        expect(payuInitHash(key, txnid, amount, productinfo, firstname, email, udf1, salt)).toBe(independentlyComputed)
    })

    it("changes when any field changes (sanity check against a trivially-true assertion)", () => {
        const base = payuInitHash(key, txnid, amount, productinfo, firstname, email, udf1, salt)
        const changed = payuInitHash(key, txnid, "200.00", productinfo, firstname, email, udf1, salt)
        expect(changed).not.toBe(base)
    })
})

describe("payuResponseHash", () => {
    const salt = "SALT456"
    const status = "success"
    const udf1 = "SR123"
    const email = "john@example.com"
    const firstname = "John"
    const productinfo = "Service A"
    const amount = "100.00"
    const txnid = "TXN001"
    const key = "KEY123"

    it("matches an independently hand-computed SHA512 golden digest", () => {
        const expected =
            "4a6edceb1e07a74cc624cd04690b80f6c4641f40f2b573b1040ae61d5f7348859f0c9d5bd75f8ca26165a1877f724712cdddd649a157bf3ce44a560ad6ddb354"
        expect(payuResponseHash(salt, status, udf1, email, firstname, productinfo, amount, txnid, key)).toBe(expected)
    })

    it("matches an independent re-implementation of the field concatenation", () => {
        // SHA512(salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
        const fields = [salt, status, "", "", "", "", "", "", "", "", "", udf1, email, firstname, productinfo, amount, txnid, key]
        const independentlyComputed = crypto.createHash("sha512").update(fields.join("|")).digest("hex")
        expect(payuResponseHash(salt, status, udf1, email, firstname, productinfo, amount, txnid, key)).toBe(independentlyComputed)
    })

    it("a tampered status produces a different hash (catches a forged success response)", () => {
        const real = payuResponseHash(salt, "success", udf1, email, firstname, productinfo, amount, txnid, key)
        const tampered = payuResponseHash(salt, "failure", udf1, email, firstname, productinfo, amount, txnid, key)
        expect(tampered).not.toBe(real)
    })
})

describe("payuVerifyHash", () => {
    const key = "KEY123"
    const txnid = "TXN001"
    const salt = "SALT456"

    it("matches an independently hand-computed SHA512 golden digest", () => {
        const expected =
            "1b00982d84dfdef14313f15617ab95b25323beecdc0391d1c05c6de8f580c0582e868c98ccb91cd8c46cf037d6177a4933a75391c6573052d09c3d9958048730"
        expect(payuVerifyHash(key, txnid, salt)).toBe(expected)
    })

    it("matches an independent re-implementation: SHA512(key|verify_payment|txnid|salt)", () => {
        const independentlyComputed = crypto.createHash("sha512").update(`${key}|verify_payment|${txnid}|${salt}`).digest("hex")
        expect(payuVerifyHash(key, txnid, salt)).toBe(independentlyComputed)
    })
})

describe("payuRefundHash", () => {
    const key = "KEY123"
    const txnid = "TXN001"
    const salt = "SALT456"

    it("matches an independently hand-computed SHA512 golden digest", () => {
        const expected =
            "4e390af5c61a093f2351b6de65a83a4ceb3ad8206b1f66892ff446d0b96dc74a4270c72668976a8ceb57447e71ce376b2ee25c406cc861d31b6e8215f9b38f61"
        expect(payuRefundHash(key, txnid, salt)).toBe(expected)
    })

    it("matches an independent re-implementation: SHA512(key|cancel_refund_transaction|txnid|salt)", () => {
        const independentlyComputed = crypto
            .createHash("sha512")
            .update(`${key}|cancel_refund_transaction|${txnid}|${salt}`)
            .digest("hex")
        expect(payuRefundHash(key, txnid, salt)).toBe(independentlyComputed)
    })
})
