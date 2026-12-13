/**
 * Static Full Stack Engineer headline using the established ASCII role treatment.
 * The component filename is retained to keep this copy change focused.
 * The decorative frame has a plain-text equivalent for assistive technology;
 * no JavaScript or motion is needed for the single consistent role.
 */
import { prepareTextFrame } from 'nanodes';

const role = prepareTextFrame('FULL STACK ENGINEER');

export default function HeroRoleCycler() {
  return (
    <div className="hero-role-cycler nanodes-text delay-300 animate-fade-up" id="hero-role-cycler">
      <pre id="hero-role-display" className="nanodes-text-art" aria-hidden="true">
        {role}
      </pre>
      <span className="visually-hidden">Full Stack Engineer</span>
    </div>
  );
}
