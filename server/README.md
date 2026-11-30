# netscaler-language-server

Language server for NetScaler / Citrix ADC configurations (`ns.conf`, CLI batch files) – the same features as the [VS Code extension](https://marketplace.visualstudio.com/items?itemName=r33net.netscaler-syntax), for every editor that speaks the Language Server Protocol (Neovim, Vim, Helix, Emacs …):

- **Outline** of all vservers, service groups, servers, monitors, policies, actions, certificates …
- **Go to definition**, **find references**, **highlight** and **rename** for every object name – also inside policy expressions
- **Hover help** for every command and parameter (from the official NITRO SDK) with a link to the command in the NetScaler CLI reference
- **Diagnostics**: undefined objects (typos), unused objects, duplicates, weak ciphers and protocols
- Messages in English or German

```bash
npm install -g netscaler-language-server
```

The server talks LSP over stdio (`netscaler-language-server --stdio`). Syntax highlighting for Vim/Neovim comes from the plugin in the same repository – see the [main README](https://github.com/r33net/netscaler-syntax#neovim-vim-helix-and-other-editors) for editor setup.

## Options

Pass as `initializationOptions` (or via `workspace/didChangeConfiguration` under the key `netscaler`):

```json
{
  "locale": "de",
  "diagnostics": { "undefinedObjects": "auto", "unusedObjects": "auto", "weakCrypto": true }
}
```

`undefinedObjects` / `unusedObjects`: `auto` (only in complete configurations whose first line starts with `#NS…`), `always`, `never`. Without `locale`, the language follows the client locale or `LANG`.

MIT © 2015–2026 Rene, [r33net.de](https://www.r33net.de) · Command descriptions from the NetScaler NITRO Go SDK (Apache 2.0, © Citrix Systems), see `NOTICE`.
