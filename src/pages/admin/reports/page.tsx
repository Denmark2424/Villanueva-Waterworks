import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase } from '../../../lib/supabase';

const AdminReportsPage = () => {
  const [reports, setReports] = useState<any[]>([]); // Initialize with empty array
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterBarangay, setFilterBarangay] = useState('all');
  const [filterUrgency, setFilterUrgency] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showUnarchiveModal, setShowUnarchiveModal] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showImageFullscreen, setShowImageFullscreen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: '',
    title: '',
    type: '',
    barangay: '',
    address: '',
    description: '',
    name: '',
    contact: '',
    urgency: 'medium',
    status: 'pending',
    image_url: '',
  });

  // Pagination State
  const [activeReportsPage, setActiveReportsPage] = useState(1);
  const [archivedReportsPage, setArchivedReportsPage] = useState(1);
  const itemsPerPage = 4; // 2x2 grid

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .not('status', 'eq', 'pending_review')
        .not('status', 'eq', 'rejected')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      const fetchedReports = data || [];

      // Auto-archive logic
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const reportsToArchive = fetchedReports.filter(report =>
        report.status === 'resolved' &&
        new Date(report.updated_at) < threeDaysAgo
      );

      if (reportsToArchive.length > 0) {
        // console.log('Auto-archiving reports:', reportsToArchive.length);
        const idsToArchive = reportsToArchive.map(r => r.id);

        await supabase
          .from('reports')
          .update({ status: 'archived' })
          .in('id', idsToArchive);

        // Update local state immediately
        const updatedReports = fetchedReports.map(report =>
          idsToArchive.includes(report.id)
            ? { ...report, status: 'archived' }
            : report
        );
        setReports(updatedReports);
      } else {
        setReports(fetchedReports);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleEditClick = (report: any) => {
    setEditFormData({
      id: report.id,
      title: `${report.incident_type} - ${report.barangay}`, // Derived field
      type: report.incident_type,
      barangay: report.barangay,
      address: report.address || '',
      description: report.description,
      name: report.reporter_name || '',
      contact: report.contact_number || '',
      urgency: report.urgency || 'medium',
      status: report.status,
      image_url: report.image_url || '',
    });
    setIsEditing(false); // Default to view mode
    setShowEditModal(true);
  };

  const handleEditFormChange = (field: string, value: string) => {
    if (field === 'contact') {
      // Only allow numbers and limit to 11 digits
      const numericValue = value.replace(/\D/g, '').slice(0, 11);
      setEditFormData({ ...editFormData, [field]: numericValue });
    } else {
      setEditFormData({ ...editFormData, [field]: value });
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('reports')
        .update({
          incident_type: editFormData.type,
          barangay: editFormData.barangay,
          address: editFormData.address,
          description: editFormData.description,
          reporter_name: editFormData.name,
          contact_number: editFormData.contact,
          urgency: editFormData.urgency,
          status: editFormData.status,
        })
        .eq('id', editFormData.id);

      if (error) throw error;

      setShowEditModal(false);
      setIsEditing(false);
      setSuccessMessage('Report details have been successfully updated.');
      setShowSuccessModal(true); // Trigger success notification
      setEditFormData({
        id: '',
        title: '',
        type: '',
        barangay: '',
        address: '',
        description: '',
        name: '',
        contact: '',
        urgency: 'medium',
        status: 'pending',
        image_url: '',
      });
      fetchReports();
    } catch (error) {
      console.error('Error updating report:', error);
      alert('Failed to update report');
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      const { error } = await supabase
        .from('reports')
        .delete()
        .eq('id', editFormData.id);

      if (error) throw error;

      setShowDeleteModal(false);
      setShowEditModal(false);
      setIsEditing(false);
      setSuccessMessage('Report has been successfully deleted from the system.');
      setShowSuccessModal(true);
      setEditFormData({
        id: '',
        title: '',
        type: '',
        barangay: '',
        address: '',
        description: '',
        name: '',
        contact: '',
        urgency: 'medium',
        status: 'pending',
        image_url: '',
      });
      fetchReports();
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Failed to delete report');
    }
  };

  const handleArchiveClick = (reportId: string) => {
    setSelectedReportId(reportId);
    setShowArchiveModal(true);
  };

  const handleUnarchiveClick = (id: string) => {
    setSelectedReportId(id);
    setShowUnarchiveModal(true);
  };

  const confirmUnarchive = async () => {
    if (selectedReportId) {
      try {
        const { error } = await supabase
          .from('reports')
          .update({ status: 'resolved' })
          .eq('id', selectedReportId);

        if (error) throw error;

        setSuccessMessage('Report has been successfully unarchived.');
        setShowSuccessModal(true);
        setShowUnarchiveModal(false);
        setSelectedReportId(null);
        fetchReports();
      } catch (error) {
        console.error('Error unarchiving report:', error);
        alert('Failed to unarchive report');
      }
    }
  };

  const confirmArchive = async () => {
    if (selectedReportId) {
      try {
        const { error } = await supabase
          .from('reports')
          .update({ status: 'archived' })
          .eq('id', selectedReportId);

        if (error) throw error;

        setSuccessMessage('Report has been successfully archived.');
        setShowSuccessModal(true);
        setShowArchiveModal(false);
        setSelectedReportId(null);
        fetchReports();
      } catch (error) {
        console.error('Error archiving report:', error);
        alert('Failed to archive report');
      }
    }
  };

  // Filter reports based on active tab and filters
  const filteredReports = reports
    .filter((report) => {
      // Tab filter
      if (activeTab === 'active' && report.status === 'archived') return false;
      if (activeTab === 'archived' && report.status !== 'archived') return false;

      // Status filter (only for active tab)
      if (activeTab === 'active' && filterStatus !== 'all' && report.status !== filterStatus) return false;

      // Barangay filter
      if (filterBarangay !== 'all' && report.barangay !== filterBarangay) return false;

      // Urgency filter
      if (filterUrgency !== 'all' && report.urgency !== filterUrgency) return false;

      // Search filter
      if (searchTerm && !report.incident_type.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !report.barangay.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !report.reporter_name.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      // 1. Resolved/Archived reports always go last
      const isResolvedA = a.status === 'resolved' || a.status === 'archived' ? 1 : 0;
      const isResolvedB = b.status === 'resolved' || b.status === 'archived' ? 1 : 0;

      if (isResolvedA !== isResolvedB) {
        return isResolvedA - isResolvedB;
      }

      // 2. For active reports (pending/in_progress), sort by urgency: high → medium → low
      const urgencyOrder = { high: 0, medium: 1, low: 2 };
      const urgencyA = urgencyOrder[a.urgency as keyof typeof urgencyOrder] ?? 3;
      const urgencyB = urgencyOrder[b.urgency as keyof typeof urgencyOrder] ?? 3;

      if (urgencyA !== urgencyB) {
        return urgencyA - urgencyB;
      }

      // 3. Finally, sort by date (newest first)
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  // Pagination logic
  const currentPage = activeTab === 'active' ? activeReportsPage : archivedReportsPage;
  const setCurrentPage = activeTab === 'active' ? setActiveReportsPage : setArchivedReportsPage;

  const indexOfLastReport = currentPage * itemsPerPage;
  const indexOfFirstReport = indexOfLastReport - itemsPerPage;
  const currentReports = filteredReports.slice(indexOfFirstReport, indexOfLastReport);
  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);

  const getPageNumbers = () => {
    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="w-full max-w-[98%] mx-auto">
          <div className="mb-8">
            <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Reports Management</h1>
            <p className="text-gray-600">Manage approved reports and track their resolution status</p>
          </div>



          {/* Tab Selection */}
          <div className="flex gap-2 mb-6">
            {(['active', 'archived'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-full font-medium transition-all duration-300 capitalize cursor-pointer flex items-center gap-2 ${activeTab === tab
                  ? 'bg-aqua text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-gray-100 shadow-sm'
                  }`}
              >
                <i className={tab === 'active' ? 'ri-file-list-line' : 'ri-archive-line'}></i>
                {tab} Reports
                <span className={`ml-1 px-2 py-0.5 rounded-full text-xs ${activeTab === tab ? 'bg-white/20' : 'bg-gray-100'}`}>
                  {reports.filter(r => tab === 'active' ? r.status !== 'archived' : r.status === 'archived').length}
                </span>
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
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
                      className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm"
                    />
                  </div>
                </div>
                {activeTab === 'active' && (
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-6 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                )}
              </div>

              <div className="flex flex-col md:flex-row gap-4">
                <select
                  value={filterBarangay}
                  onChange={(e) => setFilterBarangay(e.target.value)}
                  className="flex-1 px-6 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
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
                  className="flex-1 px-6 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer"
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {currentReports.map((report) => (
              <div
                key={report.id}
                className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 relative"
              >
                <div
                  onClick={() => handleEditClick(report)}
                  className="cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="font-bold text-ocean text-lg flex-1 pr-4">{report.incident_type} - {report.barangay}</h3>
                    <span className={`px-4 py-2 rounded-full text-base font-semibold capitalize ${report.status === 'resolved' || report.status === 'archived'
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
                      <span className="font-medium">Type:</span> {report.incident_type}
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-medium">Location:</span> {report.barangay}
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-medium">Date:</span> {new Date(report.created_at).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-medium">Reporter:</span> {report.reporter_name}
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-medium">Status:</span>
                      <span className={`ml-1 capitalize font-semibold ${report.status === 'resolved' || report.status === 'archived' ? 'text-green-600' :
                        report.status === 'in_progress' ? 'text-orange-600' :
                          'text-red-600'
                        }`}>
                        {report.status === 'in_progress' ? 'In Progress' :
                          (report.status === 'resolved' || report.status === 'archived') ? 'Resolved' :
                            'Approved (Pending Action)'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <p className="text-sm font-medium text-gray-700 mb-2">Description</p>
                    <p className="text-gray-600 text-sm">{report.description}</p>
                  </div>

                  {report.image_url && (
                    <div className="mt-4">
                      <img
                        src={report.image_url}
                        alt="Report"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    </div>
                  )}
                </div>

                {/* Archive button for resolved reports */}
                {(report.status === 'resolved' || activeTab === 'archived') && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        activeTab === 'active' ? handleArchiveClick(report.id) : handleUnarchiveClick(report.id);
                      }}
                      className="w-full py-2 px-4 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors duration-300 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <i className={activeTab === 'active' ? 'ri-archive-line' : 'ri-refresh-line'}></i>
                      {activeTab === 'active' ? 'Archive Report' : 'Unarchive Report'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-8">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${currentPage === 1
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-ocean hover:bg-ocean/10 hover:pr-6'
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
                  : 'bg-ocean text-white hover:bg-ocean/90 shadow-md hover:shadow-lg hover:pl-8'
                  }`}
              >
                Next
                <i className="ri-arrow-right-line"></i>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit Report Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 cursor-pointer"
          onClick={() => {
            setShowEditModal(false);
            setIsEditing(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="flex items-center justify-between p-6 px-8 bg-white border-b border-gray-100 z-10 sticky top-0 shadow-sm">
              <h2 className="font-bold text-ocean text-2xl">Edit Report Details</h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-300 cursor-pointer ${isEditing
                    ? 'bg-aqua text-white shadow-md'
                    : 'hover:bg-gray-100 text-gray-600'
                    }`}
                  title={isEditing ? "Viewing Mode" : "Edit Mode"}
                >
                  <i className={`text-xl ${isEditing ? 'ri-eye-line' : 'ri-edit-line'}`}></i>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowEditModal(false);
                    setIsEditing(false);
                  }}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-xl transition-colors duration-300 cursor-pointer"
                >
                  <i className="ri-close-line text-2xl text-gray-600"></i>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              <form onSubmit={handleEditSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Report Title</label>
                  <input
                    type="text"
                    value={editFormData.title}
                    onChange={(e) => handleEditFormChange('title', e.target.value)}
                    required
                    disabled={!isEditing}
                    placeholder="Enter report title"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Incident Type</label>
                  <select
                    value={editFormData.type}
                    onChange={(e) => handleEditFormChange('type', e.target.value)}
                    required
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer appearance-none transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      backgroundSize: '12px'
                    }}
                  >
                    <option value="">Select incident type</option>
                    <option value="Low Pressure">Low Pressure</option>
                    <option value="No Water">No Water Supply</option>
                    <option value="Leak">Water Leak</option>
                    <option value="Water Quality">Water Quality Issue</option>
                    <option value="Valve Issue">Valve Problem</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Barangay</label>
                  <select
                    value={editFormData.barangay}
                    onChange={(e) => handleEditFormChange('barangay', e.target.value)}
                    required
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  >
                    <option value="">Select barangay</option>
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
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Address</label>
                  <input
                    type="text"
                    value={editFormData.address}
                    onChange={(e) => handleEditFormChange('address', e.target.value)}
                    disabled={!isEditing}
                    placeholder="Enter complete address"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Reporter Name</label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) => handleEditFormChange('name', e.target.value)}
                    disabled={!isEditing}
                    placeholder="Enter reporter name"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Contact Number</label>
                  <input
                    type="tel"
                    value={editFormData.contact}
                    onChange={(e) => handleEditFormChange('contact', e.target.value)}
                    disabled={!isEditing}
                    placeholder="09XX XXX XXXX"
                    maxLength={11}
                    pattern="[0-9]{11}"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Urgency Level</label>
                  <select
                    value={editFormData.urgency}
                    onChange={(e) => handleEditFormChange('urgency', e.target.value)}
                    required
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Update Status</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => handleEditFormChange('status', e.target.value)}
                    required
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Description</label>
                  <textarea
                    value={editFormData.description}
                    onChange={(e) => handleEditFormChange('description', e.target.value)}
                    required
                    disabled={!isEditing}
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua resize-none text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500'}`}
                  ></textarea>
                </div>

                {editFormData.image_url && (
                  <div className="mt-4">
                    <label className="block text-sm font-semibold text-ocean mb-2">Report Image</label>
                    <div
                      className="relative rounded-xl overflow-hidden cursor-zoom-in group"
                      onClick={() => setShowImageFullscreen(true)}
                    >
                      <img
                        src={editFormData.image_url}
                        alt="Report"
                        className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <i className="ri-zoom-in-line text-3xl text-white"></i>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-2 italic text-center">Click image to enlarge</p>
                  </div>
                )}

                {isEditing && (
                  <div className="flex gap-4 pt-4 sticky bottom-0 bg-white pb-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick();
                      }}
                      className="px-6 py-3 border-2 border-red-500 text-red-500 rounded-xl font-semibold hover:bg-red-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
                    >
                      Delete Report
                    </button>
                    <div className="flex-1 flex gap-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditing(false);
                        }}
                        className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-3 bg-aqua text-white rounded-xl font-semibold hover:bg-aqua-light transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 cursor-pointer"
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            className="bg-white rounded-2xl p-8 max-w-md w-full cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 flex items-center justify-center bg-red-100 rounded-full mx-auto mb-4">
                <i className="ri-delete-bin-line text-3xl text-red-600"></i>
              </div>
              <h2 className="font-bold text-ocean text-2xl mb-2">Delete Report?</h2>
              <p className="text-gray-600">Are you sure you want to delete this report? This action cannot be undone.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteModal(false);
                }}
                className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  confirmDelete();
                }}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Archive Confirmation Modal */}
      {showArchiveModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 cursor-pointer"
          onClick={() => {
            setShowArchiveModal(false);
            setSelectedReportId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl p-8 max-w-md w-full cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 flex items-center justify-center bg-blue-100 rounded-full mx-auto mb-4">
                <i className="ri-archive-line text-3xl text-blue-600"></i>
              </div>
              <h2 className="font-bold text-ocean text-2xl mb-2">Archive Report?</h2>
              <p className="text-gray-600">This resolved report will be moved to the archive. You can view archived reports in the Archive tab.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowArchiveModal(false);
                  setSelectedReportId(null);
                }}
                className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  confirmArchive();
                }}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Yes, Archive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unarchive Confirmation Modal */}
      {showUnarchiveModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 cursor-pointer"
          onClick={() => {
            setShowUnarchiveModal(false);
            setSelectedReportId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl p-8 max-w-md w-full cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 flex items-center justify-center bg-blue-100 rounded-full mx-auto mb-4">
                <i className="ri-refresh-line text-3xl text-blue-600"></i>
              </div>
              <h2 className="font-bold text-ocean text-2xl mb-2">Unarchive Report?</h2>
              <p className="text-gray-600">This report will be moved back to the active list as a Resolved report.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowUnarchiveModal(false);
                  setSelectedReportId(null);
                }}
                className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  confirmUnarchive();
                }}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Yes, Unarchive
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Success Notification Modal */}
      {showSuccessModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 cursor-pointer"
          onClick={() => setShowSuccessModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                <i className="ri-check-line text-3xl text-white"></i>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-ocean mb-3">
              {successMessage.includes('deleted') ? 'Report Deleted!' :
                successMessage.includes('archived') ? 'Report Archived!' :
                  successMessage.includes('unarchived') ? 'Report Unarchived!' : 'Report Updated Successfully!'}
            </h2>
            <p className="text-gray-600 mb-8 leading-relaxed">
              {successMessage || 'The report details have been successfully updated in the system.'}
            </p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full py-3 bg-aqua text-white rounded-xl font-semibold hover:bg-aqua-light transition-all duration-300 shadow-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Image Fullscreen Modal */}
      {showImageFullscreen && editFormData.image_url && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[70] p-4 cursor-pointer"
          onClick={() => setShowImageFullscreen(false)}
        >
          <button
            className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
            onClick={() => setShowImageFullscreen(false)}
          >
            <i className="ri-close-line text-3xl"></i>
          </button>
          <img
            src={editFormData.image_url}
            alt="Report Fullscreen"
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-transform duration-300 transform scale-100 cursor-default"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReportsPage;
