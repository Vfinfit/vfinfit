import { describe, it, expect } from "vitest"
import { normalizePhone, ALLOWED_TRANSITIONS } from "./service-request.service"

describe("normalizePhone", () => {
    it("prefixes a valid 10-digit number with +91", () => {
        expect(normalizePhone("9876543210")).toBe("+919876543210")
    })

    it("strips non-digit characters before validating", () => {
        expect(normalizePhone("98765-43210")).toBe("+919876543210")
    })

    it("strips spaces and parentheses too", () => {
        expect(normalizePhone("(987) 654 3210")).toBe("+919876543210")
    })

    it("returns null for fewer than 10 digits", () => {
        expect(normalizePhone("987654321")).toBeNull()
    })

    it("returns null for more than 10 digits (e.g. with country code)", () => {
        expect(normalizePhone("919876543210")).toBeNull()
    })

    it("returns null for an empty string", () => {
        expect(normalizePhone("")).toBeNull()
    })

    it("returns null when there are no digits at all", () => {
        expect(normalizePhone("abcdefghij")).toBeNull()
    })
})

describe("ALLOWED_TRANSITIONS (ServiceRequest status state machine)", () => {
    it("matches the exact transition map from the master plan", () => {
        expect(ALLOWED_TRANSITIONS).toEqual({
            PENDING: ["IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
            IN_REVIEW: ["DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
            DOCUMENTS_REQUIRED: ["IN_REVIEW", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
            PROCESSING: ["COMPLETED", "REJECTED", "CANCELLED"],
            COMPLETED: [],
            REJECTED: [],
            CANCELLED: [],
        })
    })

    it("allows PENDING outgoing transitions", () => {
        expect(ALLOWED_TRANSITIONS.PENDING).toEqual(["IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"])
    })

    it("allows IN_REVIEW outgoing transitions", () => {
        expect(ALLOWED_TRANSITIONS.IN_REVIEW).toEqual(["DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"])
    })

    it("allows DOCUMENTS_REQUIRED outgoing transitions", () => {
        expect(ALLOWED_TRANSITIONS.DOCUMENTS_REQUIRED).toEqual(["IN_REVIEW", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"])
    })

    it("allows PROCESSING outgoing transitions", () => {
        expect(ALLOWED_TRANSITIONS.PROCESSING).toEqual(["COMPLETED", "REJECTED", "CANCELLED"])
    })

    it.each(["COMPLETED", "REJECTED", "CANCELLED"])(
        "%s is terminal — no outgoing transitions",
        (status: string) => {
            expect(ALLOWED_TRANSITIONS[status as keyof typeof ALLOWED_TRANSITIONS]).toEqual([])
        }
    )
})
