import { useMemo } from 'react';
import { useSelector } from 'react-redux';

// Mengambil tiket milik pasien yang sedang masuk (memoized)
const useMyTickets = () => {
  const tickets = useSelector((state) => state.tickets);
  const authUser = useSelector((state) => state.authUser);
  return useMemo(
    () => (authUser ? tickets.filter((t) => t.ownerRm === authUser.rm) : []),
    [tickets, authUser],
  );
};

export default useMyTickets;
