" NetScaler / Citrix ADC configuration files
autocmd BufRead,BufNewFile *ns.conf,*ns.conf.*,ns_*.conf,*.nsconf set filetype=netscaler
" other .conf/.txt files: detect by the ns.conf header line (#NS14.1 Build …)
autocmd BufRead *.conf,*.txt if getline(1) =~# '^#NS\d' | set filetype=netscaler | endif
