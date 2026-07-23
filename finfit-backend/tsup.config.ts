import { defineConfig } from "tsup";

export default defineConfig({
    entry: ["src/index.ts", "src/app.ts"],
    format: ["cjs"],
    clean: true,
    // No .d.ts output — this is a deployed API server, not a published package,
    // so nothing consumes type declarations. Also tsup's dts bundler can't parse
    // Prisma 7's generated `import $Types = runtime.Types` (import-equals) syntax.
    dts: false,
    // noExternal keeps better-auth inlined for the local dev bundle;
    // for Vercel, @vercel/node + nodeFileTrace copies node_modules separately.
    noExternal: ["better-auth"],
});
