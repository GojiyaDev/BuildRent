import { useEffect } from 'react';

const BASE_TITLE = 'BuildRent Equipment Solutions';

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE_TITLE}` : `${BASE_TITLE} | Construction Machinery Rental`;
  }, [title]);
}
