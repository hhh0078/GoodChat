// 文件作用说明：通过真实登录路由及隔离PostgreSQL验证验证码三次输错失效和并发计数边界，邮件仅发本地SMTP。
package auth

import (
	"context"
	"net/http/httptest"
	"sync"
	"testing"
)

// TestLoginCodeAttemptLimit 验证两次错误仍可登录、三次错误后正确码失效，并发错误不突破上限且重发可恢复。
func TestLoginCodeAttemptLimit(t *testing.T) {
	f := identityIntegration(t)
	ctx := context.Background()
	for _, tc := range []struct {
		name     string
		failures int
	}{
		{name: "two", failures: 2},
		{name: "three", failures: 3},
		{name: "concurrent", failures: 8},
	} {
		t.Run(tc.name, func(t *testing.T) {
			email := tc.name + "@example.com"
			f.register(t, email)
			code := f.code(t, email, "login")
			wrong := "000000"
			if code == wrong {
				wrong = "999999"
			}
			responses := make(chan *httptest.ResponseRecorder, tc.failures)
			var group sync.WaitGroup
			for attempt := 0; attempt < tc.failures; attempt++ {
				group.Add(1)
				go func() {
					defer group.Done()
					responses <- f.call("POST", "/api/v1/auth/login-code", map[string]string{"email": email, "code": wrong}, nil, "")
				}()
			}
			group.Wait()
			close(responses)
			for response := range responses {
				requireStatus(t, response, 400)
			}
			var attempts int
			if err := f.pool.QueryRow(ctx, "SELECT failed_attempts FROM email_challenges WHERE email=$1 AND purpose='login'", email).Scan(&attempts); err != nil {
				t.Fatal(err)
			}
			if attempts != min(tc.failures, 3) {
				t.Fatalf("失败次数应持久保存且最多为3，实际%d", attempts)
			}
			response := f.call("POST", "/api/v1/auth/login-code", map[string]string{"email": email, "code": code}, nil, "")
			if tc.failures == 2 {
				requireStatus(t, response, 200)
				cookie(t, response)
				return
			}
			requireStatus(t, response, 400)
			if len(response.Result().Cookies()) != 0 {
				t.Fatal("失效验证码仍签发登录Cookie")
			}
			if _, err := f.pool.Exec(ctx, "UPDATE email_challenges SET created_at=now()-interval '61 seconds' WHERE email=$1 AND purpose='login'", email); err != nil {
				t.Fatal(err)
			}
			newCode := f.code(t, email, "login")
			response = f.call("POST", "/api/v1/auth/login-code", map[string]string{"email": email, "code": newCode}, nil, "")
			requireStatus(t, response, 200)
			cookie(t, response)
		})
	}
}
