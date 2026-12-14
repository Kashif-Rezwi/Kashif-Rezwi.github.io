import { getTestimonials, getPublishedWork } from '@/lib/content/collections';
import { pageMetadata } from '@/lib/metadata';
import Hero from '@/components/sections/Hero';
import About from '@/components/sections/About';
import Work from '@/components/sections/Work';
import Skills from '@/components/sections/Skills';
import Experience from '@/components/sections/Experience';
import Education from '@/components/sections/Education';
import Testimonials from '@/components/sections/Testimonials';
import Now from '@/components/sections/Now';
import Contact from '@/components/sections/Contact';
import { technicalSkills, softSkills } from '@/data/skills';

const description =
  'Frontend-focused Full Stack Engineer with 2+ years delivering SaaS interfaces, workflows, APIs, and production support. Personal projects in AI applications and developer tools.';

export const metadata = pageMetadata('', 'Kashif Rezwi · Portfolio', description);

const published = getPublishedWork();
const testimonials = getTestimonials();

export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <Skills technicalSkills={technicalSkills} softSkills={softSkills} />
      <Work entries={published} />
      <Experience />
      <Education />
      <Testimonials testimonials={testimonials} />
      <Now hasLessons={published.some(({ id }) => id === 'interactive-lessons')} />
      <Contact />
    </>
  );
}
