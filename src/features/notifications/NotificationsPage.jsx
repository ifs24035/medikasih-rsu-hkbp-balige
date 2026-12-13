import { useMemo, useState } from 'react';
import { FiBell, FiCheck } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import PageHeader from '../../components/PageHeader';
import useMyTickets from '../../hooks/useMyTickets';
import { asyncMarkNotificationsRead } from '../queue/states/action';
import { buildNotifications } from './buildNotifications';

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'kunjungan', label: 'Kunjungan' },
  { id: 'layanan', label: 'Layanan' },
  { id: 'akun', label: 'Akun' },
];

function NotificationsPage() {
  const dispatch = useDispatch();
  const readIds = useSelector((state) => state.readNotifications);
  const myTickets = useMyTickets();
  const adminConfig = useSelector((state) => state.adminConfig);
  const [filter, setFilter] = useState('semua');

  const all = useMemo(() => buildNotifications(myTickets, adminConfig), [myTickets, adminConfig]);
  const list = all.filter((n) => filter === 'semua' || n.category === filter);
  const unread = all.filter((n) => !readIds.includes(n.id));

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Notifikasi" description="Informasi terbaru seputar kunjungan dan layanan Anda." crumbs={[{ label: 'Notifikasi' }]}>
        <button
          type="button"
          disabled={!unread.length}
          onClick={() => dispatch(asyncMarkNotificationsRead(all.map((n) => n.id)))}
          className="btn-secondary w-full md:w-auto"
        >
          <FiCheck className="h-4 w-4" /> Tandai semua dibaca
        </button>
      </PageHeader>

      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
              filter === f.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="card divide-y divide-slate-100 overflow-hidden">
        {list.length ? (
          list.map((n) => {
            const isUnread = !readIds.includes(n.id);
            return (
              <div key={n.id} className={`flex gap-3.5 p-4 sm:p-5 ${isUnread ? 'bg-brand-50/40' : ''}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isUnread ? 'bg-accent-500' : 'bg-slate-200'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    <span className="text-[11px] text-slate-400">{n.time}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{n.desc}</p>
                  <Link
                    to={n.link}
                    onClick={() => dispatch(asyncMarkNotificationsRead([n.id]))}
                    className="mt-2 inline-block text-xs font-bold text-brand-600 hover:underline"
                  >
                    {n.linkText} →
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState icon={FiBell} title="Tidak ada notifikasi" />
        )}
      </div>
    </div>
  );
}

export default NotificationsPage;
