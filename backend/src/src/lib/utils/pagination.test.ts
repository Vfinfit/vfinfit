import { describe, it, expect } from "vitest"
import { parsePagination, paginatedResponse } from "./pagination"
import type { Ctx } from "@/lib/framework/ctx"

// Minimal fake Ctx — parsePagination only calls c.req.query(name), so we don't
// need the real Fastify-backed Ctx class, just an object satisfying that shape.
function fakeCtx(query: Record<string, string | undefined>): Ctx {
    return {
        req: {
            query: (name: string) => query[name],
        },
    } as unknown as Ctx
}

describe("parsePagination", () => {
    it("defaults to page=1, limit=20 when no query params given", () => {
        const result = parsePagination(fakeCtx({}))
        expect(result).toEqual({ page: 1, limit: 20, skip: 0 })
    })

    it("parses valid page and limit from query params", () => {
        const result = parsePagination(fakeCtx({ page: "3", limit: "10" }))
        expect(result).toEqual({ page: 3, limit: 10, skip: 20 })
    })

    it("clamps limit at a maximum of 100", () => {
        const result = parsePagination(fakeCtx({ limit: "500" }))
        expect(result.limit).toBe(100)
    })

    it("clamps page at a minimum of 1 (rejects 0 and negative values)", () => {
        expect(parsePagination(fakeCtx({ page: "0" })).page).toBe(1)
        expect(parsePagination(fakeCtx({ page: "-5" })).page).toBe(1)
    })

    it("clamps limit at a minimum of 1 (rejects 0 and negative values)", () => {
        expect(parsePagination(fakeCtx({ limit: "0" })).limit).toBe(1)
        expect(parsePagination(fakeCtx({ limit: "-10" })).limit).toBe(1)
    })

    it("computes skip correctly for page > 1", () => {
        const result = parsePagination(fakeCtx({ page: "5", limit: "25" }))
        expect(result.skip).toBe(100)
    })
})

describe("paginatedResponse", () => {
    it("wraps data with pagination metadata", () => {
        const data = [{ id: 1 }, { id: 2 }]
        const result = paginatedResponse(data, 42, { page: 2, limit: 10, skip: 10 })
        expect(result).toEqual({
            items: data,
            pagination: { total: 42, page: 2, limit: 10, totalPages: 5 },
        })
    })

    it("rounds totalPages up (ceil) when total isn't a clean multiple of limit", () => {
        const result = paginatedResponse([], 21, { page: 1, limit: 10, skip: 0 })
        expect(result.pagination.totalPages).toBe(3)
    })

    it("returns totalPages 0 when total is 0", () => {
        const result = paginatedResponse([], 0, { page: 1, limit: 20, skip: 0 })
        expect(result.pagination.totalPages).toBe(0)
    })
})
