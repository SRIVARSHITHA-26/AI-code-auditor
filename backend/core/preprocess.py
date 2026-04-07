"""
Text Preprocessing and Feature Extraction

Utilities for preprocessing code before ML analysis.
"""

import re
from typing import List


def clean_code(code: str) -> str:
    """
    Clean and normalize code for analysis.
    
    Args:
        code: Raw source code
    
    Returns:
        Cleaned code string
    """
    # Remove comments
    code = remove_comments(code)
    
    # Normalize whitespace
    code = re.sub(r'\s+', ' ', code)
    
    # Remove excessive newlines
    code = re.sub(r'\n+', '\n', code)
    
    return code.strip()


def remove_comments(code: str) -> str:
    """
    Remove comments from code.
    
    Args:
        code: Source code with comments
    
    Returns:
        Code without comments
    """
    # Remove Python comments
    code = re.sub(r'#.*$', '', code, flags=re.MULTILINE)
    
    # Remove JavaScript single-line comments
    code = re.sub(r'//.*$', '', code, flags=re.MULTILINE)
    
    # Remove multi-line comments (/* */)
    code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
    
    return code


def tokenize_code(code: str) -> List[str]:
    """
    Simple tokenization of code into words/tokens.
    
    Args:
        code: Source code string
    
    Returns:
        List of tokens
    """
    # Split on whitespace and special characters
    tokens = re.findall(r'\w+', code.lower())
    return tokens


def extract_features(code: str) -> str:
    """
    Extract features from code for ML model.
    Currently just returns cleaned code.
    
    In production, this could extract more sophisticated features:
    - AST-based features
    - Control flow features
    - Data flow features
    
    Args:
        code: Source code
    
    Returns:
        Feature string for vectorization
    """
    return clean_code(code)
