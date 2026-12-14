// ============================================================
// 统一接口封装(路径与 docs/01-接口约定.md 完全一致,禁止改名)
// 后端 Express 起在 http://localhost:3001,统一响应 {code,message,data}
// ============================================================

// 后端基地址:静态素材与接口都从这里拼接
// ⚠ 调试地址说明(按运行端修改,默认值保留不变):
//   1) 浏览器 H5 联调:后端起在本机,保持默认 localhost 即可;
//   2) 真机 / 局域网调试:手机上的 localhost 指向手机自身,必须改成电脑的
//      局域网 IP,示例:http://192.168.1.100:3001
//      (Windows 用 ipconfig 查「无线局域网适配器」的 IPv4 地址,
//       Mac/Linux 用 ifconfig 查 wlan0/en0 的 inet 地址;
//       手机与电脑需连同一 Wi-Fi,且后端端口未被防火墙拦截);
//   3) 微信小程序端:要求 https 合法域名——需在小程序后台把接口域名配置为
//      request 合法域名且必须为 https,示例:https://your-domain.com:3001;
//      本地开发阶段可在微信开发者工具勾选「不校验合法域名」临时调试。
// 后端基地址:H5 在浏览器里运行时,自动跟随当前页面的主机名——
//   电脑上访问 localhost:5181 → 接口走 localhost:3001;
//   手机上访问 192.168.1.5:5181 → 接口自动走 192.168.1.5:3001,
//   无需再手改这一行(手机上的 localhost 指向手机自身,这正是"网络异常"的原因)。
// 小程序/App 端没有 window.location,回退到下面的默认值,按注释 3 另行配置合法域名。
function resolveBaseUrl() {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    return 'http://' + window.location.hostname + ':3001'
  }
  // #endif
  return 'http://localhost:3001'
}

const BASE_URL = resolveBaseUrl()

// 统一请求方法:解包 {code,message,data};code!==0 或请求失败时统一 toast 提示
function request(options) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: { 'Content-Type': 'application/json' },
      success(res) {
        const body = res.data
        if (res.statusCode === 200 && body && body.code === 0) {
          resolve(body.data)
        } else {
          // 业务失败(如 1002 资源不存在):提示后端返回的 message
          const msg = (body && body.message) || '请求失败,请稍后再试'
          uni.showToast({ title: msg, icon: 'none' })
          reject(new Error(msg))
        }
      },
      fail(err) {
        // 网络层失败:一般是后端未启动
        uni.showToast({ title: '网络异常,请确认后端已启动', icon: 'none' })
        reject(err)
      }
    })
  })
}

// 静态素材地址拼接:接口里存的是相对路径(/static/images/xxx.webp),前端拼 BASE_URL
function mediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return BASE_URL + path
}

// ---------------- 公开接口(移动端游客使用,无需登录) ----------------

// 接口 5:首页轮播列表
export function getBanners() {
  return request({ url: '/api/banners' })
}

// 接口 1:非遗项目分页列表(page/pageSize/category/era/keyword 均可省)
export function getHeritageList(params) {
  return request({ url: '/api/heritage', data: params || {} })
}

// 接口 2:非遗项目详情(含 media 图集数组)
export function getHeritageDetail(id) {
  return request({ url: '/api/heritage/' + id })
}

// 接口 3:某项目的留言列表(仅 approved,分页)
export function getComments(id, params) {
  return request({ url: '/api/heritage/' + id + '/comments', data: params || {} })
}

// 接口 4:提交留言(body: {nickname, content},提交后状态 pending)
export function postComment(id, data) {
  return request({ url: '/api/heritage/' + id + '/comments', method: 'POST', data })
}

// 接口 6:年代时间轴(按 先秦/汉唐/宋元/明清/传承至今 固定顺序)
export function getTimeline() {
  return request({ url: '/api/timeline' })
}

export { BASE_URL, mediaUrl }
