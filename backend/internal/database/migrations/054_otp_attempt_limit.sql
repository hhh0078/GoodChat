-- 文件作用说明：更新验证码失败次数的中文说明为三次失效；保留历史五次计数及现有约束，不修改业务数据。
COMMENT ON COLUMN email_challenges.failed_attempts IS '已提交的错误次数，累计达到三次后正确验证码也不可再用，需重新获取';
