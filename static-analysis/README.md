# Utility Function Detector

Static analysis tool that identifies utility functions vs business logic in Python codebases.

## Quick Start

```bash
python static-analysis/utility_detector.py
```

**Input:** `core/data/analysis-with-code.json`  
**Output:** `static-analysis/output/ranked_functions.json`

## Results

- **165 functions analyzed** (from 291 total nodes)
- **18 utility functions** (10.9%)
- **147 business logic functions** (89.1%)

## How It Works

![System Workflow](./images/readme.png)

Uses 3 independent analyzers with multi-signal scoring:

1. **Name Pattern Analyzer** - Detects utility prefixes (`get_`, `set_`, `is_`, `format_`, etc.)
2. **Metrics Analyzer** - Counts lines and characters  
3. **Complexity Analyzer** - Counts AST nodes

**Classification Rule:** `is_utility = (score < 0.5) AND (signals >= 2)`

This prevents false positives - requires 2+ independent signals before marking as utility.

## Key Features

- ✅ **Zero false positives focus** - Conservative approach with 2-signal requirement
- ✅ **Pure static analysis** - No LLMs, no ML models, deterministic results
- ✅ **Fast and reliable** - Processes 165 functions in seconds
- ✅ **Standard library only** - No external dependencies

## Output Format

```json
{
  "function_id": "code:fastapi/applications.py:add_api_route:1134",
  "name": "add_api_route", 
  "importance_score": 1.0,
  "is_utility": false,
  "reasons": ["Complex business logic"]
}
```

**Score Range:** 0.0 (utility) to 1.0 (critical business logic)

## Dependencies

None - uses only Python standard library:
- `json` - Data loading/saving
- `re` - Regex pattern matching  
- `ast` - Abstract syntax tree parsing
- `os` - File path handling