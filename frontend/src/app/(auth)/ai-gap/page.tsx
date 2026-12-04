/** 文件作用说明：提供邮件进入的免登录 AI 知识补充页面与提交回执。 */
import type { Metadata } from "next";
import { AIGapMailForm } from "@/features/ai/gap-mail-form";

export const metadata: Metadata = { referrer: "no-referrer" };

/** AIGapMailPage 从当前邮件链接加载待补充事项。 */
export default function AIGapMailPage() {
  return <AIGapMailForm />;
}
