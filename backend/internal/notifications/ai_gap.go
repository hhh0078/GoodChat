// 文件作用说明：为租户成员批量排队 AI 缺口邮件，并签发只能处理一条待办的短期凭证。
package notifications

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

const aiGapKind = "ai_knowledge_gap"
const aiGapLifetime = 72 * time.Hour

// AIGapGrant 关联指定租户、收件人及待办，不能用于登录或访问其他资源。
type AIGapGrant struct {
	Tenant  string `json:"t"`
	User    string `json:"u"`
	Gap     string `json:"g"`
	Expires int64  `json:"e"`
}

// EnqueueAIGap 在待办事务中为当前有效成员各入队一封；同一缺口的再次命中不重复提醒。
func EnqueueAIGap(ctx context.Context, tx pgx.Tx, tenant, gap string) error {
	_, err := tx.Exec(ctx, `INSERT INTO notification_jobs(tenant_id,user_id,kind,event_key,params,urgent)
		SELECT m.tenant_id,m.user_id,$3,$4,jsonb_build_object('reference',$2::text),true
		FROM tenant_memberships m JOIN ai_pending_items p ON p.tenant_id=m.tenant_id AND p.id=$2::uuid
		WHERE m.tenant_id=$1 AND NOT m.disabled AND m.removed_at IS NULL
		  AND p.status='pending' AND p.knowledge_id IS NULL
		  AND NOT EXISTS(SELECT 1 FROM notification_jobs WHERE tenant_id=$1 AND kind=$3 AND event_key=$4)
		ON CONFLICT(user_id,kind,event_key) DO NOTHING`, tenant, gap, aiGapKind, tenant+":"+gap)
	return err
}

// aiGapSignature 使用专属用途签名，避免与其他认证或邮件凭证互用。
func aiGapSignature(secret, payload string) []byte {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte("goodchat:ai-gap:v1:" + payload))
	return mac.Sum(nil)
}

// issueAIGapGrant 在即将发信时签发凭证，避免队列延迟占用收件人的提交时间。
func issueAIGapGrant(secret, tenant, user, gap string, now time.Time) (string, time.Time, error) {
	if len(secret) < 32 {
		return "", time.Time{}, fmt.Errorf("补充链接签名配置不可用")
	}
	expires := now.Add(aiGapLifetime).Truncate(time.Second)
	raw, err := json.Marshal(AIGapGrant{Tenant: tenant, User: user, Gap: gap, Expires: expires.Unix()})
	if err != nil {
		return "", time.Time{}, err
	}
	payload := base64.RawURLEncoding.EncodeToString(raw)
	return payload + "." + base64.RawURLEncoding.EncodeToString(aiGapSignature(secret, payload)), expires, nil
}

// VerifyAIGapGrant 校验签名和 72 小时时限，返回仅由服务端签发的业务范围。
func VerifyAIGapGrant(secret, token string, now time.Time) (AIGapGrant, bool) {
	var grant AIGapGrant
	payload, signature, found := strings.Cut(token, ".")
	if !found || len(secret) < 32 || len(token) > 512 {
		return grant, false
	}
	proof, err := base64.RawURLEncoding.DecodeString(signature)
	if err != nil || !hmac.Equal(proof, aiGapSignature(secret, payload)) {
		return grant, false
	}
	raw, err := base64.RawURLEncoding.DecodeString(payload)
	if err != nil || json.Unmarshal(raw, &grant) != nil || grant.Tenant == "" || grant.User == "" || grant.Gap == "" || grant.Expires <= now.Unix() {
		return AIGapGrant{}, false
	}
	return grant, true
}
