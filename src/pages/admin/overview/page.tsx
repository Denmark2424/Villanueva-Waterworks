import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase } from '../../../lib/supabase';

interface RecentReport {
  id: string;
  type: string;
  status: string;
  date: string;
  barangay: string;
}

interface RecentSMS {
  message: string;
  date: string;
  recipients: number;
}

const Skeleton = ({ className }: { className?: string }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`}></div>
);

const AdminOverviewPage = () => {
  const [totalReports, setTotalReports] = useState(0);
  const [activeIssues, setActiveIssues] = useState(0);
  const [resolvedReports, setResolvedReports] = useState(0);
  const [smsSent, setSmsSent] = useState(0);
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);
  const [recentSMS, setRecentSMS] = useState<RecentSMS[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [
          { count: reportsCount },
          { count: activeCount },
          { count: resolvedCount },
          { data: sentSmsData },
          { data: reportsData },
          { data: smsData }
        ] = await Promise.all([
          supabase.from('reports').select('*', { count: 'exact', head: true }).not('status', 'in', '("pending_review","rejected")'),
          supabase.from('reports').select('*', { count: 'exact', head: true }).in('status', ['pending', 'in_progress']),
          supabase.from('reports').select('*', { count: 'exact', head: true }).in('status', ['resolved', 'archived', 'fixed']),
          supabase.from('sms_notifications').select('recipient_count').eq('status', 'sent'),
          supabase.from('reports').select('*').in('status', ['pending', 'in_progress']).order('created_at', { ascending: false }).limit(5),
          supabase.from('sms_notifications').select('*').eq('status', 'sent').order('sent_at', { ascending: false }).limit(5)
        ]);

        setTotalReports(reportsCount || 0);
        setActiveIssues(activeCount || 0);
        setResolvedReports(resolvedCount || 0);

        const totalSms = sentSmsData?.reduce((acc, curr) => acc + (curr.recipient_count || 0), 0) || 0;
        setSmsSent(totalSms);

        setRecentReports((reportsData || []).map(r => ({
          id: r.id,
          type: r.incident_type,
          status: r.status === 'resolved' ? 'success' : r.status === 'in_progress' ? 'in-progress' : 'pending',
          date: new Date(r.created_at).toLocaleDateString(),
          barangay: r.barangay
        })));

        setRecentSMS((smsData || []).map(s => ({
          message: s.message,
          date: new Date(s.sent_at).toLocaleDateString(),
          recipients: s.recipient_count || 0
        })));

      } catch (error) {
        console.error('Error fetching overview data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Subscribe to real-time updates for reports and notifications
    const channel = supabase
      .channel('overview-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sms_notifications' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const stats = [
    { label: 'Total Reports', value: totalReports.toString(), icon: 'ri-file-list-3-line', color: 'bg-blue-500', trend: '+0%' },
    { label: 'Active Issues', value: activeIssues.toString(), icon: 'ri-alert-line', color: 'bg-orange-500', trend: '0%' },
    { label: 'Resolved Reports', value: resolvedReports.toString(), icon: 'ri-checkbox-circle-line', color: 'bg-green-500', trend: '+0%' },
    { label: 'SMS Sent', value: smsSent.toString(), icon: 'ri-message-3-line', color: 'bg-purple-500', trend: '+0%' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1] as const
      }
    }
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <header className="mb-10">
            <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Overview Dashboard</h1>
            <p className="text-gray-600">Welcome back! Here's what's happening today.</p>
          </header>

          {loading ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full bg-white shadow-sm rounded-2xl" />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Skeleton className="h-96 w-full bg-white shadow-sm rounded-2xl" />
                <Skeleton className="h-96 w-full bg-white shadow-sm rounded-2xl" />
              </div>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {stats.map((stat, index) => (
                  <motion.div
                    key={index}
                    variants={itemVariants}
                    whileHover={{ scale: 1.02, translateY: -5 }}
                    className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300 border border-transparent hover:border-aqua/20"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-gray-500 text-sm font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                        <p className="font-bold text-ocean text-3xl tracking-tight">{stat.value}</p>
                      </div>
                      <div className={`w-12 h-12 flex items-center justify-center ${stat.color} rounded-xl shadow-lg`}>
                        <i className={`${stat.icon} text-white text-2xl`}></i>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold px-2 py-0.5 rounded-lg ${stat.trend.startsWith('+') ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}>
                        {stat.trend}
                      </span>
                      <span className="text-gray-400 text-xs font-medium">vs last month</span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* New Reports */}
                <motion.div variants={itemVariants} className="bg-white rounded-3xl p-8 shadow-md border border-gray-100">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-serif font-bold text-ocean text-2xl">New Reports</h2>
                    <Link to="/4dm1n7p4n3l/m4n4g3r3p0rt5" className="text-aqua hover:text-ocean text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2">
                      View All <i className="ri-arrow-right-line"></i>
                    </Link>
                  </div>
                  <div className="space-y-4">
                    {recentReports.length > 0 ? recentReports.map((report) => (
                      <div key={report.id} className="group flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-white hover:shadow-lg transition-all duration-300 cursor-pointer border border-transparent hover:border-aqua/10">
                        <div className="flex-1">
                          <p className="font-bold text-ocean mb-1 group-hover:text-aqua transition-colors">{report.type}</p>
                          <p className="text-xs text-gray-500 font-medium">Barangay {report.barangay} • {report.date}</p>
                        </div>
                        <span className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider shadow-sm ${report.status === 'success' ? 'bg-green-100 text-green-700' :
                          report.status === 'in-progress' ? 'bg-orange-100 text-orange-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                          {report.status === 'in-progress' ? 'In Progress' : report.status === 'success' ? 'Resolved' : 'Pending'}
                        </span>
                      </div>
                    )) : (
                      <p className="text-center py-10 text-gray-400 font-medium">No recent reports found.</p>
                    )}
                  </div>
                </motion.div>

                {/* Recent SMS */}
                <motion.div variants={itemVariants} className="bg-white rounded-3xl p-8 shadow-md border border-gray-100">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-serif font-bold text-ocean text-2xl">Recent SMS</h2>
                    <Link to="/4dm1n7p4n3l/5m5n0t1fy" className="text-aqua hover:text-ocean text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2">
                      View All <i className="ri-arrow-right-line"></i>
                    </Link>
                  </div>
                  <div className="space-y-4">
                    {recentSMS.length > 0 ? recentSMS.map((sms, index) => (
                      <div key={index} className="group p-5 bg-gray-50 rounded-2xl hover:bg-white hover:shadow-lg transition-all duration-300 cursor-pointer border border-transparent hover:border-aqua/10">
                        <p className="font-medium text-ocean mb-4 line-clamp-2 leading-relaxed group-hover:text-aqua transition-colors">{sms.message}</p>
                        <div className="flex items-center justify-between text-xs text-gray-500 font-medium">
                          <span className="flex items-center gap-2">
                            <i className="ri-calendar-line text-aqua"></i> {sms.date}
                          </span>
                          <span className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm">
                            <i className="ri-user-line text-aqua"></i>
                            <span className="font-bold text-ocean">{sms.recipients}</span> recipients
                          </span>
                        </div>
                      </div>
                    )) : (
                      <p className="text-center py-10 text-gray-400 font-medium">No recent SMS logs found.</p>
                    )}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminOverviewPage;
