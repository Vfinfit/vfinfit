export type HttpMethod = "get" | "post" | "put" | "delete"

export interface RouteDefinition {
    method: HttpMethod
    path: string
    handlerName: string
}

export const RouteMetadata = new Map<
    Function,
    RouteDefinition[]
>()