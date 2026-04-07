"""
Rules Engine for Static Code Analysis

This module implements pattern-based vulnerability detection using regex
and simple static analysis for Python and JavaScript code.

Detects:
- SQL Injection
- XSS (Cross-Site Scripting)
- Dangerous Functions
- Insecure API Usage
"""

import re
from typing import List, Dict, Any, Optional


class Finding:
    """Represents a single security finding from the rules engine"""
    
    def __init__(self, type: str, line: Optional[int], snippet: Optional[str], 
                 rule_id: Optional[str] = None):
        self.type = type
        self.line = line
        self.snippet = snippet
        self.rule_id = rule_id
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "type": self.type,
            "line": self.line,
            "snippet": self.snippet,
            "rule_id": self.rule_id
        }


def run_rule_checks(language: str, code: str) -> List[Finding]:
    """
    Run all rule-based checks for the given language and code.
    
    Args:
        language: Programming language (python, javascript, java, cpp, csharp, php, ruby, go)
        code: Source code to analyze
    
    Returns:
        List of Finding objects
    """
    findings = []
    lang = language.lower()
    
    if lang == "python":
        findings.extend(_check_python_sql_injection(code))
        findings.extend(_check_python_dangerous_functions(code))
        findings.extend(_check_python_broken_auth(code))
    elif lang == "javascript":
        findings.extend(_check_javascript_xss(code))
        findings.extend(_check_javascript_dangerous_functions(code))
        findings.extend(_check_javascript_insecure_api(code))
    elif lang == "java":
        findings.extend(_check_java_sql_injection(code))
        findings.extend(_check_java_dangerous_functions(code))
        findings.extend(_check_java_broken_auth(code))
    elif lang in ["cpp", "c++"]:
        findings.extend(_check_cpp_buffer_overflow(code))
        findings.extend(_check_cpp_dangerous_functions(code))
        findings.extend(_check_cpp_memory_issues(code))
    elif lang in ["csharp", "c#"]:
        findings.extend(_check_csharp_sql_injection(code))
        findings.extend(_check_csharp_dangerous_functions(code))
        findings.extend(_check_csharp_broken_auth(code))
    elif lang == "php":
        findings.extend(_check_php_sql_injection(code))
        findings.extend(_check_php_dangerous_functions(code))
        findings.extend(_check_php_xss(code))
    elif lang == "ruby":
        findings.extend(_check_ruby_sql_injection(code))
        findings.extend(_check_ruby_dangerous_functions(code))
        findings.extend(_check_ruby_broken_auth(code))
    elif lang in ["go", "golang"]:
        findings.extend(_check_go_sql_injection(code))
        findings.extend(_check_go_dangerous_functions(code))
        findings.extend(_check_go_broken_auth(code))
    
    return findings


# ==================== PYTHON CHECKS ====================

def _check_python_sql_injection(code: str) -> List[Finding]:
    """
    Detect SQL injection patterns in Python code.
    
    Patterns detected:
    - cursor.execute("..." + variable)
    - cursor.execute(f"...{variable}...")
    - String concatenation in SQL queries
    """
    findings = []
    lines = code.split('\n')
    
    # Pattern 1: cursor.execute with string concatenation
    pattern1 = re.compile(r'\.execute\s*\(\s*["\'].*["\']\s*\+', re.IGNORECASE)
    
    # Pattern 2: cursor.execute with f-string containing variables
    pattern2 = re.compile(r'\.execute\s*\(\s*f["\'].*\{.*\}', re.IGNORECASE)
    
    # Pattern 3: String formatting in SQL
    pattern3 = re.compile(r'\.execute\s*\(.*\.format\s*\(', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern1.search(line) or pattern2.search(line) or pattern3.search(line):
            if 'execute' in line.lower():
                findings.append(Finding(
                    type="SQL Injection",
                    line=i,
                    snippet=line.strip(),
                    rule_id="PY-SQL-001"
                ))
    
    return findings


def _check_python_dangerous_functions(code: str) -> List[Finding]:
    """
    Detect use of dangerous functions in Python.
    
    Dangerous functions:
    - eval()
    - exec()
    - os.system()
    - subprocess.Popen() with shell=True
    - __import__()
    """
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\beval\s*\(', "Dangerous Function"),
        (r'\bexec\s*\(', "Dangerous Function"),
        (r'os\.system\s*\(', "Dangerous Function"),
        (r'subprocess\.(call|run|Popen).*shell\s*=\s*True', "Dangerous Function"),
        (r'\b__import__\s*\(', "Dangerous Function"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line, re.IGNORECASE):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="PY-DANGER-001"
                ))
                break  # Only report once per line
    
    return findings


def _check_python_broken_auth(code: str) -> List[Finding]:
    """
    Detect potential authentication issues in Python code.
    
    Patterns:
    - Hardcoded credentials
    - Weak password hashing
    """
    findings = []
    lines = code.split('\n')
    
    # Pattern: password = "something" (hardcoded password)
    pattern1 = re.compile(r'password\s*=\s*["\'][^"\']+["\']', re.IGNORECASE)
    
    # Pattern: api_key = "something"
    pattern2 = re.compile(r'(api[_-]?key|secret|token)\s*=\s*["\'][^"\']+["\']', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern1.search(line) and 'input' not in line.lower():
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="PY-AUTH-001"
            ))
        elif pattern2.search(line):
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="PY-AUTH-002"
            ))
    
    return findings


# ==================== JAVASCRIPT CHECKS ====================

def _check_javascript_xss(code: str) -> List[Finding]:
    """
    Detect XSS vulnerabilities in JavaScript code.
    
    Patterns:
    - innerHTML assignment with user input
    - document.write() with variables
    - jQuery html() with variables
    """
    findings = []
    lines = code.split('\n')
    
    # Pattern 1: element.innerHTML = variable
    pattern1 = re.compile(r'\.innerHTML\s*=\s*(?!["\'<])\w+', re.IGNORECASE)
    
    # Pattern 2: document.write(variable)
    pattern2 = re.compile(r'document\.write\s*\(\s*(?!["\'<])\w+', re.IGNORECASE)
    
    # Pattern 3: jQuery .html(variable)
    pattern3 = re.compile(r'\.html\s*\(\s*(?!["\'<])\w+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern1.search(line) or pattern2.search(line) or pattern3.search(line):
            findings.append(Finding(
                type="XSS",
                line=i,
                snippet=line.strip(),
                rule_id="JS-XSS-001"
            ))
    
    return findings


def _check_javascript_dangerous_functions(code: str) -> List[Finding]:
    """
    Detect use of dangerous functions in JavaScript.
    
    Dangerous functions:
    - eval()
    - Function() constructor
    - setTimeout/setInterval with string argument
    """
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\beval\s*\(', "Dangerous Function"),
        (r'new\s+Function\s*\(', "Dangerous Function"),
        (r'setTimeout\s*\(\s*["\']', "Dangerous Function"),
        (r'setInterval\s*\(\s*["\']', "Dangerous Function"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line, re.IGNORECASE):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="JS-DANGER-001"
                ))
                break
    
    return findings


def _check_javascript_insecure_api(code: str) -> List[Finding]:
    """
    Detect insecure API usage in JavaScript.
    
    Patterns:
    - fetch() or axios() with concatenated URLs
    - HTTP instead of HTTPS
    """
    findings = []
    lines = code.split('\n')
    
    # Pattern 1: fetch/axios with concatenated URL
    pattern1 = re.compile(r'(fetch|axios)\s*\(\s*["\'].*["\']\s*\+', re.IGNORECASE)
    
    # Pattern 2: HTTP URLs (not HTTPS)
    pattern2 = re.compile(r'(fetch|axios)\s*\(\s*["\']http://', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern1.search(line):
            findings.append(Finding(
                type="Insecure API",
                line=i,
                snippet=line.strip(),
                rule_id="JS-API-001"
            ))
        elif pattern2.search(line):
            findings.append(Finding(
                type="Insecure API",
                line=i,
                snippet=line.strip(),
                rule_id="JS-API-002"
            ))
    
    return findings


# ==================== JAVA CHECKS ====================

def _check_java_sql_injection(code: str) -> List[Finding]:
    """Detect SQL injection in Java code."""
    findings = []
    lines = code.split('\n')
    
    pattern1 = re.compile(r'\.execute(Query|Update)\s*\(\s*["\'].*["\']\s*\+', re.IGNORECASE)
    pattern2 = re.compile(r'String\s+\w+\s*=\s*["\']SELECT.*["\']\s*\+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern1.search(line) or pattern2.search(line):
            findings.append(Finding(
                type="SQL Injection",
                line=i,
                snippet=line.strip(),
                rule_id="JAVA-SQL-001"
            ))
    return findings


def _check_java_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in Java."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'Runtime\.getRuntime\s*\(\s*\)\.exec\s*\(', "Command Injection"),
        (r'ProcessBuilder\s*\(.*\)', "Command Injection"),
        (r'Class\.forName\s*\(', "Dangerous Function"),
        (r'ObjectInputStream\.readObject\s*\(', "Insecure Deserialization"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line, re.IGNORECASE):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="JAVA-DANGER-001"
                ))
                break
    return findings


def _check_java_broken_auth(code: str) -> List[Finding]:
    """Detect authentication issues in Java."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(password|secret|apiKey)\s*=\s*["\'][^"\'\n]+["\']', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="JAVA-AUTH-001"
            ))
    return findings


# ==================== C++ CHECKS ====================

def _check_cpp_buffer_overflow(code: str) -> List[Finding]:
    """Detect buffer overflow vulnerabilities in C++."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\bgets\s*\(', "Buffer Overflow"),
        (r'\bstrcpy\s*\(', "Buffer Overflow"),
        (r'\bstrcat\s*\(', "Buffer Overflow"),
        (r'\bsprintf\s*\(', "Buffer Overflow"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="CPP-BUFFER-001"
                ))
                break
    return findings


def _check_cpp_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in C++."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\bsystem\s*\(', "Command Injection"),
        (r'\bpopen\s*\(', "Command Injection"),
        (r'\bmalloc\s*\(', "Memory Management"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="CPP-DANGER-001"
                ))
                break
    return findings


def _check_cpp_memory_issues(code: str) -> List[Finding]:
    """Detect memory management issues in C++."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'\bdelete\s+\w+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="Memory Management",
                line=i,
                snippet=line.strip(),
                rule_id="CPP-MEM-001"
            ))
    return findings


# ==================== C# CHECKS ====================

def _check_csharp_sql_injection(code: str) -> List[Finding]:
    """Detect SQL injection in C# code."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'SqlCommand\s*\(\s*["\'].*["\']\s*\+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="SQL Injection",
                line=i,
                snippet=line.strip(),
                rule_id="CS-SQL-001"
            ))
    return findings


def _check_csharp_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in C#."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'Process\.Start\s*\(', "Command Injection"),
        (r'Assembly\.Load\s*\(', "Dangerous Function"),
        (r'BinaryFormatter\.Deserialize\s*\(', "Insecure Deserialization"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="CS-DANGER-001"
                ))
                break
    return findings


def _check_csharp_broken_auth(code: str) -> List[Finding]:
    """Detect authentication issues in C#."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(password|secret|apiKey)\s*=\s*["\'][^"\'\n]+["\']', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="CS-AUTH-001"
            ))
    return findings


# ==================== PHP CHECKS ====================

def _check_php_sql_injection(code: str) -> List[Finding]:
    """Detect SQL injection in PHP code."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(mysql_query|mysqli_query)\s*\(.*\$\w+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line) and '.' in line:
            findings.append(Finding(
                type="SQL Injection",
                line=i,
                snippet=line.strip(),
                rule_id="PHP-SQL-001"
            ))
    return findings


def _check_php_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in PHP."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\beval\s*\(', "Dangerous Function"),
        (r'\bexec\s*\(', "Command Injection"),
        (r'\bsystem\s*\(', "Command Injection"),
        (r'\bpassthru\s*\(', "Command Injection"),
        (r'\bunserialize\s*\(', "Insecure Deserialization"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="PHP-DANGER-001"
                ))
                break
    return findings


def _check_php_xss(code: str) -> List[Finding]:
    """Detect XSS vulnerabilities in PHP."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'echo\s+\$_(GET|POST|REQUEST)', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="XSS",
                line=i,
                snippet=line.strip(),
                rule_id="PHP-XSS-001"
            ))
    return findings


# ==================== RUBY CHECKS ====================

def _check_ruby_sql_injection(code: str) -> List[Finding]:
    """Detect SQL injection in Ruby code."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'where\s*\(\s*["\'].*#\{', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="SQL Injection",
                line=i,
                snippet=line.strip(),
                rule_id="RUBY-SQL-001"
            ))
    return findings


def _check_ruby_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in Ruby."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'\beval\s*\(', "Dangerous Function"),
        (r'\bsystem\s*\(', "Command Injection"),
        (r'\bexec\s*\(', "Command Injection"),
        (r'\b`.*`', "Command Injection"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="RUBY-DANGER-001"
                ))
                break
    return findings


def _check_ruby_broken_auth(code: str) -> List[Finding]:
    """Detect authentication issues in Ruby."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(password|secret|api_key)\s*=\s*["\'][^"\'\n]+["\']', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="RUBY-AUTH-001"
            ))
    return findings


# ==================== GO CHECKS ====================

def _check_go_sql_injection(code: str) -> List[Finding]:
    """Detect SQL injection in Go code."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(Query|Exec)\s*\(\s*["`].*["`]\s*\+', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="SQL Injection",
                line=i,
                snippet=line.strip(),
                rule_id="GO-SQL-001"
            ))
    return findings


def _check_go_dangerous_functions(code: str) -> List[Finding]:
    """Detect dangerous functions in Go."""
    findings = []
    lines = code.split('\n')
    
    dangerous_patterns = [
        (r'exec\.Command\s*\(', "Command Injection"),
        (r'os\.Exec\s*\(', "Command Injection"),
        (r'unsafe\.Pointer\s*\(', "Memory Safety"),
    ]
    
    for i, line in enumerate(lines, start=1):
        for pattern, vuln_type in dangerous_patterns:
            if re.search(pattern, line):
                findings.append(Finding(
                    type=vuln_type,
                    line=i,
                    snippet=line.strip(),
                    rule_id="GO-DANGER-001"
                ))
                break
    return findings


def _check_go_broken_auth(code: str) -> List[Finding]:
    """Detect authentication issues in Go."""
    findings = []
    lines = code.split('\n')
    
    pattern = re.compile(r'(password|secret|apiKey)\s*:=\s*["`][^"`\n]+["`]', re.IGNORECASE)
    
    for i, line in enumerate(lines, start=1):
        if pattern.search(line):
            findings.append(Finding(
                type="Broken Authentication",
                line=i,
                snippet=line.strip(),
                rule_id="GO-AUTH-001"
            ))
    return findings
