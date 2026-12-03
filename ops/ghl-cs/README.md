# GHL 客服监控手册（RM199 Genkilogy NeckFix）

这份手册记录老板对「客服信息监控」定下的规则，以及配套脚本的用法。
新的 Claude 对话接手时，**先读完这份手册再开始工作**。

> 这里只写规则和方法，不写顾客的个人资料。

---

## 1. 基本资料

| 项目 | 值 |
|---|---|
| GHL API | `https://services.leadconnectorhq.com`（代理会自动带入 token，`Authorization: Bearer x` 即可） |
| Location ID | `JOBK6AFJoAgvBGGODD6q` |
| API 版本 | conversations / calendars 用 `2021-04-15`；contacts / users / opportunities / workflows 用 `2021-07-28` |
| RM199 Pipeline | `sYg6anFDy4ulSXbx8j0F` |
| 「Source of Leads」栏位 | `rHjutxehegaOX3HfZvY1`（Landing Page / Lead Form / Messenger - SW / Messenger - ZRLF / Bring +1） |
| 分店 | 存在联系人的 `address1` |
| 时区 | 一律用马来西亚时间（Asia/Kuala_Lumpur） |

Node 要走代理：`NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node xxx.mjs`

---

## 2. 回报格式（老板的要求）

- 给老板的总结**全部用华语写**，英文词要翻成华语（例如按钮「Weekday」写成「平日」、「Undeliverable」写成「无法送达」），只有顾客原话才保留原文。**发给顾客的信息**则用顾客选的语言（见第 5 节）。
- 用**表格**，**按急的程度排**：🔥 急 → 🔴 要回 → 🟡 等顾客 → ⚪ 只填表格 → ⚠️ 发送失败 → 🟢 不用回。
- 每位顾客都要附上 **名字 + 电话 + 分店**。
- 每次检查都要**同时检查发送失败**（钱包不够、Meta 限制、号码问题、选错发送号码）。
- **跳过生日相关的对话**、内部公告、自己分店的号码（名字是「Sans …」「Sww」）。
- **应聘者（招聘表格）另外列**，交给 HR，不算顾客。
- 平常**只扫最近 3–4 小时**；老板要求或发现特别情况，才扩大到 24 小时。
- **大型群发（例如 3000+ 的 Birthday Blast）**：会把 RM199 顾客的对话挤到很后面。扫描时：
  - 一律用 `need_deep.mjs`（最多翻 100 页 = 10,000 个对话），在背景执行，时间会比较久。
  - 生日对话（包括按「Contact to Claim Gift」、问生日礼物）**由另一个对话负责，这里不用处理、不用列、不用草拟回复**。只有顾客明显是要预约 RM199 / 问 RM199 价钱（不是问生日礼物）才列出来。
  - 发送失败要把**生日群发的失败另外算一个数字**，不要混进 RM199 的失败名单。
- 群发（blast）之后要用**深度扫描**（每个对话看 60 条信息，翻多页），确认没有信息被盖掉。

---

## 3. 怎样判断「要不要回」

**要回** = 顾客最后一条信息之后，**没有客服亲自回复**。

- 客服回复 = 方向是 outbound，来源**不是** `workflow` 或 `bulk_actions`，而且**没有失败**。从手机或 API 发、没有 userId 的也算。
- **群发和 Workflow 自动信息不算回复。**
- 顾客按了按钮（Weekday / Weekend / Check slots / Book Today），之后只有 Workflow 自动回复 → **还是要回**。
- 同名顾客在**另一个号码**的对话已经被回了 → 不用列（标成 OTHER）。

### 分类（`summ.py` 会自动分）
| 代号 | 意思 | 处理 |
|---|---|---|
| `N` | 要回 | 列出来 |
| `W` | 等顾客：她说「我再告诉你」「Not now」「考虑一下」「no time」「next week」等 | **另外列一个表**，不算要回，但要给老板看 |
| `A` | 只有自动信息：顾客只填了表格、分享号码、选语言、Hi、或按了「Price concern」（Workflow 会自动回） | 简短列出，不算要回 |
| `BOOKED` | 最后两条是预约确认 | 不用回 |
| `T` | 只是回「OK / Received / I'm coming / thanks」 | 不用回 |
| `OTHER` | 已经在另一个号码回过 | 不用回 |

- **顾客发的附件（图片、PDF、GIF）**：不自动略过，**一律列出来交给客服打开审核**，因为可能是付款收据或截图。
- 顾客回「stop / 不要再发 / not interested」：要提醒老板，经老板同意后移出跟进流程。
- 顾客说「登记错了」「已经在另一个号码联系」：建议移出流程。
- 可疑文件（例如「Tax Invoice.img」「.zip」，叫你用电脑打开、转给财务部）：**诈骗**，提醒客服千万不要打开。

---

## 4. 客服在线和预约归属

- 客服在线：`staffnow2.mjs <小时>`，列出每位客服的回复数、第一条和最后一条时间。
- 今天建立的预约：`today_appt.mjs YYYY-MM-DD`，归属规则：
  1. 建立前 30 分钟内有「Booking」类的客服信息，或建立前 15 分钟内有客服信息 → 算那位客服。
  2. 跟另一个预约在 3 分钟内建立，而且对方对话里提到这位顾客的电话或名字 → 算**同伴**，归给同一位客服。
  3. 以上都没有 → 算 **Anna**（Anna 常在自己的手机沟通，GHL 看不到对话）。**没有「顾客自己约」这回事。**
- 取消的预约：`cancel_today.mjs YYYY-MM-DD`。昨天的预约今天才标成取消，多半是**没来（no-show）**；改期不算流失。
- 今天的 Lead：`today_lp.mjs YYYY-MM-DD`；每位 Lead 的现况：`leadstat.mjs lp.txt`。

### 每日预约报告（WhatsApp 可复制版，老板要英文）
1. **今天的预约**：只列**分店 + 人数（Pax）**，加总数。不列顾客名字。
2. **今天取消**：顾客名字、分店、原因（有改期就写改到几时）。同一人多个预约算 1 位。**同一天只是改时间（还是同一天来）不算取消，不用列。**
3. **想约今天但不成功**：只算想约**当天**的；顾客名字、分店、原因。其他日期满了改约的不列。
- 用 WhatsApp 格式（`*粗体*`、不用表格），放在代码框方便复制。
- 脚本：`day_appt.mjs`（当天预约）；取消原因要看对话；「约不到」要扫当天对话里的「满了 / fully booked / 今天有没有位」。

---

## 5. 发信息的规则

1. **先起草，给老板看**；老板回「**发**」才发。老板只说「帮我发」「问他…」时，可以直接发，但发完要贴出完整内容。
2. **按顾客的语言写**：看她选的语言（English / Chinese / Malay）、GHL 标签，以及她自己用什么语言回复。不确定时写**英文在前、中文在后**的双语。称呼用名字，不用全名。
3. **24 小时窗口**：从**顾客最后一次发信息**开始算 24 小时，客服发再多也不会延长。窗口关了，**API 只能发普通文字，发不了模板**，要请客服在 GHL 选模板发，或直接打电话。
4. 有用户名（BSUID、隐藏号码）的顾客，要带上 `conversationId` 发送。
5. API 发出的信息，在 GHL 里**有时显示「Anna CS」，有时没有名字**，要提醒老板。
6. 健康相关的话要温和，用「may be linked to（可能有关）」，不吓顾客、不催促。
7. 涉及配套、价钱、能不能用朋友的配套（需要**朋友同意**）这类事，以分店或老板的决定为准，**不要自己答应**。
8. 周末已满时：问她要不要加入 **Waiting List**，答应在约定的日子（例如星期五）通知结果，同时请她给**理想的日期和时段**。
9. 跟进前先确认**今天有没有人已经发过**，避免顾客收到重复的跟进。

脚本：`send.mjs messages.json`（会回报每条是 delivered / sent / failed）。

---

## 6. 移出跟进流程

- 老板同意后，用 `rmflow.mjs <contactId> ...`，把顾客移出所有 RM199 / NeckFix 的 Workflow（预约确认、提醒、路线等预约相关的 Workflow 会保留）。
- **不设 DND**：老板的意思是，顾客如果**再次登记**，就代表有兴趣，可以重新进流程。
- GHL 里有一个「[WABA] RM199 Stop Request (typed) - Stop All」Workflow **还是草稿**，所以顾客打「stop」**不会自动停止**，需要人手处理。

---

## 7. 常见问题与经验

- **钱包不够钱**（`insufficient funds`）：信息会大量失败，要整理名单给老板，窗口还开着的可以补发。建议开启自动充值。
- **Meta「healthy ecosystem」限制**：营销信息发太多，部分顾客会被挡，不用补发。
- **「WhatsApp is disconnected」**：多半是客服打完电话后**选错了发送号码**，顾客其实没收到，要提醒客服重发。
- **「Message Undeliverable」**：号码没有 WhatsApp，或者顾客封锁了我们，改打电话。
- **国家区号填错**（+81、+62、+27、+20 等）、少一个 0：常常是重复联系人，建议删除或移出流程。
- **改分店或改时间**：要在原本的预约上改，或**先取消旧的再建新的**。只建新的，旧预约的提醒会照样发出，而且会套用新的分店，造成「分店对、时间错」的提醒，顾客会白跑一趟。
- 按「Reschedule」按钮会自动取消预约、放出位子，要提醒客服马上帮顾客改约。

---

## 8. 常用指令

```bash
cd ops/ghl-cs/scripts
export NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt

# 最近 4 小时要回的信息（群发后改用 need_deep.mjs 24）
node need_deep.mjs 4 > need.txt
python3 summ.py need.txt > s.txt
python3 report.py need.txt s.txt
grep "^FAILED|" need.txt          # 发送失败

node staffnow2.mjs 2               # 客服在线情况
node today_appt.mjs 2026-11-29     # 今天建立的预约 + 谁约的
node cancel_today.mjs 2026-11-29   # 今天取消的预约
node day_appt.mjs 2026-11-30       # 今天要来的预约（按预约时间，含分店和状态）
node today_lp.mjs 2026-11-29 > lp.txt && node leadstat.mjs lp.txt   # 今天的 Lead 和现况
node openwin.mjs                   # 24 小时窗口还开着、还没回复我们的顾客
node silent.mjs                    # 窗口还开着、只填了表格或只选了语言的顾客
node slotpend.mjs 2026-11-29       # 客服给了空位、顾客回了、客服还没跟进
```
