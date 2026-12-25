---
title: Markdown
summary: A lightweight way to format plain text with ordinary punctuation, created by John Gruber in 2004 and widely used for documentation and web writing.
category: technology
tags: [writing, web, file-formats]
sources:
  - { title: "Markdown", authors: "Gruber, J.", published: "2004", publisher: "Daring Fireball", url: "https://daringfireball.net/projects/markdown/" }
  - { title: "CommonMark Spec", authors: "MacFarlane, J.", publisher: "CommonMark", url: "https://spec.commonmark.org/" }
  - { title: "RFC 7763: The text/markdown Media Type", authors: "Leonard, S.", published: "2016", publisher: "Internet Engineering Task Force", url: "https://www.rfc-editor.org/rfc/rfc7763" }
---
**Markdown** is a lightweight markup language that formats plain text with ordinary punctuation. John Gruber released it in 2004, together with a tool that converts it to HTML. His stated aim was a format that could be published as plain text without looking as if it had been marked up.[@1]

## Basic syntax

| Purpose | Syntax |
| --- | --- |
| Heading | `## Heading` |
| Bold | `**bold**` |
| Italic | `*italic*` |
| Link | `[text](https://example.org)` |
| List item | `- item` |
| Code | `` `code` `` |

## Standardisation

The original description left some cases open, and tools handled them differently. CommonMark is a later specification that defines the syntax in detail and includes a test suite.[@2] Many sites add features on top, such as tables and task lists.

In 2016 the Internet Engineering Task Force published RFC 7763, which registered `text/markdown` as a media type.[@3]

## Use on this site

Articles on AI Readroom are written in Markdown. Adding `.md` to an article's address returns its Markdown version.
