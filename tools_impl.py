import ast
import operator
import math
from urllib.parse import urlsplit

OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
       ast.Div: operator.truediv, ast.FloorDiv: operator.floordiv,
       ast.Mod: operator.mod, ast.Pow: operator.pow}

def calculate(expression: str) -> str:
    try:
        if len(expression) > 300:
            raise ValueError('Expression too long')
        def visit(node):
            if isinstance(node, ast.Constant) and type(node.value) in (int, float):
                value = node.value
            elif isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
                value = visit(node.operand) * (-1 if isinstance(node.op, ast.USub) else 1)
            elif isinstance(node, ast.BinOp) and type(node.op) in OPS:
                a, b = visit(node.left), visit(node.right)
                if isinstance(node.op, ast.Pow) and abs(b) > 100:
                    raise ValueError('Exponent too large')
                value = OPS[type(node.op)](a, b)
            else:
                raise ValueError('Only arithmetic is supported')
            if type(value) not in (int, float) or abs(value) > 10**100 or not math.isfinite(value):
                raise ValueError('Result outside supported range')
            return value
        return str(visit(ast.parse(expression.strip(), mode='eval').body))
    except (ValueError, SyntaxError, ArithmeticError, RecursionError) as exc:
        return f'ERROR: {exc}'

def format_search_results(results) -> str:
    if not results:
        return "ERROR: No search results found."
    formatted = []
    for result in results:
        raw_url = result.get("href") or ""
        try:
            parsed = urlsplit(raw_url)
            valid = parsed.scheme in ("http", "https") and bool(parsed.hostname)
        except ValueError:
            valid = False
        source = raw_url if valid else "[Source URL unavailable: provider returned a relative or invalid URL]"
        formatted.append(f"{result.get('title', '')}\n{result.get('body', '')}\nURL: {source}")
    return "\n\n".join(formatted)


def search_web(query: str) -> str:
    try:
        from ddgs import DDGS
        results = DDGS(timeout=15).text(query, max_results=4)
        return format_search_results(results)
    except Exception as exc:
        return f'ERROR: Search unavailable ({type(exc).__name__}).'
