"""
Main Scanner Module

Orchestrates vulnerability detection by combining:
1. Rule-based static analysis
2. ML-based detection
3. Vulnerability definitions from database

Returns comprehensive scan results with summaries.
"""

from typing import Dict, List, Any
from sqlalchemy.orm import Session
from core import rules_engine, ml_model, severity_classifier
from db.models import VulnerabilityDefinition


def scan_code(language: str, code: str, db: Session) -> Dict[str, Any]:
    """
    Perform complete code analysis combining rules and ML.
    
    Args:
        language: Programming language (python, javascript, java, cpp, csharp, php, ruby, go)
        code: Source code to analyze
        db: Database session for looking up vulnerability definitions
    
    Returns:
        Dictionary with:
        {
            "summary": {"total": int, "high": int, "medium": int, "low": int},
            "vulnerabilities": [
                {
                    "type": str,
                    "severity": str,
                    "line": int or None,
                    "snippet": str or None,
                    "description": str,
                    "suggested_fix": str
                },
                ...
            ]
        }
    """
    
    # Step 1: Run rule-based checks
    rule_findings = rules_engine.run_rule_checks(language, code)
    
    # Step 2: Run ML-based checks
    ml_findings = ml_model.run_ml_checks(language, code)
    
    # Step 3: Merge findings and remove duplicates
    all_findings = _merge_findings(rule_findings, ml_findings)
    
    # Step 4: Load vulnerability definitions from database
    vuln_definitions = _load_vulnerability_definitions(db)
    
    # Step 5: Enrich findings with descriptions and fixes
    enriched_vulnerabilities = []
    
    for finding in all_findings:
        vuln_def = vuln_definitions.get(finding.type)
        
        if vuln_def:
            description = vuln_def["description"]
            suggested_fix = vuln_def["fix"]
            severity = vuln_def["severity"]
        else:
            # Fallback if no definition found
            description = f"{finding.type} vulnerability detected in code."
            suggested_fix = "Review and remediate this security issue according to best practices."
            severity = severity_classifier.get_severity(finding.type)
        
        enriched_vulnerabilities.append({
            "type": finding.type,
            "severity": severity,
            "line": finding.line,
            "snippet": finding.snippet,
            "description": description,
            "suggested_fix": suggested_fix
        })
    
    # Step 6: Compute summary statistics
    summary = _compute_summary(enriched_vulnerabilities)
    
    return {
        "summary": summary,
        "vulnerabilities": enriched_vulnerabilities
    }


def _merge_findings(rule_findings: List, ml_findings: List) -> List:
    """
    Merge findings from rules and ML, removing duplicates.
    
    Two findings are considered duplicates if they have:
    - Same type
    - Same line number
    
    Args:
        rule_findings: Findings from rules engine
        ml_findings: Findings from ML model
    
    Returns:
        Merged list of unique findings
    """
    seen = set()
    merged = []
    
    for finding in rule_findings + ml_findings:
        # Create a unique key for deduplication
        key = (finding.type, finding.line)
        
        if key not in seen:
            seen.add(key)
            merged.append(finding)
    
    return merged


def _load_vulnerability_definitions(db: Session) -> Dict[str, Dict[str, str]]:
    """
    Load vulnerability definitions from database.
    
    Args:
        db: Database session
    
    Returns:
        Dictionary mapping vulnerability type to its definition:
        {
            "SQL Injection": {
                "description": "...",
                "fix": "...",
                "severity": "High"
            },
            ...
        }
    """
    definitions = {}
    
    try:
        vuln_defs = db.query(VulnerabilityDefinition).all()
        
        for vuln_def in vuln_defs:
            definitions[vuln_def.type] = {
                "description": vuln_def.default_description,
                "fix": vuln_def.default_fix,
                "severity": vuln_def.severity
            }
    
    except Exception as e:
        print(f"⚠ Error loading vulnerability definitions: {e}")
    
    return definitions


def _compute_summary(vulnerabilities: List[Dict[str, Any]]) -> Dict[str, int]:
    """
    Compute summary statistics from vulnerabilities list.
    
    Args:
        vulnerabilities: List of vulnerability dictionaries
    
    Returns:
        Dictionary with counts:
        {
            "total": int,
            "high": int,
            "medium": int,
            "low": int
        }
    """
    summary = {
        "total": len(vulnerabilities),
        "high": 0,
        "medium": 0,
        "low": 0
    }
    
    for vuln in vulnerabilities:
        severity = vuln["severity"].lower()
        if severity == "high":
            summary["high"] += 1
        elif severity == "medium":
            summary["medium"] += 1
        elif severity == "low":
            summary["low"] += 1
    
    return summary
