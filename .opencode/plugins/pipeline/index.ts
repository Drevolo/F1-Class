import { Plugin } from "@opencode/plugin"
import { appendFileSync, existsSync, mkdirSync, rmSync } from "node:fs"
import { join } from "node:path"

const PROJ = "C:\\Users\\Pichau\\Desktop\\VS Code\\Jogo de F1"

export default Plugin.define({
  id: "pipeline",
  async setup(ctx) {
    const runtime = join(ctx.location.directory, ".pipeline")
    mkdirSync(runtime, { recursive: true })
    const log = (line: string) => appendFileSync(join(runtime, "boot.log"), `${new Date().toISOString()} ${line}\n`)

    log(`setup ${ctx.app.version} location=${ctx.location.directory}`)

    await ctx.command.transform((editor) => {
      editor.add({
        name: "pipeline-test",
        description: "Verifica se o plugin do pipeline carregou",
        execute: async ({ sessionID }) => {
          await ctx.session.synthetic({ sessionID, text: "pipeline plugin alive" })
        },
      })
    })

    const flag = join(runtime, "selftest.run")
    if (!existsSync(flag)) return
    rmSync(flag, { force: true })

    try {
      const created = await ctx.session.create({
        location: { directory: PROJ },
        title: "pipeline selftest",
        agent: "build",
        model: { providerID: "opencode", id: "hy4-flash-free" },
        permissions: [
          { action: "edit", resource: "*", effect: "deny" },
          { action: "edit", resource: "src/**", effect: "allow" },
        ],
      })
      log(`session created ${created.id} agent=${created.agent} model=${JSON.stringify(created.model)}`)

      await ctx.session.prompt({ sessionID: created.id, text: "Responda apenas: OK" })
      log("prompt sent")

      await ctx.session.wait({ sessionID: created.id })
      log("wait returned")

      const messages = await ctx.session.context({ sessionID: created.id })
      log(`context messages=${messages.length}`)
      log(JSON.stringify(messages.slice(-3)))

      await ctx.session.remove({ sessionID: created.id })
      log("session removed")
    } catch (error) {
      log(`selftest error: ${String(error)}`)
    }
  },
})
