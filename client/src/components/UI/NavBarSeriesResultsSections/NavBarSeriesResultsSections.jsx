import { Link, useLocation } from 'react-router-dom';

import { getButtonClasses } from '../../../utils/buttonClasses';
import buttonStyles from '../Filters/ButtonForFilter/ButtonForFilter.module.css';

import styles from './NavBarSeriesResultsSections.module.css';

/**
 * Верхняя навигация публичных результатов серии: генеральный зачёт,
 * этапы и сегментные зачёты.
 */
export default function NavBarSeriesResultsSections({ urlSlug, firstStageOrder }) {
  const { pathname } = useLocation();
  const basePath = `/series/${urlSlug}/results`;

  const isStagesSection =
    pathname === `${basePath}/stages` || pathname.startsWith(`${basePath}/stage/`);
  const isSegmentSection =
    pathname === `${basePath}/segment-scoring` ||
    pathname.startsWith(`${basePath}/segment-scoring/`);
  const isGeneralSection = !isStagesSection && !isSegmentSection;
  const stagesPath = firstStageOrder
    ? `${basePath}/stage/${firstStageOrder}`
    : basePath;

  const sections = [
    { name: 'Генеральный зачёт', path: '', isActive: isGeneralSection },
    { name: 'Этапы', path: stagesPath, isFullPath: true, isActive: isStagesSection },
    {
      name: 'Сегментные зачёты',
      path: '/segment-scoring',
      isActive: isSegmentSection,
    },
  ];

  return (
    <nav className={styles.nav}>
      {sections.map((section, index) => (
        <Link
          key={section.name}
          className={getButtonClasses({
            styles: buttonStyles,
            index,
            quantityBtn: sections.length,
            isActive: section.isActive,
          })}
          to={section.isFullPath ? section.path : `${basePath}${section.path}`}
          aria-current={section.isActive ? 'page' : undefined}
        >
          {section.name}
        </Link>
      ))}
    </nav>
  );
}
