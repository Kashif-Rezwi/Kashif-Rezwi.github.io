import Icon from '@/components/icons/Icon';
import { contactLinks } from '@/data/contact';

const socials = [
  { icon: 'github', name: 'GitHub', label: 'GitHub profile', size: 24 },
  { icon: 'linkedin', name: 'LinkedIn', label: 'LinkedIn profile', size: 30 },
  { icon: 'leetcode', name: 'LeetCode', label: 'LeetCode profile', size: 24 },
  { icon: 'devto', name: 'dev.to', label: 'dev.to blog', size: 24 },
] as const;

export default function SocialRail({
  label,
  className,
  linkClassName,
}: {
  label: string;
  className: string;
  linkClassName: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      {socials.map(({ icon, name, label, size }) => (
        <a
          key={icon}
          href={contactLinks[icon]}
          className={linkClassName}
          data-cursor="magnetic"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={name}
        >
          <Icon name={icon} size={size} strokeWidth={2.2} />
        </a>
      ))}
    </nav>
  );
}
