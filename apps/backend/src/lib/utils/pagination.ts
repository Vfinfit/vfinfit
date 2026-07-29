import type { Ctx } from "@/lib/framework/ctx"

export interface PaginationParams {
    page: number
    limit: number
    skip: number
}

export function parsePagination(c: Ctx): PaginationParams {
    const page = Math.max(1, parseInt(c.req.query("page") ?? "1", 10))
    const limit = Math.min(100, Math.max(1, parseInt(c.req.query("limit") ?? "20", 10)))
    const skip = (page - 1) * limit
    return { page, limit, skip }
}

export function paginatedResponse(data: unknown[], total: number, { page, limit }: PaginationParams) {
    return {
        items: data,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    }
}
