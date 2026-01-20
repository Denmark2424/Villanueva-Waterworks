import { useState, useEffect } from 'react';
import GuestLayout from '../../components/feature/GuestLayout';
import { supabase } from '../../lib/supabase';

const PublicReportsPage = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterBarangay, setFilterBarangay] = useState('all');
  const [filterUrgency, setFilterUrgency] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch public reports from Supabase
  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        // Show approved reports (pending, in_progress, resolved, archived)
        .in('status', ['pending', 'in_progress', 'paused', 'resolved', 'archived'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error fetching public reports:', error);
    }
  };

  useEffect(() => {
    fetchReports();

    // Optional: Set up real-time subscription or polling if needed
    // For now, just initial load is fine, or simple polling
    const interval = setInterval(fetchReports, 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredReports = reports.filter((report) => {
    let matchesStatus = filterStatus === 'all' || report.status === filterStatus;
    // Special handling for 'resolved' filter to include 'archived'
    if (filterStatus === 'resolved') {
      matchesStatus = report.status === 'resolved' || report.status === 'archived';
    }

    const matchesBarangay = filterBarangay === 'all' || report.barangay === filterBarangay;
    const matchesUrgency = filterUrgency === 'all' || report.urgency === filterUrgency;
    // Check against incident_type since title is derived
    const matchesSearch = (report.incident_type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (report.barangay || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesBarangay && matchesUrgency && matchesSearch;
  }).sort((a, b) => {
    // 1. Sort by Status Category: Active (Pending/In Progress) first, then Resolved/Archived
    const isResolvedA = (a.status === 'resolved' || a.status === 'archived') ? 1 : 0;
    const isResolvedB = (b.status === 'resolved' || b.status === 'archived') ? 1 : 0;

    if (isResolvedA !== isResolvedB) {
      return isResolvedA - isResolvedB;
    }

    // 2. Sort by Urgency: high -> medium -> low
    const urgencyOrder = { 'high': 1, 'medium': 2, 'low': 3 };
    const urgencyDiff = urgencyOrder[a.urgency as keyof typeof urgencyOrder] - urgencyOrder[b.urgency as keyof typeof urgencyOrder];

    if (urgencyDiff !== 0) {
      return urgencyDiff;
    }

    // 3. Sort by Status Specifics: Pending -> In Progress
    const statusOrder = { 'pending': 1, 'in_progress': 2, 'resolved': 3, 'archived': 3 };
    return statusOrder[a.status as keyof typeof statusOrder] - statusOrder[b.status as keyof typeof statusOrder];
  });

  // Pagination Logic
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterBarangay, filterUrgency, searchTerm]);

  const totalPages = Math.ceil(filteredReports.length / ITEMS_PER_PAGE);
  const currentReports = filteredReports.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getPageNumbers = () => {
    const pageNumbers = [];
    // Always show all pages if total pages < 7 to avoid complex logic for small counts
    // For larger counts, we can implement more complex windowing if needed later.
    // Given the request context, simple listing is often sufficient or a simple window.
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  return (
    <GuestLayout>
      <div className="bg-gray-50 flex-1">
        {/* Header Section */}
        <section className="relative pt-32 pb-20 bg-gradient-to-br from-ocean to-aqua">
          <div className="w-full max-w-[98%] mx-auto px-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <i className="ri-file-list-3-line text-white text-3xl"></i>
              <span className="text-white/90 font-semibold text-sm uppercase tracking-wider">Community Reports</span>
            </div>
            <h1 className="font-serif font-bold text-white text-5xl md:text-6xl mb-4">
              Public Reports
            </h1>
            <p className="text-white/90 text-lg max-w-2xl mx-auto">
              View approved water service reports and their current resolution status
            </p>
          </div>
        </section>

        {/* Reports Section */}
        <section className="py-16">
          <div className="w-full max-w-[98%] mx-auto px-6">
            {/* Filters */}
            <div className="bg-white rounded-2xl p-6 shadow-md mb-8 border border-gray-100">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <i className="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                      <input
                        type="text"
                        placeholder="Search reports..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm"
                      />
                    </div>
                  </div>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-6 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="paused">Paused</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <div className="flex flex-col md:flex-row gap-4">
                  <select
                    value={filterBarangay}
                    onChange={(e) => setFilterBarangay(e.target.value)}
                    className="flex-1 px-6 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
                  >
                    <option value="all">All Barangays</option>
                    <option value="Balacanas">Balacanas</option>
                    <option value="Dayawan">Dayawan</option>
                    <option value="Imelda">Imelda</option>
                    <option value="Katipunan">Katipunan</option>
                    <option value="Kimaya">Kimaya</option>
                    <option value="Looc">Looc</option>
                    <option value="Poblacion 1">Poblacion 1</option>
                    <option value="Poblacion 2">Poblacion 2</option>
                    <option value="Poblacion 3">Poblacion 3</option>
                    <option value="San Martin">San Martin</option>
                    <option value="Tambobong">Tambobong</option>
                  </select>

                  <select
                    value={filterUrgency}
                    onChange={(e) => setFilterUrgency(e.target.value)}
                    className="flex-1 px-6 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
                  >
                    <option value="all">All Urgency Levels</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Reports Grid */}
            {currentReports.length === 0 ? (
              <div className="text-center py-16">
                <i className="ri-file-list-line text-6xl text-gray-300 mb-4"></i>
                <h3 className="font-bold text-gray-600 text-xl mb-2">No Reports Found</h3>
                <p className="text-gray-500">There are no approved reports to display at this time.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {currentReports.map((report) => (
                    <div
                      key={report.id}
                      className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="font-bold text-ocean text-lg flex-1 pr-4">
                          {report.incident_type} - {report.barangay}
                        </h3>
                        <span className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${report.status === 'resolved' || report.status === 'archived'
                          ? 'bg-gray-100 text-gray-600'
                          : report.urgency === 'high'
                            ? 'bg-red-100 text-red-700'
                            : report.urgency === 'medium'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-green-100 text-green-700'
                          }`}>
                          {report.urgency}
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="text-sm text-gray-700">
                          <span className="font-medium text-gray-400 mr-2">Type:</span> {report.incident_type}
                        </div>
                        <div className="text-sm text-gray-700">
                          <span className="font-medium text-gray-400 mr-2">Location:</span> {report.barangay}
                        </div>
                        <div className="text-sm text-gray-700">
                          <span className="font-medium text-gray-400 mr-2">Date:</span> {new Date(report.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-700 flex items-center">
                          <span className="font-medium text-gray-400 mr-2">Status:</span>
                          <span className={`capitalize font-bold px-2 py-0.5 rounded-lg text-xs ${report.status === 'resolved' || report.status === 'archived' ? 'bg-green-50 text-green-600' :
                            report.status === 'in_progress' ? 'bg-orange-50 text-orange-600' :
                              report.status === 'paused' ? 'bg-blue-50 text-blue-600' :
                                'bg-red-50 text-red-600'
                            }`}>
                            {report.status === 'in_progress' ? 'In Progress' :
                              report.status === 'paused' ? 'Paused' :
                                (report.status === 'resolved' || report.status === 'archived') ? 'Resolved' :
                                  'Pending'}
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-gray-100">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Description</p>
                        <p className="text-gray-600 text-sm leading-relaxed">{report.description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-3 mt-12">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${currentPage === 1
                        ? 'text-gray-400 cursor-not-allowed'
                        : 'text-ocean hover:bg-ocean/10 hover:pr-6' // animated padding on hover
                        }`}
                    >
                      <i className="ri-arrow-left-line"></i>
                      Prev
                    </button>

                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                      {getPageNumbers().slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2)).map((pageNum) => (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm transition-all ${currentPage === pageNum
                            ? 'bg-gradient-to-br from-ocean to-aqua text-white shadow-md scale-105'
                            : 'text-gray-500 hover:bg-gray-50 hover:text-ocean'
                            }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className={`px-6 py-2 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${currentPage === totalPages
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-ocean text-white hover:bg-ocean/90 shadow-md hover:shadow-lg hover:pl-8' // animated padding
                        }`}
                    >
                      Next
                      <i className="ri-arrow-right-line"></i>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </GuestLayout>
  );
};

export default PublicReportsPage;
