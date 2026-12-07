"""Render an email-ready weekly report from JSON on stdin (Python standard library)."""

import argparse
from html import escape
import json
from pathlib import Path
from string import Template
import sys


def require_array(value, field):
    if not isinstance(value, list) or not value:
        raise ValueError(f"{field} 必须是非空数组")
    return value


def require_text(value, field):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{field} 必须是非空文本")
    return value.strip()


def render_report(sections):
    html = []
    plain = []

    def heading(title, level, size):
        title = require_text(title, "heading")
        html.append(f'<h{level} style="font-size:{size}px;margin:18px 0 8px">{escape(title)}</h{level}>')
        if plain:
            plain.append("")
        plain.append(title)

    for section in require_array(sections, "章节"):
        heading(section["heading"], 2, 20)
        for group in require_array(section["groups"], "groups"):
            if "heading" in group:
                heading(group["heading"], 3, 16)
            html.append('<ol style="margin:0;padding-left:2em">')
            for number, item in enumerate(require_array(group["items"], "items"), 1):
                title = require_text(item["text"], "text")
                details = item.get("details", [])
                if not isinstance(details, list):
                    raise ValueError("details 必须是文本数组")
                label = escape(title)
                if details:
                    label = f"<strong>{label}</strong>"
                html.append(f'<li style="margin:5px 0">{label}')
                plain.append(f"{number}. {title}")
                if details:
                    html.append('<ul style="margin:3px 0;padding-left:1.6em">')
                    for detail in details:
                        line = require_text(detail, "details 中的事项")
                        html.append(f"<li>{escape(line)}</li>")
                        plain.append(f"   • {line}")
                    html.append("</ul>")
                html.append("</li>")
            html.append("</ol>")

    template = Path(__file__).resolve().parents[1] / "assets" / "report.html"
    return Template(template.read_text(encoding="utf-8")).substitute(
        body="\n".join(html), plain=escape("\n".join(plain))
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        document = render_report(json.load(sys.stdin))
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(document, encoding="utf-8")
    except (ValueError, TypeError, KeyError, AttributeError, OSError) as error:
        parser.exit(1, f"生成周报失败：{error}\n")
    print(args.output.resolve())


if __name__ == "__main__":
    main()
