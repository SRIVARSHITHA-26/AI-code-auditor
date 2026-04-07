"""
Severity Classifier

Maps vulnerability types to severity levels (High, Medium, Low)
"""

from typing import Dict

# Severity mapping for vulnerability types
SEVERITY_MAP: Dict[str, str] = {
    "SQL Injection": "High",
    "XSS": "High",
    "Broken Authentication": "High",
    "Buffer Overflow": "High",
    "Insecure API": "Medium",
    "Dangerous Function": "Low",
}


def get_severity(vulnerability_type: str) -> str:
    """
    Get the severity level for a given vulnerability type.
    
    Args:
        vulnerability_type: The type of vulnerability
    
    Returns:
        Severity level: "High", "Medium", or "Low"
        Defaults to "Medium" if type is not found
    """
    return SEVERITY_MAP.get(vulnerability_type, "Medium")


def classify_severity(vulnerability_type: str, override_severity: str = None) -> str:
    """
    Classify severity with optional override from database definitions.
    
    Args:
        vulnerability_type: The type of vulnerability
        override_severity: Optional severity override from VulnerabilityDefinition
    
    Returns:
        The final severity level
    """
    if override_severity:
        return override_severity
    
    return get_severity(vulnerability_type)
