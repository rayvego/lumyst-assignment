import json
import re
import ast
import os
from typing import Dict, List, Any


def analyze_metrics(code_snippet: str) -> Dict[str, int]:
    """
    Analyze basic metrics of the code snippet.
    
    Args:
        code_snippet: String containing the code to analyze
        
    Returns:
        Dictionary with line_count and char_count
    """
    # Handle None or empty code snippets
    if not code_snippet:
        return {
            'line_count': 0,
            'char_count': 0
        }
    
    lines = code_snippet.split('\n')
    line_count = len(lines)
    char_count = len(code_snippet)
    
    return {
        'line_count': line_count,
        'char_count': char_count
    }


def analyze_name_patterns(function_name: str) -> bool:
    """
    Check if the function name matches common utility patterns.
    
    Args:
        function_name: The name of the function to check
        
    Returns:
        True if it matches a utility pattern, False otherwise
    """
    # Common utility function patterns - being conservative to minimize false positives
    # Only include patterns that are HIGHLY LIKELY to be trivial/utility functions
    utility_patterns = [
        r'^get_[a-z_]+$',      # Simple getter functions
        r'^set_[a-z_]+$',      # Simple setter functions
        r'^is_[a-z_]+$',       # Boolean check functions
        r'^has_[a-z_]+$',      # Check for existence
        r'^format_',           # Formatting functions
        r'^parse_',            # Parsing functions
        r'^convert_',          # Conversion functions
        r'^to_[a-z_]+$',       # Conversion functions (e.g., to_json, to_dict)
        r'^from_[a-z_]+$',     # Conversion functions (e.g., from_json)
        r'^__[a-z_]+__$',      # Dunder methods (often wrappers)
    ]
    
    # Removed: validate_, check_, build_, create_, make_, and single _ prefix
    # These can be important business logic and cause false positives
    
    for pattern in utility_patterns:
        if re.match(pattern, function_name, re.IGNORECASE):
            return True
    
    return False


def analyze_complexity(code_snippet: str) -> int:
    """
    Analyze code complexity by counting AST nodes.
    
    Args:
        code_snippet: String containing the code to analyze
        
    Returns:
        Count of AST nodes in the code
    """
    # Handle None or empty code snippets
    if not code_snippet:
        return 0
    
    try:
        tree = ast.parse(code_snippet)
        node_count = sum(1 for _ in ast.walk(tree))
        return node_count
    except SyntaxError:
        # If we can't parse the code, return a high complexity
        # to avoid marking it as a utility function
        return 100


def calculate_score_and_reasons(function_name: str, metrics: Dict[str, int], 
                                  complexity: int) -> tuple[float, bool, List[str]]:
    """
    Calculate importance score and determine if function is a utility.
    Uses a conservative approach to minimize false positives.
    
    Args:
        function_name: Name of the function
        metrics: Dictionary with line_count and char_count
        complexity: AST node count
        
    Returns:
        Tuple of (importance_score, is_utility, reasons)
    """
    score = 1.0
    reasons = []
    signals = 0  # Count how many "utility signals" we detect
    
    # Signal 1: Name matches utility pattern
    has_utility_name = analyze_name_patterns(function_name)
    if has_utility_name:
        score -= 0.3
        reasons.append("Name matches utility pattern")
        signals += 1
    
    # Signal 2: Function is short (very short = stronger signal)
    if metrics['line_count'] <= 3:
        score -= 0.35
        reasons.append("Very short function")
        signals += 1
    elif metrics['line_count'] < 6:
        score -= 0.25
        reasons.append("Short function")
        signals += 1
    
    # Signal 3: Complexity is low
    if complexity < 15:
        score -= 0.25
        reasons.append("Low complexity")
        signals += 1
    elif complexity < 25:
        score -= 0.15
        reasons.append("Moderate complexity")
    
    # Conservative approach: Require at least 2 signals to mark as utility
    # This minimizes false positives for short but important logic
    is_utility = (score < 0.5) and (signals >= 2)
    
    # Override: If it's extremely trivial (all 3 signals + very short), definitely utility
    if signals >= 3 and metrics['line_count'] <= 2:
        is_utility = True
        reasons.append("Extremely trivial")
    
    # Add context for non-utility functions
    if not is_utility:
        if not reasons:
            reasons.append("Complex business logic")
        elif signals < 2:
            reasons.append("Insufficient utility signals (requires 2+)")
    
    return score, is_utility, reasons


def main():
    """
    Main function to load data, analyze functions, and save results.
    """
    # Define paths
    input_file = os.path.join('core', 'data', 'analysis-with-code.json')
    output_dir = os.path.join('python-services', 'output')
    output_file = os.path.join(output_dir, 'ranked_functions.json')
    
    # Load the JSON data
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"Error: File '{input_file}' not found.")
        return
    except json.JSONDecodeError as e:
        print(f"Error: Failed to parse JSON file: {e}")
        return
    
    # Extract the graphNodes from the data structure
    if 'analysisData' in data and 'graphNodes' in data['analysisData']:
        nodes = data['analysisData']['graphNodes']
    else:
        print("Error: Expected structure with 'analysisData.graphNodes' not found.")
        return
    
    # Filter to only process Functions and Methods (not Classes, Files, Folders, etc.)
    # This prevents false classifications of non-function nodes
    function_nodes = [node for node in nodes if node.get('type') in ['Function', 'Method']]
    print(f"Filtered {len(function_nodes)} functions/methods from {len(nodes)} total nodes")
    
    # Process each function
    results = []
    
    for idx, function in enumerate(function_nodes):
        # Extract function information
        function_id = function.get('id', f'unknown_{idx}')
        code_snippet = function.get('code', '')
        
        # Use the label field as the function name, or extract from id as fallback
        function_name = function.get('label', '')
        if not function_name:
            # Extract function name from the id (format: "code:file:name:line")
            id_parts = function_id.split(':')
            if len(id_parts) >= 3:
                function_name = id_parts[2]
            else:
                function_name = 'unknown'
        
        # Run analyzers
        metrics = analyze_metrics(code_snippet)
        complexity = analyze_complexity(code_snippet)
        
        # Calculate score and determine if utility
        importance_score, is_utility, reasons = calculate_score_and_reasons(
            function_name, metrics, complexity
        )
        
        # Create result object
        result = {
            'function_id': function_id,
            'name': function_name,
            'importance_score': round(importance_score, 2),
            'is_utility': is_utility,
            'reasons': reasons
        }
        
        results.append(result)
        
        # Print progress every 100 functions
        if (idx + 1) % 100 == 0:
            print(f"Processed {idx + 1} functions...")
    
    # Ensure output directory exists
    os.makedirs(output_dir, exist_ok=True)
    
    # Save results to JSON file
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2)
    
    print(f"\nAnalysis complete!")
    print(f"Total functions processed: {len(results)}")
    print(f"Utility functions: {sum(1 for r in results if r['is_utility'])}")
    print(f"Business logic functions: {sum(1 for r in results if not r['is_utility'])}")
    print(f"Results saved to: {output_file}")


if __name__ == '__main__':
    main()

