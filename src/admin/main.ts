import { createApp } from 'vue'
import { createPinia } from 'pinia'
import AdminApp from './AdminApp.vue'
import { useActivity } from './activity'
import './styles/base.css'
import './styles/layout.css'
import './styles/pages.css'
import './styles/catalog.css'
import './styles/plan.css'
import './styles/desk.css'
import './styles/responsive.css'

const app = createApp(AdminApp)
app.use(createPinia())
const activity = useActivity()
activity
  .start()
  .then(() => app.mount('#app'))
  .catch((error) => {
    document.getElementById('app')!.textContent = error.message || '活动读取失败，请刷新'
  })
