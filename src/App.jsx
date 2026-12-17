import { useEffect, useState } from 'react'
import { useLenis } from './hooks/useLenis'
import { useReveal } from './hooks/useReveal'
import LiquidFilters from './components/LiquidFilters'
import CustomCursor from './components/CustomCursor'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Built from './components/Built'
import Trusted from './components/Trusted'
import Intro from './components/Intro'
import Services from './components/Services'
import Work from './components/Work'
import Why from './components/Why'
import Testimonials from './components/Testimonials'
import Contact from './components/Contact'
import Footer from './components/Footer'
import FloatBar from './components/FloatBar'
import EnquiryModal from './components/EnquiryModal'

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [enquiryOpen, setEnquiryOpen] = useState(false)

  useLenis()
  useReveal()

  useEffect(() => {
    document.documentElement.classList.add('js')
  }, [])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
  }, [menuOpen])

  const openEnquire = () => {
    setMenuOpen(false)
    setEnquiryOpen(true)
  }

  return (
    <>
      <LiquidFilters />
      <CustomCursor />
      <div className="noise" aria-hidden="true" />
      <Nav
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        onEnquire={openEnquire}
      />
      <main>
        <Hero onEnquire={openEnquire} />
        <Built />
        <Trusted />
        <Intro />
        <Services />
        <Work />
        <Testimonials />
        <Why />
        <Contact onEnquire={openEnquire} />
      </main>
      <Footer />
      <FloatBar onEnquire={openEnquire} />
      <EnquiryModal open={enquiryOpen} onClose={() => setEnquiryOpen(false)} />
    </>
  )
}
