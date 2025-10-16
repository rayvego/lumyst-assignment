# Utility Function Detection System

Static analysis system for identifying utility functions vs business logic in FastAPI repository.

## Overview

**Input:** 291 code nodes from `core/data/analysis-with-code.json`  
**Output:** 165 ranked functions in `static-analysis/output/ranked_functions.json`  
**Results:** 18 utilities (10.9%), 147 business logic (89.1%)

## Approach

![Technical Approach](./images/technical_stuff.png)

**Conservative multi-signal approach** to minimize false positives:

> A function must exhibit 2+ independent "utility signals" to be classified as utility.

### Three Independent Analyzers

1. **Name Pattern Analyzer** (Regex)
   - Detects utility naming: `get_`, `set_`, `is_`, `format_`, `parse_`, `__init__`, etc.
   - **Excludes** ambiguous patterns: `validate_`, `check_`, `create_` (could be business logic)

2. **Metrics Analyzer** (Line/Char Counting)
   - ≤3 lines → Strong utility signal
   - 4-5 lines → Moderate signal  
   - ≥6 lines → No signal

3. **Complexity Analyzer** (AST Node Counting)
   - <15 nodes → Strong utility signal
   - 15-24 nodes → Moderate signal
   - ≥25 nodes → No signal

### Multi-Signal Scoring

![Scoring System](./images/scoring%20system.png)

```python
Base score = 1.0 (assume business logic)

IF name_matches_utility_pattern: score -= 0.3, signals += 1
IF lines <= 3: score -= 0.35, signals += 1  
IF complexity < 15: score -= 0.25, signals += 1

Classification: is_utility = (score < 0.5) AND (signals >= 2)
```

**Why 2-signal requirement works:**
- Single signal = Not enough evidence
- Two+ signals = Convergent evidence of utility nature
- Prevents false positives from edge cases

## Results Analysis

### Score Distribution
- **Min:** 0.30, **Max:** 1.00, **Avg:** 0.80
- **Utilities avg:** 0.39, **Business logic avg:** 0.86
- **Gap:** 0.47 indicates clear distinction

### Sample Classifications

**Confirmed Utilities (Score 0.3-0.45):**
- `__init__`, `__call__`, `__str__` - Simple dunder methods
- `__get_validators__` - Pydantic helpers

**Correctly Preserved Business Logic (Score 0.5-0.7, NOT utility):**
- Complex `__init__` - Has utility name but complex logic
- Short decorator functions - Brief but important
- `swagger_ui_redirect` - Critical routing despite being short

**Top Business Logic (Score 1.0):**
- `add_api_route` - Core routing functionality
- `build_middleware_stack` - Middleware configuration
- `exception_handler` - Error handling logic

## Technical Implementation

### Node Filtering
```python
function_nodes = [node for node in nodes if node.get('type') in ['Function', 'Method']]
```
Filters 291 nodes → 165 functions (eliminates Classes, Files, Folders)

### AST Complexity Analysis
```python
tree = ast.parse(code_snippet)
node_count = sum(1 for _ in ast.walk(tree))
```
Counts all AST nodes: function definitions, control flow, operations, literals, calls.

### Conservative Patterns
**Included:** `get_`, `set_`, `is_`, `format_`, `parse_`, `to_`, `from_`, `__*__`  
**Excluded:** `validate_`, `check_`, `create_`, `build_`, `make_`, `_*`

## Trade-offs

**Conservative vs Aggressive:**
- ✅ Very few false positives (critical business logic marked as utility)
- ⚠️ Some true utilities may be missed (acceptable trade-off)

**Simple vs Advanced:**
- ✅ Fast, deterministic, no dependencies
- ⚠️ Might miss subtle patterns

## Limitations

1. **No semantic understanding** - Cannot detect business logic in simple-looking code
2. **Context-blind** - Doesn't consider call graphs or usage patterns  
3. **Language-specific** - Tuned for Python/FastAPI
4. **Fixed thresholds** - May need adjustment for different codebases
5. **No runtime information** - Can't detect performance bottlenecks

## Usage

### Running Analysis
```bash
python static-analysis/utility_detector.py
```

### Filtering Results
```python
import json
data = json.load(open('static-analysis/output/ranked_functions.json'))

# Get business logic only
important_functions = [f for f in data if not f['is_utility']]

# Get top important functions
top_functions = sorted(important_functions, key=lambda x: x['importance_score'], reverse=True)[:20]
```

### Interpreting Scores
- **0.0-0.5:** Utility functions (simple, trivial)
- **0.5-1.0:** Business logic (important, complex)
- **reasons:** Human-readable explanation of scoring

## Future Enhancements

1. **Call Graph Analysis** - Rank by number of callers
2. **Cyclomatic Complexity** - Add McCabe complexity as 4th signal  
3. **Code Clone Detection** - Find duplicated utility patterns
4. **Adaptive Thresholds** - Learn optimal thresholds from labeled examples