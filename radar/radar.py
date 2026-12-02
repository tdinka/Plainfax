#!/usr/bin/env python3
"""Intent radar: find fresh public threads where someone is asking for what an app does.

Reads a config (keywords + intent phrases), searches Hacker News and Reddit,
scores each thread by buying intent and freshness, and writes a daily review
queue as markdown. It only reads public search endpoints; it never posts.

Usage: python3 radar.py config.json [--out DIR] [--top N]
"""
import argparse
import base64
import datetime as dt
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "intent-radar/0.1 (personal research script)"
DEFAULT_INTENT = [
    "looking for", "recommend", "recommendation", "alternative to", "alternatives",
    "is there a", "is there any", "how do i", "how can i", "best way to",
    "what do you use", "does anyone know", "need to", "any app", "any tool",
]


def get_json(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.load(resp)


def search_hn(keyword, since_ts):
    params = urllib.parse.urlencode({
        "query": keyword,
        "tags": "(story,comment)",
        "numericFilters": f"created_at_i>{since_ts}",
        "hitsPerPage": 30,
    })
    data = get_json(f"https://hn.algolia.com/api/v1/search_by_date?{params}")
    for hit in data.get("hits", []):
        text = hit.get("story_text") or hit.get("comment_text") or ""
        yield {
            "id": f"hn-{hit['objectID']}",
            "source": "Hacker News",
            "title": hit.get("title") or "Comment on: " + (hit.get("story_title") or "(untitled)"),
            "is_comment": not hit.get("title"),
            "text": text,
            "url": f"https://news.ycombinator.com/item?id={hit['objectID']}",
            "created": hit.get("created_at_i", 0),
            "replies": hit.get("num_comments") or 0,
        }


_reddit_token = None


def reddit_token():
    """Reddit only allows searching through its official API. This signs in read-only
    with the owner's own API key (REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET in the
    environment). Returns None when no key is set, and Reddit is then skipped."""
    global _reddit_token
    cid, secret = os.environ.get("REDDIT_CLIENT_ID"), os.environ.get("REDDIT_CLIENT_SECRET")
    if not cid or not secret:
        return None
    if _reddit_token is None:
        basic = base64.b64encode(f"{cid}:{secret}".encode()).decode()
        req = urllib.request.Request(
            "https://www.reddit.com/api/v1/access_token",
            data=b"grant_type=client_credentials",
            headers={"Authorization": f"Basic {basic}", "User-Agent": UA},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            _reddit_token = json.load(resp)["access_token"]
    return _reddit_token


def search_reddit(keyword, since_ts, subreddits):
    token = reddit_token()
    if not token:
        return
    scopes = [f"r/{s}/" for s in subreddits] or [""]
    for scope in scopes:
        params = urllib.parse.urlencode({
            "q": keyword, "sort": "new", "t": "week", "limit": 25,
            "restrict_sr": "1" if scope else "0",
        })
        req = urllib.request.Request(
            f"https://oauth.reddit.com/{scope}search?{params}",
            headers={"Authorization": f"Bearer {token}", "User-Agent": UA},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.load(resp)
        for child in data.get("data", {}).get("children", []):
            post = child.get("data", {})
            if post.get("created_utc", 0) < since_ts:
                continue
            yield {
                "id": f"rd-{post.get('id')}",
                "source": f"Reddit r/{post.get('subreddit')}",
                "title": post.get("title", ""),
                "text": post.get("selftext", ""),
                "url": "https://www.reddit.com" + post.get("permalink", ""),
                "created": int(post.get("created_utc", 0)),
                "replies": post.get("num_comments", 0),
            }
        time.sleep(1)


ALWAYS_EXCLUDE = ["who wants to be hired", "who is hiring", "seeking freelancer"]
STOPWORDS = {"a", "an", "the", "to", "for", "of", "in", "on", "my", "and", "or", "with", "without"}


def is_relevant(blob, keywords):
    """Search APIs drop words when a phrase has no hits, so re-check locally:
    every meaningful word of at least one keyword must appear in the thread."""
    words = set("".join(c if c.isalnum() else " " for c in blob).split())
    for kw in keywords:
        needed = [w for w in kw.lower().split() if w not in STOPWORDS]
        if needed and all(w in words for w in needed):
            return True
    return False


def score(item, keywords, intent_phrases, now):
    # A comment's "title" is its parent story's, so judge a comment on its own text.
    is_comment = item.get("is_comment", False)
    title = "" if is_comment else item["title"].lower()
    body = (item["text"] or "").lower()
    blob = f"{title} {body}"
    reasons = []
    points = 0
    hits = [p for p in intent_phrases if p in blob]
    if hits:
        points += 3 + min(len(hits) - 1, 2)
        reasons.append("asks: " + ", ".join(hits[:3]))
    if "?" in title:
        points += 2
        reasons.append("question in title")
    elif is_comment and "?" in body:
        points += 1
        reasons.append("asks a question")
    if not hits and "?" not in blob:
        return 0, [], 0
    if any(k.lower() in title for k in keywords):
        points += 2
        reasons.append("keyword in title")
    age_h = max((now - item["created"]) / 3600, 0)
    if age_h <= 24:
        points += 2
        reasons.append("under 24h old")
    elif age_h <= 72:
        points += 1
    if item["replies"] <= 5:
        points += 1
        reasons.append("few replies so far")
    return points, reasons, age_h


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("config")
    ap.add_argument("--out", default=None, help="output directory (default: next to config)")
    ap.add_argument("--top", type=int, default=10)
    args = ap.parse_args()

    cfg_path = pathlib.Path(args.config)
    cfg = json.loads(cfg_path.read_text())
    out_dir = pathlib.Path(args.out) if args.out else cfg_path.parent
    out_dir.mkdir(parents=True, exist_ok=True)

    keywords = cfg["keywords"]
    intent = [p.lower() for p in cfg.get("intent_phrases", DEFAULT_INTENT)]
    exclude = ALWAYS_EXCLUDE + [w.lower() for w in cfg.get("exclude", [])]
    now = int(time.time())
    since = now - int(cfg.get("lookback_hours", 72)) * 3600

    seen_path = out_dir / "seen.json"
    seen = set(json.loads(seen_path.read_text())) if seen_path.exists() else set()

    found, errors = {}, []
    if not os.environ.get("REDDIT_CLIENT_ID"):
        errors.append("Reddit skipped: no API key set (REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET)")
    for kw in keywords:
        for name, fn in (("Hacker News", lambda: search_hn(kw, since)),
                         ("Reddit", lambda: search_reddit(kw, since, cfg.get("subreddits", [])))):
            try:
                for item in fn():
                    found.setdefault(item["id"], item)
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
                errors.append(f"{name} / \"{kw}\": {exc}")
        time.sleep(1)

    ranked = []
    for item in found.values():
        blob = f"{item['title']} {item['text']}".lower()
        if item["id"] in seen or any(w in blob for w in exclude):
            continue
        own_text = item["text"] if item.get("is_comment") else blob
        if not is_relevant((own_text or "").lower(), keywords):
            continue
        points, reasons, age_h = score(item, keywords, intent, now)
        if points >= int(cfg.get("min_score", 4)):
            ranked.append((points, age_h, reasons, item))
    ranked.sort(key=lambda r: (-r[0], r[1]))
    ranked = ranked[: args.top]

    app = cfg.get("app", {})
    today = dt.date.today().isoformat()
    lines = [f"# Intent radar queue: {today}", "",
             f"App: {app.get('name', '(unset)')} | {len(found)} threads scanned, {len(ranked)} worth a reply", ""]
    for points, age_h, reasons, item in ranked:
        snippet = " ".join((item["text"] or "").split())[:280]
        lines += [f"## {item['title']}",
                  f"- Where: {item['source']}, {age_h:.0f}h old, {item['replies']} replies",
                  f"- Link: {item['url']}",
                  f"- Score {points}: {'; '.join(reasons)}"]
        if snippet:
            lines.append(f"- Excerpt: {snippet}")
        lines += ["- Draft reply: _(to be written at review time)_", ""]
    if errors:
        lines += ["## Sources that failed this run", *[f"- {e}" for e in errors], ""]

    out_file = out_dir / f"queue-{today}.md"
    out_file.write_text("\n".join(lines))
    seen_path.write_text(json.dumps(sorted(seen | {r[3]["id"] for r in ranked})))
    print(f"{out_file}: {len(ranked)} items from {len(found)} threads; {len(errors)} source errors")
    for e in errors:
        print("  failed:", e, file=sys.stderr)


if __name__ == "__main__":
    main()
