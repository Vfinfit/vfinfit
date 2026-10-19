import crypto from "node:crypto"
import { describe, it, expect } from "vitest"
import {
    cashfreeSignature,
    validCashfreeSignature,
    assertValidPaymentTransition,
    calculateAmounts,
} from "./payment.service"

describe("Cashfree Signature Verification", () => {
    const secret = "test_cf_secret_key_12345"
    const timestamp = Math.floor(Date.now() / 1000)
    const rawBody = JSON.stringify({
        data: {
            order: { order_id: "VFIN_ORD_1001", order_amount: 1500.0 },
            payment: { cf_payment_id: "CF_PAY_9988", payment_status: "SUCCESS" },
        },
        event_time: "2026-10-19T08:00:00Z",
        type: "PAYMENT_SUCCESS_WEBHOOK",
    })

    it("generates an HMAC-SHA256 base64 signature matching independent calculation", () => {
        const expected = crypto
            .createHmac("sha256", secret)
            .update(String(timestamp) + rawBody)
            .digest("base64")

        const computed = cashfreeSignature(rawBody, timestamp, secret)
        expect(computed).toBe(expected)
    })

    it("validates a genuine webhook signature with timing-safe comparison", () => {
        const signature = cashfreeSignature(rawBody, timestamp, secret)
        const isValid = validCashfreeSignature(rawBody, timestamp, signature, secret)
        expect(isValid).toBe(true)
    })

    it("rejects a tampered webhook body with identical timestamp and signature", () => {
        const signature = cashfreeSignature(rawBody, timestamp, secret)
        const tamperedBody = rawBody.replace("VFIN_ORD_1001", "VFIN_ORD_TAMPERED")
        const isValid = validCashfreeSignature(tamperedBody, timestamp, signature, secret)
        expect(isValid).toBe(false)
    })

    it("rejects a modified signature", () => {
        const signature = cashfreeSignature(rawBody, timestamp, secret)
        const forgedSignature = signature.slice(0, -4) + "AAAA"
        const isValid = validCashfreeSignature(rawBody, timestamp, forgedSignature, secret)
        expect(isValid).toBe(false)
    })

    it("rejects an expired webhook timestamp (replay protection > 300s)", () => {
        const staleTimestamp = Math.floor(Date.now() / 1000) - 301 // 301 seconds ago
        const signature = cashfreeSignature(rawBody, staleTimestamp, secret)
        const isValid = validCashfreeSignature(rawBody, staleTimestamp, signature, secret)
        expect(isValid).toBe(false)
    })

    it("rejects a future timestamp (> 300s ahead)", () => {
        const futureTimestamp = Math.floor(Date.now() / 1000) + 305
        const signature = cashfreeSignature(rawBody, futureTimestamp, secret)
        const isValid = validCashfreeSignature(rawBody, futureTimestamp, signature, secret)
        expect(isValid).toBe(false)
    })

    it("fails closed when secret or body is empty", () => {
        expect(validCashfreeSignature("", timestamp, "sig", secret)).toBe(false)
        expect(validCashfreeSignature(rawBody, timestamp, "sig", "")).toBe(false)
        expect(validCashfreeSignature(rawBody, timestamp, "", secret)).toBe(false)
    })
})

describe("Payment State Machine Validator", () => {
    it("permits legal payment state transitions", () => {
        expect(() => assertValidPaymentTransition("PENDING", "COMPLETED")).not.toThrow()
        expect(() => assertValidPaymentTransition("PENDING", "FAILED")).not.toThrow()
        expect(() => assertValidPaymentTransition("PENDING", "CANCELLED")).not.toThrow()
        expect(() => assertValidPaymentTransition("CREATED", "PENDING")).not.toThrow()
        expect(() => assertValidPaymentTransition("COMPLETED", "REFUNDED")).not.toThrow()
        expect(() => assertValidPaymentTransition("COMPLETED", "PARTIALLY_REFUNDED")).not.toThrow()
        expect(() => assertValidPaymentTransition("PARTIALLY_REFUNDED", "REFUNDED")).not.toThrow()
        expect(() => assertValidPaymentTransition("COMPLETED", "COMPLETED")).not.toThrow() // idempotent
    })

    it("rejects illegal backward or unauthorized payment state transitions", () => {
        expect(() => assertValidPaymentTransition("COMPLETED", "PENDING")).toThrow(/Invalid payment state transition/)
        expect(() => assertValidPaymentTransition("FAILED", "COMPLETED")).toThrow(/Invalid payment state transition/)
        expect(() => assertValidPaymentTransition("REFUNDED", "COMPLETED")).toThrow(/Invalid payment state transition/)
        expect(() => assertValidPaymentTransition("CANCELLED", "PENDING")).toThrow(/Invalid payment state transition/)
    })
})
