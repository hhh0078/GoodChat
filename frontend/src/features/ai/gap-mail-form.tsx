/** 文件作用说明：展示邮件里的 AI 待补充事项、免登录提交表单和确认结果。 */
"use client";

import { Alert, Button, Card, Input, Spin } from "antd";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslator } from "@/i18n/use-translator";
import { api, ApiError, errorMessage } from "@/lib/api";
import styles from "./gap-mail-form.module.css";

type GapDetails = { tenant: string; question: string; reason: string };

/** readMailRequest 读取邮件 GET 表单，清理查询参数，保留可供刷新使用的片段凭证。 */
function readMailRequest() {
  const url = new URL(location.href);
  const queryTokens = url.searchParams.getAll("token");
  const answers = url.searchParams.getAll("answer");
  const fromForm = queryTokens.length > 0 || answers.length > 0;
  const token = fromForm
    ? queryTokens.length === 1
      ? queryTokens[0]
      : ""
    : new URLSearchParams(url.hash.slice(1)).get("token") || "";
  const initialAnswer = fromForm && answers.length === 1 ? answers[0].trim() : "";
  if (fromForm) {
    url.searchParams.delete("token");
    url.searchParams.delete("answer");
    url.searchParams.delete("view");
    url.hash = token ? new URLSearchParams({ token }).toString() : "";
    history.replaceState(history.state, "", url);
  }
  return { token, initialAnswer, started: false };
}

/** AIGapMailForm 自动保存邮件 GET 带入的答复，也允许从备用链接打开网页表单。 */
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
  const request = useRef<ReturnType<typeof readMailRequest> | null>(null);

  /** save 在服务端确认写入后展示提交回执，失败时保留答复供用户重试。 */
  const save = useCallback(async (token: string, value: string) => {
    setBusy(true);
    setError(null);
    try {
      await api("/public/ai-gap", { method: "POST", bodyJSON: { token, answer: value } });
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
        setState("ready");
        setError(problem);
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const mail = (request.current ??= readMailRequest());
    const { token, initialAnswer } = mail;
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
        if (initialAnswer && !mail.started) {
          mail.started = true;
          setAnswer(initialAnswer);
          void save(token, initialAnswer);
        } else {
          setState("ready");
        }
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
  }, [reload, save]);

  /** submit 处理从备用入口打开的网页表单。 */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy && answer.trim() && request.current?.token) {
      void save(request.current.token, answer);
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
            <form onSubmit={submit} className={styles.form}>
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
