import { prepareTextFrame } from 'nanodes';
import type { CSSProperties } from 'react';

const role = 'Full Stack Developer';
const columns = 78;
const roleFrame = prepareTextFrame(role.toUpperCase(), { columns });
const roleStyle: CSSProperties & { '--nanodes-columns': number } = { '--nanodes-columns': columns };

export default function HeroRole() {
  return (
    <div className="nanodes-text delay-300 animate-fade-up">
      <pre className="nanodes-text-art" style={roleStyle} aria-hidden="true">
        {roleFrame}
      </pre>
      <span className="visually-hidden">{role}</span>
    </div>
  );
}
