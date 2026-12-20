"""Pure helpers for log formatting and bounded tool selection."""

MAX_TOOL_RESULTS = 3


def text_content(content):
    """Extract visible answer text without modifying the underlying message."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "\n".join(
            block if isinstance(block, str) else block.get("text", "")
            for block in content
            if isinstance(block, str)
            or (isinstance(block, dict) and block.get("type") == "text")
        ).strip()
    return ""


def should_finalize(messages):
    """This research agent uses search first, then one calculator attempt."""
    results = [m for m in messages if getattr(m, "type", None) == "tool"]
    return (
        any(getattr(m, "name", None) == "calculator" for m in results)
        or len(results) >= MAX_TOOL_RESULTS
    )


def is_quota_error(exc):
    message = str(exc).lower()
    return any(term in message for term in ("429", "resource_exhausted", "quota exceeded"))
