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
      id: "swiftui-performance-and-hybrid-arch",
      title: "SwiftUI 掉帧排查与「UIKit + SwiftUI」混合架构实战",
      tag: "iOS 实战",
      date: "2026-12-13",
      excerpt: "直面真实项目痛点：如何揪出导致滑动卡顿的无效 body 重算，以及为什么 UICollectionView + UIHostingConfiguration 是目前最稳的 120Hz 生产方案。",
      content: `
> 纯 SwiftUI 写 Demo 很快，但一旦进入真实生产环境——不等高图文长列表、高频状态刷新、深层路由跳转叠加在一起，滑动掉帧和键盘卡顿就会接踵而至。本文总结一线项目中最核心的**无效重绘治理套路**与**「UIKit 容器 + SwiftUI 单元」黄金混合架构**。

## 一、揪出掉帧真凶：治理无效 body 重算风暴

排查 SwiftUI 卡顿时，很多人的第一反应是“视图层级太深”，但线上 90% 的掉帧根本不是 GPU 渲染慢，而是 **AttributeGraph 依赖扩散引发了整页子视图的无效 \`body\` 重求值**。

在日常编码中最容易踩中三个隐形陷阱：

- **向行组件直接塞入肥胖的 ViewModel**：旧版 \`ObservableObject\` 只要任意 \`@Published\` 字段变动（哪怕只是顶部搜索框输入了一个字符，或记录了一次滚动偏移），就会无差别广播 \`objectWillChange\`，拖累列表所有可见行重跑 \`body\`；
- **内联逃逸闭包击穿相等性短路**：SwiftUI 会对比子 View 结构体的内存布局（POD / \`Equatable\`）来决定是否跳过子树重算；一旦子组件属性里带有 \`let onTap: () -> Void\` 这类无法比较相等性的闭包，每次父级刷新都会强制穿透子组件；
- **滥用 \`GeometryReader\` 触发二次布局震荡**：在滚动单元内部用 \`GeometryReader\` 读取尺寸再反写 \`@State\`，极易在同一帧内引发多次布局回流。

![图 1：大对象广播与闭包穿透引发的掉帧风暴 vs 属性级切片隔离](./assets/swiftui-diff-granularity.svg)

实战排障时，先在可疑子视图的 \`body\` 首行插入 \`let _ = Self._printChanges()\`（结合 Instruments 的 **SwiftUI Cause & Effect Graph**），一眼就能看到是哪个属性触发了重算。治理手段也很明确：**状态层切到 \`@Observable\` 隔离无关字段，视图边界只传纯值类型切片**：

\`\`\`swift
@Observable
final class BillFeedStore {
    var searchText: String = ""
    var items: [BillSummary] = []

    // 高频变动但不直接驱动整树 UI 的指标，必须加 @ObservationIgnored 斩断追踪
    @ObservationIgnored var lastScrollOffset: CGFloat = 0
}

// 行组件只接收纯值切片（自动合成 Equatable），不持有整个 Store
struct BillRowView: View, Equatable {
    let summary: BillSummary

    var body: some View {
        let _ = Self._printChanges() // 调试期验证：搜索框打字时此处绝不打印
        HStack {
            Text(summary.title).font(.headline)
            Spacer()
            Text(summary.formattedAmount).monospacedDigit()
        }
    }
}
\`\`\`

## 二、120Hz 黄金底座：UICollectionView + UIHostingConfiguration

即使把单行重绘优化到极致，纯 SwiftUI 的 \`LazyVStack\` 与 \`List\` 在复杂商业列表中依然存在天然短板：\`LazyVStack\` **只做延迟创建、不做严格的离屏内存回收**，滑过几百条高清图文后内存水位持续走高；不等高动态内容快速回滚时容易出现高度估算跳动；且缺乏像素级的 \`contentOffset\` 控制与数据预取（Prefetching）钩子。

目前中大型 iOS 项目最稳健的解法，是**用 \`UICollectionView\` 接管虚拟化复用池与滚动物理引擎，在 Cell 内部用 \`UIHostingConfiguration\` 挂载纯 SwiftUI 视图**：

![图 2：生产级 UIKit 容器 + SwiftUI 声明式单元分层职责](./assets/swiftui-uikit-hybrid.svg)

| 实战评估维度 | 纯 SwiftUI \`LazyVStack\` / \`List\` | \`UICollectionView\` + \`UIHostingConfiguration\` |
| --- | --- | --- |
| 离屏内存回收 | \`LazyVStack\` 离屏节点长期驻留内存，易冲高水位 | 严格复用池回收机制，滑上万条内存曲线依然平直 |
| 复杂布局能力 | 原生难做不等高瀑布流、局部吸顶与跨区混排 | \`CompositionalLayout\` 原生支持任意网格、正交滚动与瀑布流 |
| 滚动与预取控制 | \`ScrollViewProxy\` 仅支持锚点跳转，缺少像素级干预 | 完整 \`UIScrollViewDelegate\` + \`DataSourcePrefetching\` 预加载 |
| Cell 开发效率 | 声明式极快，但定制系统 \`List\` 分割线与边距掣肘多 | 零 AutoLayout 样板代码，直接复用 SwiftUI 组件且 Preview 秒开 |

自 iOS 16 引入 \`UIHostingConfiguration\` 后，不再需要笨重地把 \`UIHostingController\` 手动 \`addChild\` 到 Cell 里。配合 \`DiffableDataSource\` 以轻量 \`UUID\` 作为快照标识，几十行代码就能搭出一套满帧底座：

\`\`\`swift
final class BillFeedViewController: UIViewController {
    private var collectionView: UICollectionView!
    private var dataSource: UICollectionViewDiffableDataSource<Int, BillSummary.ID>!
    private var itemMap: [BillSummary.ID: BillSummary] = [:]

    private func configureDataSource() {
        // 1. 使用 UIHostingConfiguration 将纯值 SwiftUI 视图直接注入复用 Cell
        let registration = UICollectionView.CellRegistration<UICollectionViewCell, BillSummary> { cell, _, item in
            cell.contentConfiguration = UIHostingConfiguration {
                BillRowView(summary: item)
            }
            .margins(.horizontal, 16)
            .margins(.vertical, 10)
        }

        // 2. Snapshot 仅存储轻量 ID，避免大结构体在 Diff 过程中反复拷贝
        dataSource = .init(collectionView: collectionView) { [weak self] cv, indexPath, id in
            guard let item = self?.itemMap[id] else { return nil }
            return cv.dequeueConfiguredReusableCell(using: registration, for: indexPath, item: item)
        }
    }

    func applyItems(_ items: [BillSummary], animating: Bool = true) {
        itemMap = Dictionary(uniqueKeysWithValues: items.map { ($0.id, $0) })
        var snapshot = NSDiffableDataSourceSnapshot<Int, BillSummary.ID>()
        snapshot.appendSections([0])
        snapshot.appendItems(items.map(\\.id))
        dataSource.apply(snapshot, animatingDifferences: animating)
    }
}
\`\`\`

## 三、路由与工程边界：把导航从子视图中剥离

混合架构落地的最后一环是**导航解耦**。早期在子视图里直接写 \`NavigationLink(destination: DetailView())\` 有两大硬伤：一是父视图初始化时会顺带提前实例化目标页（甚至触发无谓的请求）；二是业务模块之间产生强编译依赖。

无论是外层采用 \`UINavigationController\` 还是纯 SwiftUI 的 \`NavigationStack(path:)\`，实战中都应遵循两条铁律：

- **值类型路由枚举收口跳转**：定义独立的 \`enum AppRoute: Hashable\`（如 \`.billDetail(id: UUID)\`），子组件只负责上抛路由意图，由顶层 \`Router / Coordinator\` 统一决定是 Push、弹 Sheet 还是做权限拦截，天然打通外部 DeepLink 唤起；
- **按职责划清混合边界**：**表单页、设置页、弹窗卡片、桌面小组件 100% 用纯 SwiftUI 提效**；**超长信息流、多列瀑布流、重度手势画布交给 UIKit 容器兜底**——不搞技术洁癖，让两套框架各自待在最擅长的舒适区，才是生产环境最高效的工程姿态。
`
    },
    {
      id: "arkts-v1-vs-v2",
      title: "深度解析 ArkTS 状态管理 V1 与 V2：从组件代理到属性级精准响应",
      tag: "HarmonyOS",
      date: "2026-12-13",
      excerpt: "从底层 Proxy 浅层包装到 @ObservedV2 属性级原生追踪，拆解鸿蒙 ArkTS 状态管理 V1 与 V2 的观测粒度、单向数据流演进与工程迁移边界。",
      content: `
> 在 HarmonyOS 应用开发中，ArkTS 状态管理从 **V1** 演进到 **V2** 绝非装饰器的简单更名，而是一次底层响应式内核的代际重构：它把观测能力从**“依附于组件的浅层 Proxy 代理”**彻底升级为**“内聚于数据模型的属性级精准追踪”**。

## 一、观测内核：从组件浅层代理到数据原生追踪

理解两代状态管理的核心分野，首先要看**“谁在观测数据”**以及**“观测的最小粒度是什么”**。

在 **V1** 体系中，\`@State\`、\`@Prop\` 等装饰器本质上是在**组件层面**为变量包了一层基于 ES6 \`Proxy\` 的观察外壳（\`ObservedPropertyObject\`）。这种代理只能拦截对象**第一层属性**的读写。一旦业务模型存在多层嵌套（如 \`order.address.city\`），直接修改深层属性无法被顶层代理感知，UI 也就不会刷新。为了绕过这一限制，开发者被迫引入 \`@Observed\` 与 \`@ObjectLink\`，将每一个嵌套层级硬拆成独立的自定义子组件——**数据结构的复杂度被迫泄漏成了 UI 组件树的膨胀**。

而在 **V2** 体系中，\`@ObservedV2\` 与 \`@Trace\` 将可观测能力下沉到了**数据对象本身**。框架在编译期将 \`@Trace\` 修饰的字段改写为带独立依赖收集槽的 Getter/Setter，采用严格的**属性白名单机制**：

- **穿透任意嵌套层级**：无论对象嵌套多深，只要目标属性标记了 \`@Trace\`，在单个组件内直接读写 \`this.order.address.city\` 即可精准触发绑定该属性的最小 UI 节点重绘；
- **零冗余追踪开销**：未标记 \`@Trace\` 的纯逻辑字段（如内部缓存 ID、埋点元数据）完全不产生代理与依赖收集损耗。

![图 1：ArkTS V1 组件级浅层代理 vs V2 属性级精准追踪](./assets/arkts-v1-v2-observation.svg)

以最典型的“修改嵌套地址”场景对比两代代码：

\`\`\`typescript
// ❌ V1：修改二层属性被迫拆分子组件 + @Observed + @ObjectLink
@Observed class AddressV1 { city: string = '深圳'; }
@Observed class OrderV1 { address: AddressV1 = new AddressV1(); }

@Component struct AddressViewV1 {
  @ObjectLink addr: AddressV1; // 必须拆出子组件才能感知 addr.city 变更
  build() { Text(this.addr.city) }
}

// ✅ V2：数据原生可观测，无需拆分组件即可跨层级精准刷新
@ObservedV2 class AddressV2 { @Trace city: string = '深圳'; }
@ObservedV2 class OrderV2 { @Trace address: AddressV2 = new AddressV2(); }

@ComponentV2 struct OrderCardV2 {
  @Local order: OrderV2 = new OrderV2();
  build() {
    Column() {
      Text(this.order.address.city) // 仅该 Text 节点在 city 变化时精准重绘
      Button('迁往武汉').onClick(() => { this.order.address.city = '武汉'; })
    }
  }
}
\`\`\`

## 二、数据流重构：告别深拷贝与隐式双向耦合

除了深层观测受限，V1 在组件通信上的另一大工程痛点是**数据流向不透明与拷贝开销**：\`@Prop\` 在早期传递复杂对象时伴随深拷贝损耗；而 \`@Link\` 允许子组件隐式篡改父组件状态，一旦组件层级超过三层，排查“状态究竟被谁改了”就会变得异常棘手。

V2 围绕 \`@ComponentV2\` 重新设计了一套高度正交的**单向数据流（Props Down, Events Up）**原语：

![图 2：V1 多装饰器隐式耦合 vs V2 单向数据流闭环](./assets/arkts-v1-v2-dataflow.svg)

| 核心维度 | 状态管理 V1 (\`@Component\`) | 状态管理 V2 (\`@ComponentV2\`) |
| --- | --- | --- |
| 底层机制与粒度 | 组件级 Proxy 代理，仅感知第一层属性 | 数据原生 Getter/Setter，\`@Trace\` 属性级精准追踪 |
| 组件私有状态 | \`@State\`（外部构造传参可覆盖初值，边界模糊） | \`@Local\`（严格内部初始化，禁止外部注入篡改） |
| 父子组件通信 | \`@Prop\`（拷贝开销）/ \`@Link\`（隐式双向同步） | \`@Param\`（引用直传、默认只读）+ \`@Event\`（显式回调） |
| 跨层级与全局 | \`@Provide\` / \`@Consume\`、\`AppStorage\` | \`@Provider\` / \`@Consumer\`、\`AppStorageV2\` / \`PersistenceV2\` |
| 衍生与状态监听 | 无原生计算缓存；\`@Watch('fn')\` 字符串绑定且无旧值 | \`@Computed\`（脏值缓存）；\`@Monitor\`（深层路径 + 前后值） |
| 高性能列表渲染 | \`LazyForEach\`（需手写 \`IDataSource\` 样板代码） | \`Repeat\`（原生数组驱动、模板级节点复用） |

同时，V2 补齐了现代响应式框架最关键的两块拼图——**\`@Computed\` 计算缓存**与 **\`@Monitor\` 深度监听**。下面是一段浓缩了 V2 核心工程范式的购物车片段：

\`\`\`typescript
@ObservedV2
class CartItem {
  @Trace count: number = 1;
  readonly price: number = 99; // 非响应式常量，不加 @Trace 零开销
}

@ComponentV2
struct CounterRow {
  @Param @Require item: CartItem;          // 外部只读引用输入（零深拷贝）
  @Event onAdd: () => void = () => {};     // 显式事件输出（若需语法糖也可配 !! 双向绑定）

  build() {
    Row({ space: 12 }) {
      Text(\`数量：\${this.item.count}\`)
      Button('+1').onClick(() => this.onAdd())
    }
  }
}

@Entry
@ComponentV2
struct CartPage {
  @Local item: CartItem = new CartItem();

  // 1. 计算属性：依赖未变时多次读取直接命中缓存，避免 build() 重复求值
  @Computed
  get totalPrice(): number {
    return this.item.count * this.item.price;
  }

  // 2. 深度状态监听：支持属性路径，且能通过 IMonitor 同时拿到 before 与 now
  @Monitor('item.count')
  onCountChanged(monitor: IMonitor) {
    const change = monitor.value('item.count');
    console.info(\`数量变更：\${change?.before} -> \${change?.now}\`);
  }

  build() {
    Column({ space: 16 }) {
      Text(\`应付总额：¥\${this.totalPrice}\`)
      CounterRow({
        item: this.item,
        onAdd: () => { this.item.count += 1; } // 状态变更收口回唯一数据源
      })
    }
  }
}
\`\`\`

## 三、工程选型与迁移边界

在实际鸿蒙项目落地与存量演进时，还需要守住三条工程边界：

- **严禁同组件混用**：同一个自定义组件内不能混写 V1（如 \`@State\`）与 V2（如 \`@Local\`）装饰器；对于网络层返回的纯 JSON 对象或第三方 SDK 实例，可调用 \`UIUtils.makeObserved(rawObj)\` 动态赋予 V2 深层可观测能力。
- **序列化与持久化细节**：\`@ObservedV2\` 会在编译后向被 \`@Trace\` 修饰的属性底层注入内部前缀，直接 \`JSON.stringify\` 可能附带框架字段；本地持久化应优先使用官方配套的 \`PersistenceV2\`，网络请求入参建议通过显式 DTO 转换。
- **演进策略**：**全新 HarmonyOS 项目建议 100% 直接采用 V2（\`@ComponentV2\` + \`Repeat\`）**，无论是心智负担还是长列表帧率都显著优于 V1；存量大型 V1 项目无需推倒重来，可按独立路由页或高刷列表模块自底向上渐进替换。
`
    },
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
      excerpt: "把分散在视频会员、云空间、宽带、话费与房租里的自动续费收拢到一处：零广告、不注册账号，提前提醒并一键直达退订。",
      content: `
> 这几年，不知不觉订阅了越来越多按月、按季或按年自动扣费的服务：视频会员、音乐、iCloud、AI 工具、宽带、话费、房租……它们分散在微信、支付宝、银行卡和 Apple ID 里，往往等扣款短信响起，才惊觉好几个会员已经两三个月没打开过了。
>
> 市面上并不缺订阅管理或记账 App，但试用一圈下来，要么开屏广告不断、社区推销繁杂，要么一打开就要求手机号注册登录、把个人消费账单上传云端。于是我决定从零做一款自己每天愿意打开、**安静、克制、100% 尊重隐私**的订阅与周期账单管家——**Renewly**。

## 一、Renewly 有哪些让人眼前一亮的功能？

Renewly 不想做成臃肿的“大而全记账软件”，而是把**管好周期性固定支出**这件事打磨到极简顺手：

![Renewly 四大核心体验：看得清、提醒早、管得住、更安心](./assets/renewly-highlights.svg)

- **3 秒录入，热门服务一键套用**：内置常见会员与生活账单模板，支持周付、月付、季付、年付以及人民币、美元、港币、欧元、日元、英镑 6 种常用币种；暂时停用的会员可以一键标记「暂停」，不计入开销、不发提醒，日后想恢复也不用重新录入。
- **一眼看清钱都花哪儿了**：自动帮你算出「每月固定开销」「年度预计总支出」以及「未来 30 天实际要扣多少钱」，搭配直观的分类占比图和月度账单日历，哪一天要扣哪一笔，心里清清楚楚。
- **记清扣款渠道，一键直达退订入口**：很多时候不是不想取消，而是忘了当初是在 Apple ID、微信还是支付宝开的自动续费。Renewly 支持记录每笔订阅的扣费渠道与退订官网链接，决定不再续费时点一下就能直达管理页面，省去满世界找入口的烦躁。
- **恰到好处的到期提醒 + 桌面小组件**：支持在扣费前 **1~3 天**、按你最方便的时间点提前提醒；把小组件放到手机桌面后，不用打开 App 也能每天自动更新「距离下次扣费还有几天」与本月固定总花费。
- **面容/指纹防窥锁 + 账单随时带走**：开启应用锁后，切到手机多任务界面会自动模糊账单金额，别人借用手机也不怕尴尬；同时支持随时导出完整备份和 Excel / Numbers 表格，换手机也能无损迁移，账单永远属于你自己。

## 二、和市面上同类产品相比，Renewly 的不同与优势在哪？

很多用户问：既然 App Store 里已经有不少订阅管理软件，Renewly 凭什么值得放在手机桌面上？把大家平时最头疼的几个地方放在一起对比，差异一目了然：

| 平时最在意的点 | 市面常见同类 App | Renewly 的做法 |
| --- | --- | --- |
| 账号与隐私 | 多数要求注册登录，账单明细同步到商家服务器 | **100% 纯本地，免注册免登录**，你的每一笔开销只留在你自己的手机里 |
| 界面与打扰 | 开屏广告、会员弹窗、社区种草与理财推广多 | **零广告、零推销**，打开就是干净的账单与日历，支持简 / 繁 / 英三语切换 |
| 续费取消体验 | 只提醒“明天要扣费”，退订入口得自己到处找 | **记录扣费渠道 + 退订直达链接**，收到提醒后立刻能完成决策 |
| 月底日期准确度 | 31 号开的月卡跨过 2 月后，经常错位变成 28 号 | **始终记住原始扣费日**，1 月 31 日 → 2 月底 → 3 月 31 日自动精准对齐 |
| 数据归属感 | 绑定专属云账号，换软件或停服时数据难迁出 | **支持无损备份与表格一键导出**，随时可以把全部明细带走 |

## 三、做一款“安静的工具”

我一直觉得，好的日常工具不该天天想办法抢占你的注意力，更不该靠制造焦虑来刷存在感。Renewly 想做的，就是安安静静待在你的手机里——平时不打扰，只在扣费前夕轻声提醒你一句：“这笔会员快续费了，还要继续用吗？”

如果你正在寻找一款清爽、不传隐私、打开就能用的订阅管家，欢迎了解 [Renewly 隐私政策](./renewly/privacy.html) 与 [使用帮助 & FAQ](./renewly/support.html)，也随时欢迎发邮件告诉我你的想法。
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

  // 零依赖单遍词法着色器（支持 ArkTS / TypeScript / JavaScript / Swift / Shell）
  function highlightCode(rawCode, lang = "") {
    const isShell = /^(sh|bash|zsh|shell)$/i.test(lang);
    const tokenRegex = isShell
      ? /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:if|then|else|fi|for|in|do|done|echo|export|cd|ls|git|npm|node|return|exit)\b)|(\b\d+(?:\.\d+)?\b)/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|(\b(?:struct|class|interface|enum|protocol|extension|typealias|extends|implements|function|func|init|deinit|let|var|const|readonly|final|override|mutating|inout|weak|unowned|private|fileprivate|internal|public|protected|static|get|set|return|guard|if|else|for|in|while|switch|case|break|continue|new|this|self|super|some|import|export|from|as|async|await|try|catch|throw|throws|typeof|instanceof|true|false|null|undefined|nil)\b(?!\s*:))|(\b(?:string|number|boolean|void|any|never|unknown|Decimal|Int|Double|CGFloat|UUID|String|Bool|View|Equatable|Hashable|IMonitor)\b|\b[A-Z][A-Za-z0-9_]*\b)|(\b\d+(?:\.\d+)?\b)|(\b[a-z_][A-Za-z0-9_]*(?=\s*\())|(=>|->|===|!==|==|!=|<=|>=|\+=|-=|\?\.|\?\?)/g;

    let result = "";
    let lastIndex = 0;

    function highlightTemplateLiteral(tpl) {
      // 拆分模板字符串中的 ${...} 插值表达式并递归高亮
      const parts = tpl.slice(1, -1).split(/(\$\{[^}]*\})/g);
      let out = '<span class="tok-str">`';
      for (const part of parts) {
        if (part.startsWith("${") && part.endsWith("}")) {
          const inner = part.slice(2, -1);
          out += '</span><span class="tok-op">${</span>' + highlightCode(inner, lang) + '<span class="tok-op">}</span><span class="tok-str">';
        } else {
          out += escapeHtml(part);
        }
      }
      out += "`</span>";
      return out;
    }

    for (const match of rawCode.matchAll(tokenRegex)) {
      const idx = match.index;
      if (idx > lastIndex) {
        result += escapeHtml(rawCode.slice(lastIndex, idx));
      }

      const full = match[0];
      if (isShell) {
        const [, comment, str, kw, num] = match;
        if (comment) result += `<span class="tok-comment">${escapeHtml(full)}</span>`;
        else if (str) result += `<span class="tok-str">${escapeHtml(full)}</span>`;
        else if (kw) result += `<span class="tok-kw">${escapeHtml(full)}</span>`;
        else if (num) result += `<span class="tok-num">${escapeHtml(full)}</span>`;
        else result += escapeHtml(full);
      } else {
        const [, comment, str, dec, kw, type, num, fn, op] = match;
        if (comment) {
          result += `<span class="tok-comment">${escapeHtml(full)}</span>`;
        } else if (str) {
          if (full.startsWith("`") && full.includes("${")) {
            result += highlightTemplateLiteral(full);
          } else {
            result += `<span class="tok-str">${escapeHtml(full)}</span>`;
          }
        } else if (dec) {
          result += `<span class="tok-dec">${escapeHtml(full)}</span>`;
        } else if (kw) {
          result += `<span class="tok-kw">${escapeHtml(full)}</span>`;
        } else if (type) {
          result += `<span class="tok-type">${escapeHtml(full)}</span>`;
        } else if (num) {
          result += `<span class="tok-num">${escapeHtml(full)}</span>`;
        } else if (fn) {
          result += `<span class="tok-fn">${escapeHtml(full)}</span>`;
        } else if (op) {
          result += `<span class="tok-op">${escapeHtml(full)}</span>`;
        } else {
          result += escapeHtml(full);
        }
      }

      lastIndex = idx + full.length;
    }

    if (lastIndex < rawCode.length) {
      result += escapeHtml(rawCode.slice(lastIndex));
    }
    return result;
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
    let tableLines = [];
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

    function flushTable() {
      if (tableLines.length === 0) return;
      const rows = tableLines
        .map((row) => row.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
        .filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c)));
      tableLines = [];
      if (rows.length === 0) return;
      const [head, ...body] = rows;
      const thead = `<thead><tr>${head.map((c) => `<th>${formatInline(c)}</th>`).join("")}</tr></thead>`;
      const tbody = body.length
        ? `<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${formatInline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`
        : "";
      htmlParts.push(`<div class="prose-table-wrap"><table class="prose-table">${thead}${tbody}</table></div>`);
    }

    for (const line of lines) {
      if (line.trim().startsWith("```")) {
        flushList();
        flushQuote();
        flushTable();
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim() || "text";
          codeLines = [];
        } else {
          const highlightedCode = highlightCode(codeLines.join("\n"), codeLang);
          htmlParts.push(`
            <div class="code-block">
              <div class="code-bar">
                <span class="code-bar-left">
                  <span class="term-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                  <span class="code-lang">${escapeHtml(codeLang)}</span>
                </span>
                <button class="code-copy-btn" type="button">复制代码</button>
              </div>
              <pre><code>${highlightedCode}</code></pre>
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
        flushTable();
        continue;
      }

      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        flushList();
        flushQuote();
        tableLines.push(trimmed);
        continue;
      } else {
        flushTable();
      }

      const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgMatch) {
        flushList();
        flushQuote();
        const alt = escapeHtml(imgMatch[1]);
        const src = escapeHtml(imgMatch[2]);
        const caption = alt ? `<figcaption>${alt}</figcaption>` : "";
        htmlParts.push(`<figure class="prose-figure"><img src="${src}" alt="${alt}" loading="lazy" />${caption}</figure>`);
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
        headings.push({ id, text: text.replace(/`/g, ""), level: 3 });
        htmlParts.push(`<h3 id="${id}">${formatInline(text)}</h3>`);
        continue;
      }

      if (trimmed.startsWith("## ")) {
        headingSeq++;
        const text = trimmed.slice(3).trim();
        const id = `sec-${headingSeq}`;
        headings.push({ id, text: text.replace(/`/g, ""), level: 2 });
        htmlParts.push(`<h2 id="${id}">${formatInline(text)}</h2>`);
        continue;
      }

      htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
    }

    flushList();
    flushQuote();
    flushTable();

    const plainText = raw
      .replace(/```[\s\S]*?```/g, "")
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#>*`\-|]/g, "")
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
