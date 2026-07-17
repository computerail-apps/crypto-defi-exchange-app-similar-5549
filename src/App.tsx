import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowLeftRight } from 'lucide-react';
import { Nav, NavLink } from '@/lib/ui/Nav';
import { Container } from '@/lib/ui/Container';
import { wagmiConfig } from '@/lib/wagmiConfig';
import { ConnectButton } from '@/components/ConnectButton';
import { SwapPage } from '@/pages/Swap';
import { PoolsPage } from '@/pages/Pools';
import { PortfolioPage } from '@/pages/Portfolio';

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen">
      <Nav
        brand={
          <span className="inline-flex items-center gap-2">
            <ArrowLeftRight size={18} />
            PancakeSwap Lite
          </span>
        }
        actions={<ConnectButton />}
      >
        <NavLink href="#" active={location.pathname === '/swap'} onClick={() => navigate('/swap')}>
          Swap
        </NavLink>
        <NavLink href="#" active={location.pathname === '/pools'} onClick={() => navigate('/pools')}>
          Pools
        </NavLink>
        <NavLink href="#" active={location.pathname === '/portfolio'} onClick={() => navigate('/portfolio')}>
          Portfolio
        </NavLink>
      </Nav>
      <main className="py-8">
        <Container>
          <Routes>
            <Route path="/" element={<Navigate to="/swap" replace />} />
            <Route path="/swap" element={<SwapPage />} />
            <Route path="/pools" element={<PoolsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="*" element={<Navigate to="/swap" replace />} />
          </Routes>
        </Container>
      </main>
    </div>
  );
}

export default function App() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
