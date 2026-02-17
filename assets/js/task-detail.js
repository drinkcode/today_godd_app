(() => {
  // ts/inlineTagSyntax.ts
  var inlineTagExtension = {
    name: "inlineTag",
    level: "inline",
    start(src) {
      return src.indexOf("==");
    },
    tokenizer(src) {
      if (src.substring(0, 2) !== "==") return void 0;
      if (src.length > 2 && src[2] === "{") return void 0;
      let depth = 0;
      let pos = 2;
      while (pos < src.length - 1) {
        if (src[pos] === "=" && src[pos + 1] === "=") {
          if (pos + 3 < src.length && src[pos + 2] === "{" && src[pos + 3] === "#") {
            if (depth === 0) {
              const text = src.substring(2, pos);
              if (!text) return void 0;
              const tagMatch = src.substring(pos + 2).match(
                /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/
              );
              if (!tagMatch) return void 0;
              const token = {
                type: "inlineTag",
                raw: src.substring(0, pos + 2 + tagMatch[0].length),
                text,
                tags: tagMatch[1].split(/\s+/).map((t) => t.replace(/^#/, "")),
                tokens: []
              };
              this.lexer.inlineTokens(token.text, token.tokens);
              return token;
            }
            depth--;
            const skip = src.substring(pos + 2).match(
              /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/
            );
            pos = pos + 2 + (skip ? skip[0].length : 1);
          } else {
            depth++;
            pos += 2;
          }
        } else {
          pos++;
        }
      }
      return void 0;
    },
    renderer(token) {
      const tagChips = token.tags.map((t) => {
        const leaf = t.split("/").pop();
        return `<span class="inline-tag-chip" data-tag="${t}" title="${t}">${leaf}</span>`;
      }).join("");
      const innerHtml = this.parser.parseInline(token.tokens);
      return `<mark class="inline-tagged" data-tags="${token.tags.join(",")}">${innerHtml}<sup class="inline-tag-badges">${tagChips}</sup></mark>`;
    }
  };
  function registerInlineTagExtension() {
    if (typeof marked !== "undefined" && marked.use) {
      marked.use({ extensions: [inlineTagExtension] });
    }
  }

  // ts/colorMarkdown.ts
  var COLOR_MAP = {
    R: "#C0392B",
    B: "#26619C",
    G: "#2A9D8F",
    O: "#E6A817",
    P: "#6B5B95"
  };
  var HIGHLIGHT_MAP = {
    R: "#F9D5D3",
    B: "#D0E1F9",
    G: "#D0F0EB",
    O: "#FDF2C5",
    P: "#E2DDF0"
  };
  var colorHeadingExtension = {
    name: "colorHeading",
    level: "block",
    start(src) {
      return src.match(/^#{1,4}[RrBbGgOoPp]\s/m)?.index;
    },
    tokenizer(src) {
      const match = src.match(/^(#{1,4})([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
      if (!match) return void 0;
      const token = {
        type: "colorHeading",
        raw: match[0],
        depth: match[1].length,
        colorCode: match[2].toUpperCase(),
        text: match[3].trim(),
        tokens: []
      };
      this.lexer.inlineTokens(token.text, token.tokens);
      return token;
    },
    renderer(token) {
      const color = COLOR_MAP[token.colorCode];
      const inner = this.parser.parseInline(token.tokens);
      return `<h${token.depth} style="color:${color}">${inner}</h${token.depth}>
`;
    }
  };
  var colorTextExtension = {
    name: "colorText",
    level: "inline",
    start(src) {
      return src.match(/\*[RrBbGgOoPp]\*/)?.index;
    },
    tokenizer(src) {
      const match = src.match(/^\*([RrBbGgOoPp])\*([\s\S]+?)\*([RrBbGgOoPp])\*/);
      if (!match) return void 0;
      if (match[1].toUpperCase() !== match[3].toUpperCase()) return void 0;
      const token = {
        type: "colorText",
        raw: match[0],
        colorCode: match[1].toUpperCase(),
        text: match[2],
        tokens: []
      };
      this.lexer.inlineTokens(token.text, token.tokens);
      return token;
    },
    renderer(token) {
      const color = COLOR_MAP[token.colorCode];
      const inner = this.parser.parseInline(token.tokens);
      return `<strong style="color:${color}">${inner}</strong>`;
    }
  };
  var highlightHeadingExtension = {
    name: "highlightHeading",
    level: "block",
    start(src) {
      return src.match(/^#{1,4}[Hh][RrBbGgOoPp]\s/m)?.index;
    },
    tokenizer(src) {
      const match = src.match(/^(#{1,4})[Hh]([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
      if (!match) return void 0;
      const token = {
        type: "highlightHeading",
        raw: match[0],
        depth: match[1].length,
        colorCode: match[2].toUpperCase(),
        text: match[3].trim(),
        tokens: []
      };
      this.lexer.inlineTokens(token.text, token.tokens);
      return token;
    },
    renderer(token) {
      const bg = HIGHLIGHT_MAP[token.colorCode];
      const inner = this.parser.parseInline(token.tokens);
      return `<h${token.depth}><span style="background-color:${bg};padding:0 4px;border-radius:3px">${inner}</span></h${token.depth}>
`;
    }
  };
  var highlightTextExtension = {
    name: "highlightText",
    level: "inline",
    start(src) {
      return src.match(/\*[Hh][RrBbGgOoPp]\*/)?.index;
    },
    tokenizer(src) {
      const match = src.match(/^\*[Hh]([RrBbGgOoPp])\*([\s\S]+?)\*[Hh]([RrBbGgOoPp])\*/);
      if (!match) return void 0;
      if (match[1].toUpperCase() !== match[3].toUpperCase()) return void 0;
      const token = {
        type: "highlightText",
        raw: match[0],
        colorCode: match[1].toUpperCase(),
        text: match[2],
        tokens: []
      };
      this.lexer.inlineTokens(token.text, token.tokens);
      return token;
    },
    renderer(token) {
      const bg = HIGHLIGHT_MAP[token.colorCode];
      const inner = this.parser.parseInline(token.tokens);
      return `<mark style="background-color:${bg};padding:0 2px;border-radius:2px">${inner}</mark>`;
    }
  };
  function registerColorExtensions() {
    if (typeof marked !== "undefined" && marked.use) {
      marked.use({ extensions: [
        colorHeadingExtension,
        colorTextExtension,
        highlightHeadingExtension,
        highlightTextExtension
      ] });
    }
  }

  // ts/taskDetail.ts
  function renderMarkdownContent() {
    const el = document.getElementById("taskDescriptionContent");
    if (!el) return;
    const raw = el.dataset.raw || "";
    if (!raw) return;
    if (typeof marked !== "undefined") {
      if (typeof hljs !== "undefined") {
        marked.setOptions({
          highlight: (code, lang) => {
            if (lang && hljs.getLanguage(lang)) {
              return hljs.highlight(code, { language: lang }).value;
            }
            return code;
          }
        });
      }
      registerInlineTagExtension();
      registerColorExtensions();
      const processed = convertYouTubeLinks(raw);
      el.innerHTML = marked.parse(processed);
    }
  }
  function convertYouTubeLinks(text) {
    const lines = text.split("\n");
    return lines.map((line) => {
      const trimmed = line.trim();
      const patterns = [
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
      ];
      for (const pattern of patterns) {
        const match = trimmed.match(pattern);
        if (match && match[1] && trimmed.match(/^https?:\/\//)) {
          return `<div class="youtube-embed-container"><iframe src="https://www.youtube.com/embed/${match[1]}" frameborder="0" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
        }
      }
      return line;
    }).join("\n");
  }
  document.addEventListener("DOMContentLoaded", () => {
    renderMarkdownContent();
  });
})();
//# sourceMappingURL=task-detail.js.map
