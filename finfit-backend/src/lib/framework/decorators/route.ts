import { RouteMetadata, type HttpMethod } from "../metadata"

export function Route(method: HttpMethod, path: string) {
    return function (target: any, propertyKey: string) {
        const serviceClass = target.constructor
        const routes = RouteMetadata.get(serviceClass) || []
        routes.push({ method, path, handlerName: propertyKey })
        RouteMetadata.set(serviceClass, routes)
    }
}