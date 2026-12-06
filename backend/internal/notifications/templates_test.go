// 文件作用说明：验证九语言模板转义、受控链接和跨午夜及夏令时调度。
package notifications

import (
	"net/url"
	"strings"
	"supportdesk/backend/internal/localization"
	"testing"
	"time"
)

// TestQuietHours 验证跨午夜、非跨午夜与夏令时切换后的本地静默结束时刻。
func TestQuietHours(t *testing.T) {
	for _, c := range []struct {
		at, zone, want string
		start, end     int
	}{{"2026-11-18T14:30:00Z", "Asia/Shanghai", "2026-11-19T00:00:00Z", 22, 8}, {"2026-03-08T06:30:00Z", "America/New_York", "2026-03-08T12:00:00Z", 22, 8}, {"2026-11-01T05:30:00Z", "America/New_York", "2026-11-01T13:00:00Z", 22, 8}, {"2026-11-18T09:30:00Z", "UTC", "2026-11-18T17:00:00Z", 9, 17}} {
		at, _ := time.Parse(time.RFC3339, c.at)
		if got := NextAllowed(at, c.zone, c.start, c.end).UTC().Format(time.RFC3339); got != c.want {
			t.Fatal(c.zone, got, c.want)
		}
	}
}

// TestNineLanguageTemplates 验证全场景九语言有译文、HTML转义、按钮携带明确语言与时区。
func TestNineLanguageTemplates(t *testing.T) {
	for _, locale := range localization.Locales {
		for _, d := range Definitions {
			m, e := Render("https://goodchat.example", locale, "Asia/Shanghai", d, map[string]string{"code": "123456", "token": "preview", "tenant": "<img src=x onerror=alert(1)>"}, localization.Text(locale, d.Subject), localization.Text(locale, d.Body), localization.Text(locale, d.Button), -1)
			if e != nil {
				t.Fatal(d.Kind, e)
			}
			if strings.Contains(m.HTML, "<img src=x") {
				t.Fatal("业务变量未转义")
			}
			if d.Path != "" && (!strings.Contains(m.HTML, "timezone=Asia%2FShanghai") || !strings.Contains(m.HTML, "lang="+locale)) {
				t.Fatal("按钮偏好缺失")
			}
			if strings.HasPrefix(d.Kind, "code_") && !strings.Contains(m.Body, "123456") {
				t.Fatal("验证码丢失")
			}
			if locale != "zh-CN" && localization.Text(locale, d.Subject) == d.Subject {
				t.Fatal("缺少译文", locale, d.Kind)
			}
		}
	}
}

// TestWalletCreditTemplate 验证旧自定义模板仍显示入账原因和流水编号，且转义管理员填写的原因。
func TestWalletCreditTemplate(t *testing.T) {
	d, _ := Find("topup")
	mail, err := Render("https://goodchat.example", "en", "UTC", d,
		map[string]string{"amount": "CNY 3.00", "reference": "ledger-123", "reason": "<manual credit>"},
		"Wallet update", "Your balance increased by {amount}.", "View wallet", 3)
	if err != nil || !strings.Contains(mail.Body, "Transaction reference: ledger-123") || !strings.Contains(mail.Body, "Reason for credit: <manual credit>") || strings.Contains(mail.HTML, "<manual credit>") {
		t.Fatal("余额增加邮件丢失业务字段或未转义", err)
	}
}

// TestInvalidTemplates 验证邮件头注入、未知变量及危险站点地址被拒绝。
func TestInvalidTemplates(t *testing.T) {
	for _, v := range [][3]string{{"x\r\nBcc: x", "body", ""}, {"title", "{token}", ""}, {"title", "{bad", ""}, {"", "body", ""}} {
		if Validate(v[0], v[1], v[2]) == nil {
			t.Fatal("非法模板未拒绝")
		}
	}
	d, _ := Find("test")
	if _, e := Render("javascript:alert(1)", "en", "UTC", d, nil, "title", "body", "button", 0); e == nil {
		t.Fatal("危险站点未拒绝")
	}
}

// TestHandoffConversationLink 验证真实会话深链、旧模板兼容和不可信编号降级，不允许邮件指定租户或外部地址。
func TestHandoffConversationLink(t *testing.T) {
	d, _ := Find("handoff_waiting")
	const conversation = "11a1e08d-91f6-40ac-b173-4feddfdd39b9"
	for _, reference := range []string{conversation, strings.ToUpper(conversation), "", "task-1", conversation + "&tenant=other", "//evil.example"} {
		mail, err := Render("https://goodchat.example", "zh-CN", "Asia/Shanghai", d, map[string]string{"tenant": "GoodHR", "reference": reference, "question": "会封号吗", "reason": "需要人工处理"}, "人工接待提醒", "旧模板正文", "打开工作台", 2)
		if err != nil {
			t.Fatal(err)
		}
		start := strings.Index(mail.Body, "https://goodchat.example/workspace?")
		if start < 0 {
			t.Fatal("缺少固定站内入口")
		}
		link, err := url.Parse(strings.Split(mail.Body[start:], "\n")[0])
		if err != nil || link.Host != "goodchat.example" || link.Path != "/workspace" {
			t.Fatal("邮件目标异常", err)
		}
		q := link.Query()
		want := ""
		if reference == conversation || reference == strings.ToUpper(conversation) {
			want = conversation
		}
		if q.Get("conversation") != want || q.Get("tenant") != "" || q.Get("tenant_id") != "" || q.Get("lang") != "zh-CN" || q.Get("timezone") != "Asia/Shanghai" {
			t.Fatal("会话定位或偏好参数错误", link)
		}
		if !strings.Contains(mail.Body, "会封号吗") || !strings.Contains(mail.Body, "需要人工处理") {
			t.Fatal("旧模板的问题详情丢失")
		}
	}
}

// TestAIGapGrantExpiresAt72Hours 验证邮件凭证准确过期，并绑定租户、收件人与待办。
func TestAIGapGrantExpiresAt72Hours(t *testing.T) {
	secret := strings.Repeat("test-key", 5)
	start := time.Unix(1800000000, 0)
	token, expires, err := issueAIGapGrant(secret, "tenant", "recipient", "gap", start)
	if err != nil || expires.Sub(start) != 72*time.Hour {
		t.Fatal("邮件链接有效期不是 72 小时")
	}
	grant, ok := VerifyAIGapGrant(secret, token, expires.Add(-time.Second))
	if !ok || grant.Tenant != "tenant" || grant.User != "recipient" || grant.Gap != "gap" {
		t.Fatal("有效凭证没有绑定目标租户、收件人及事项")
	}
	if _, ok := VerifyAIGapGrant(secret, token, expires); ok {
		t.Fatal("过期链接仍可提交")
	}
}

// TestAIGapWebsiteButton 验证邮件只有可直接跳转的网页按钮，同时保留收件人语言和一次性凭证。
func TestAIGapWebsiteButton(t *testing.T) {
	d, _ := Find(aiGapKind)
	locale, zone := "ja", "Asia/Tokyo"
	params := map[string]string{"token": "example-token", "tenant": "Tenant", "question": "<script>test</script>", "reason": "Explanation", "expires_at": "Tomorrow"}
	mail, err := Render("https://goodchat.example", locale, zone, d, params,
		localization.Text(locale, d.Subject), localization.Text(locale, d.Body), localization.Text(locale, d.Button), -1)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Count(mail.HTML, "<a ") != 1 ||
		!strings.Contains(mail.HTML, `<a href="https://goodchat.example/ai-gap?lang=ja&amp;timezone=Asia%2FTokyo#token=example-token"`) ||
		!strings.Contains(mail.HTML, `style="display:inline-block;padding:13px 22px;background:#1455ff`) ||
		!strings.Contains(mail.HTML, `>ウェブページで入力</a>`) {
		t.Fatal("邮件缺少本地语言的网页填写按钮")
	}
	for _, unexpected := range []string{"<form", "<textarea", "<input", "<script>"} {
		if strings.Contains(mail.HTML, unexpected) {
			t.Fatalf("邮件内不应出现 %s", unexpected)
		}
	}
	if !strings.Contains(mail.Body, "ウェブページで入力：https://goodchat.example/ai-gap?lang=ja&timezone=Asia%2FTokyo#token=example-token") {
		t.Fatal("纯文本邮件缺少网页填写地址")
	}
}
