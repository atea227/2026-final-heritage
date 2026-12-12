<script>
// 应用入口:全局生命周期占位(拾遗 · 非遗数字展馆)
export default {
  onLaunch: function () {
    console.log('拾遗 · 非遗数字展馆 启动')
  },
  onShow: function () {},
  onHide: function () {}
}
</script>

<style>
/* 全局基础样式:清爽国风 —— 米白底 / 赭红主色 / 青灰辅助 */
page {
  background-color: #faf7f2;
  color: #3f3a35;
  font-size: 28rpx;
  line-height: 1.6;
}

/* 通用卡片容器 */
.card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin: 0 24rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(90, 62, 54, 0.06);
}

/* 通用区块标题 */
.sec-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #b5442e;
  margin-bottom: 20rpx;
}

/* 通用小标签 */
.tag {
  display: inline-block;
  font-size: 22rpx;
  line-height: 1.4;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
  margin-right: 12rpx;
  white-space: nowrap;
}
.tag-red   { color: #b5442e; background: rgba(181, 68, 46, 0.08); }
.tag-green { color: #5f7d76; background: rgba(95, 125, 118, 0.12); }
.tag-gray  { color: #7c6f68; background: rgba(124, 111, 104, 0.12); }

/* 素材加载失败的纯色占位兜底(素材异步生成中时避免白屏) */
.img-fallback {
  background: linear-gradient(135deg, #e8e2d5 0%, #d7cfc0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.fallback-txt {
  font-size: 24rpx;
  color: #a09584;
}

/* 通用空状态 / 提示行 */
.empty {
  padding: 60rpx 24rpx;
  text-align: center;
  color: #a09584;
  font-size: 26rpx;
}
.loading-tip {
  padding: 24rpx;
  text-align: center;
  color: #a09584;
  font-size: 24rpx;
}
</style>
