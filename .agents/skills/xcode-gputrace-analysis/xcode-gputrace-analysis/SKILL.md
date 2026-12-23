---
name: xcode-gputrace-analysis
description: 使用本机 Xcode GPU Debugger 打开、回放和对比 .gputrace，定位闪烁、明暗、深度模板及资源绑定异常；适用于需要操作 Xcode 界面取证，或 MCP 无法完整读取渲染捕获的任务。
---

# Xcode GPU Trace 分析

从捕获中获得可复查的 GPU 证据，将观察与根因假设区分开。用户提供现有 `.gputrace` 时直接分析，无须重新录制 Metal System Trace；Instruments `.trace` 与 GPU 帧捕获不是同一种格式。

## 流程

1. 确认捕获路径、待查对象与现象。创建独立输出目录，保留原捕获。记录 Xcode、设备、系统版本及工作区提交。
2. 读取 [Xcode 操作与恢复](references/xcode-workflow.md)。使用桌面工具，或 macOS Accessibility / System Events 与截图操作 Xcode。检查实际权限；缺权限时说明需要用户开启的项目。
3. 一次回放一份捕获，确认 workload 已就绪。以 Mesh / Marker / Pass / 索引数 / 实例数定位 draw。不同捕获的事件编号不能直接作为对应关系。
4. 记录目标 draw 的状态与绑定，按问题比较 PSO、Depth/Stencil、附件格式、Blend、Cull、DepthBias、shader、常量、纹理和实例数据。无法读取的字段写明未知。
5. 用可用的 MCP / 原生读取结果交叉核对。工具返回零 draw 或乱码不代表捕获没有绘制。跨捕获按标签、内容与布局匹配资源，不能只按对象地址匹配。
6. 追踪异常到源代码。A/B 验证应限定目标对象与相关 pass，并在新捕获中核对实际 GPU 状态。按用户任务范围决定是否修改代码或重新构建。
7. 输出报告，附捕获名、GUI 事件编号、Pass/Marker、截图和结构化取值路径。区分已确认事实、解释、待验证项，说明是否完成 Pixel History 或修改后重抓。

## 判断边界

- 在屏幕上看到目标 draw 与对应状态，才记作 GUI 已确认。离线解析结果另注明来源。
- 相同 Mesh 名称不足以证明重复提交；比较索引、实例变换集合、常量与绑定，注明偏移、步长与有效字节范围。仅忽略已确认的对齐填充。
- 提交顺序变化、严格深度测试及不同 Stencil 可支持竞争假设，不能单独证明最终明暗的传播路径。未完成像素级或 A/B 验证时保留结论边界。
- Stencil 位含义、实例 slot 和矩阵布局来自当前引擎代码；不要将某次捕获的数值、地址、编号或 Mesh 写成通用规则。
- GUI 优先按当前可访问性树的角色、名称和标签定位。坐标和元素序号随版本与窗口变化，每次动作后检查结果。

## 工具

`scripts/ax_dump.js` 只读导出 Xcode 首个窗口的有界可访问性树：

```sh
osascript -l JavaScript /path/to/xcode-gputrace-analysis/scripts/ax_dump.js 8 300 > /path/to/output/xcode-ax.txt
```

参数为最大深度、节点数。逐步扩大范围或查询目标子树，避免无限遍历 GPU 资源树。离线解包、性能采样与 Metal 编译可参考已有 `metal-gpu-debug` 的相关部分。
