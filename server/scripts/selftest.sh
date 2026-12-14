#!/usr/bin/env bash
# ============================================================
# 拾遗后端自测脚本
# 覆盖:契约 01 的全部 22 个接口 + 安全自测六项(注入/脱敏/错误包装/分页上限/鉴权/限流)
# 前提:目标服务为「全新实例」(限流计数从 0 开始,库为种子初始状态)
# 用法:bash scripts/selftest.sh
# 退出码:0 = 全部通过;非 0 = 存在失败断言
# ============================================================
set -u

# Windows(Git Bash)兼容:curl.exe 会把命令行中文参数按 ANSI 码页(GBK)编码,
# python 默认也按 cp936 输出,导致中文断言比对失败。统一按 UTF-8 处理。
export PYTHONIOENCODING=utf-8
export PYTHONUTF8=1

BASE_URL="http://127.0.0.1:${PORT:-3001}"
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_PATH="$SELF_DIR/../data/heritage.db"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
PASS=0
FAIL=0
TOKEN=""

echo "=========================================================="
echo " 拾遗后端自测  目标: $BASE_URL"
echo "=========================================================="

# 等待服务就绪(最多 10 秒)
ready=""
for _ in $(seq 1 20); do
  if curl -s -o /dev/null --max-time 2 "$BASE_URL/api/banners"; then
    ready="yes"
    break
  fi
  sleep 0.5
done
if [ "$ready" != "yes" ]; then
  echo "[FATAL] 服务未就绪,请先启动:node src/app.js"
  exit 2
fi

# ---------- 工具函数 ----------

# call <标签> <curl 参数...>:发起请求,body 存 $T/<标签>.body,HTTP 码存 .http,打印摘要
call() {
  local tag="$1"; shift
  local http snippet
  http=$(curl -s -o "$T/$tag.body" -w '%{http_code}' --max-time 10 "$@")
  echo "$http" > "$T/$tag.http"
  snippet=$(head -c 150 "$T/$tag.body" 2>/dev/null | tr '\n' ' ')
  echo "--- [$tag] HTTP $http  $snippet"
}

# jget <标签> <python 表达式>:从响应 JSON 提取字段值(表达式基于变量 d)
jget() {
  python3 - "$T/$1.body" "$2" <<'PYEOF'
import sys, json
try:
    with open(sys.argv[1], encoding="utf-8") as f:
        d = json.load(f)
except Exception:
    print("<<NOT_JSON>>")
    sys.exit(0)
try:
    v = eval(sys.argv[2], {"d": d})
except Exception:
    print("<<EXPR_ERR>>")
    sys.exit(0)
if isinstance(v, (dict, list)):
    print(json.dumps(v, ensure_ascii=False))
else:
    print(v)
PYEOF
}

# check_eq <描述> <标签> <表达式> <期望值>
check_eq() {
  local desc="$1" tag="$2" expr="$3" expect="$4" actual
  actual=$(jget "$tag" "$expr")
  if [ "$actual" == "$expect" ]; then
    echo "[PASS] $desc"
    PASS=$((PASS + 1))
  else
    echo "[FAIL] $desc — 期望 [$expect] 实得 [$actual]"
    FAIL=$((FAIL + 1))
  fi
}

# check_http <描述> <标签> <期望 HTTP 状态码>
check_http() {
  local desc="$1" tag="$2" expect="$3" actual
  actual=$(cat "$T/$tag.http")
  if [ "$actual" == "$expect" ]; then
    echo "[PASS] $desc"
    PASS=$((PASS + 1))
  else
    echo "[FAIL] $desc — 期望 HTTP $expect 实得 HTTP $actual"
    FAIL=$((FAIL + 1))
  fi
}

# check_match <描述> <标签> <子串>:断言响应中包含该子串
check_match() {
  local desc="$1" tag="$2" pattern="$3"
  if grep -qF -- "$pattern" "$T/$tag.body" 2>/dev/null; then
    echo "[PASS] $desc"
    PASS=$((PASS + 1))
  else
    echo "[FAIL] $desc — 响应中应包含 [$pattern]"
    FAIL=$((FAIL + 1))
  fi
}

# check_no_match <描述> <标签> <子串>:断言响应中不含该子串
check_no_match() {
  local desc="$1" tag="$2" pattern="$3"
  if grep -qF -- "$pattern" "$T/$tag.body" 2>/dev/null; then
    echo "[FAIL] $desc — 响应中不应出现 [$pattern]"
    FAIL=$((FAIL + 1))
  else
    echo "[PASS] $desc"
    PASS=$((PASS + 1))
  fi
}

# ============================================================
# 第一部分:公开接口(契约 01 §1,接口 1~6)
# ============================================================
echo ""
echo "---------- 公开接口(1~6) ----------"

# 接口 1:GET /api/heritage 列表与筛选
call t1a "$BASE_URL/api/heritage"
check_eq  "接口1 列表 code=0"           t1a 'd["code"]' '0'
check_eq  "接口1 种子总数 total=8"      t1a 'd["data"]["total"]' '8'
check_eq  "接口1 默认 pageSize=10"      t1a 'd["data"]["pageSize"]' '10'

call t1b "$BASE_URL/api/heritage?page=1&pageSize=3"
check_eq  "接口1 分页 pageSize=3 生效"  t1b 'len(d["data"]["list"])' '3'

call t1c -G "$BASE_URL/api/heritage" --data "category=%E6%B0%91%E4%BF%97"
check_eq  "接口1 category=民俗 筛选"    t1c 'd["data"]["total"]' '2'

call t1d -G "$BASE_URL/api/heritage" --data "keyword=%E5%89%AA%E7%BA%B8"
check_eq  "接口1 keyword=剪纸 命中"     t1d 'd["data"]["total"]' '1'
check_eq  "接口1 命中标题=中国剪纸"     t1d 'd["data"]["list"][0]["title"]' '中国剪纸'

call t1e -G "$BASE_URL/api/heritage" --data "era=%E5%85%88%E7%A7%A6"
check_eq  "接口1 era=先秦 筛选"         t1e 'd["data"]["total"]' '1'

# 接口 2:GET /api/heritage/:id 详情 + views 自增
call t2a "$BASE_URL/api/heritage/1"
check_eq  "接口2 详情 code=0"           t2a 'd["code"]' '0'
check_eq  "接口2 标题=中国剪纸"         t2a 'd["data"]["title"]' '中国剪纸'
check_eq  "接口2 正文 3 段(2 个换行)"  t2a 'd["data"]["content"].count(chr(10))' '2'
check_eq  "接口2 图集 3 条(含音频)"    t2a 'len(d["data"]["media"])' '3'
check_match "接口2 图集含 narr-1.mp3"   t2a 'narr-1.mp3'
v1=$(jget t2a 'd["data"]["views"]')
call t2b "$BASE_URL/api/heritage/1"
check_eq  "接口2 每次访问 views+1"      t2b 'd["data"]["views"]' "$((v1 + 1))"

call t2c "$BASE_URL/api/heritage/999"
check_eq  "接口2 不存在 → code 1002"    t2c 'd["code"]' '1002'

# 接口 3:GET /api/heritage/:id/comments(仅 approved)
call t3a "$BASE_URL/api/heritage/1/comments"
check_eq  "接口3 已通过留言=1(待审不公开)" t3a 'd["data"]["total"]' '1'
check_no_match "接口3 响应不含 status 字段" t3a '"status"'
call t3b "$BASE_URL/api/heritage/999/comments"
check_eq  "接口3 项目不存在 → 1002"     t3b 'd["code"]' '1002'

# 接口 4:POST /api/heritage/:id/comments 提交留言
cat > "$T/c1.json" <<'EOF'
{"nickname":"自测小明","content":"接口自测留言:剪纸真美,期待体验课。"}
EOF
call t4a -X POST "$BASE_URL/api/heritage/1/comments" -H 'Content-Type: application/json' --data-binary @"$T/c1.json"
check_eq  "接口4 提交成功 code=0"       t4a 'd["code"]' '0'
check_eq  "接口4 新留言状态 pending"    t4a 'd["data"]["status"]' 'pending'
CID=$(jget t4a 'd["data"]["id"]')
call t4b "$BASE_URL/api/heritage/1/comments"
check_eq  "接口4 待审留言未出现在公开列表" t4b 'd["data"]["total"]' '1'

# 接口 4b:XSS 攻击串入库前转义
cat > "$T/c2.json" <<'EOF'
{"nickname":"<b>小测</b>","content":"<script>alert(1)</script>你好,这条留言应被转义。"}
EOF
call t4c -X POST "$BASE_URL/api/heritage/1/comments" -H 'Content-Type: application/json' --data-binary @"$T/c2.json"
check_eq  "接口4 XSS 串提交仍成功(转义)" t4c 'd["code"]' '0'
XSS_CID=$(jget t4c 'd["data"]["id"]')
call t4d -X POST "$BASE_URL/api/heritage/1/comments" -H 'Content-Type: application/json' -d '{"nickname":"","content":"x"}'
check_eq  "接口4 空昵称 → 1001"         t4d 'd["code"]' '1001'

# 接口 5:GET /api/banners
call t5 "$BASE_URL/api/banners"
check_eq  "接口5 轮播 2 条"             t5 'len(d["data"])' '2'
check_eq  "接口5 首条标题"              t5 'd["data"][0]["title"]' '非遗里的中国年'

# 接口 6:GET /api/timeline 固定 era 顺序
call t6 "$BASE_URL/api/timeline"
check_eq  "接口6 era 固定顺序"          t6 '"|".join(x["era"] for x in d["data"])' '先秦|汉唐|宋元|明清|传承至今'
check_eq  "接口6 先秦 count=1"          t6 'd["data"][0]["count"]' '1'
check_eq  "接口6 传承至今 count=1"      t6 'd["data"][4]["count"]' '1'

# ============================================================
# 第二部分:认证接口(契约 01 §2,接口 7~8)
# ============================================================
echo ""
echo "---------- 认证接口(7~8) ----------"

# 接口 7:POST /api/auth/login
call t7 -X POST "$BASE_URL/api/auth/login" -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}'
check_eq  "接口7 登录成功 code=0"       t7 'd["code"]' '0'
check_eq  "接口7 role=admin"            t7 'd["data"]["role"]' 'admin'
check_eq  "接口7 nickname=管理员"       t7 'd["data"]["nickname"]' '管理员'
check_no_match "安全项2 登录响应不含 password_hash" t7 'password_hash'
TOKEN=$(jget t7 'd["data"]["token"]')

call t7b -X POST "$BASE_URL/api/auth/login" -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"wrong-pass"}'
check_eq  "接口7 密码错误 → 1001 统一提示" t7b 'd["code"]' '1001'
check_match "接口7 防枚举统一文案"      t7b '账号或密码不正确'

# 接口 8:GET /api/auth/me
call t8 "$BASE_URL/api/auth/me" -H "Authorization: Bearer $TOKEN"
check_eq  "接口8 me code=0"             t8 'd["code"]' '0'
check_eq  "接口8 username=admin"        t8 'd["data"]["username"]' 'admin'
check_eq  "接口8 nickname=管理员"       t8 'd["data"]["nickname"]' '管理员'
check_no_match "安全项2 me 不含 password_hash" t8 'password_hash'

# ============================================================
# 第三部分:管理接口(契约 01 §3,接口 9~22)
# ============================================================
echo ""
echo "---------- 管理接口(9~22,带 token) ----------"

# 接口 9:GET /api/admin/stats
call t9 "$BASE_URL/api/admin/stats" -H "Authorization: Bearer $TOKEN"
check_eq  "接口9 heritageTotal=8"       t9 'd["data"]["heritageTotal"]' '8'
check_eq  "接口9 待审留言=4(种子2+自测2)" t9 'd["data"]["commentPending"]' '4'
check_eq  "接口9 分类分布 4 类"         t9 'len(d["data"]["categoryDist"])' '4'
check_eq  "接口9 最新留言 5 条"         t9 'len(d["data"]["recentComments"])' '5'
check_match "接口9 最新留言含非遗标题"  t9 'heritageTitle'

# 接口 11:POST /api/admin/heritage 新增(draft)
call t11 -X POST "$BASE_URL/api/admin/heritage" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"\u81ea\u6d4b\u9879\u76ee","category":"\u6c11\u4fd7","province":"\u6d4b\u8bd5\u7701","era":"\u4f20\u627f\u81f3\u4eca","status":"draft","summary":"\u63a5\u53e3\u81ea\u6d4b\u4e34\u65f6\u9879\u76ee"}'
check_eq  "接口11 新增成功 code=0"      t11 'd["code"]' '0'
check_eq  "接口11 新增状态 draft"       t11 'd["data"]["status"]' 'draft'
HID=$(jget t11 'd["data"]["id"]')

# 接口 10:GET /api/admin/heritage(含 draft、keyword、status 筛选)
call t10 "$BASE_URL/api/admin/heritage?status=draft" -H "Authorization: Bearer $TOKEN"
check_eq  "接口10 draft 筛选 total=1"   t10 'd["data"]["total"]' '1'
check_eq  "接口10 命中自测项目"         t10 'd["data"]["list"][0]["title"]' '自测项目'
call t10b "$BASE_URL/api/admin/heritage" -H "Authorization: Bearer $TOKEN"
check_eq  "接口10 全量含 draft total=9" t10b 'd["data"]["total"]' '9'

# 接口 12:PUT /api/admin/heritage/:id 更新
call t12 -X PUT "$BASE_URL/api/admin/heritage/$HID" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"\u81ea\u6d4b\u9879\u76ee\u6539"}'
check_eq  "接口12 更新成功 code=0"      t12 'd["code"]' '0'
check_eq  "接口12 标题已变更"           t12 'd["data"]["title"]' '自测项目改'
call t12b -G "$BASE_URL/api/admin/heritage" --data "keyword=%E8%87%AA%E6%B5%8B" -H "Authorization: Bearer $TOKEN"
check_eq  "接口12 keyword 查回更新值"   t12b 'd["data"]["list"][0]["title"]' '自测项目改'
check_match "接口12 返回 updated_at"    t12b 'updated_at'

# 接口 14:GET /api/admin/heritage/:id/media
call t14 "$BASE_URL/api/admin/heritage/1/media" -H "Authorization: Bearer $TOKEN"
check_eq  "接口14 剪纸图集 3 条"        t14 'len(d["data"])' '3'
check_eq  "接口14 sort 升序首条"        t14 'd["data"][0]["sort"]' '1'

# 接口 15:POST /api/admin/heritage/:id/media 新增素材(2 条,1 条留作级联验证)
call t15 -X POST "$BASE_URL/api/admin/heritage/$HID/media" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"type":"image","title":"\u81ea\u6d4b\u7d20\u6750A","url":"/static/images/logo.webp"}'
check_eq  "接口15 新增素材 code=0"      t15 'd["code"]' '0'
MID1=$(jget t15 'd["data"]["id"]')
call t15b -X POST "$BASE_URL/api/admin/heritage/$HID/media" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"type":"video","url":"/static/video/intro.mp4"}'
MID2=$(jget t15b 'd["data"]["id"]')
call t15c -X POST "$BASE_URL/api/admin/heritage/$HID/media" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"type":"flash","url":"/x.swf"}'
check_eq  "接口15 非法 type → 1001"     t15c 'd["code"]' '1001'

# 接口 16:DELETE /api/admin/media/:id
call t16 -X DELETE "$BASE_URL/api/admin/media/$MID1" -H "Authorization: Bearer $TOKEN"
check_eq  "接口16 删除素材 code=0"      t16 'd["code"]' '0'
call t16b "$BASE_URL/api/admin/heritage/$HID/media" -H "Authorization: Bearer $TOKEN"
check_eq  "接口16 删除后剩 1 条(级联备用)" t16b 'len(d["data"])' '1'

# 接口 17:GET /api/admin/comments(join heritageTitle)
call t17 "$BASE_URL/api/admin/comments?status=pending" -H "Authorization: Bearer $TOKEN"
check_eq  "接口17 pending 筛选 total=4" t17 'd["data"]["total"]' '4'
check_match "接口17 列表含 heritageTitle" t17 'heritageTitle'
call t17b "$BASE_URL/api/admin/comments" -H "Authorization: Bearer $TOKEN"
check_eq  "接口17 全量留言 total=8"     t17b 'd["data"]["total"]' '8'

# 安全项1(XSS 转义验证):管理端可见转义后的内容
check_match "安全项1 XSS 串已转义入库"  t17b '&lt;script&gt;'
check_no_match "安全项1 无裸 <script> 出库" t17b '<script>alert'

# 接口 18:PUT /api/admin/comments/:id/status 审核
call t18 -X PUT "$BASE_URL/api/admin/comments/$CID/status" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"status":"approved"}'
check_eq  "接口18 审核通过 code=0"      t18 'd["code"]' '0'
check_eq  "接口18 返回新状态"           t18 'd["data"]["status"]' 'approved'
call t18b "$BASE_URL/api/heritage/1/comments"
check_eq  "接口18 审核后公开列表=2"     t18b 'd["data"]["total"]' '2'

# 接口 19:DELETE /api/admin/comments/:id
call t19 -X DELETE "$BASE_URL/api/admin/comments/$CID" -H "Authorization: Bearer $TOKEN"
check_eq  "接口19 删除留言 code=0"      t19 'd["code"]' '0'
call t19b "$BASE_URL/api/heritage/1/comments"
check_eq  "接口19 删除后公开列表=1"     t19b 'd["data"]["total"]' '1'

# 接口 20/21/22:轮播管理
call t20 "$BASE_URL/api/admin/banners" -H "Authorization: Bearer $TOKEN"
check_eq  "接口20 管理轮播 2 条"        t20 'len(d["data"])' '2'
call t21 -X POST "$BASE_URL/api/admin/banners" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"\u81ea\u6d4b\u8f6e\u64ad","image":"/static/images/banner-1.webp"}'
check_eq  "接口21 新增轮播 code=0"      t21 'd["code"]' '0'
BID=$(jget t21 'd["data"]["id"]')
call t21b "$BASE_URL/api/admin/banners" -H "Authorization: Bearer $TOKEN"
check_eq  "接口21 新增后 3 条"          t21b 'len(d["data"])' '3'
call t22 -X DELETE "$BASE_URL/api/admin/banners/$BID" -H "Authorization: Bearer $TOKEN"
check_eq  "接口22 删除轮播 code=0"      t22 'd["code"]' '0'
call t22b "$BASE_URL/api/admin/banners" -H "Authorization: Bearer $TOKEN"
check_eq  "接口22 删除后恢复 2 条"      t22b 'len(d["data"])' '2'

# 接口 13:DELETE /api/admin/heritage/:id(级联删除图集)
call t13 -X DELETE "$BASE_URL/api/admin/heritage/$HID" -H "Authorization: Bearer $TOKEN"
check_eq  "接口13 删除项目 code=0"      t13 'd["code"]' '0'
call t13b "$BASE_URL/api/admin/heritage" -H "Authorization: Bearer $TOKEN"
check_eq  "接口13 删除后总数恢复 8"     t13b 'd["data"]["total"]' '8'
call t13c "$BASE_URL/api/admin/heritage/$HID/media" -H "Authorization: Bearer $TOKEN"
check_eq  "接口13 已删项目查图集 → 1002" t13c 'd["code"]' '1002'
# 级联证据:直接查库,该项目素材应被 CASCADE 清空(含预留的 MID2)
cascade=$(DB_PATH="$DB_PATH" HID="$HID" node -e "
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.env.DB_PATH);
console.log(db.prepare('SELECT COUNT(*) AS c FROM heritage_media WHERE heritage_id = ?').get(Number(process.env.HID)).c);
")
if [ "$cascade" == "0" ]; then
  echo "[PASS] 接口13 外键 CASCADE 级联清空图集(库里剩 $cascade 条)"
  PASS=$((PASS + 1))
else
  echo "[FAIL] 接口13 级联删除失败,残留素材 $cascade 条"
  FAIL=$((FAIL + 1))
fi

# ============================================================
# 第四部分:安全自测六项(契约 01 §5)
# ============================================================
echo ""
echo "---------- 安全六项 ----------"

# 安全项 1:SQL 注入(参数化查询)——列表筛选与登录均测
call s1a -G "$BASE_URL/api/heritage" --data-urlencode "keyword=' OR 1=1 --"
check_eq  "安全项1 keyword 注入 → total=0" s1a 'd["data"]["total"]' '0'
check_eq  "安全项1 keyword 注入无 SQL 报错" s1a 'd["code"]' '0'
call s1b -G "$BASE_URL/api/heritage" --data-urlencode "category=' OR '1'='1"
check_eq  "安全项1 category 注入 → total=0" s1b 'd["data"]["total"]' '0'
cat > "$T/s1c.json" <<'EOF'
{"username":"' OR 1=1 --","password":"whatever"}
EOF
call s1c -X POST "$BASE_URL/api/auth/login" -H 'Content-Type: application/json' --data-binary @"$T/s1c.json"
check_eq  "安全项1 登录注入 → 1001"     s1c 'd["code"]' '1001'

# 安全项 2:敏感字段脱敏(前面已在 t7/t8 断言,这里补查 me 响应无 password 相关键)
check_no_match "安全项2 me 响应无 password 字样" t8 'password'

# 安全项 3:错误信息不外泄(无堆栈)
call s3a "$BASE_URL/api/heritage/abc"
if [ "$(cat "$T/s3a.http")" == "200" ]; then
  echo "[PASS] 安全项3 /api/heritage/abc 返回 HTTP 200(业务失败)"
  PASS=$((PASS + 1))
fi
check_eq  "安全项3 非法 id → code 1001" s3a 'd["code"]' '1001'
check_no_match "安全项3 响应无堆栈关键字 stack" s3a 'stack'
check_no_match "安全项3 响应无异常类名 Error:" s3a 'Error:'
call s3b -X POST "$BASE_URL/api/heritage/1/comments" -H 'Content-Type: application/json' -d '{bad json'
check_eq  "安全项3 非法 JSON → code 1001" s3b 'd["code"]' '1001'
check_no_match "安全项3 非法 JSON 无堆栈" s3b 'at '
call s3c "$BASE_URL/api/not-exist"
check_eq  "安全项3 未知接口 → code 1002" s3c 'd["code"]' '1002'

# 安全项 4:分页上限截断
call s4 "$BASE_URL/api/heritage?page=1&pageSize=9999"
check_eq  "安全项4 pageSize=9999 被截断为 50" s4 'd["data"]["pageSize"]' '50'
check_eq  "安全项4 返回条数不超过 50"   s4 'len(d["data"]["list"])' '8'

# 安全项 5:鉴权(无 token / 伪造 token → 401 + 2001)
call s5a "$BASE_URL/api/admin/stats"
check_http "安全项5 无 token → HTTP 401" s5a '401'
check_eq  "安全项5 无 token → code 2001" s5a 'd["code"]' '2001'
call s5b "$BASE_URL/api/admin/stats" -H "Authorization: Bearer fake.token.notvalid"
check_http "安全项5 伪造 token → HTTP 401" s5b '401'
check_eq  "安全项5 伪造 token → code 2001" s5b 'd["code"]' '2001'

# 安全项 6:登录限流(5 次/分钟)
# 此前 login 已消耗 3 次(t7 成功 / t7b 密码错误 / s1c 注入),本轮连发 4 次:
# 全局第 4、5 次仍放行(1001),第 6 次触发限流(3001),第 7 次仍在限流窗口(3001)
echo "--- 安全项6 登录限流:此前已用 3 次,本轮连发,全局第 6 次应触发 3001 ---"
s6_hits=0
for i in 1 2 3 4; do
  call "s6_$i" -X POST "$BASE_URL/api/auth/login" -H 'Content-Type: application/json' \
    -d '{"username":"admin","password":"nope"}'
done
check_eq "安全项6 第4次登录仍放行(1001)" s6_1 'd["code"]' '1001'
check_eq "安全项6 第5次登录仍放行(1001)" s6_2 'd["code"]' '1001'
check_eq "安全项6 第6次登录触发限流(3001)" s6_3 'd["code"]' '3001'
check_eq "安全项6 第7次登录仍在限流窗口(3001)" s6_4 'd["code"]' '3001'
check_http "安全项6 限流响应 HTTP 200"   s6_4 '200'

# 公开接口限流:100/分钟已由全局限流器保障,此处通过真实高频请求验证触发行为
echo "--- 安全项6 公开限流抽验:连发 101 次 /api/banners,末次应为 3001 ---"
last_code=""
for i in $(seq 1 101); do
  last_code=$(curl -s --max-time 5 "$BASE_URL/api/banners" | head -c 40)
done
if printf '%s' "$last_code" | grep -q '3001'; then
  echo "[PASS] 安全项6 公开接口 101 连发触发限流(响应含 code 3001)"
  PASS=$((PASS + 1))
else
  echo "[FAIL] 安全项6 公开限流未触发,末次响应: $last_code"
  FAIL=$((FAIL + 1))
fi

# ============================================================
# 汇总
# ============================================================
echo ""
echo "=========================================================="
echo " 自测汇总:PASS=$PASS  FAIL=$FAIL"
echo " 接口覆盖:契约 22 个接口全部覆盖(1~6/7~8/9~22)"
echo " 安全六项:注入/脱敏/错误包装/分页上限/鉴权/限流 已实测"
echo "=========================================================="
if [ "$FAIL" -eq 0 ]; then
  echo " 结果:全部通过 ✔"
  exit 0
else
  echo " 结果:存在失败项 ✘"
  exit 1
fi
