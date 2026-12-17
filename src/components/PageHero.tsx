import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  currentLabel?: string;
  children?: ReactNode;
}

export default function PageHero({ eyebrow, title, subtitle, currentLabel, children }: PageHeroProps) {
  return (
    <section className="page-hero">
      <div className="container">
        <nav className="breadcrumb-custom" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{currentLabel ?? title}</span>
        </nav>
        {eyebrow ? <span className="eyebrow eyebrow--on-dark">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <p className="page-hero__subtitle">{subtitle}</p> : null}
        {children}
      </div>
    </section>
  );
}
