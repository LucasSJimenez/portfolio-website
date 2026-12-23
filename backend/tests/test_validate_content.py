from pathlib import Path

import pytest

from app.validate_content import main

VALID = """---
id: my-project
title: My Project
summary: A summary
category: Data Science
tags: [python]
date: 2024-01-01
---
Body text
"""


def test_valid_directory_exits_zero(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    (tmp_path / "a.md").write_text(VALID, encoding="utf-8")
    assert main([str(tmp_path)]) == 0
    assert "1 valid" in capsys.readouterr().out


def test_invalid_file_is_reported_and_exits_nonzero(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    (tmp_path / "a.md").write_text(VALID, encoding="utf-8")
    (tmp_path / "bad.md").write_text(VALID.replace("title: My Project\n", ""), encoding="utf-8")
    assert main([str(tmp_path)]) == 1
    assert "bad.md: title" in capsys.readouterr().err


def test_missing_directory_exits_nonzero(tmp_path: Path) -> None:
    assert main([str(tmp_path / "nope")]) == 1
