import type { FastifyInstance } from "fastify"
import { createServiceInstances } from "./registry"
import { RouteMetadata } from "./metadata"
import { Ctx } from "./ctx"

// Helper to safely join paths without double slashes
const joinPaths = (base: string, path: string) => {
    const cleanBase = base.replace(/\/+$/, '') // Remove trailing slashes
    const cleanPath = path.replace(/^\/+/, '') // Remove leading slashes
    return `${cleanBase}/${cleanPath}`
}

export function resolveServices(app: FastifyInstance) {
    const services = createServiceInstances()
    const activeRoutes: { Method: string; Path: string; Handler: string }[] = []

    // Pull the prefix from your environment variables, defaulting to '/api/v1' if not set
    const apiPrefix = process.env.API_VER_PATH || '/api/v1'

    for (const service of services) {
        const routes = RouteMetadata.get(service.constructor) || []

        for (const route of routes) {
            const handler = service[route.handlerName].bind(service)

            // Generate the final path with the prefix
            const fullPath = joinPaths(apiPrefix, route.path)

            app.route({
                method: route.method.toUpperCase() as any,
                url: fullPath,
                handler: async (request, reply) => {
                    const c = new Ctx(request, reply)
                    const result = await handler(c)

                    if (reply.sent) return

                    return result
                },
            })

            // Push the full path to our collection for logging
            activeRoutes.push({
                Method: route.method.toUpperCase(),
                Path: fullPath,
                Handler: `${service.constructor.name}.${route.handlerName}`
            })
        }
    }

    // Print the table to the console with the prefix noted
    if (activeRoutes.length > 0) {
        console.log(`\n🗺️  Registered Service Routes (Prefix: ${apiPrefix}):`)
        console.table(activeRoutes)
        console.log("\n")
    }
}
