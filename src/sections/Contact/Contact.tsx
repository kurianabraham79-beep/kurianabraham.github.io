import { ArrowUpRight, FileText, Mail } from 'lucide-react'
import { contact, identity } from '../../data/site.config'
import { useLocalTime } from '../../hooks/useLocalTime'
import { MagneticButton } from '../../components/ui/MagneticButton'
import { goTo } from '../../components/layout/Nav'
import './contact.css'

type LinkItem = { key: string; label: string; href: string; display: string; external: boolean }

function buildLinks(): LinkItem[] {
  const out: LinkItem[] = []
  if (contact.email)
    out.push({ key: 'email', label: 'Email', href: `mailto:${contact.email}`, display: contact.email, external: false })
  if (contact.linkedin)
    out.push({
      key: 'linkedin',
      label: 'LinkedIn',
      href: contact.linkedin,
      display: contact.linkedin.replace(/^https?:\/\/(www\.)?/, ''),
      external: true,
    })
  if (contact.github)
    out.push({
      key: 'github',
      label: 'GitHub',
      href: contact.github,
      display: contact.github.replace(/^https?:\/\/(www\.)?/, ''),
      external: true,
    })
  if (contact.resume) out.push({ key: 'resume', label: 'Resume', href: contact.resume, display: 'Download PDF', external: true })
  return out
}

export function Contact() {
  const { time, date } = useLocalTime(identity.timezone)
  const links = buildLinks()

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title" data-chapter="contact">
      <div className="contact__horizon" aria-hidden="true" />
      <div className="shell">
        <div className="contact__top">
          <p className="label">
            <span className="accent">06</span> — Contact
          </p>
          {contact.availability && (
            <p className="contact__avail mono">
              <i aria-hidden="true" />
              {contact.availability}
            </p>
          )}
        </div>
        <h2 id="contact-title" className="contact__title">
          {contact.heading.split(' ').map((w, i, arr) => (
            <span key={i} className={i >= arr.length - 2 ? 'accent' : undefined}>
              {w}{' '}
            </span>
          ))}
        </h2>
        <p className="contact__sub">{contact.sub}</p>

        <div className="contact__grid">
          <div className="contact__links">
            {contact.email && (
              <div className="contact__actions">
                {['Discuss a role', 'Discuss a project'].map((s, i) => (
                  <MagneticButton
                    key={s}
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(s)}`}
                    className={`btn ${i === 0 ? 'btn--primary' : 'btn--ghost'}`}
                  >
                    {s} <ArrowUpRight size={15} strokeWidth={1.5} />
                  </MagneticButton>
                ))}
              </div>
            )}
            {links.length > 0 && (
              <ul>
                {links.map((l) => (
                  <li key={l.key}>
                    <MagneticButton href={l.href} external={l.external} className="contact__link" strength={0.12}>
                      <span className="label">{l.label}</span>
                      <span className="contact__link-value">
                        {l.key === 'email' && <Mail size={18} strokeWidth={1.25} />}
                        {l.key === 'resume' && <FileText size={18} strokeWidth={1.25} />}
                        {l.display}
                      </span>
                      <ArrowUpRight className="contact__arrow" size={22} strokeWidth={1.25} />
                    </MagneticButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <aside className="contact__clock" aria-label="Local time in Bangalore">
            <p className="label">Local time · Bangalore</p>
            <p className="contact__time mono" aria-live="off" suppressHydrationWarning>
              {time}
            </p>
            <p className="contact__date mono" suppressHydrationWarning>
              {date} · IST (UTC+05:30)
            </p>
            <p className="contact__coords mono">12.9716° N · 77.5946° E</p>
          </aside>
        </div>
      </div>

      <footer className="footer shell">
        <span className="footer__logo">
          {identity.monogram}
          <span>/</span>
        </span>
        <span className="mono footer__text">
          © {new Date().getFullYear()} {identity.name} · {identity.domain}
        </span>
        <span className="mono footer__text footer__philo">{identity.philosophy.join(' → ')}</span>
        <button className="footer__top label" onClick={() => goTo('intro')} type="button">
          Back to top ↑
        </button>
      </footer>
    </section>
  )
}
