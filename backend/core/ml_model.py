"""
Machine Learning Model for Vulnerability Detection

This module provides ML-based vulnerability detection.
Currently uses a dummy model that can be replaced with a real trained model.

For production use:
1. Train a model using the train_model.ipynb notebook
2. Save the vectorizer and model to vectorizer.pkl and model.pkl
3. This module will automatically load and use them
"""

import os
import pickle
import re
from typing import List, Dict, Any, Optional
from pathlib import Path
import config


class Finding:
    """Represents a single security finding from the ML model"""
    
    def __init__(self, type: str, line: Optional[int], snippet: Optional[str]):
        self.type = type
        self.line = line
        self.snippet = snippet
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "type": self.type,
            "line": self.line,
            "snippet": self.snippet
        }


class DummyVectorizer:
    """
    Dummy TF-IDF vectorizer for development.
    Replace with real sklearn TfidfVectorizer in production.
    """
    
    def transform(self, texts):
        """Simple keyword-based feature extraction"""
        return texts  # In dummy mode, just pass through


class DummyModel:
    """
    Dummy ML model for development.
    Replace with real trained classifier in production.
    
    This uses simple keyword matching to simulate ML predictions.
    """
    
    def predict(self, features):
        """
        Predict vulnerability type based on simple keywords.
        
        Returns:
            List of vulnerability types or "NONE"
        """
        predictions = []
        
        for code_text in features:
            code_lower = code_text.lower()
            
            # Simple keyword-based "prediction"
            if any(keyword in code_lower for keyword in ['execute', 'sql', 'query', 'select', 'insert', 'update']):
                if '+' in code_text or 'format' in code_lower:
                    predictions.append("SQL Injection")
                    continue
            
            if any(keyword in code_lower for keyword in ['innerhtml', 'document.write', '.html(']):
                predictions.append("XSS")
                continue
            
            if any(keyword in code_lower for keyword in ['eval(', 'exec(', 'system(']):
                predictions.append("Dangerous Function")
                continue
            
            if any(keyword in code_lower for keyword in ['password', 'secret', 'api_key', 'token']):
                if '=' in code_text and ('"' in code_text or "'" in code_text):
                    predictions.append("Broken Authentication")
                    continue
            
            predictions.append("NONE")
        
        return predictions


# Global model and vectorizer instances
_vectorizer = None
_model = None


def load_model():
    """
    Load the vectorizer and model from pickle files.
    
    If pickle files don't exist, creates dummy models in memory.
    This allows the system to run even without trained models.
    """
    global _vectorizer, _model
    
    vectorizer_path = config.VECTORIZER_PATH
    model_path = config.MODEL_PATH
    
    try:
        if vectorizer_path.exists() and model_path.exists():
            print("📊 Loading trained ML model...")
            with open(vectorizer_path, 'rb') as f:
                _vectorizer = pickle.load(f)
            with open(model_path, 'rb') as f:
                _model = pickle.load(f)
            print("✓ ML model loaded successfully!")
        else:
            print("⚠ Trained model not found. Using dummy model for development.")
            print("  To use a real model, train using ai/train_model.ipynb")
            _vectorizer = DummyVectorizer()
            _model = DummyModel()
    
    except Exception as e:
        print(f"⚠ Error loading model: {e}. Using dummy model.")
        _vectorizer = DummyVectorizer()
        _model = DummyModel()


def run_ml_checks(language: str, code: str) -> List[Finding]:
    """
    Run ML-based vulnerability detection on code.
    
    Args:
        language: Programming language ("python" or "javascript")
        code: Source code to analyze
    
    Returns:
        List of Finding objects
    """
    global _vectorizer, _model
    
    # Load model if not already loaded
    if _vectorizer is None or _model is None:
        load_model()
    
    findings = []
    lines = code.split('\n')
    
    # For simple demonstration, we'll analyze each line
    # In production, you might analyze code blocks or the entire file
    
    for i, line in enumerate(lines, start=1):
        line_stripped = line.strip()
        
        # Skip empty lines and comments
        if not line_stripped or line_stripped.startswith('#') or line_stripped.startswith('//'):
            continue
        
        # Vectorize and predict
        try:
            features = _vectorizer.transform([line_stripped])
            predictions = _model.predict(features)
            
            if predictions[0] != "NONE":
                findings.append(Finding(
                    type=predictions[0],
                    line=i,
                    snippet=line_stripped
                ))
        
        except Exception as e:
            # Silently skip lines that cause errors
            continue
    
    return findings


def create_dummy_model_files():
    """
    Create dummy pickle files for development.
    This is called during app startup if files don't exist.
    """
    try:
        config.AI_MODEL_DIR.mkdir(parents=True, exist_ok=True)
        
        if not config.VECTORIZER_PATH.exists():
            with open(config.VECTORIZER_PATH, 'wb') as f:
                pickle.dump(DummyVectorizer(), f)
            print(f"✓ Created dummy vectorizer at {config.VECTORIZER_PATH}")
        
        if not config.MODEL_PATH.exists():
            with open(config.MODEL_PATH, 'wb') as f:
                pickle.dump(DummyModel(), f)
            print(f"✓ Created dummy model at {config.MODEL_PATH}")
    
    except Exception as e:
        print(f"⚠ Could not create dummy model files: {e}")
