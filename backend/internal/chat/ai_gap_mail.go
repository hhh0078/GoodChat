// 文件作用说明：验证邮件补充凭证并处理指定 AI 待办的免登录查看与首次提交。
package chat

import (
	"errors"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
	"supportdesk/backend/internal/notifications"
	"supportdesk/backend/internal/platform"
)

// aiGapMailLinkError 对错误、失效或收件成员停用的链接返回相同信息。
func aiGapMailLinkError() error {
	return platform.Fail(400, "ai_gap_link_invalid", "补充链接无效或已过期，请联系管理员。")
}

// aiGapFromMail 只授权链接里的租户、成员与待办；预览不消耗提交资格。
func (s *Service) aiGapFromMail(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var in struct {
		Token  string `json:"token"`
		Answer string `json:"answer"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, 32*1024)
	if err := platform.Decode(w, r, &in); err != nil {
		replyError(w, r, err)
		return
	}
	grant, valid := notifications.VerifyAIGapGrant(s.cfg.AuthSecret, in.Token, time.Now())
	if !valid {
		replyError(w, r, aiGapMailLinkError())
		return
	}
	ctx := r.Context()
	preview := r.URL.Path == "/api/v1/public/ai-gap/preview"
	var result map[string]any
	err := platform.TenantTx(ctx, s.pool, grant.Tenant, func(tx pgx.Tx) error {
		query := `SELECT t.name,p.question,p.reason,p.status,p.knowledge_id IS NOT NULL,m.id::text
			FROM ai_pending_items p JOIN tenants t ON t.id=p.tenant_id
			JOIN tenant_memberships m ON m.tenant_id=p.tenant_id AND m.user_id=$3
			WHERE p.tenant_id=$1 AND p.id=$2 AND t.status='active' AND NOT m.disabled AND m.removed_at IS NULL`
		if !preview {
			if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1,47))", grant.Tenant); err != nil {
				return err
			}
			if time.Now().Unix() >= grant.Expires {
				return aiGapMailLinkError()
			}
			query += " FOR UPDATE OF p"
		}
		var tenantName, question, reason, status, member string
		var submitted bool
		err := tx.QueryRow(ctx, query, grant.Tenant, grant.Gap, grant.User).Scan(&tenantName, &question, &reason, &status, &submitted, &member)
		if errors.Is(err, pgx.ErrNoRows) {
			return aiGapMailLinkError()
		}
		if err != nil {
			return err
		}
		if submitted || status == "resolved" || status == "supplementing" {
			return aiGapAlreadySubmitted()
		}
		if status != "pending" {
			return aiGapMailLinkError()
		}
		if preview {
			result = map[string]any{"tenant": tenantName, "question": question, "reason": reason}
			return nil
		}
		a := actor{TenantID: grant.Tenant, MemberID: member, UserID: grant.User}
		if _, err := s.submitAIGap(ctx, tx, a, grant.Gap, question, aiGapSupplementInput{Answer: in.Answer}); err != nil {
			return err
		}
		result = map[string]any{"submitted": true}
		return audit(ctx, tx, a, "ai_gap.submitted_by_email", grant.Gap, nil)
	})
	if err != nil {
		replyError(w, r, err)
		return
	}
	platform.JSON(w, 200, result)
}
