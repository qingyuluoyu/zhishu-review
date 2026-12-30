# 智枢 · 数据分析评审版

用浏览器打开工作台，通过内置的示例工单或你自己的 UTF-8 CSV 文件体验筛选、统计和结果导出。数值统计基于当前筛选后的全部记录，表格分页仅影响显示。

文件由浏览器本地读取，工作台评审版使用静态托管。平台登录、数据库连接、员工调用与 AI 任务由完整系统提供。

## 本地检查

在此目录启动静态 HTTP 服务并打开首页。核心分析逻辑可执行 `node --test analysis.test.mjs`。

## 来源

基于 [UniEmployee](https://github.com/zj-unicom-ai/UniEmployee) 改编，保留 MIT 许可证。
