import request from './request'

// ============================================================
// 接口封装模块:与 docs/01-接口约定.md 逐条对应,禁止改名
// ============================================================

// ---------- 认证接口(契约 01 §2) ----------

// 7. 登录:POST /api/auth/login,body { username, password } → { token, username, nickname, role }
export const login = (data) => request.post('/api/auth/login', data)

// 8. 获取当前登录用户:GET /api/auth/me(需 JWT)
export const getMe = () => request.get('/api/auth/me')

// ---------- 管理接口(契约 01 §3,均需 JWT) ----------

// 9. 统计:GET /api/admin/stats
export const getStats = () => request.get('/api/admin/stats')

// 10. 非遗列表(含草稿):GET /api/admin/heritage?page&pageSize&keyword&status
export const getHeritageList = (params) => request.get('/api/admin/heritage', { params })

// 11. 新增非遗:POST /api/admin/heritage,title/category 必填
export const createHeritage = (data) => request.post('/api/admin/heritage', data)

// 12. 编辑非遗:PUT /api/admin/heritage/:id
export const updateHeritage = (id, data) => request.put(`/api/admin/heritage/${id}`, data)

// 13. 删除非遗(级联删图集与留言):DELETE /api/admin/heritage/:id
export const deleteHeritage = (id) => request.delete(`/api/admin/heritage/${id}`)

// 14. 某项目的全部素材:GET /api/admin/heritage/:id/media
export const getHeritageMedia = (heritageId) => request.get(`/api/admin/heritage/${heritageId}/media`)

// 15. 新增素材:POST /api/admin/heritage/:id/media,body { type, title?, url, sort? }
export const createMedia = (heritageId, data) => request.post(`/api/admin/heritage/${heritageId}/media`, data)

// 16. 删除素材:DELETE /api/admin/media/:id
export const deleteMedia = (mediaId) => request.delete(`/api/admin/media/${mediaId}`)

// 17. 留言列表(含 heritageTitle):GET /api/admin/comments?page&pageSize&status
export const getCommentList = (params) => request.get('/api/admin/comments', { params })

// 18. 修改留言状态:PUT /api/admin/comments/:id/status,body { status }
export const updateCommentStatus = (id, status) => request.put(`/api/admin/comments/${id}/status`, { status })

// 19. 删除留言:DELETE /api/admin/comments/:id
export const deleteComment = (id) => request.delete(`/api/admin/comments/${id}`)

// 20. 轮播图列表(全部,含未上架):GET /api/admin/banners
export const getBannerList = () => request.get('/api/admin/banners')

// 21. 新增轮播图:POST /api/admin/banners,body { title?, image, link?, sort?, status? }
export const createBanner = (data) => request.post('/api/admin/banners', data)

// 22. 删除轮播图:DELETE /api/admin/banners/:id
//    注:契约未提供轮播图更新接口,「上下架」由页面通过 删除 + 重建 实现
export const deleteBanner = (id) => request.delete(`/api/admin/banners/${id}`)
