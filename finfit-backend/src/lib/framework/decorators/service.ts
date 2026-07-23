export const ServiceRegistry: Function[] = []

export function Service() {
    return function (constructor: Function) {
        ServiceRegistry.push(constructor)
    }
}