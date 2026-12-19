# Portfolio Assistant Dataset

This directory contains the initial JSONL dataset for Ali Köroğlu's portfolio website, intended for possible future QLoRA fine-tuning experiments with Qwen3-4B-Instruct. Training is not performed in this repository; its purpose is to prepare verifiable sample data for future experimentation.

## Files

| File | Purpose |
| --- | --- |
| `train.jsonl` | 80 training examples |
| `eval.jsonl` | 20 evaluation examples |
| `test_prompts.json` | 35 manual and regression test prompts |
| `dataset-manifest.json` | Version, target model, record counts, and runtime policy |
| `evaluation-cases.json` | Behavioral evaluation cases excluded from training |
| `typo-cases.json` | Typo and alias regression cases excluded from training |
| `source-map.md` | Repository sources for dataset categories and intentionally excluded information |

## Format

Each line contains a single JSON object with a `messages` field. The messages contain the `system`, `user`, and `assistant` roles, in that order.

## Categories

- Identity
- Skills
- Projects
- Experience
- Technical questions
- Contact
- Unknown information
- Corrections
- Boundaries
- Security
- Summaries
- Tests

## Validation results

Most recent generation command: `pnpm assistant:generate`

Most recent validation-only command: `pnpm assistant:validate`

- train.jsonl: passed, with 80 valid records.
- eval.jsonl: passed, with 20 valid records.
- Each line was parsed as valid JSON.
- The system, user, and assistant roles were verified in the correct sequence for every record.
- No empty content fields were found.
- No duplicate records were found.

## Privacy notes

The dataset contains no phone numbers, passwords, API keys, environment variable values, private links, or user messages. Examples involving contact requests teach the assistant to direct users to the website's Contact section rather than disclose personal information directly.

## Runtime and quality considerations

- This dataset is intended to fine-tune behavior, a safe communication tone, and the portfolio assistant's boundaries. Current project, blog, CMS, and contact information should come from the runtime retrieval context.
- `evaluation-cases.json` and `typo-cases.json` are not training data; they support pre-training and post-training quality assessment and regression testing.
- Zemberek has not been integrated into the project at this stage.
- The initial version uses safe normalization and alias matching.
- Future improvements could include fuzzy retrieval, PostgreSQL `pg_trgm`, or similar search enhancements.
- If `PORTFOLIO_ASSISTANT_SYSTEM_PROMPT` changes, the dataset's expected behavior may change as well. Consider a new dataset version, such as v2, and reevaluate the corresponding validation cases.
