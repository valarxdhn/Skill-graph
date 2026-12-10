import Link from "next/link";
import { ArrowRight, Network } from "lucide-react";
import { ConceptAtlas, TutorPreview, Journey } from "./Atlas.jsx";
import AlgorithmBackdrop from "./AlgorithmBackdrop.jsx";
import styles from "./welcome.module.css";

export const metadata = { title: "The Concept Atlas · SkillGraph", description: "Explore the connections between computer science concepts and start a source-grounded lesson." };

export default function Welcome() {
  return <div className={styles.page}>
    <AlgorithmBackdrop/>
    <header className={styles.bar}>
      <Link href="/" className={styles.brand}><Network size={24}/>SkillGraph</Link>
      <nav aria-label="Landing navigation"><a href="#explore">Concepts</a><a href="#preview">Tutor preview</a></nav>
      <Link className={styles.home} href="/home">Student home <ArrowRight size={16}/></Link>
    </header>
    <main id="page-content" tabIndex={-1}>
      <ConceptAtlas/>
      <Journey/>
      <TutorPreview/>
      <section className={styles.road}><div><p className={styles.kicker}>Skill development</p><h2>Find your next <em>connection.</em></h2></div>
        <div><p>Your roadmap connects the skills you track with the prerequisites for your career goal.</p><div className={styles.actions}><Link href="/roadmap">Open my roadmap ↗</Link><Link href="/skills">View my skills ↗</Link></div></div>
      </section>
      <footer className={styles.final}><h2>Where will you <em>start?</em></h2><Link className={styles.cta} href="/learn?start=1">Start learning <ArrowRight size={18}/></Link></footer>
    </main>
  </div>;
}
