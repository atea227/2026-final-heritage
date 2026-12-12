// ============================================================
// 统一接口封装(路径与 docs/01-接口约定.md 完全一致,禁止改名)
// 后端 Express 起在 http://localhost:3001,统一响应 {code,message,data}
// ============================================================

// 后端基地址:静态素材与接口都从这里拼接
const BASE_URL = 'http://localhost:3001'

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
