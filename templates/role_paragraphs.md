# Role paragraph lookup for outreach templates

All segment HTML files share the same shell. Only the hook paragraph and
`{{role_paragraph}}` change by segment / A4 answer.

Wire this in `ecoWise Draft Outreach` as a small Code or Switch lookup before
merging into HTML. Never send without `{{signal_text}}`.

## Merge tags

| Tag | Source |
|---|---|
| `{{first_name}}` | Lead contact first name (or Hi there) |
| `{{company_name}}` | `organization_name` |
| `{{signal_text}}` | Cited public signal; required |
| `{{subject_line}}` | Draft subject |
| `{{preheader_text}}` | Short preview text |
| `{{sender_name}}` | From `config.draft_from_name` or Ayodele |
| `{{logo_url}}` | Absolute hosted URL (Drive/CDN), never relative |
| `{{role_paragraph}}` | Lookup below |

## `{{role_paragraph}}` by role

| Role (A4 / developer_type) | Paragraph |
|---|---|
| owner-operator | Since you hold the asset directly, carbon rights sit with you from day one. |
| developer (sold/leased to client) | Since you developed this for a client, we'd just need a quick carbon-rights assignment from the owner to move forward - common, and we can walk you through it. |
| EPC with ongoing O&M | Since you're running O&M on this site, you're often the fastest path to the actual decision-maker - happy to loop them in directly if that's easier. |
| mini-grid operator | As the mini-grid operator, you're the direct point of contact for carbon rights on this one. |

Fallback when role is unknown: use the generic shell paragraph already in
`ecowise_outreach_generic_fallback.html` (role_paragraph can be empty string).

## Segment files

| File | Use when |
|---|---|
| `ecowise_outreach_segment_a_offgrid.html` | Off-grid / mini-grid signal |
| `ecowise_outreach_segment_b_ci.html` | C&I rooftop / commercial |
| `ecowise_outreach_segment_c_generator.html` | Generator replacement |
| `ecowise_outreach_generic_fallback.html` | No clear segment |

Copy rules: carbon credits / digital MRV only. No em dashes. No supply or O&M pitch.
