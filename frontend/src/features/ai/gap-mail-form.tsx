/** 文件作用说明：展示邮件里的 AI 待补充事项、免登录提交表单和确认结果。 */
"use client";

import { Alert, Button, Card, Input, Spin } from "antd";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslator } from "@/i18n/use-translator";
import { api, ApiError, errorMessage } from "@/lib/api";
import styles from "./gap-mail-form.module.css";

type GapDetails = { tenant: string; question: string; reason: string };

/** AIGapMailForm 仅通过请求正文发送邮件凭证，写入成功后切换至已提交页面状态。 */
export function AIGapMailForm() {
  const tr = useTranslator();
  const [details, setDetails] = useState<GapDetails | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "already" | "unavailable" | "success">(
    "loading",
  );
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    if (!token) {
      setState("unavailable");
      return;
    }
    setState("loading");
    setError(null);
    api<GapDetails>("/public/ai-gap/preview", {
      method: "POST",
      bodyJSON: { token },
      signal: controller.signal,
    })
      .then((gap) => {
        if (controller.signal.aborted) return;
        setDetails(gap);
        setState("ready");
      })
      .catch((problem: unknown) => {
        if (controller.signal.aborted) return;
        if (problem instanceof ApiError && problem.code === "ai_gap_already_handled") {
          const isReceipt = new URLSearchParams(location.search).get("view") === "success";
          setState(isReceipt ? "success" : "already");
        } else {
          setState("unavailable");
          setError(problem);
        }
      });
    return () => controller.abort();
  }, [reload]);

  /** submit 保存客服填写的答复，在服务端确认写入后展示提交回执。 */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !answer.trim()) return;
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    setBusy(true);
    setError(null);
    try {
      await api("/public/ai-gap", { method: "POST", bodyJSON: { token, answer } });
      const confirmationURL = new URL(location.href);
      confirmationURL.searchParams.set("view", "success");
      history.replaceState(history.state, "", confirmationURL);
      setState("success");
    } catch (problem) {
      if (problem instanceof ApiError && problem.code === "ai_gap_already_handled") {
        setState("already");
      } else if (problem instanceof ApiError && problem.code === "ai_gap_link_invalid") {
        setState("unavailable");
        setError(problem);
      } else {
        setError(problem);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <Card className={styles.card}>
        <img className={styles.logo} src="/logo/goodchat-mark.svg" alt="GoodChat" />
        <h1>{state === "success" ? tr("提交成功") : tr("补充知识")}</h1>
        {state === "loading" && <Spin />}
        {state === "success" && (
          <Alert
            showIcon
            type="success"
            title={tr("补充内容已收到，知识发布成功后将自动完成待办。")}
          />
        )}
        {state === "already" && <Alert showIcon type="info" title={tr("这条知识已有人补充。")} />}
        {state === "unavailable" && (
          <Alert
            showIcon
            type="error"
            title={error ? errorMessage(error) : tr("补充链接无效或已过期，请联系管理员。")}
            action={
              error instanceof ApiError &&
              error.code !== "ai_gap_link_invalid" && (
                <Button onClick={() => setReload(reload + 1)}>{tr("重试")}</Button>
              )
            }
          />
        )}
        {state === "ready" && details && (
          <>
            <dl className={styles.details}>
              <dt>{tr("租户")}</dt>
              <dd>{details.tenant}</dd>
              <dt>{tr("访客问题")}</dt>
              <dd>{details.question}</dd>
              <dt>{tr("缺失说明")}</dt>
              <dd>{details.reason}</dd>
            </dl>
            <form onSubmit={(event) => void submit(event)} className={styles.form}>
              <label htmlFor="ai-gap-answer">{tr("补充的准确答复")}</label>
              <Input.TextArea
                id="ai-gap-answer"
                rows={5}
                required
                maxLength={4000}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
              />
              {Boolean(error) && <Alert showIcon type="error" title={errorMessage(error)} />}
              <Button type="primary" htmlType="submit" loading={busy} disabled={!answer.trim()}>
                {tr("提交补充")}
              </Button>
            </form>
          </>
        )}
      </Card>
    </main>
  );
}
