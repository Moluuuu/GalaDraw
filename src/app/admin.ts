import { createApp } from 'vue'
import { createPinia } from 'pinia'
import AdminApp from '../admin/AdminApp.vue'
import { useActivity } from '../admin/activity'
import '../admin/styles/base.css'
import '../admin/styles/layout.css'
import '../admin/styles/pages.css'
import '../admin/styles/catalog.css'
import '../admin/styles/editor.css'
import '../admin/styles/plan.css'
import '../admin/styles/desk.css'
import '../admin/styles/responsive.css'

const app = createApp(AdminApp)
app.use(createPinia())
const activity = useActivity()
activity
  .start()
  .then(() => app.mount('#app'))
  .catch((error) => {
    document.getElementById('app')!.textContent = error.message || '活动读取失败，请刷新'
  })
