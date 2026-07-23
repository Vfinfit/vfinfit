import { buildApp } from "../dist/app"

const app = buildApp()
const readyPromise = app.ready()

export default async function handler(req: any, res: any) {
    await readyPromise
    app.server.emit("request", req, res)
}
