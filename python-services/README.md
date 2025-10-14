# Utility Function Detector - Task 5

A static analysis tool to identify utility functions vs. business logic in Python codebases.

## Quick Start

```bash
python python-services/utility_detector.py
```

**Input:** `core/data/analysis-with-code.json`  
**Output:** `python-services/output/ranked_functions.json`

## Results Summary

- **Total Functions Analyzed:** 165 (filtered from 291 total nodes)
- **Utility Functions:** 18 (10.9%)
- **Business Logic:** 147 (89.1%)

## What Makes This Special

✅ **Zero false positives focus** - Requires 2+ independent signals before marking as utility  
✅ **Pure static analysis** - No LLMs, no ML models  
✅ **Fast and deterministic** - Same input = same output, every time  
✅ **Fully documented** - See `DOCUMENTATION.md` for complete technical details

## How It Works

### 3 Independent Analyzers

1. **Name Pattern Analyzer** - Regex matching for common utility prefixes (get_, set_, is_, format_, etc.)
2. **Metrics Analyzer** - Line count and character count
3. **Complexity Analyzer** - AST node counting for structural complexity

### Multi-Signal Scoring

Each function gets an importance score (0.0 to 1.0) based on:
- Name patterns: -0.3 penalty
- Short code (≤3 lines): -0.35 penalty
- Low complexity (<15 AST nodes): -0.25 penalty

**Classification Rule:** `is_utility = (score < 0.5) AND (signals >= 2)`

This prevents false positives like marking a 4-line validation function as utility.

## Example Output

```json
{
  "function_id": "code:fastapi/applications.py:add_api_route:1134",
  "name": "add_api_route",
  "importance_score": 1.0,
  "is_utility": false,
  "reasons": ["Complex business logic"]
}
```

## Key Features

### Conservative Approach
- Only analyzes Functions and Methods (filters out Classes, Files, Folders)
- Excludes ambiguous name patterns (validate_, check_, create_) that could be business logic
- Requires multiple independent signals for classification

### Minimizes False Positives
- 2-signal requirement prevents single-factor misclassification
- Short but important logic correctly marked as business logic
- Importance scores allow manual review of edge cases

## Technical Details

See [DOCUMENTATION.md](./DOCUMENTATION.md) for:
- Complete algorithm descriptions
- Metrics and reasoning
- Assumptions and trade-offs
- Limitations and future enhancements

## Dependencies

Standard library only:
- `json` - Data loading/saving
- `re` - Regex pattern matching
- `ast` - Abstract syntax tree parsing
- `os` - File path handling

No external packages required!

