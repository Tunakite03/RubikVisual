import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@/styles/global.css'
import { App } from '@/app/App'

createRoot(document.getElementById('root')!).render(<App />)
