import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
import i18n from './i18n'

const app = createApp(App)
app.use(i18n)
app.mount('#app')

// 26.4.26 ä¿®å¤æµè§ˆå™¨å°é”™è¯¯ðŸ‘‡
window.addEventListener('error', (e) => {
  if (e.message.includes('Message port closed before a response was received')) {
    e.stopImmediatePropagation()
  }
})
// 26.4.26 ä¿®å¤æµè§ˆå™¨å°é”™è¯¯ðŸ‘†