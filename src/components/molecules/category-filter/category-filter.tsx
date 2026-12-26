import Chip from '@/components/atoms/chip/chip';
import { CATEGORIES, type Category } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './category-filter.module.scss';

export interface CategoryFilterProps {
  /** Names the group for assistive technology. */
  label: string;
  onChange: (category: 'all' | Category) => void;
  value: 'all' | Category;
}

/** One quiet row to choose a category, or all of them. */
function CategoryFilter({ label, onChange, value }: CategoryFilterProps) {
  const { t } = useT();

  return (
    <div aria-label={label} className={styles.root} role="group">
      <Chip onClick={() => onChange('all')} selected={value === 'all'}>
        {t('home.filterAll')}
      </Chip>

      {CATEGORIES.map((category) => (
        <Chip
          key={category}
          onClick={() => onChange(category)}
          selected={value === category}
          swatch={`var(--cat-${category})`}
        >
          {t(`categories.${category}`)}
        </Chip>
      ))}
    </div>
  );
}

CategoryFilter.displayName = 'CategoryFilter';

export default CategoryFilter;
