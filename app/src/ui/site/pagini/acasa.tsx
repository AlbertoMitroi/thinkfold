import { Torn } from '../../ink'
import { Closing, SiteFooter, SiteHeader } from '../chrome'
import { Examples, Hero, Install, Latest, Open, Panels, Questions, Replace, Stage, Talks, Vows, Wiki, Works } from '../home'
import { FEATURES } from '../knows'
import { id, lang } from '../lang'
import { Ld, organization, software, source, website } from '../ld'
import '../home.css'

export default function Landing() {
  return (
    <div className="landing start">
      <Ld of={[organization(), website(), software(FEATURES(lang())), source()]} />
      <SiteHeader here="/" />
      <main id={id('continut')}>
        <Hero />
        <Stage />
        <Works />
        <Torn seed={3} />
        <div className="paper">
          <Replace />
          <Vows />
          <Torn seed={17} />
          <Panels />
        </div>
        <Wiki />
        <Talks />
        <Torn seed={5} />
        <div className="paper">
          <Examples />
          <Torn seed={15} />
          <Open />
        </div>
        <div className="paper-end"><Torn seed={23} flip /></div>
        <Install />
        <Torn seed={26} />
        <div className="paper">
          <Questions />
          <Torn seed={19} />
          <Latest />
        </div>
        <Closing />
      </main>
      <SiteFooter here="/" />
    </div>
  )
}
