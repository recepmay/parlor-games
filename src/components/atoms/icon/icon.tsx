import { type IconName, ICONS } from '@/libraries/constants/icons';

export interface IconProps {
  className?: string;
  name: IconName;
  size?: number;
  strokeWidth?: number;
}

/** Decorative by default. Wrap in a labelled control when it carries meaning. */
function Icon({ className, name, size = 20, strokeWidth = 2.25 }: IconProps) {
  const Component = ICONS[name];

  return (
    <Component
      aria-hidden="true"
      className={className}
      focusable="false"
      size={size}
      strokeWidth={strokeWidth}
    />
  );
}

Icon.displayName = 'Icon';

export default Icon;
