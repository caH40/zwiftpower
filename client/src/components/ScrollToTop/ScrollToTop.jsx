import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;

    // Внутри страниц серии (вкладки, этапы, группы) не поднимаем страницу к верху.
    const isSeriesPage = pathname.startsWith('/series/');
    const isPreviousSeriesPage = previousPathname.startsWith('/series/');

    if (isSeriesPage && isPreviousSeriesPage) {
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }, [pathname]);

  return null;
}

// test
