interface Props {
  variant?: 'panel' | 'card';
  className?: string;
}

export default function GlassPanel(props: Props & { children: React.ReactNode }) {
  const { variant = 'panel', className: extraClass = '' } = props;
  const recipe = variant === 'card' ? 'glass-card' : 'glass-panel';

  return <div className={`${recipe} ${extraClass}`.trim()}>{props.children}</div>;
}
