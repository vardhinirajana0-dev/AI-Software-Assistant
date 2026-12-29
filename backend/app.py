
from flask import Flask, jsonify, request
from flask_cors import CORS
from google import genai
from dotenv import load_dotenv
import os
import ast
import re
import symtable
import builtins

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)


# ---------------- GEMINI CLIENT ----------------

def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key not found. Check backend .env file.")

    return genai.Client(api_key=api_key)


# ---------------- COMMON AI FUNCTION ----------------

def generate_ai_response(prompt):
    client = get_gemini_client()

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    return response.text


# ---------------- HOME ROUTE ----------------

@app.route("/")
def home():
    return jsonify({
        "message": "AI Software Development Assistant is running!",
        "status": "success"
    })


# ---------------- HEALTH CHECK ----------------

@app.route("/api/health")
def health():
    return jsonify({
        "status": "healthy",
        "project": "AI Software Development Assistant",
        "backend": "Flask"
    })


# ---------------- BUG DETECTOR ----------------

@app.route("/api/bug-detector", methods=["POST"])
def bug_detector():

    data = request.get_json(silent=True) or {}
    code = data.get("code", "")

    if not isinstance(code, str) or not code.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter Python code.",
            "errors": [],
            "suggestions": []
        }), 400

    suggestions = []

    # 1. Python syntax error detection
    try:
        tree = ast.parse(code)

    except SyntaxError as error:

        error_message = error.msg
        suggestion = "Check the Python syntax near this line."

        if "expected ':'" in error_message:
            suggestion = (
                "Add a colon (:) at the end of the function definition "
                "or control statement."
            )

        elif "was never closed" in error_message:
            suggestion = "Check and close the missing bracket or parenthesis."

        elif "unterminated string literal" in error_message:
            suggestion = "Close the string with the matching quotation mark."

        elif "unexpected indent" in error_message:
            suggestion = "Remove unnecessary indentation and check the code structure."

        elif "expected an indented block" in error_message:
            suggestion = "Add an indented statement inside the code block."

        elif "invalid syntax" in error_message:
            suggestion = "Check the Python syntax near this line."

        return jsonify({
            "status": "success",
            "message": "Python syntax error found.",
            "errors": [{
                "line": error.lineno,
                "details": error_message
            }],
            "suggestions": [{
                "line": error.lineno,
                "details": suggestion
            }]
        })

    # 2. Undefined variable detection
    try:
        symbol_table = symtable.symtable(code, "<string>", "exec")
        builtin_names = set(dir(builtins))

        def check_scope(scope):

            for symbol in scope.get_symbols():

                if (
                    symbol.is_referenced()
                    and symbol.is_global()
                    and not symbol.is_assigned()
                    and symbol.get_name() not in builtin_names
                ):

                    variable_name = symbol.get_name()

                    # Find the line where the variable is used
                    line_number = None

                    for node in ast.walk(tree):
                        if (
                            isinstance(node, ast.Name)
                            and isinstance(node.ctx, ast.Load)
                            and node.id == variable_name
                        ):
                            line_number = node.lineno
                            break

                    suggestions.append({
                        "line": line_number,
                        "details": (
                            f"'{variable_name}' may be an undefined variable. "
                            "Check its spelling or define it before use."
                        )
                    })

            for child in scope.get_children():
                check_scope(child)

        check_scope(symbol_table)

    except Exception as error:
        print("UNDEFINED VARIABLE CHECK ERROR:", repr(error), flush=True)

    # 3. Division by zero detection for direct zero divisors
    for node in ast.walk(tree):

        if (
            isinstance(node, ast.BinOp)
            and isinstance(node.op, (ast.Div, ast.FloorDiv, ast.Mod))
            and isinstance(node.right, ast.Constant)
            and isinstance(node.right.value, (int, float))
            and not isinstance(node.right.value, bool)
            and node.right.value == 0
        ):
            suggestions.append({
                "line": node.lineno,
                "details": (
                    "Division or modulo by zero detected. "
                    "Check the divisor before performing this operation."
                )
            })

    # 4. Common coding issue detection
    lines = code.splitlines()

    for number, line in enumerate(lines, start=1):

        stripped = line.strip()

        if line.rstrip() != line:
            suggestions.append({
                "line": number,
                "details": "Remove unnecessary trailing spaces."
            })

        if stripped == "except:":
            suggestions.append({
                "line": number,
                "details": "Use a specific exception instead of a bare except."
            })

        if re.search(r"==\s*(True|False)\b", stripped):
            suggestions.append({
                "line": number,
                "details": (
                    "Use a direct Boolean condition instead of "
                    "== True or == False."
                )
            })

        if "TODO" in stripped:
            suggestions.append({
                "line": number,
                "details": "This TODO comment indicates unfinished work."
            })

    # 5. Possibly unused variable detection
    for node in ast.walk(tree):

        if isinstance(node, ast.Assign):

            for target in node.targets:

                if isinstance(target, ast.Name):

                    variable = target.id

                    if variable != "_":

                        occurrences = len(
                            re.findall(
                                r"\b" + re.escape(variable) + r"\b",
                                code
                            )
                        )

                        if occurrences == 1:
                            suggestions.append({
                                "line": node.lineno,
                                "details": (
                                    f"Variable '{variable}' may be unused."
                                )
                            })

    message = (
        "Code analyzed. Suggestions found!"
        if suggestions else "No common issues detected."
    )

    return jsonify({
        "status": "success",
        "message": message,
        "errors": [],
        "suggestions": suggestions
    })


# ---------------- AI CODE GENERATOR ----------------

@app.route("/api/code-generator", methods=["POST"])
def code_generator():

    data = request.get_json(silent=True) or {}
    prompt = data.get("prompt", "")

    if not isinstance(prompt, str) or not prompt.strip():
        return jsonify({
            "status": "error",
            "message": "Please describe the code you want to generate."
        }), 400

    try:
        ai_prompt = (
            "You are an expert Python programming assistant. "
            "Generate beginner-friendly, correct and readable Python code. "
            "Explain the code briefly after generating it.\n\n"
            "User request:\n" + prompt
        )

        generated_code = generate_ai_response(ai_prompt)

        return jsonify({
            "status": "success",
            "generated_code": generated_code
        })

    except Exception as error:
        print("CODE GENERATOR ERROR:", repr(error), flush=True)

        return jsonify({
            "status": "error",
            "message": "Code generation failed. Please try again.",
            "details": str(error)
        }), 500


# ---------------- AI CODE EXPLAINER ----------------

@app.route("/api/code-explainer", methods=["POST"])
def code_explainer():

    data = request.get_json(silent=True) or {}
    code = data.get("code", "")

    if not isinstance(code, str) or not code.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter code to explain."
        }), 400

    try:
        prompt = (
            "You are a programming teacher. Explain the following "
            "Python code in simple English. Explain its purpose, "
            "important variables and functions, and each line "
            "step by step. Include an example output if possible.\n\n"
            "Code:\n" + code
        )

        explanation = generate_ai_response(prompt)

        return jsonify({
            "status": "success",
            "explanation": explanation
        })

    except Exception as error:
        print("CODE EXPLAINER ERROR:", repr(error), flush=True)

        return jsonify({
            "status": "error",
            "message": "Code explanation failed. Please try again.",
            "details": str(error)
        }), 500


# ---------------- AI CODE OPTIMIZER ----------------

@app.route("/api/code-optimizer", methods=["POST"])
def code_optimizer():

    data = request.get_json(silent=True) or {}
    code = data.get("code", "")

    if not isinstance(code, str) or not code.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter code to optimize."
        }), 400

    try:
        prompt = (
            "You are an expert Python code optimizer. "
            "Analyze the following Python code. "
            "Improve readability, efficiency and maintainability. "
            "Preserve the original functionality. "
            "Return the optimized code first, followed by a "
            "clear explanation of the improvements.\n\n"
            "Original code:\n" + code
        )

        optimized_code = generate_ai_response(prompt)

        return jsonify({
            "status": "success",
            "optimized_code": optimized_code
        })

    except Exception as error:
        print("CODE OPTIMIZER ERROR:", repr(error), flush=True)

        return jsonify({
            "status": "error",
            "message": "Code optimization failed. Please try again.",
            "details": str(error)
        }), 500


# ---------------- AI TEST CASE GENERATOR ----------------

@app.route("/api/test-case-generator", methods=["POST"])
def test_case_generator():

    data = request.get_json(silent=True) or {}
    code = data.get("code", "")

    if not isinstance(code, str) or not code.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter Python code."
        }), 400

    try:
        prompt = f"""
        You are an expert Python software tester.

        Analyze the following Python code and generate useful test cases.

        Include:
        1. Normal test cases
        2. Edge cases
        3. Boundary cases
        4. Invalid input cases, where applicable

        For every test case provide:
        - Test case number
        - Input
        - Expected output
        - Short explanation

        Do not execute the code.
        Clearly mention assumptions if needed.

        Python Code:
        {code}
        """

        test_cases = generate_ai_response(prompt)

        return jsonify({
            "status": "success",
            "test_cases": test_cases
        })

    except Exception as error:
        print("TEST CASE GENERATOR ERROR:", repr(error), flush=True)

        return jsonify({
            "status": "error",
            "message": "Test case generation failed. Please try again.",
            "details": str(error)
        }), 500


# ---------------- AI CODE REVIEWER ----------------

@app.route("/api/code-reviewer", methods=["POST"])
def code_reviewer():

    data = request.get_json(silent=True) or {}
    code = data.get("code", "")

    if not isinstance(code, str) or not code.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter Python code."
        }), 400

    try:
        prompt = f"""
        You are an expert Python code reviewer.

        Review the following Python code carefully.

        Provide the review in these sections:

        1. Code Quality
        2. Errors and Potential Bugs
        3. Readability and Maintainability
        4. Best Practice Suggestions
        5. Security Considerations, if applicable
        6. Improved Code

        Explain each point in simple English.
        Preserve the original functionality in the improved code.
        If no issues are found, clearly mention that.

        Python Code:
        {code}
        """

        review = generate_ai_response(prompt)

        return jsonify({
            "status": "success",
            "review": review
        })

    except Exception as error:
        print("CODE REVIEWER ERROR:", repr(error), flush=True)

        return jsonify({
            "status": "error",
            "message": "Code review failed. Please try again.",
            "details": str(error)
        }), 500


# ---------------- RUN FLASK SERVER ----------------

if __name__ == "__main__":
    app.run(debug=True, port=5000)
