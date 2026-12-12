<script setup>
// 应用根组件:仅承载路由出口,不写业务逻辑
</script>

<template>
  <!-- 路由出口:登录页与后台布局页都从这里渲染 -->
  <router-view />
</template>

<style>
/* 全局基础样式:去外边距、统一字体 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body,
#app {
  height: 100%;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}
</style>
