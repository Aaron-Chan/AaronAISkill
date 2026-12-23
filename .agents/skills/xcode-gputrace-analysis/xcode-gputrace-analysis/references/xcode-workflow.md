# Xcode 操作与恢复

## 打开和回放

用 `xcode-select -p` 与 `xcodebuild -version` 确认完整 Xcode，确认捕获文件存在，不改动其中 `store0` 等内容。通过参数数组打开路径：

```python
subprocess.run(['open', '-a', 'Xcode', str(capture_path)], check=True)
```

观察窗口、工具栏与回放对话框，选择兼容的本机或连接设备。等待回放结束，出现命令列表、附件或资源视图后再取证。窗口打开不表示回放成功。

使用 System Events 的 `applicationProcesses.byName('Xcode')` 检查窗口和 `uiElements()`。`role()`、`title()`、`description()`、`value()` 可能分别报错，应逐项容错。AX 元素序号只对当前树有效。AX 未暴露某控件时，截图定位后点击，再检查结果。

辅助功能与屏幕录制是两项权限，授权主体可能是启动代理的宿主程序。检查实际调用结果，不凭软件安装状态推断权限。截图可用参数数组调用 `/usr/sbin/screencapture -x output.png`；它会截取桌面，有其他窗口时优先用窗口捕获工具，或指定已核实的 Xcode 窗口 ID。

## 定位和比较

1. 按 Mesh 标签、debug group 或相关资源搜索，展开 encoder 与 pass。
2. 确认 draw 的 index count、instance count 和 Mesh 绑定，避免选中同名对象或相邻 draw。
3. 记录 GUI 事件编号。原生 capture record 下标与第三方解析器编号另列，不自行推算对应关系。
4. 打开 Bound Resources 与状态检查器，按当前界面控件名称识别位置。保存 draw 行与关键状态截图。
5. Depth/Stencil 记录 depth compare/write，以及前后面 reference、compare、read/write mask、fail/depth-fail/pass operation。
6. 对比 Pipeline、shader、附件、Cull、Blend、Bias、资源槽。缓冲记录 offset、stride、格式与有效范围；地址不同不代表内容不同。
7. 停止当前 GPU workload 后再回放第二份捕获，按资源与实例内容重新定位对应 draw，逐项比较记录。

需要 Pixel History 或 shader 调试时，先确认当前 Xcode、设备与捕获支持该功能。执行后记录结果；找不到入口或不可用时写明限制，不声称已经完成。

## 失败恢复

- **guest app crashed / 512**：本次曾在旧 workload 尚存时出现。停止旧 workload，保存诊断，再单独重试一次；该错误码本身不能确定原因。
- **无响应**：检查是否仍在加载、回放，或存在模态对话框。保存错误与截图，不重复发送点击或同时启动多个回放。
- **重启**：优先正常退出。用户已授权强退时，确认进程后可用 `killall -9 Xcode`，再打开一份捕获。这会丢失其他窗口未保存的编辑，未经授权不要自动强退。
- **重试仍失败**：记录设备、版本、错误与失败阶段，停止重复重启。继续读取能够验证的离线字段，并说明缺少的 GUI 证据。

## 报告

逐项对比捕获 A/B 的事件编号、Pass、Mesh、IndexCount/InstanceCount、Depth/Stencil、shader、绑定和实例数据，链接对应截图或导出文件。将“观察”“解释”“待验证实验”分开。项目报告保存在用户指定目录，不把一次排查的推测写成后续任务的固定结论。
