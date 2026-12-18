#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""dsh-note 文档门禁（spec-helper §7 实现）。

默认运行快检（§7.1）＋结构检查（§7.2）；--full 另对账负向夹具（§7.4）。

检查项：
  flag-name            .WORK-STATUS 文件名不在允许词表（拼错即报错，不静默失效）
  flag-mutex           同一工作单元出现 ≥2 个标志
  flag-untracked       标志未被 git track（无 git 仓库时跳过该项）
  deadlink             markdown 链接目标不存在
  ghost-file           反引号内裸 .md 文件名全仓不存在（含 / 者视为外部安装文档，跳过）
  dangling-number      引用了已登记前缀编号但无处定义
  duplicate-definition 同一编号在两个文件各定义一遍
  number-drift         「N 项任务」声称数与 T 编号实际数不符（归档豁免，D-18）
  version-mismatch     package.json 版本／文档基线／git tag 不一致（条件触发）
  dangling-section     §n.m 引用在同文件无对应标题
  missing-header       docs/spec/*.md 顶部缺回索引链接
  empty-required       分册条目必填列为空
  bad-status-word      OPEN 状态列不在词表
  alias-invalid        别名映射的权威编号未定义

规则与豁免（详见 SPEC.md 维护规约）：
- 扫全仓 *.md（scripts/、.git、node_modules 除外）；
- 解析前剔除代码围栏（``` 与 ~~~），围栏内不是事实；
- 只认 SPEC.md「编号 → 文件」表登记的前缀；
- 定义判据：表格首列、清单/列表行首、行首加粗、「**任务编号**：xx」行；
- number-drift 豁免 docs/spec/archive/**——冻结归档声称不随现值重审（D-18）；
- 无 package.json 且无 git 时版本检查跳过。
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent

VOCAB_OPEN = {"修复中", "✅ 已修", "非问题", "收口", "关闭"}

REQ_COLUMNS = {
    "behavior-contracts.md": [1, 2],
    "behavior-changes.md": [1, 2, 3, 4],
    "security-redlines.md": [2, 3],
    "known-limitations.md": [1, 2],
}

WORK_STATUS_NAMES = {"WORKING.WORK-STATUS", "REVIEW.WORK-STATUS", "COMPLETE.WORK-STATUS"}
WORK_FLAG_RE = re.compile(r".*\.WORK[-_]STATUS$")

TABLE_FIRST_RE = re.compile(r"^\|\s*`?([A-Z]{1,4}-\d{1,4}|S\d{1,3})`?\s*\|")
LIST_DEF_RE = re.compile(
    r"^\s*(?:[-*]\s+)?(?:\[[ xX]?\]\s+)?\*{0,2}([A-Z]{1,4}-\d{1,4}|S\d{1,3})(?=[\s:：*]|$)"
)
TASKNO_RE = re.compile(r"\*\*任务编号\*\*\s*[:：]\s*(T-\d{1,4})")
VERSION_CLAIM_RE = re.compile(r"版本[/／]?tag[:：]\s*v?(\d+\.\d+\.\d+(?:-[\w.]+)?)")


def strip_fences(text):
    out = []
    in_fence = False
    for line in text.splitlines():
        s = line.strip()
        if not in_fence and (s.startswith("```") or s.startswith("~~~")):
            in_fence = True
            out.append("")
            continue
        if in_fence:
            if s.startswith("```") or s.startswith("~~~"):
                in_fence = False
            out.append("")
            continue
        out.append(line)
    return "\n".join(out)


def scan_md_files(root, skip_scripts=True):
    files = []
    for dirpath, dirnames, filenames in os.walk(root):
        rel = Path(dirpath).relative_to(root)
        parts = set(rel.parts)
        if ".git" in parts or "node_modules" in parts:
            dirnames[:] = []
            continue
        if skip_scripts and "scripts" in parts:
            dirnames[:] = []
            continue
        for fn in sorted(filenames):
            if fn.endswith(".md"):
                files.append(Path(dirpath) / fn)
    return sorted(files)


def read_texts(files):
    out = []
    for p in files:
        try:
            out.append((p, strip_fences(p.read_text(encoding="utf-8"))))
        except OSError as exc:
            print(f"warn: 无法读取 {p}: {exc}", file=sys.stderr)
    return out


def load_prefixes(root):
    spec_path = root / "SPEC.md"
    prefixes = set()
    if spec_path.exists():
        for line in strip_fences(spec_path.read_text(encoding="utf-8")).splitlines():
            m = re.match(r"^\|\s*([A-Z]{1,4})\s*\|", line)
            if m:
                prefixes.add(m.group(1))
    return prefixes


def make_token_re(prefixes):
    ps = "|".join(sorted(prefixes, key=lambda p: (-len(p), p)))
    return re.compile(r"(?<![A-Za-z0-9\-])(" + ps + r")(-\d{1,4})(?![0-9])")


def make_s_re(prefixes):
    if "S" not in prefixes:
        return None
    return re.compile(r"(?<![A-Za-z0-9\-])S(\d{1,3})(?![0-9])")


def registered(tok, prefixes):
    head = tok.split("-", 1)[0] if "-" in tok else re.match(r"[A-Z]+", tok).group(0)
    return head in prefixes


def definitions_of_line(line, prefixes):
    defs = []
    m = TABLE_FIRST_RE.match(line)
    if m and registered(m.group(1), prefixes):
        defs.append(m.group(1))
    m = LIST_DEF_RE.match(line)
    if m and registered(m.group(1), prefixes):
        defs.append(m.group(1))
    m = TASKNO_RE.search(line)
    if m:
        defs.append(m.group(1))
    return defs


def table_rows(text):
    rows = []
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("|") and s.endswith("|") and len(s) > 2:
            cells = [c.strip() for c in s[1:-1].split("|")]
            if cells and all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
                continue
            rows.append(cells)
    return rows


def load_alias_map(texts):
    alias = {}
    for path, text in texts:
        if path.name != "SPEC.md":
            continue
        for cells in table_rows(text):
            if len(cells) >= 2:
                a = cells[0].strip().strip("`")
                b = cells[1].strip().strip("`")
                if re.fullmatch(r"[A-Z]{1,4}-\d{1,4}", a) and re.fullmatch(r"[A-Z]{1,4}-\d{1,4}", b):
                    alias[a] = b
    return alias


def check_versions(texts, root):
    versions = {}
    pj = root / "package.json"
    if pj.exists():
        try:
            data = json.loads(pj.read_text(encoding="utf-8"))
            if isinstance(data.get("version"), str):
                versions["package.json"] = data["version"]
        except (OSError, ValueError):
            pass
    for path, text in texts:
        m = VERSION_CLAIM_RE.search(text)
        if m:
            versions[path.name] = m.group(1)
    try:
        r = subprocess.run(
            ["git", "describe", "--tags", "--exact-match"],
            cwd=str(root), capture_output=True, text=True, timeout=5,
        )
        if r.returncode == 0:
            versions["git-tag"] = r.stdout.strip().lstrip("v")
    except (OSError, subprocess.TimeoutExpired):
        pass
    vals = list(versions.values())
    if len(vals) >= 2 and len(set(vals)) > 1:
        return versions
    return None


def analyze(texts, prefixes, root):
    hits = []
    token_re = make_token_re(prefixes)
    s_re = make_s_re(prefixes)
    defs = {}

    for path, text in texts:
        for line in text.splitlines():
            for tok in definitions_of_line(line, prefixes):
                if tok in defs and defs[tok] != path:
                    hits.append((
                        "duplicate-definition",
                        str(path.relative_to(root)),
                        f"{tok}（另见 {defs[tok].relative_to(root)}）",
                    ))
                defs.setdefault(tok, path)

    refs = {}
    for path, text in texts:
        found = set()
        for m in token_re.finditer(text):
            found.add(m.group(1) + m.group(2))
        if s_re:
            for m in s_re.finditer(text):
                found.add("S" + m.group(1))
        refs[path] = found

    alias_map = load_alias_map(texts)
    for path, toks in refs.items():
        for tok in sorted(toks):
            if tok in alias_map:
                auth = alias_map[tok]
                if auth not in defs:
                    hits.append((
                        "alias-invalid",
                        str(path.relative_to(root)),
                        f"{tok} → {auth}（权威未定义）",
                    ))
            elif tok not in defs:
                hits.append(("dangling-number", str(path.relative_to(root)), tok))

    for path, text in texts:
        for m in re.finditer(r"\[[^\]]*\]\(([^)]*)\)", text):
            target = m.group(1).strip()
            if not target or target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            target = target.split("#")[0]
            if target and not (path.parent / target).resolve().exists():
                hits.append(("deadlink", str(path.relative_to(root)), target))

    all_basenames = {p.name for p, _ in texts}
    for path, text in texts:
        rel = path.relative_to(root)
        if rel.parts[:1] == ("work",):
            continue  # work/ 为时点工作记录，其中前向引用是计划而非事实（见 SPEC.md 豁免规则）
        for m in re.finditer(r"`([^`\n]+\.md)`", text):
            name = m.group(1)
            if "/" in name:
                continue
            if name not in all_basenames:
                hits.append(("ghost-file", str(rel), name))

    t_count = sum(1 for t in defs if t.startswith("T-"))
    for path, text in texts:
        rel = path.relative_to(root)
        # D-18：冻结归档的「N 项任务」声称不随全仓任务数现值重审。
        if rel.parts[:2] == ("docs", "spec") and "archive" in rel.parts:
            continue
        for m in re.finditer(r"(\d+)\s*项任务", text):
            if int(m.group(1)) != t_count:
                hits.append((
                    "number-drift",
                    str(path.relative_to(root)),
                    f"声称 {m.group(1)} 项，实际 T 编号 {t_count} 个",
                ))

    v = check_versions(texts, root)
    if v:
        hits.append((
            "version-mismatch",
            "-",
            "; ".join(f"{k}={x}" for k, x in sorted(v.items())),
        ))

    for path, text in texts:
        headings = set(re.findall(r"^#{1,6}\s+(\d+(?:\.\d+)*)", text, re.M))
        for m in re.finditer(r"§\s*(\d+(?:\.\d+)*)", text):
            num = m.group(1)
            if num not in headings and num.split(".")[0] not in headings:
                hits.append(("dangling-section", str(path.relative_to(root)), "§" + num))

    for path, text in texts:
        rel = path.relative_to(root)
        # 回索引页眉仅要求 docs/spec/ 直属分册；archive/** 豁免（spec-helper §11.2 豁免规则）。
        if len(rel.parts) == 3 and rel.parts[0] == "docs" and rel.parts[1] == "spec":
            head = "\n".join(text.splitlines()[:15])
            if not re.search(r"\[[^\]]+\]\((?:\.\./)+SPEC\.md\)", head):
                hits.append(("missing-header", str(rel), ""))

    for path, text in texts:
        name = path.name
        if name in REQ_COLUMNS:
            for cells in table_rows(text):
                first = cells[0].strip().strip("`")
                if not re.fullmatch(r"[A-Z]{1,4}-\d{1,4}", first):
                    continue
                for idx in REQ_COLUMNS[name]:
                    if idx >= len(cells) or not cells[idx].strip():
                        hits.append(("empty-required", str(path.relative_to(root)), f"{first} 第 {idx + 1} 列"))
        if name == "issue-ledger.md":
            for cells in table_rows(text):
                first = cells[0].strip().strip("`") if cells else ""
                if re.fullmatch(r"OPEN-\d{1,4}", first):
                    if len(cells) < 5 or not cells[4].strip():
                        hits.append(("empty-required", str(path.relative_to(root)), f"{first} 依据"))
                elif re.fullmatch(r"TBD-\d{1,4}", first):
                    if len(cells) < 4 or not cells[2].strip() or not cells[3].strip():
                        hits.append(("empty-required", str(path.relative_to(root)), f"{first} 缺什么条件/取证动作"))

    for path, text in texts:
        if path.name != "issue-ledger.md":
            continue
        for cells in table_rows(text):
            first = cells[0].strip().strip("`") if cells else ""
            if re.fullmatch(r"OPEN-\d{1,4}", first):
                status = cells[2].strip() if len(cells) > 2 else ""
                if status and status not in VOCAB_OPEN:
                    hits.append(("bad-status-word", str(path.relative_to(root)), f"{first} 状态「{status}」"))

    return hits, defs


def check_work_flags(root):
    """§11.3 工作状态标志快检：名字合法、单元内互斥、被 git track（无 git 时跳过 track）。
    目录即开关：work/ 不存在则不查。work/ 根与其每个子目录各算一个工作单元。"""
    hits = []
    work = root / "work"
    if not work.exists():
        return hits
    has_git = (root / ".git").exists()
    for dirpath, _dirnames, filenames in os.walk(work):
        d = Path(dirpath)
        for f in sorted(filenames):
            if WORK_FLAG_RE.match(f) and f not in WORK_STATUS_NAMES:
                hits.append(("flag-name", str((d / f).relative_to(root)), f))
        flags = sorted(f for f in filenames if f in WORK_STATUS_NAMES)
        if len(flags) >= 2:
            hits.append(("flag-mutex", str(d.relative_to(root)), "＋".join(flags)))
        if has_git:
            for f in flags:
                rel = (d / f).relative_to(root)
                r = subprocess.run(
                    ["git", "ls-files", "--error-unmatch", "--", str(rel)],
                    cwd=str(root), capture_output=True, timeout=5,
                )
                if r.returncode != 0:
                    hits.append(("flag-untracked", str(rel), ""))
    return hits


def run_fixtures(root, prefixes):
    fdir = root / "scripts" / "doc_guard_fixtures"
    if not fdir.exists():
        print("fixtures: 目录不存在，跳过")
        return True
    all_ok = True
    for case in sorted(p for p in fdir.iterdir() if p.is_dir()):
        expect_path = case / "expect.json"
        if not expect_path.exists():
            print(f"fixture {case.name}: FAIL（缺 expect.json）")
            all_ok = False
            continue
        expect = json.loads(expect_path.read_text(encoding="utf-8"))
        if expect.get("git"):
            with tempfile.TemporaryDirectory() as td:
                tmp = Path(td)
                for item in case.iterdir():
                    if item.is_dir():
                        shutil.copytree(item, tmp / item.name)
                    else:
                        shutil.copy2(item, tmp / item.name)
                subprocess.run(["git", "init", "-q"], cwd=tmp, capture_output=True, timeout=15)
                subprocess.run(["git", "add", "-A"], cwd=tmp, capture_output=True, timeout=15)
                for p in expect.get("untracked", []):
                    subprocess.run(["git", "reset", "-q", "--", p], cwd=tmp, capture_output=True, timeout=15)
                texts = read_texts(sorted(tmp.rglob("*.md")))
                hits, _ = analyze(texts, prefixes, tmp)
                hits += check_work_flags(tmp)
        else:
            texts = read_texts(sorted(case.rglob("*.md")))
            hits, _ = analyze(texts, prefixes, case)
            hits += check_work_flags(case)
        kinds = {h[0] for h in hits}
        expected = set(expect.get("hits", []))
        missing = expected - kinds
        nonempty = len(hits) > 0 if expect.get("nonzero", True) else len(hits) == 0
        ok = not missing and nonempty
        print(f"fixture {case.name}: {'PASS' if ok else 'FAIL'}（期望 {sorted(expected)}；命中 {sorted(kinds)}）")
        if not ok:
            all_ok = False
    return all_ok


def report(hits):
    if not hits:
        print("doc_guard: 全 0（快检＋结构检查通过）")
        return
    by_check = {}
    for kind, path, detail in hits:
        by_check.setdefault(kind, []).append((path, detail))
    for kind in sorted(by_check):
        print(f"[{kind}] {len(by_check[kind])} 项")
        for path, detail in by_check[kind][:20]:
            print(f"  - {path}: {detail}")
    print(f"doc_guard: 共 {len(hits)} 项命中")


def main(argv):
    full = "--full" in argv
    prefixes = load_prefixes(ROOT)
    if not prefixes:
        print("doc_guard: SPEC.md 未登记任何前缀，中止")
        return 1
    files = scan_md_files(ROOT)
    texts = read_texts(files)
    hits, _ = analyze(texts, prefixes, ROOT)
    hits += check_work_flags(ROOT)
    report(hits)
    ok = not hits
    if full:
        print("fixtures 对账：")
        ok = run_fixtures(ROOT, prefixes) and ok
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
