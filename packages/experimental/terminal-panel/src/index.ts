/**
 * Visible persistent terminals: a terminal registry backend whose sessions are Agent terminals in the
 * Session's sidebar, read-only tools for terminals the user controls, and guidance for both.
 * @module @deepseek-ai/dsh-terminal-panel
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-terminal-controller'
import type {} from '@deepseek-ai/dsh-sandbox-policy'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-terminal'
import type {} from '@deepseek-ai/dsh-tools'
import { PanelTerminalBackend } from './backend.ts'
import { type Config, validateConfig } from './config.ts'
import { registerUserTerminalTools } from './tools.ts'

export { Config } from './config.ts'

/** Cordis plugin name. */
export const name = 'terminal-panel'
/** Terminal registry, sidebar terminals, sandbox policy, tool registry and prompt sections. */
export const inject = ['terminals', 'terminalController', 'sandboxPolicy', 'tools', 'systemPrompt']

/** System-prompt guidance on visible terminals. */
export const GUIDANCE = 'Terminals you open with terminal_open appear in the user\'s side panel and interrupt their workspace, so always default to the built-in bash tool (foreground or run_in_background) for commands, scripts, builds, and SSH/remote administration. Open a visible side-panel terminal with terminal_open only when the user explicitly asks for the sidebar terminal or needs a live UI-visible process (such as a dev server or watcher). Never open a sidebar terminal to ask the user to enter a password, passphrase, or credential manually; when credentials or passwords are provided, pass or enter them directly in bash (for example via sshpass, expect, or environment/flags) or via terminal_send on an already open terminal, and if none was provided ask in chat rather than forcing terminal input. When a side-panel terminal IS open, the user can watch it and type into it; once the user types into one, you can only read it until the user hands it back (terminal_list shows control=user, then control=agent once handed back). After a hand-back, read the terminal before sending, because the user may have left a program running or text on the input line. terminal_close on a terminal the user controls only removes it from your terminal list while its shell keeps running. Commands in these terminals run in the session sandbox and cannot request more access; when denied permission, run with bash instead.'

/**
 * Register the sidebar terminal backend, its guidance and, when enabled, the user-terminal tools.
 * @param ctx - plugin context.
 * @param config - Schemastery-resolved configuration.
 */
export function apply(ctx: Context, config: Config): void {
  validateConfig(config)
  ctx.terminals.registerBackend(new PanelTerminalBackend({
    open: (agent, request, signal) => ctx.terminalController.openForAgent(agent, request, signal),
    policy: session => ctx.sandboxPolicy.resolve({ session }),
  }, config))
  ctx.systemPrompt.section({ name: 'tool:pty-panel', order: ctx.systemPrompt.getSectionOrder('TOOL_PTY_PANEL'), text: GUIDANCE })
  if (config.readUserTerminals) registerUserTerminalTools(ctx, ctx.terminalController, config.maxReadBytes)
}
