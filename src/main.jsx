import { useRef } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-bengali'
import './style.css'
import './tools.css'
import Maker from './Maker'
import Contribute from './Contribute'
import Hero, { Brand } from './Hero'
import { Privacy, Terms } from './Legal'
function App() {
  const addScene = useRef()
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/privacy') return <Privacy />
  if (path === '/terms') return <Terms />
  return (
    <>
      <Hero onPlace={(name) => addScene.current?.(name)} />
      <Maker addScene={addScene} />
      <Contribute />
      <footer>
        <Brand />
        <span>ভিডিওর রুট তোমার ব্রাউজারেই থাকে।</span>
        <a href="#contribute">কন্ট্রিবিউশন</a>
        <a href="/privacy">গোপনীয়তা নীতি</a>
        <a href="/terms">ব্যবহারের শর্তাবলী</a>
        <a href="/credits.txt" target="_blank" rel="noreferrer">
          ম্যাপ ও মিডিয়ার উৎস
        </a>
        <div className="developer-credit" lang="en">
          Developed by{' '}
          <a
            href="https://itsmahfuz.site"
            target="_blank"
            rel="noopener noreferrer"
          >
            Mustafizur Rahman Mahfuz
          </a>
        </div>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
