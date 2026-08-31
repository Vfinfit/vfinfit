import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

// Internal staff task assignment (admin -> agent). Mobile talks to the
// "task" table directly via Supabase (same pattern as customer/service_request/
// payment), so these REST routes exist for the web dashboard and for audit
// logging — not required for the mobile flow to work.
@Service()
export class TaskService {

    // POST /tasks — Admin only
    @Route("post", "/tasks")
    async createTask(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { title, description, assignedToUserId } = body
            if (!title || !assignedToUserId) return fail(c, "title and assignedToUserId are required", 400)

            const assignee = await db.user.findUnique({ where: { id: assignedToUserId } })
            if (!assignee) return fail(c, "Assignee not found", 404)

            const created = await db.$transaction(async (tx) => {
                const task = await tx.task.create({
                    data: { title, description: description || null, assignedToUserId, assignedByUserId: admin.id },
                })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "TASK_ASSIGNED",
                    entity: "Task", entityId: task.id,
                    after: { title: task.title, assignedToUserId: task.assignedToUserId },
                })
                return task
            })
            return ok(c, created)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // GET /tasks — Admin sees all; anyone else sees only tasks assigned to them
    @Route("get", "/tasks")
    async listTasks(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const where = user.role === "ADMIN" ? {} : { assignedToUserId: user.id }
            const tasks = await db.task.findMany({
                where,
                orderBy: { createdAt: "desc" },
                include: {
                    assignedTo: { select: { id: true, name: true, email: true } },
                    assignedBy: { select: { id: true, name: true, email: true } },
                },
            })
            return ok(c, tasks)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // PUT /tasks/:id/status — Admin, or the assignee updating their own task
    @Route("put", "/tasks/:id/status")
    async updateTaskStatus(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const id = c.req.param("id")
            const { status } = await c.req.json()
            if (!["todo", "in_progress", "done"].includes(status)) return fail(c, "Invalid status", 400)

            const task = await db.task.findUnique({ where: { id } })
            if (!task) return fail(c, "Task not found", 404)
            if (user.role !== "ADMIN" && task.assignedToUserId !== user.id) return fail(c, "Forbidden", 403)

            const updated = await db.$transaction(async (tx) => {
                const updatedTask = await tx.task.update({ where: { id }, data: { status } })
                await audit(tx, {
                    actorId: user.id, actorRole: user.role,
                    action: "TASK_STATUS_UPDATED",
                    entity: "Task", entityId: id,
                    before: { status: task.status }, after: { status: updatedTask.status },
                })
                return updatedTask
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
