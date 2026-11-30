-- minimal config for the demo recording (build/demo/record_neovim.py)
local root = vim.fn.fnamemodify(debug.getinfo(1, "S").source:sub(2), ":p:h:h:h")
vim.opt.rtp:prepend(root)
vim.cmd("filetype plugin on | syntax on")
vim.o.termguicolors = true
vim.o.number = true
vim.o.signcolumn = "yes"
vim.o.wrap = false
vim.o.swapfile = false
vim.o.shortmess = vim.o.shortmess .. "IF"
vim.o.laststatus = 2
vim.o.cmdheight = 1
vim.o.updatetime = 200
vim.o.winborder = "rounded"
vim.diagnostic.config({ virtual_text = { spacing = 2, prefix = "●" }, jump = { float = true },
  float = { border = "rounded" } })
vim.lsp.config("netscaler", {
  cmd = { "netscaler-language-server", "--stdio" },
  filetypes = { "netscaler" },
  root_markers = { ".git" },
  init_options = { locale = "en" },
})
vim.lsp.enable("netscaler")
