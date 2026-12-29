# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

YunaBot (still called "ManagerBot" in README.md) is a modular Discord server management bot built with **discord.js v14**, **TypeScript**, and **SQLite** (Sequelize). It supports slash commands and context menu commands, and uses Discord Components V2 for its UI.

## Development Commands

```bash
bun install                 # bun.lock is the only lockfile; also builds (prepare -> compile)
bun run dev                 # Run src/index.ts with Bun, restarts on file change
npm run compile             # tsc -> build/ (rootDir is ".", so output is build/src/...)
node build/src/index.js     # Production run after compile
npm run lint                # gts lint (ESLint + Prettier, Google TS style)
npm run fix                 # Auto-fix lint issues
npm run clean               # Remove build output
```

There is no test suite: `package.json` has `pretest`/`posttest` hooks but no `test` script, and `test/` does not exist yet. To check a change, run `npx tsc --noEmit -p .` and `npm run lint`.

`config.yaml` (with `bot.token`) is read from the **current working directory**. If it is missing, `Config` writes an example file and throws. The client requests **all** gateway intents, so the privileged ones (Server Members, Presence, Message Content) must be enabled in the Developer Portal or login fails.

## Architecture

### Startup flow

`src/index.ts` → `Access.getClient()` (the `ExtendedClient` singleton) → `ExtendedClient.initialize()`:

1. `SQLize.loadModels()`, then `SQLize.getSync()`. Every `*.model.ts` in `src/database/models/` is `require`d and its first exported `init*` function is called. `getSync()` runs `sequelize.sync()` (creates missing tables), then `addMissingColumns()` (adds model columns missing from existing tables). There are no other migrations: renames, type changes and drops are manual, and a new `allowNull: false` column needs a `defaultValue` or SQLite refuses to add it.
2. `EventManager.loadEvents()` registers every file in `src/events/impl/`. The default export must extend `Event(name, once)`; its `run()` receives `(client, ...eventArgs)`.
3. `login()`, then in parallel: `CommandManager.loadCommands()` and `emojiAPI.warmCache()`.

Features are being rebuilt from scratch on top of the framework; README.md still says there are no commands. Two things the file layout does not show:

- The avatar and banner commands exist as both a slash command and a user context menu. Both are thin wrappers around `src/util/ShowAvatar.ts` / `ShowBanner.ts`, so change the behavior there.
- `ModerationLogEvent` posts ban/unban/kick logs from audit log entries, using the `*LogEnabled` / `*LogChannelId` columns of `GuildSettings`. No command writes those columns yet, so logging stays off unless they are set directly in the database.

### Dynamic loading: things to watch for

- Commands, events and models are found with `fs.readdirSync(__dirname/...)` + `require()`, and both `.ts` and `.js` files match. The same code therefore runs under Bun (from `src/`) and under Node (from `build/src/`). Nothing is registered by hand.
- `CommandManager` loads files directly in `src/commands/impl/{slashes,menus}/` or one `{category}/` folder deeper. The category folder name becomes `command.category` (slash commands only). Currently slash commands use category folders and menus do not. A file's default export must be a class extending `Command` or `ContextMenuCommand`, and it is instantiated with no arguments.
- `tsc` never deletes old output, so after removing or renaming a command, run `npm run clean` before `compile`. Otherwise the stale `.js` in `build/` is still loaded and registered.
- Commands are registered **globally** with a single `PUT Routes.applicationCommands(...)`. That call replaces everything, so if any command file throws while loading, `CommandManager` skips the call and Discord keeps the previous list. A file without a valid default export is only skipped with a warning, so its command does disappear from Discord.
- The SQLite path is `database/database.sqlite` under the **current working directory**, like `config.yaml`. Dev and compiled runs from the same directory share it. Keep it out of `build/`: `npm run clean` deletes that folder.

### Interaction routing

`src/events/impl/SlashCommandHandler.ts` (on `InteractionCreate`) handles every interaction type: slash commands, context menus, autocomplete, and components. It applies `CooldownManager` cooldowns (`command.advancedOptions.cooldown`, in ms) before calling `command.run()`. The cooldown starts before the command runs, so a failed run also uses it up.

Errors thrown by `run()` or a component handler are caught there, logged, and shown to the user as "Something went wrong." (as an edit if the interaction was deferred). If it was already replied to, for example after `editReply()` or `showModal()`, the error is only logged. Commands only need their own `try/catch` for a more specific message.

`Command` restricts slash commands to guilds, but `ContextMenuCommand` does not. Every existing command, of either kind, starts `run()` with an `inCachedGuild()` check.

### Components (buttons / select menus / modals)

Components are not tied to a specific message. A component is registered in `client.components` (a `Map` keyed by `customId`) through `ComponentManager.getComponentManager().register([...])`, either as a plain `IComponent` object or as a built `ComponentBuilder` (`src/component/builders/`, currently unused; `build()` throws if `userCheck` is not set). Options:

- `userCheck: string[]` restricts the component to the listed user IDs. `'*'`, or leaving it out of a plain `IComponent`, allows anyone.
- `timeout` + `onTimeout` auto-unregister the component and run cleanup.
- The `client.components` map is global, so make each customId unique per invocation (for example `` `confirm_${interaction.id}` ``) and unregister it when the flow ends.
- The map is in memory only. After a restart or timeout, the customId is no longer registered, so the handler silently ignores the interaction (no reply), and Discord shows "This interaction failed".
- Modal flow (see `ConfigCommand.setBio`): register the handler **before** `showModal()`. The handler unregisters itself first, then checks `inCachedGuild()`, then calls `deferReply()`.

## Conventions

- **Components V2** are used for UI instead of embeds (`ModerationLogEvent` is the exception). Replies need `flags: [MessageFlags.IsComponentsV2]`. `StatusContainer.success/failed(emoji, text)` and `.loading(emoji)` (`src/util/StatusContainer.ts`) builds the standard status replies.
- **User-uploaded images** go through `checkImageAttachment()` (`src/util/ImageChecker.ts`), which checks size, file signature and decoding. Do not trust the attachment's content type.
- **Application emojis**: `await client.api.emojiAPI.getEmojiByName(name)` resolves custom emojis (cached at startup). The name must exactly match the uploaded emoji's name (e.g. `ui_success`, `ui_error`). An unknown name returns `undefined`, and `StatusContainer` then quietly falls back to ✅/❌, so a typo is easy to miss.
- **Emoji pipeline**: the source files are `assets/emojis/svg/*.svg`. `bun scripts/render-emojis.ts` renders them to PNGs plus `preview.png`. `bun scripts/upload-emojis.ts [--dry-run]` uploads them to the application. The upload script needs the `DISCORD_TOKEN` and `DISCORD_APPLICATION_ID` env vars. It never replaces an existing emoji: to change one, delete it on Discord first.
- **Singletons** everywhere: `Access.getClient()`, `Config.getInstance()`, `ComponentManager.getComponentManager()`, `CooldownManager.getCooldownManager()`, `Log4TS.getLogger()`.
- Log through `Log4TS` (`info` / `success` / `warning` / `error`), not `console.log`.
- GTS style: 2-space indent, single quotes, semicolons, trailing commas, 80-column lines. Run `npm run fix` before finishing.
