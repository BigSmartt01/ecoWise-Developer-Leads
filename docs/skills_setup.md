# Skills setup for this machine

## Where skills live

Canonical copies:

`C:\Users\user\.agents\skills\`

Installed today:

- `smart_automations` (your own operating skill)
- `cold-email`
- `copywriting`
- `emails`
- `product-marketing`
- `prospecting`
- `social`

Grok also sees junctions under `C:\Users\user\.grok\skills\` that point at
the same folders. Edit only under `.agents\skills`. The junctions follow.

## Why this layout

Grok, Claude Code, and Cursor all scan:

1. Project `.agents/skills/` (and `.grok/`, `.claude/`, `.cursor/`)
2. Parent folders up to the repo root
3. Home `~/.agents/skills/` and `~/.grok/skills/`

Putting marketing skills in the home folder means every new automation
project can pick them up without copying files into each repo. Keep this
public repo free of vendor skill copies; `.agents/` is gitignored here.

## How agents pick them up

Agents load a skill when the task matches its `description`. You can also
force one with a slash command, for example `/cold-email` or
`/product-marketing`.

For this lead project, the usual matches are:

| Task | Skill |
|---|---|
| Who to target, buying signals | `prospecting` |
| First outreach draft | `cold-email` |
| Lifecycle / nurture sequence | `emails` |
| Landing or pitch page wording | `copywriting` |
| Build-in-public or LinkedIn posts | `social` |
| ICP and positioning doc | `product-marketing` |

`product-marketing` wants a project file at `.agents/product-marketing.md`.
Create that per project when positioning work starts. It stays local unless
you choose to commit it.

## Add more skills later

From any folder:

```powershell
npx skills add coreyhaines31/marketingskills --skill cro revops sales-enablement -g -y
```

Then, if you want Grok home junctions too:

```powershell
$src = "$env:USERPROFILE\.agents\skills\cro"
$dst = "$env:USERPROFILE\.grok\skills\cro"
cmd /c mklink /J "$dst" "$src"
```

Or clone the full library once and point Grok at it:

```toml
# ~/.grok/config.toml
[skills]
paths = ["C:/Users/user/skills/marketingskills/skills"]
```

## Hunt rule

When a skill clearly improves a workflow, install it into
`~/.agents/skills/<name>/` with a `SKILL.md`. Prefer global over project
copies. Project copies are only for one-off overrides.

## n8n skills (global, installed 2026-12-02)

Source: https://github.com/czlonkowski/n8n-skills (MIT)

All 15 skills live under `~/.agents/skills/` and are symlinked into
`~/.grok/skills/` and `~/.claude/skills/`:

- `using-n8n-mcp-skills` (router)
- `n8n-mcp-tools-expert`
- `n8n-workflow-patterns`
- `n8n-validation-expert`
- `n8n-node-configuration`
- `n8n-expression-syntax`
- `n8n-code-javascript`
- `n8n-code-python`
- `n8n-code-tool`
- `n8n-error-handling`
- `n8n-binary-and-data`
- `n8n-subworkflows`
- `n8n-agents`
- `n8n-multi-instance`
- `n8n-self-hosting`

These pair with Contabo MCP. They teach expressions, patterns, Code nodes,
and validation. They do not replace project rules in `AGENTS.md`.

## ecoWise project skill (this repo only)

Source doc: `docs/ecowise_automation_architect_SKILL.md`

Installed for agents as:

- `.grok/skills/ecowise-automation-architect/SKILL.md` (committed)
- `.agents/skills/ecowise-automation-architect/SKILL.md` (local mirror,
  gitignored with `.agents/`)

Keep it project-local. Do not copy it into `~/.agents/skills`.
