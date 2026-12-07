if vim.g.loaded_astra_telemetry == 1 then
  return
end
vim.g.loaded_astra_telemetry = 1

local M = {}
M.base_url = vim.env.ASTRA_MESH_URL or "http://127.0.0.1:8321"
M.latest = nil

local function diag_counts(bufnr)
  local errs = #vim.diagnostic.get(bufnr, { severity = vim.diagnostic.severity.ERROR })
  local warns = #vim.diagnostic.get(bufnr, { severity = vim.diagnostic.severity.WARN })
  return { errors = errs, warnings = warns }
end

local function current_context()
  local bufnr = vim.api.nvim_get_current_buf()
  local cur = vim.api.nvim_win_get_cursor(0)
  local name = vim.fn.fnamemodify(vim.api.nvim_buf_get_name(bufnr), ":.")
  return {
    activeFile = name ~= "" and name or nil,
    line = cur[1],
    character = cur[2] + 1,
    languageId = vim.bo[bufnr].filetype,
    diagnostics = diag_counts(bufnr),
  }
end

function M.push_context()
  local payload = vim.fn.json_encode({
    ide = "neovim",
    context = current_context(),
  })
  vim.fn.jobstart({
    "curl", "-sS", "--max-time", "1",
    "-X", "POST",
    "-H", "Content-Type: application/json",
    "-d", payload,
    M.base_url .. "/api/ide_context",
  }, {
    stdout_buffered = true,
    on_stdout = function(_, data)
      local txt = table.concat(data or {}, "")
      if txt ~= "" then
        pcall(function() M.latest = vim.fn.json_decode(txt) end)
      end
    end,
  })
end

function M.inspect_telemetry()
  M.push_context()
  vim.defer_fn(function()
    local lines = vim.split(vim.fn.json_encode(M.latest or { context = current_context(), url = M.base_url }), "\n")
    local buf = vim.api.nvim_create_buf(false, true)
    vim.api.nvim_buf_set_lines(buf, 0, -1, false, { vim.json.encode(M.latest or { context = current_context() }) })
    vim.bo[buf].filetype = "json"
    vim.api.nvim_open_win(buf, true, {
      relative = "editor",
      width = math.floor(vim.o.columns * 0.7),
      height = math.floor(vim.o.lines * 0.6),
      row = math.floor(vim.o.lines * 0.2),
      col = math.floor(vim.o.columns * 0.15),
      style = "minimal",
      border = "rounded",
    })
    if #lines == 0 then return end
  end, 250)
end

vim.api.nvim_create_user_command("AstraPushContext", function() M.push_context() end, {})
vim.api.nvim_create_user_command("AstraInspectTelemetry", function() M.inspect_telemetry() end, {})

local grp = vim.api.nvim_create_augroup("AstraTelemetryBridge", { clear = true })
vim.api.nvim_create_autocmd({ "BufEnter", "CursorHold" }, {
  group = grp,
  callback = function() M.push_context() end,
})
