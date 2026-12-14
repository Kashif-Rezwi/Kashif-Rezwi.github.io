import { prepareTextFrame } from 'nanodes';

const role = prepareTextFrame('FULL STACK ENGINEER');

export default function HeroRole() {
  return (
    <div className="nanodes-text delay-300 animate-fade-up">
      <pre className="nanodes-text-art" aria-hidden="true">
        {role}
      </pre>
      <span className="visually-hidden">Full Stack Engineer</span>
    </div>
  );
}
