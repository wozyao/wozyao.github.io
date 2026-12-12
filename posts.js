/* 45°躺平 — 随笔文章库与轻量 Markdown 渲染引擎（零外部依赖，直接支持千字长文、章节目录与代码块）
 *
 * 新增文章说明：
 * 只需在 window.SITE_NOTES 数组顶部新增一个对象，在 content 字段使用标准 Markdown 语法书写即可：
 * - ## 二级标题 / ### 三级标题（会自动生成右侧/顶部章节目录）
 * - > 引用块
 * - - 无序列表
 * - ```swift ... ``` 代码块（自带语言标签与一键复制按钮）
 * - **加粗**、`行内代码`、[链接文字](https://...)
 */

(() => {
  window.SITE_NOTES = [
    {
      id: "ai-impact-and-outlook",
      title: "读《后 AI 时代最重要的问题》：当算力接管生产，人的价值何在？",
      tag: "阅读思考",
      date: "2026-12-12",
      excerpt: "读完冯骥长文《后 AI 时代最重要的问题》的提炼与思考：从“i 型分化”到人类文明原始股，以及后 AI 时代人的尊严与自由。",
      content: `
> 本文是对冯骥发表于微信公众号「冯骥Yocar」的长文《[后 AI 时代最重要的问题](https://mp.weixin.qq.com/s/Cx4glqRTxpIbUv6MiAA-9w?scene=315)》的核心提炼与个人思考。原文直指一道决定财富与尊严如何分配的政经必答题：**当 AI 在生产端大规模取代人类劳动后，整个社会该如何看待人的价值？**

## 一、温柔的“寄生”与脑力行业的上下挤压

文章开篇提出了一个颇具冲击力的隐喻：最高明的“寄生”从不动粗，而是改写宿主的奖赏回路，让人类心甘情愿替它买电、造芯片、喂语料。因为眼前的提效回报过于诱人，一旦同行借此将效率翻倍、报价腰斩，“用不用 AI”便从个人选择变成了生存强制。

对于大家热衷谈论的“AI 创作平权”，作者给出了清醒的泼冷水：**创作工具确实平权了，但算力、分发入口与分钱机制并未平权**。绝大多数原创者试错探出的新套路，很快就会被多模态模型拆解吸收，成为系统的免费语料。

这种冲击并不限于文娱内容业。写代码、做设计、审合同、出方案——所有靠屏幕交付数字成果的脑力行业，都面临同一场上下挤压：一头是握死算力、IP 与入口的超级平台，另一头是按需定制的无人化 AI。若放任原始市场逻辑演化，社会甚至不会停留在“K 型分化”，而是滑向极少数节点脱离引力、绝大多数人在底层隔空相望的**“i 型分化”**。

## 二、祛魅：AI 不是神，文明遗产属于全人类

面对冷酷的推演，作者捅破了一个未经审视的前提：**谁买了显卡、训练出模型，就有权永久独占 AI 创造的一切吗？**

奖励前沿探路者天经地义，但绝不能把人类公地圈成永久私产。AI 之所以能写代码、做产品、懂人心，归根结底抽取的是五千年人类先辈与几十亿普通人共同积累的语言、知识与悲欢。过去未挂牌收费，绝不等于没有主人。因此，**AI 不是神，天生具备公共品属性**；每一个延续着人类语言与文明秩序的普通人，手里都天然攥着这份文明遗产的“原始股”。

## 三、从“施舍”到“分红”：重构人的价值尺度

基于这份产权共识，文章主张在坚持按劳分配、继续奖赏勇敢者的同时，把 AI 替代人工创造的超额财富以公共红利形式无差别回流给每个人。它不是技术领主居高临下派发的“维持生存施舍”，而是全体文明股东理所当然的**“分红”**。

过去两百年把人的尊严与“生产端市场报价”死死绑定。当人力稀缺退场，人不再是生产的手段，而应回归为生产的目的。后 AI 时代真正的自由，不仅是免于终生为温饱奔命的自由，更是**不必再用考分、职级与绩效向他人证明自己“有用”的自由**。

## 四、写在最后：一点 45° 的思考

作为身处浪潮中的移动开发者，读完既有直面现实的寒意——单纯靠熟练敲代码筑起的护城河正快速变窄；也有一份释然，因为它精准呼应了「45°躺平」的态度：**努力但不内卷，躺平但不颓废**。善用 AI 放大个体创造力，认真打磨让自己和别人都顺手的小工具；同时守住审美、同理心与生活的松弛感，让工具回归服务于人的本意。

---

- **原文出处**：冯骥《[后 AI 时代最重要的问题](https://mp.weixin.qq.com/s/Cx4glqRTxpIbUv6MiAA-9w?scene=315)》（微信公众号：冯骥Yocar）
`
    },
    {
      id: "why-renewly",
      title: "为什么从零写一款纯本地订阅管家 Renewly",
      tag: "独立开发",
      date: "2026-12-12",
      excerpt: "把分散在视频、云存储、宽带和房租里的固定开销收拢到一处，不做账号登录，也不上传隐私。",
      content: `
## 痛点：被遗忘的自动续费

这几年不知不觉订阅了越来越多按月或按年续费的服务：视频会员、iCloud+、AI 工具、宽带、话费。直到某天银行扣款短信响起，才发现好几个服务已经两三个月没打开过。

市面上的工具要么广告繁杂，要么强制注册账号把个人消费账单上传到云端。我想做一款自己每天愿意打开、**100% 尊重本地隐私**的原生工具，于是有了 Renewly。

## 工程细节上的坚持

哪怕是一款轻量工具，在涉及金额与日期推算时也不能妥协：

- 使用高精度 \`Decimal\` 进行月均与年度成本核算，彻底杜绝二进制浮点数误差；
- 基于日历锚点算法安全顺延月末扣费日（例如 1 月 31 日开启的月付订阅，在 2 月自动对齐到月末，3 月恢复至 31 日）；
- 全面适配 iOS 26 液态玻璃质感、主屏幕与锁屏小组件。

\`\`\`swift
// 基于起始锚点安全推算下一个有效扣费日（自动处理大小月与闰年月末）
let nextDate = subscription.billingCycle.nextUpcomingDate(
    from: subscription.billingAnchorDate,
    relativeTo: .now
)
\`\`\`

好的工具应该是安静的，不打扰你的日常，只在扣费前夕轻声提醒你做出从容的选择。
`
    },
    {
      id: "ios26-design-restraint",
      title: "关于设计克制：Liquid Glass 与减法思维",
      tag: "设计思考",
      date: "2026-12-10",
      excerpt: "真正耐看的界面不是堆砌炫技动效，而是在层级、留白和触觉反馈之间找到平衡。",
      content: `
## 每一次加功能前先做减法

在打磨客户端底部导航栏与微动效的过程中，我反复删掉了很多早期觉得“很酷”但耐看度不高的装饰元素。每一次视觉升级，最终都要回到一个朴素的问题：**它是否让用户更快看清重点？**

## 质感来自克制与尊重

克制并不等于简陋。合理的留白、恰到好处的微交互与触觉反馈（Sensory Feedback），以及对深浅色模式、动态字号与“减弱动态效果”无障碍选项的尊重，才是现代移动产品真正的质感来源。
`
    },
    {
      id: "about-45-chill",
      title: "关于「45°躺平」：努力但不内卷，躺平但不颓废",
      tag: "生活态度",
      date: "2026-12-08",
      excerpt: "0° 太卷，90° 太废，45° 刚好是能仰望星空也能敲代码的最佳角度。",
      content: `
## 为什么是 45°

我的全平台头像是一只靠在 45° 坐标轴上的小黄猫，上面写着两句话：**Just be yourself**，**努力但不内卷，躺平但不颓废**。

90° 绷得太紧容易折断，0° 彻底躺倒又难免无聊；45° 刚刚好——既有向上的支撑力，又保留了呼吸与看风景的松弛感。

## 代码之外的数字自留地

作为一名移动开发者，深耕 iOS、HarmonyOS 与 Flutter 跨平台。比起盲目追逐焦虑与内卷，我更喜欢按自己的节奏认真打磨好用的小产品，也在这里记录代码之外的读书、观影与日常思考。
`
    }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInline(text) {
    let out = escapeHtml(text);
    // 行内代码 `code`
    out = out.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    // 加粗 **bold**
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // 链接 [label](url)
    out = out.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\.\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    return out;
  }

  window.renderArticleMarkdown = function renderArticleMarkdown(note) {
    const raw = note.content
      ? note.content.trim()
      : (note.paragraphs || []).join("\n\n");

    const lines = raw.split(/\r?\n/);
    const htmlParts = [];
    const headings = [];
    let inCode = false;
    let codeLang = "";
    let codeLines = [];
    let listItems = [];
    let quoteLines = [];
    let headingSeq = 0;

    function flushList() {
      if (listItems.length > 0) {
        htmlParts.push(`<ul>${listItems.map((item) => `<li>${formatInline(item)}</li>`).join("")}</ul>`);
        listItems = [];
      }
    }

    function flushQuote() {
      if (quoteLines.length > 0) {
        htmlParts.push(`<blockquote>${quoteLines.map((q) => `<p>${formatInline(q)}</p>`).join("")}</blockquote>`);
        quoteLines = [];
      }
    }

    for (const line of lines) {
      if (line.trim().startsWith("```")) {
        flushList();
        flushQuote();
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim() || "text";
          codeLines = [];
        } else {
          const escapedCode = escapeHtml(codeLines.join("\n"));
          htmlParts.push(`
            <div class="code-block">
              <div class="code-bar">
                <span class="code-lang">${escapeHtml(codeLang)}</span>
                <button class="code-copy-btn" type="button">复制代码</button>
              </div>
              <pre><code>${escapedCode}</code></pre>
            </div>
          `);
          inCode = false;
          codeLang = "";
          codeLines = [];
        }
        continue;
      }

      if (inCode) {
        codeLines.push(line);
        continue;
      }

      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        flushQuote();
        continue;
      }

      if (trimmed === "---") {
        flushList();
        flushQuote();
        htmlParts.push('<hr class="prose-hr" />');
        continue;
      }

      if (trimmed.startsWith("> ")) {
        flushList();
        quoteLines.push(trimmed.slice(2));
        continue;
      } else {
        flushQuote();
      }

      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        listItems.push(trimmed.slice(2));
        continue;
      } else {
        flushList();
      }

      if (trimmed.startsWith("### ")) {
        headingSeq++;
        const text = trimmed.slice(4).trim();
        const id = `sec-${headingSeq}`;
        headings.push({ id, text, level: 3 });
        htmlParts.push(`<h3 id="${id}">${formatInline(text)}</h3>`);
        continue;
      }

      if (trimmed.startsWith("## ")) {
        headingSeq++;
        const text = trimmed.slice(3).trim();
        const id = `sec-${headingSeq}`;
        headings.push({ id, text, level: 2 });
        htmlParts.push(`<h2 id="${id}">${formatInline(text)}</h2>`);
        continue;
      }

      htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
    }

    flushList();
    flushQuote();

    const plainText = raw
      .replace(/```[\s\S]*?```/g, "")
      .replace(/[#>*`\-]/g, "")
      .replace(/\s+/g, "");
    const charCount = plainText.length;
    const readingMinutes = Math.max(1, Math.round(charCount / 360));

    return {
      html: htmlParts.join("\n"),
      headings,
      charCount,
      readingMinutes
    };
  };
})();
