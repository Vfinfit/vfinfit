import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class HealthService {
    @Route("get", "/health")
    async health(c: Ctx) {
        try {
            await db.$queryRaw`SELECT 1`
            return c.json({ success: true, data: { status: "ok", db: "connected", timestamp: new Date().toISOString() } })
        } catch (e) {
            return c.json({ success: false, error: "Database unreachable" }, 500)
        }
    }
}
