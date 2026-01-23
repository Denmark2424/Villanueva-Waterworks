import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase } from '../../../lib/supabase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
  const [showMonitorModal, setShowMonitorModal] = useState(false);
  const [agingAlerts, setAgingAlerts] = useState<any[]>([]);
  const [hasShownAlerts, setHasShownAlerts] = useState(false);
  const [monitorPage, setMonitorPage] = useState(1);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [exportFilters, setExportFilters] = useState({
    barangay: 'all',
    year: 'all',
    month: 'all',
    urgency: 'all',
    type: 'all',
    status: 'all'
  });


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

    // Subscribe to real-time updates for reports
    const channel = supabase
      .channel('reports-update-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => fetchReports())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);


  // Aging calculation and notification logic
  const agingReports = useMemo(() => {
    // Add sequential Job Order Number based on creation date
    const sortedByDate = [...reports].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const reportsWithJO = reports.map(report => {
      const index = sortedByDate.findIndex(r => r.id === report.id);
      return {
        ...report,
        jobOrderNumber: (index + 1).toString().padStart(4, '0'),
        joFormatted: `JO-${(index + 1).toString().padStart(4, '0')}`
      };
    });

    return reportsWithJO
      .filter(r => r.status !== 'resolved' && r.status !== 'archived')
      .map(report => {
        const created = new Date(report.created_at);
        const now = new Date();
        const diffTime = now.getTime() - created.getTime();
        const daysElapsed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const remainingDays = 20 - daysElapsed;

        return {
          ...report,
          daysElapsed,
          remainingDays,
          isWarning: daysElapsed >= 15 && daysElapsed < 20,
          isOverdue: daysElapsed >= 20
        };
      })
      .sort((a, b) => b.daysElapsed - a.daysElapsed);
  }, [reports]);

  // Inject JO number into reports for general use
  const reportsWithJO = useMemo(() => {
    const sortedByDate = [...reports].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    return reports.map(report => {
      const index = sortedByDate.findIndex(r => r.id === report.id);
      return {
        ...report,
        jobOrderNumber: (index + 1).toString().padStart(4, '0'),
        joFormatted: `JO-${(index + 1).toString().padStart(4, '0')}`
      };
    });
  }, [reports]);

  useEffect(() => {
    if (reports.length > 0 && !hasShownAlerts) {
      const urgent = agingReports.filter(r => r.isWarning || r.isOverdue);
      if (urgent.length > 0) {
        setAgingAlerts(urgent);
        setHasShownAlerts(true);
      }
    }
  }, [reports, agingReports, hasShownAlerts]);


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

  const handleInlineStatusChange = async (reportId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('reports')
        .update({ status: newStatus })
        .eq('id', reportId);

      if (error) throw error;

      setSuccessMessage('Report status has been successfully updated.');
      setShowSuccessModal(true);
      fetchReports();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const handleInlineUrgencyChange = async (reportId: string, newUrgency: string) => {
    try {
      const { error } = await supabase
        .from('reports')
        .update({ urgency: newUrgency })
        .eq('id', reportId);

      if (error) throw error;

      setSuccessMessage('Urgency level has been successfully updated.');
      setShowSuccessModal(true);
      fetchReports();
    } catch (error) {
      console.error('Error updating urgency:', error);
      alert('Failed to update urgency');
    }
  };

  const handleDownloadPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      // 1. Filter reports based on exportFilters
      const exportData = reports.filter(report => {
        const reportDate = new Date(report.created_at);
        const reportYear = reportDate.getFullYear().toString();
        const reportMonth = reportDate.toLocaleString('en-US', { month: 'long' });

        if (exportFilters.barangay !== 'all' && report.barangay !== exportFilters.barangay) return false;
        if (exportFilters.year !== 'all' && reportYear !== exportFilters.year) return false;
        if (exportFilters.month !== 'all' && reportMonth !== exportFilters.month) return false;
        if (exportFilters.urgency !== 'all' && report.urgency !== exportFilters.urgency) return false;
        if (exportFilters.type !== 'all' && report.incident_type !== exportFilters.type) return false;

        if (exportFilters.status !== 'all') {
          if (exportFilters.status === 'resolved') {
            if (report.status !== 'resolved' && report.status !== 'archived') return false;
          } else if (report.status !== exportFilters.status) {
            return false;
          }
        }

        return true;
      });

      if (exportData.length === 0) {
        alert('No reports found matching the selected filters.');
        setIsGeneratingPDF(false);
        return;
      }

      // 2. Initialize jsPDF
      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape for more columns

      // 3. Add Logo and Header
      try {
        const logoUrl = '/logo.jpg';
        const response = await fetch(logoUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        const logoBase64 = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });

        // Add logo
        doc.addImage(logoBase64, 'JPEG', 14, 10, 25, 25);

        doc.setFontSize(22);
        doc.setTextColor(20, 184, 166); // Aqua color
        doc.text('Villanueva Waterworks System', 44, 20);

        doc.setFontSize(16);
        doc.setTextColor(15, 66, 100); // Ocean color
        doc.text('Reports Summary Management', 44, 28);
      } catch (err) {
        console.error('Logo could not be loaded:', err);
        doc.setFontSize(22);
        doc.setTextColor(20, 184, 166);
        doc.text('Villanueva Waterworks System', 14, 20);

        doc.setFontSize(16);
        doc.setTextColor(15, 66, 100);
        doc.text('Reports Summary Management', 14, 28);
      }

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Date Generated: ${new Date().toLocaleString()}`, 14, 40);

      // Add Filter Info
      doc.setFontSize(9);
      const filterText = `Filters: Barangay: ${exportFilters.barangay}, Year: ${exportFilters.year}, Month: ${exportFilters.month}, Urgency: ${exportFilters.urgency}, Type: ${exportFilters.type}, Status: ${exportFilters.status}`;
      doc.text(filterText, 14, 46);

      // 4. Generate Table
      const tableColumn = ["Title", "Reporter", "Type", "Contact", "Barangay", "Urgency", "Address", "Status", "Date"];
      const tableRows: any[] = [];

      exportData.forEach(report => {
        const reportData = [
          `${report.incident_type} - ${report.barangay}`,
          report.reporter_name || 'N/A',
          report.incident_type,
          report.contact_number || 'N/A',
          report.barangay,
          report.urgency?.toUpperCase() || 'MEDIUM',
          report.address || 'N/A',
          (report.status === 'archived' ? 'resolved' : report.status).toUpperCase().replace('_', ' '),
          new Date(report.created_at).toLocaleDateString()
        ];
        tableRows.push(reportData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 52,
        theme: 'striped',
        headStyles: { fillColor: [20, 184, 166], textColor: [255, 255, 255], fontSize: 10, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9 },
        alternateRowStyles: { fillColor: [240, 250, 250] },
        margin: { top: 52 },
      });

      // 5. Save the PDF
      doc.save(`V-Waterworks_Reports_${new Date().toISOString().split('T')[0]}.pdf`);
      setShowExportModal(false);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };


  // Filter reports based on active tab and filters
  const filteredReports = reportsWithJO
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
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        if (
          !report.incident_type.toLowerCase().includes(term) &&
          !report.barangay.toLowerCase().includes(term) &&
          !report.reporter_name.toLowerCase().includes(term) &&
          !report.joFormatted.toLowerCase().includes(term) &&
          !report.jobOrderNumber.includes(term)
        ) {
          return false;
        }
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
          <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Reports Management</h1>
              <p className="text-gray-600">Manage approved reports and track their resolution status</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => setShowExportModal(true)}
                className="px-6 py-3 bg-ocean text-white rounded-xl font-bold hover:bg-ocean/90 transition-all duration-300 flex items-center gap-2 shadow-md cursor-pointer"
              >
                <i className="ri-file-pdf-line"></i>
                Download Report (PDF)
              </button>
              <div className="relative group/monitor">
                <button
                  onClick={() => {
                    setMonitorPage(1);
                    setShowMonitorModal(!showMonitorModal);
                  }}
                  className={`relative px-6 py-3 border-2 transition-all duration-300 flex items-center gap-2 shadow-sm cursor-pointer rounded-xl font-bold ${showMonitorModal
                    ? 'bg-aqua border-aqua text-white'
                    : 'bg-white border-aqua text-aqua hover:bg-aqua hover:text-white'
                    }`}
                >
                  <i className="ri-notification-3-line"></i>
                  Monitor Reports
                  {agingReports.filter(r => r.isWarning || r.isOverdue).length > 0 && (
                    <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs flex items-center justify-center rounded-full border-2 border-white animate-bounce">
                      {agingReports.filter(r => r.isWarning || r.isOverdue).length}
                    </span>
                  )}
                </button>

                {/* Monitor Reports Popover (Facebook Menu Style) */}
                {showMonitorModal && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowMonitorModal(false)}
                    ></div>
                    <div className="absolute top-full mt-3 right-0 w-[420px] bg-white rounded-2xl shadow-2xl z-50 border border-gray-100 overflow-hidden animate-in fade-in zoom-in duration-200 origin-top-right">
                      {/* Popover Header */}
                      <div className="p-5 border-b border-gray-50 flex items-center justify-between">
                        <div>
                          <h2 className="text-xl font-bold text-ocean flex items-center gap-2">
                            Monitor Reports
                          </h2>
                          <p className="text-gray-500 text-xs mt-0.5">Real-time resolution tracking</p>
                        </div>
                        <button
                          onClick={() => setShowMonitorModal(false)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 text-gray-400 rounded-full transition-all cursor-pointer"
                        >
                          <i className="ri-close-line text-xl"></i>
                        </button>
                      </div>

                      {/* Popover Content */}
                      <div className="bg-gray-50/50 max-h-[450px] overflow-y-auto">
                        {agingReports.length === 0 ? (
                          <div className="text-center py-10 px-6">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                              <i className="ri-inbox-line text-3xl text-gray-300"></i>
                            </div>
                            <p className="text-gray-500 text-sm font-medium">No active reports to monitor.</p>
                          </div>
                        ) : (
                          <div className="p-4 space-y-3">
                            {agingReports.slice((monitorPage - 1) * itemsPerPage, monitorPage * itemsPerPage).map(report => (
                              <div key={report.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:border-aqua/30 transition-all group/item">
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex-1 min-w-0 pr-2">
                                    <h4 className="font-bold text-ocean truncate text-sm mb-0.5">{report.incident_type}</h4>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{report.barangay}</p>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase whitespace-nowrap ${report.urgency === 'high' ? 'bg-red-100 text-red-600' :
                                    report.urgency === 'medium' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                                    }`}>
                                    {report.urgency}
                                  </span>
                                </div>

                                <div className="space-y-1.5 mb-3">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-gray-500">Status</span>
                                    <span className="font-bold text-ocean capitalize">{report.status.replace('_', ' ')}</span>
                                  </div>
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-gray-500">Days Active</span>
                                    <span className={`font-bold ${report.isOverdue ? 'text-red-600' : report.isWarning ? 'text-orange-600' : 'text-blue-600'}`}>
                                      {report.daysElapsed} Days
                                    </span>
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-gray-50">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Resolution Progress</span>
                                    <span className={`text-[10px] font-bold ${report.isOverdue ? 'text-red-500' : 'text-aqua'}`}>
                                      {report.isOverdue ? 'OVERDUE' : `${report.remainingDays}d left`}
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full transition-all duration-1000 ${report.isOverdue ? 'bg-red-500' : report.isWarning ? 'bg-orange-500' : 'bg-aqua'}`}
                                      style={{ width: `${Math.min(100, (report.daysElapsed / 20) * 100)}%` }}
                                    ></div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Popover Footer (Pagination) */}
                      {agingReports.length > itemsPerPage && (
                        <div className="p-4 bg-white border-t border-gray-50 flex items-center justify-center gap-4">
                          <button
                            onClick={() => setMonitorPage(prev => Math.max(prev - 1, 1))}
                            disabled={monitorPage === 1}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${monitorPage === 1 ? 'text-gray-200 cursor-not-allowed' : 'text-ocean hover:bg-gray-100'
                              }`}
                          >
                            <i className="ri-arrow-left-s-line text-lg"></i>
                          </button>

                          <span className="text-sm font-bold text-gray-500">
                            {monitorPage} / {Math.ceil(agingReports.length / itemsPerPage)}
                          </span>

                          <button
                            onClick={() => setMonitorPage(prev => Math.min(prev + 1, Math.ceil(agingReports.length / itemsPerPage)))}
                            disabled={monitorPage === Math.ceil(agingReports.length / itemsPerPage)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${monitorPage === Math.ceil(agingReports.length / itemsPerPage) ? 'text-gray-200 cursor-not-allowed' : 'text-ocean hover:bg-gray-100'
                              }`}
                          >
                            <i className="ri-arrow-right-s-line text-lg"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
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
                    <option value="paused">Paused</option>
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
                    <div className="flex-1 pr-4">
                      <div className="text-aqua font-bold text-sm mb-1">{report.joFormatted}</div>
                      <h3 className="font-bold text-ocean text-lg mb-1">{report.incident_type} - {report.barangay}</h3>
                      {report.status !== 'resolved' && report.status !== 'archived' && (
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${new Date(report.created_at).getTime() < new Date().getTime() - 20 * 24 * 60 * 60 * 1000
                            ? 'bg-red-100 text-red-600'
                            : new Date(report.created_at).getTime() < new Date().getTime() - 15 * 24 * 60 * 60 * 1000
                              ? 'bg-orange-100 text-orange-600'
                              : 'bg-blue-50 text-blue-600'
                            }`}>
                            {Math.floor((new Date().getTime() - new Date(report.created_at).getTime()) / (1000 * 60 * 60 * 24))} Days Active
                          </span>
                        </div>
                      )}
                    </div>
                    <select
                      value={report.urgency}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleInlineUrgencyChange(report.id, e.target.value);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className={`px-4 py-1.5 rounded-full text-sm font-bold capitalize cursor-pointer transition-all focus:outline-none border-2 whitespace-nowrap ${report.status === 'resolved' || report.status === 'archived'
                        ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-60'
                        : report.urgency === 'high'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : report.urgency === 'medium'
                            ? 'bg-orange-50 border-orange-200 text-orange-700'
                            : 'bg-green-50 border-green-200 text-green-700'
                        }`}
                      disabled={report.status === 'resolved' || report.status === 'archived'}
                    >
                      <option value="low" className="bg-white text-green-700 pb-1">Low</option>
                      <option value="medium" className="bg-white text-orange-700 pb-1">Medium</option>
                      <option value="high" className="bg-white text-red-700 pb-1">High</option>
                    </select>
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
                      <span className="font-medium">Reported by:</span> {report.reporter_name}
                    </div>
                    <div className="text-sm text-gray-700 flex items-center gap-2">
                      <span className="font-medium">Status:</span>
                      <select
                        value={report.status}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleInlineStatusChange(report.id, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className={`px-3 py-1 rounded-lg border-2 font-bold text-xs uppercase cursor-pointer transition-all focus:outline-none ${report.status === 'resolved' || report.status === 'archived' ? 'bg-green-50 border-green-200 text-green-600' :
                          report.status === 'in_progress' ? 'bg-orange-50 border-orange-200 text-orange-600' :
                            report.status === 'paused' ? 'bg-blue-50 border-blue-200 text-blue-600' :
                              'bg-red-50 border-red-200 text-red-600'
                          }`}
                      >
                        <option value="pending" className="bg-white text-red-600">Pending</option>
                        <option value="in_progress" className="bg-white text-orange-600">In Progress</option>
                        <option value="paused" className="bg-white text-blue-600">Paused</option>
                        <option value="resolved" className="bg-white text-green-600">Resolved</option>
                      </select>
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
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="flex items-center justify-between p-6 px-8 bg-white border-b border-gray-100 z-10 sticky top-0 shadow-sm">
              <h2 className="font-bold text-ocean text-2xl">Report Details</h2>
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
              <form onSubmit={handleEditSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Report Title</label>
                      <input
                        type="text"
                        value={editFormData.title}
                        onChange={(e) => handleEditFormChange('title', e.target.value)}
                        required
                        disabled={!isEditing}
                        placeholder="Enter report title"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Incident Type</label>
                      <select
                        value={editFormData.type}
                        onChange={(e) => handleEditFormChange('type', e.target.value)}
                        required
                        disabled={!isEditing}
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer appearance-none transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
                        style={{
                          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                          backgroundRepeat: 'no-repeat',
                          backgroundPosition: 'right 1rem center',
                          backgroundSize: '12px'
                        }}
                      >
                        <option value="">Select incident type</option>
                        <option value="Low Pressure">Low Pressure</option>
                        <option value="No Water Supply">No Water Supply</option>
                        <option value="Leaking">Leaking</option>
                        <option value="Stolen Meter">Stolen Meter</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Barangay</label>
                      <select
                        value={editFormData.barangay}
                        onChange={(e) => handleEditFormChange('barangay', e.target.value)}
                        required
                        disabled={!isEditing}
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm cursor-pointer transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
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
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Address</label>
                      <input
                        type="text"
                        value={editFormData.address}
                        onChange={(e) => handleEditFormChange('address', e.target.value)}
                        disabled={!isEditing}
                        placeholder="Enter complete address"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
                      />
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Reporter Name</label>
                      <input
                        type="text"
                        value={editFormData.name}
                        onChange={(e) => handleEditFormChange('name', e.target.value)}
                        disabled={!isEditing}
                        placeholder="Enter reporter name"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ocean mb-2 uppercase tracking-wider">Contact Number</label>
                      <input
                        type="tel"
                        value={editFormData.contact}
                        onChange={(e) => handleEditFormChange('contact', e.target.value)}
                        disabled={!isEditing}
                        placeholder="09XX XXX XXXX"
                        maxLength={11}
                        pattern="[0-9]{11}"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-500 font-bold'}`}
                      />
                    </div>

                  </div>
                </div>

                <div className="border-t border-gray-100 pt-6">
                  <label className="block text-sm font-semibold text-ocean mb-3 uppercase tracking-wider">Detailed Description</label>
                  <textarea
                    value={editFormData.description}
                    onChange={(e) => handleEditFormChange('description', e.target.value)}
                    required
                    disabled={!isEditing}
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua resize-none text-sm transition-all ${isEditing ? 'border-gray-300 bg-white' : 'border-gray-100 bg-gray-50 text-gray-700 leading-relaxed'}`}
                  ></textarea>
                </div>

                {editFormData.image_url && (
                  <div className="border-t border-gray-100 pt-6">
                    <label className="block text-sm font-semibold text-ocean mb-3 uppercase tracking-wider">Reported Image</label>
                    <div
                      className="relative rounded-2xl overflow-hidden cursor-zoom-in group max-w-lg mx-auto shadow-md"
                      onClick={() => setShowImageFullscreen(true)}
                    >
                      <img
                        src={editFormData.image_url}
                        alt="Report"
                        className="w-full h-auto max-h-[300px] object-contain bg-gray-50 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <i className="ri-zoom-in-line text-4xl text-white"></i>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-3 italic text-center font-medium">Click image to enlarge</p>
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

      {/* Aging Alerts Modal (Automatic Popups) */}
      {agingAlerts.length > 0 && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-orange-50">
                <i className="ri-error-warning-fill text-4xl text-orange-500 animate-pulse"></i>
              </div>
              <h2 className="text-2xl font-bold text-ocean mb-2">Aging Reports Warning</h2>
              <p className="text-gray-600">The following reports are nearing or have exceeded the 20-day resolution limit.</p>
            </div>

            <div className="max-h-[300px] overflow-y-auto mb-8 space-y-3 pr-2 scrollbar-thin scrollbar-thumb-gray-200">
              {agingAlerts.map(report => (
                <div key={report.id} className={`p-4 rounded-2xl border ${report.isOverdue ? 'bg-red-50 border-red-100' : 'bg-orange-50 border-orange-100'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-bold text-ocean truncate flex-1">{report.incident_type} - {report.barangay}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${report.isOverdue ? 'bg-red-200 text-red-700' : 'bg-orange-200 text-orange-700'}`}>
                      {report.isOverdue ? 'Overdue' : 'Nearing Limit'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-medium">Elapsed: {report.daysElapsed} days • {report.isOverdue ? `${Math.abs(report.remainingDays)} days overdue` : `${report.remainingDays} days remaining`}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => setAgingAlerts([])}
              className="w-full py-4 bg-ocean text-white rounded-2xl font-bold hover:bg-aqua transition-all duration-300 shadow-xl cursor-pointer"
            >
              Okay
            </button>
          </div>
        </div>
      )}

      {/* Export Filter Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 cursor-pointer" onClick={() => setShowExportModal(false)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl animate-in fade-in zoom-in duration-300 cursor-default overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-ocean to-aqua">
              <div className="text-white">
                <h2 className="text-2xl font-bold mb-1 flex items-center gap-2">
                  <i className="ri-file-pdf-line"></i>
                  Export PDF Report
                </h2>
                <p className="text-white/80 text-sm">Apply filters to generate a detailed report</p>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-map-pin-line"></i> Barangay
                  </label>
                  <select
                    value={exportFilters.barangay}
                    onChange={(e) => setExportFilters({ ...exportFilters, barangay: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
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
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-calendar-line"></i> Year
                  </label>
                  <select
                    value={exportFilters.year}
                    onChange={(e) => setExportFilters({ ...exportFilters, year: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                  >
                    <option value="all">All Years</option>
                    {[2025, 2026].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-calendar-event-line"></i> Month
                  </label>
                  <select
                    value={exportFilters.month}
                    onChange={(e) => setExportFilters({ ...exportFilters, month: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                  >
                    <option value="all">All Months</option>
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-error-warning-line"></i> Urgency Level
                  </label>
                  <select
                    value={exportFilters.urgency}
                    onChange={(e) => setExportFilters({ ...exportFilters, urgency: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                  >
                    <option value="all">All Urgency</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-question-line"></i> Incident Type
                  </label>
                  <select
                    value={exportFilters.type}
                    onChange={(e) => setExportFilters({ ...exportFilters, type: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                  >
                    <option value="all">All Types</option>
                    <option value="Low Pressure">Low Pressure</option>
                    <option value="No Water Supply">No Water Supply</option>
                    <option value="Leaking">Leaking</option>
                    <option value="Stolen Meter">Stolen Meter</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                    <i className="ri-checkbox-circle-line"></i> Status
                  </label>
                  <select
                    value={exportFilters.status}
                    onChange={(e) => setExportFilters({ ...exportFilters, status: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="paused">Paused</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4 mt-4">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="flex-1 py-4 border-2 border-gray-200 text-gray-500 rounded-2xl font-bold hover:bg-gray-50 transition-all duration-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPDF}
                  className="flex-3 py-4 bg-ocean text-white rounded-2xl font-bold hover:bg-aqua transition-all duration-300 shadow-xl shadow-ocean/20 flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                >
                  {isGeneratingPDF ? (
                    <>
                      <i className="ri-loader-4-line animate-spin text-xl"></i>
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <i className="ri-download-2-line text-xl"></i>
                      Generate & Download PDF
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReportsPage;
