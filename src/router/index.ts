// Single page app: Vue Router is installed per the brief but only one route
// is used in V1. Kept in place so future versions can add routes without rework.
import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from '../views/DashboardView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [{ path: '/', name: 'dashboard', component: DashboardView }],
})
