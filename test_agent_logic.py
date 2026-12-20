import unittest
from types import SimpleNamespace
from unittest.mock import patch
import sys
from agent_logic import text_content, should_finalize, is_quota_error
from tools_impl import calculate, search_web, format_search_results


class AgentLogicTests(unittest.TestCase):
    def test_extract_answer(self):
        self.assertEqual(text_content([{"type": "text", "text": "Answer", "extras": {"signature": "private metadata"}}]), "Answer")

    def test_start(self):
        self.assertFalse(should_finalize([]))

    def test_search_keeps_calculator_available(self):
        self.assertFalse(should_finalize([SimpleNamespace(type="tool", name="web_search")]))

    def test_calculator_allows_final_answer_only(self):
        self.assertTrue(should_finalize([SimpleNamespace(type="tool", name="calculator")]))

    def test_tool_budget(self):
        self.assertTrue(should_finalize([SimpleNamespace(type="tool", name="web_search")] * 3))

    def test_quota(self):
        self.assertTrue(is_quota_error(RuntimeError("429 RESOURCE_EXHAUSTED")))
        self.assertFalse(is_quota_error(RuntimeError("503 UNAVAILABLE")))

    def test_relative_search_url(self):
        result = format_search_results([{"title": "Example", "body": "Text", "href": "/go/123"}])
        self.assertIn("Source URL unavailable", result)
        self.assertNotIn("/go/123", result)

    def test_absolute_search_url(self):
        self.assertIn("https://example.com", format_search_results([{"href": "https://example.com"}]))

    def test_no_results(self):
        self.assertTrue(format_search_results([]).startswith("ERROR:"))

    def test_search_exception(self):
        fake = SimpleNamespace(DDGS=lambda **kwargs: SimpleNamespace(text=lambda *a, **kw: (_ for _ in ()).throw(TimeoutError())))
        with patch.dict(sys.modules, {"ddgs": fake}):
            self.assertTrue(search_web("test").startswith("ERROR:"))

    def test_calculator_error(self):
        self.assertIn("division by zero", calculate("10/0"))

    def test_marathon_math(self):
        self.assertEqual(calculate("17*42.195"), "717.315")


if __name__ == "__main__":
    unittest.main()
