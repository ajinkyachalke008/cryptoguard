// src/hub/hooks/useHubLink.ts
import { useRouter } from 'next/navigation';
import { HUB_ROUTES } from '../hub.constants';

export const useHubLink = () => {
  const router = useRouter();

  const linkToAddress = (_address: string) => {
    router.push('/wallet-scan');
  };

  const linkToTx = (txid: string) => {
    router.push(HUB_ROUTES.ROOT); // CommandCenter handles live feed
  };

  const linkToToken = (symbol: string) => {
    router.push(HUB_ROUTES.DEX);
  };

  return { linkToAddress, linkToTx, linkToToken };
};
