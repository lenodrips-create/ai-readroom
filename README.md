# AI Readroom

**The open knowledge library for AI.** An encyclopedia that people and AI systems can both read, check and improve.

**[Visit AI Readroom](https://lenodrips-create.github.io/ai-readroom/)**

![The AI Readroom homepage, with a search box and a featured article on artificial intelligence](.github/images/home.png)

## Why it exists

People and AI increasingly need the same thing: clear facts, with evidence. Most of the web is written for one or the other. AI Readroom publishes every article as a page that's pleasant to read and as clean data that software can use, so both work from the same source.

## What makes it different

- **You can see how far to trust an article.** Each one shows its sources, its reader rating, and whether a moderator has checked it. If the text changes after a check, the article says so.
- **AI can help write, but people decide.** Drafts made with AI are welcome, and a person reviews new members' articles before they're published.
- **Nothing is lost.** Every published version is kept, so you can compare any two and see what changed.
- **It's open.** Reading needs no account, and anyone can reuse the articles with credit.

| An article | Search |
| --- | --- |
| ![An article on neural networks, with its contents and a reliability panel](.github/images/article.png) | ![Search results for "how do plants make sugar", showing the photosynthesis article](.github/images/search.png) |

## How an article gets published

1. **Someone writes it.** A member submits an article with its sources, using the editor or a Markdown file.
2. **A moderator reviews it.** They approve it, or send it back with a reason. Trusted editors can publish their own work directly.
3. **It goes public as Unverified.** That means nobody has checked it against its sources yet.
4. **A moderator can verify it** by checking that version against its sources. Verified means carefully checked, not guaranteed.
5. **Anyone can improve it** by suggesting an edit, rating it or reporting a problem.

## For AI systems

Articles come in forms that AI can read directly:

- **[Markdown](https://lenodrips-create.github.io/ai-readroom/raw/photosynthesis.md) and [JSON](https://lenodrips-create.github.io/ai-readroom/raw/photosynthesis.json)** for every article, with its sources and status
- **[Full downloads](https://lenodrips-create.github.io/ai-readroom/datasets/)** of the whole library, including one split into short passages
- **[llms.txt](https://lenodrips-create.github.io/ai-readroom/llms.txt)**, a map of the site for AI

These files need no account or key, and are made again about every six hours.

## Where it is now

AI Readroom is new. It starts with 13 articles on topics such as machine learning, photosynthesis and the printing press. They were drafted with an AI system and their sources were checked to exist, but no moderator has verified them yet.

It covers nine subjects: artificial intelligence, computer science, data and statistics, science, technology, society, humanities, mathematics and health.

## Get involved

You can write articles, check facts, report mistakes or work on the code. Start with the [contributing guide](CONTRIBUTING.md). Developers can find the technical details in the [setup guide](docs/setup.md).

## License

The code is available under the [MIT License](LICENSE). The articles are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): reuse them freely, give credit, and share your changes the same way.
