import ast
import re
import json
import os
import requests
from pygments.lexers import get_lexer_by_name, ClassNotFound

try:
    from radon.complexity import cc_visit
    from radon.metrics import mi_visit, mi_rank
    from radon.raw import analyze as radon_analyze
    HAS_RADON = True
except ImportError:
    HAS_RADON = False

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "allam-2-7b"


def _get_api_key():
    return os.environ.get('GROQ_API_KEY', '')


def _groq_chat(messages, temperature=0.3, max_tokens=2048):
    api_key = _get_api_key()
    if not api_key:
        return None
    try:
        resp = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            },
            timeout=30,
        )
        if resp.status_code == 200:
            data = resp.json()
            return data["choices"][0]["message"]["content"]
        return None
    except Exception:
        return None


def _detect_language(code):
    try:
        lexer = get_lexer_by_name(code.strip()[:100])
        return lexer.aliases[0] if lexer.aliases else 'unknown'
    except ClassNotFound:
        pass
    if re.search(r'\bdef\s+\w+\s*\(', code) or 'import ' in code:
        return 'python'
    if re.search(r'\bfunction\s+\w+|=>\s*\{', code):
        return 'javascript'
    if re.search(r'\bpublic\s+class\b|\bSystem\.out', code):
        return 'java'
    return 'unknown'


def explain_code(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are an expert code analyst. Explain the given code in detail. Describe what it does, its structure, functions, classes, dependencies, and any notable patterns. Be concise but thorough."},
        {"role": "user", "content": f"Explain the following {language} code:\n\n```{language}\n{code}\n```"}
    ])
    if ai_result:
        return {"language": language, "explanation": ai_result, "source": "ai"}
    return {"language": language, "explanation": "AI service unavailable. Please check API configuration.", "source": "fallback"}


def find_bugs(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are an expert code reviewer. Analyze the code for bugs, errors, and potential issues. Return a JSON array of bugs found. Each bug should have: line (number or estimated), code (the problematic line), issue (description), and severity (critical/warning/info). If no bugs found, return empty array."},
        {"role": "user", "content": f"Find bugs in this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"bugs_found\": number, \"bugs\": [{{\"line\": number, \"code\": string, \"issue\": string, \"severity\": string}}]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "bugs_found": 0, "bugs": [], "ai_analysis": ai_result, "source": "ai"}
    return {"language": language, "bugs_found": 0, "bugs": [], "source": "fallback"}


def fix_bugs(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are an expert developer. Analyze the code, identify bugs, and provide fixed code with explanations. Return JSON with the fixes applied."},
        {"role": "user", "content": f"Fix bugs in this {language} code and return the corrected version:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"fixed_code\": string, \"fixes\": [{{\"line\": number, \"issue\": string, \"suggestion\": string}}], \"explanation\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "fixed_code": code, "fixes": [], "explanation": ai_result, "source": "ai"}
    return {"language": language, "fixed_code": code, "fixes": [], "explanation": "AI service unavailable.", "source": "fallback"}


def optimize_code(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a performance optimization expert. Analyze the code and suggest specific optimizations. Return JSON with optimized code and suggestions."},
        {"role": "user", "content": f"Optimize this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"optimized_code\": string, \"optimizations\": [{{\"line\": number, \"code\": string, \"suggestion\": string}}], \"explanation\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "optimizations": [], "ai_suggestion": ai_result, "source": "ai"}
    return {"language": language, "optimizations_count": 0, "optimizations": [], "source": "fallback"}


def generate_comments(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a documentation expert. Generate comprehensive comments and docstrings for the given code. Return the code with comments added."},
        {"role": "user", "content": f"Add comments and docstrings to this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"commented_code\": string, \"comments_added\": number, \"explanation\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "comments_generated": 0, "ai_result": ai_result, "source": "ai"}
    return {"language": language, "comments_generated": 0, "comments": [], "source": "fallback"}


def generate_documentation(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a technical documentation writer. Generate comprehensive markdown documentation for the given code including overview, functions, classes, usage examples, and API references where applicable."},
        {"role": "user", "content": f"Generate documentation for this {language} code:\n\n```{language}\n{code}\n```\n\nReturn the documentation in markdown format."}
    ])
    if ai_result:
        return {"language": language, "documentation": ai_result, "format": "markdown", "source": "ai"}
    return {"language": language, "documentation": "AI service unavailable.", "format": "markdown", "source": "fallback"}


def generate_test_cases(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a QA engineer. Generate comprehensive test cases for the given code. Include unit tests, edge cases, and boundary conditions. Return well-structured test code."},
        {"role": "user", "content": f"Generate test cases for this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"test_code\": string, \"tests_count\": number, \"description\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "tests_count": 0, "test_code": ai_result, "source": "ai"}
    return {"language": language, "tests_count": 0, "tests": [], "source": "fallback"}


def generate_sql_query(description):
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a SQL expert. Generate optimized SQL queries based on natural language descriptions. Include proper indexing hints and explain the query."},
        {"role": "user", "content": f"Generate a SQL query for: {description}\n\nReturn JSON: {{\"queries\": [{{\"query\": string, \"explanation\": string, \"type\": string}}]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["description"] = description
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"description": description, "queries": [{"query": "", "explanation": ai_result, "type": "GENERAL"}], "source": "ai"}
    return {"description": description, "queries": [], "source": "fallback"}


def explain_error(error_message):
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a debugging expert. Analyze the error message, explain what caused it, and provide step-by-step solutions to fix it. Be specific and actionable."},
        {"role": "user", "content": f"Explain this error and how to fix it:\n\n{error_message}\n\nReturn JSON: {{\"detected_error\": string, \"explanation\": string, \"solution\": string, \"code_example\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["error_message"] = error_message
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"error_message": error_message, "explanation": ai_result, "solution": "See explanation above.", "source": "ai"}
    return {"error_message": error_message, "explanation": "AI service unavailable.", "solution": "", "source": "fallback"}


def detect_security_issues(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a cybersecurity expert. Analyze the code for security vulnerabilities including injection attacks, authentication issues, data exposure, insecure configurations, and OWASP Top 10 vulnerabilities. Return detailed findings with severity levels."},
        {"role": "user", "content": f"Analyze security issues in this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"issues_found\": number, \"high_risk\": number, \"medium_risk\": number, \"low_risk\": number, \"issues\": [{{\"line\": number, \"code\": string, \"severity\": string, \"issue\": string, \"fix\": string}}]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "issues_found": 0, "ai_analysis": ai_result, "source": "ai"}
    return {"language": language, "issues_found": 0, "high_risk": 0, "medium_risk": 0, "low_risk": 0, "issues": [], "source": "fallback"}


def code_quality_score(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a code quality expert. Evaluate the code on multiple dimensions: readability, maintainability, performance, security, testing, and documentation. Provide a score out of 100 with detailed breakdown."},
        {"role": "user", "content": f"Rate the quality of this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"score\": number, \"grade\": string, \"breakdown\": {{\"readability\": number, \"maintainability\": number, \"performance\": number, \"security\": number, \"documentation\": number}}, \"strengths\": [string], \"weaknesses\": [string], \"recommendations\": [string]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "score": 50, "grade": "C", "ai_analysis": ai_result, "source": "ai"}
    return {"language": language, "score": 0, "grade": "N/A", "source": "fallback"}


def complexity_analysis(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a software complexity analyst. Analyze the code complexity including cyclomatic complexity, cognitive complexity, maintainability index, and technical debt. Provide actionable recommendations."},
        {"role": "user", "content": f"Analyze complexity of this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"total_complexity\": number, \"average_complexity\": number, \"risk_assessment\": string, \"functions\": [{{\"name\": string, \"complexity\": number, \"rank\": string}}], \"maintainability_index\": number, \"recommendations\": [string]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "ai_analysis": ai_result, "source": "ai"}
    return {"language": language, "total_complexity": 0, "source": "fallback"}


def ai_code_review(code, language=None):
    if not language:
        language = _detect_language(code)
    ai_result = _groq_chat([
        {"role": "system", "content": "You are a senior code reviewer. Perform a comprehensive code review covering: bugs, security, performance, readability, best practices, and architecture. Provide a summary, detailed findings, and actionable recommendations."},
        {"role": "user", "content": f"Review this {language} code:\n\n```{language}\n{code}\n```\n\nReturn JSON: {{\"summary\": string, \"quality_score\": number, \"grade\": string, \"bugs\": [{{\"severity\": string, \"issue\": string, \"line\": number, \"fix\": string}}], \"security\": [{{\"severity\": string, \"issue\": string, \"line\": number, \"fix\": string}}], \"performance\": [{{\"issue\": string, \"suggestion\": string}}], \"best_practices\": [string], \"recommendations\": [string]}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["language"] = language
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"language": language, "summary": ai_result, "source": "ai"}
    return {"language": language, "summary": "AI service unavailable.", "source": "fallback"}


def generate_code(description, language):
    ai_result = _groq_chat([
        {"role": "system", "content": f"You are an expert programmer. Generate clean, working {language} code based on the user's description. Include proper error handling, comments, and follow best practices. Return ONLY the code, no markdown fences, no explanations."},
        {"role": "user", "content": f"Generate {language} code for: {description}"}
    ])
    if ai_result:
        cleaned = ai_result.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        return {"language": language, "description": description, "generated_code": cleaned.strip(), "source": "ai"}
    return {"language": language, "description": description, "generated_code": "", "source": "fallback"}


def convert_code(code, from_lang, to_lang):
    ai_result = _groq_chat([
        {"role": "system", "content": f"You are a multi-language programming expert. Convert code from {from_lang} to {to_lang}. Preserve functionality, use idiomatic patterns for the target language, and add notes about any manual adjustments needed."},
        {"role": "user", "content": f"Convert this {from_lang} code to {to_lang}:\n\n```{from_lang}\n{code}\n```\n\nReturn JSON: {{\"converted_code\": string, \"notes\": string, \"confidence\": string}}"}
    ])
    if ai_result:
        try:
            parsed = json.loads(ai_result.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
            parsed["original_language"] = from_lang
            parsed["target_language"] = to_lang
            parsed["source"] = "ai"
            return parsed
        except (json.JSONDecodeError, AttributeError):
            return {"original_language": from_lang, "target_language": to_lang, "converted_code": ai_result, "source": "ai"}
    return {"original_language": from_lang, "target_language": to_lang, "converted_code": "// Conversion not available. AI service unavailable.", "source": "fallback"}
