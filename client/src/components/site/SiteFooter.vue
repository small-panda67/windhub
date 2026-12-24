<script setup>
import { Github, Mail } from 'lucide-vue-next';
import BrandMark from './BrandMark.vue';
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <router-link to="/" class="brand">
            <BrandMark />
            <span class="brand-text">
              <strong>风枢</strong>
              <span>WINDHUB</span>
            </span>
          </router-link>
          <p>风力电场数字孪生与科普交互平台。把风的形状、机组的骨骼和度电的来路，放进一个可以亲手调参的三维空间。</p>
          <div style="margin-top: 18px; display: flex; gap: 12px; color: var(--text-3)">
            <a href="mailto:windhub@example.com" aria-label="邮件"><Mail :size="16" /></a>
            <a href="https://github.com/" target="_blank" rel="noopener" aria-label="GitHub"><Github :size="16" /></a>
          </div>
        </div>
        <div class="footer-col">
          <h4>参观</h4>
          <router-link to="/scene">三维风场</router-link>
          <router-link to="/anatomy">机组解剖</router-link>
          <router-link to="/lab">仿真实验室</router-link>
        </div>
        <div class="footer-col">
          <h4>阅读</h4>
          <router-link to="/exhibition">科普展览馆</router-link>
          <router-link to="/knowledge">知识库</router-link>
          <router-link to="/about">关于项目</router-link>
        </div>
        <div class="footer-col">
          <h4>账户</h4>
          <router-link to="/login">登录</router-link>
          <router-link to="/register">注册</router-link>
          <router-link to="/vip">会员中心</router-link>
          <router-link to="/account">个人中心</router-link>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2027 风枢 WindHub · 本科毕业设计作品</span>
        <span>数据为教学示例，不代表任何真实风电场运行数据</span>
      </div>
    </div>
  </footer>
</template>
