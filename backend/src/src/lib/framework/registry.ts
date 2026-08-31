import { ServiceRegistry } from "./decorators/service"

export function createServiceInstances() {

    const instances: any[] = []

    for (const ServiceClass of ServiceRegistry) {
        instances.push(new (ServiceClass as any)())
    }

    return instances
}