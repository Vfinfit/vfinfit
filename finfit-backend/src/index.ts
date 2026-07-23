import { buildApp } from "./app"

if (!process.env.VERCEL) {
    const app = buildApp()
    const port = parseInt(process.env.PORT || "3000", 10)
    app.listen({ port, host: "0.0.0.0" }, () => {
        console.log(`🚀 Server booting up on http://localhost:${port}`)
    })
}

export default buildApp
