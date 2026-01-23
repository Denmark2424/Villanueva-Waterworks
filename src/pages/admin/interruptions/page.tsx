import { useState, useEffect } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../../../lib/supabase';
import jsPDF from 'jspdf';

const AdminInterruptionsPage = () => {
  const [interruptions, setInterruptions] = useState<any[]>([]); // Initialize with empty array
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedInterruptionId, setSelectedInterruptionId] = useState<string | null>(null);
  const [showImageFullscreen, setShowImageFullscreen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [editFormData, setEditFormData] = useState({
    id: '',
    type: '',
    barangay: '',
    address: '',
    description: '',
    name: '',
    contact: '',
    urgency: 'medium',
    status: '',
    image_url: '',
  });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // 2x2 grid

  // Fetch Interruptions from Supabase
  const fetchInterruptions = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .eq('status', 'pending_review') // Only show pending reports for evaluation
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInterruptions(data || []);
    } catch (error) {
      console.error('Error fetching interruptions:', error);
    }
  };

  useEffect(() => {
    fetchInterruptions();
  }, []);

  // Filter local state based on UI tabs (all vs pending)
  const filteredInterruptions = interruptions.filter(
    (item) => filterStatus === 'all' ||
      (filterStatus === 'pending' && item.status === 'pending_review')
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentInterruptions = filteredInterruptions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredInterruptions.length / itemsPerPage);

  const getPageNumbers = () => {
    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  const handleRejectClick = (id: string) => {
    setSelectedInterruptionId(id);
    setShowRejectModal(true);
  };

  const generateJobOrderPDF = async (report: any) => {
    try {
      // 1. Get Job Order Number (Total approved reports + 1)
      const { count } = await supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .not('status', 'eq', 'pending_review')
        .not('status', 'eq', 'rejected');

      const jobOrderNo = (count || 0) + 1;

      // 2. Initialize PDF (A6 Landscape: 148 x 105 mm)
      const doc = new jsPDF('l', 'mm', 'a6');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // 3. Load Logos
      const loadImg = async (url: string) => {
        const resp = await fetch(url);
        const blob = await resp.blob();
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      };

      try {
        const logo1 = await loadImg('/logo1.jpg');
        const logo = await loadImg('/logo.jpg');
        // Smaller logos for A6
        doc.addImage(logo1, 'JPEG', 10, 8, 18, 18);
        doc.addImage(logo, 'JPEG', pageWidth - 28, 8, 18, 18);
      } catch (err) {
        console.error('Logos could not be loaded:', err);
      }

      // 4. Header Text (Scaled down for A6)
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('REPUBLIC OF THE PHILIPPINES', pageWidth / 2, 10, { align: 'center' });
      doc.text('PROVINCE OF MISAMIS ORIENTAL', pageWidth / 2, 14, { align: 'center' });
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('MUNICIPALITY OF VILLANUEVA', pageWidth / 2, 20, { align: 'center' });
      doc.setFontSize(13);
      doc.text('WATERWORKS JOB ORDER', pageWidth / 2, 28, { align: 'center' });

      // 5. Form Fields
      const startY = 38;
      const lineGap = 6;
      const labelX = 10;
      const valueX = 46;
      const commonWidth = 33;

      doc.setFontSize(9);
      doc.setLineWidth(0.1);

      // Date
      const headerValueX = 34;
      doc.setFont('helvetica', 'bold');
      doc.text('DATE:', labelX, startY);
      doc.setFont('helvetica', 'normal');
      doc.text(new Date().toLocaleDateString(), headerValueX, startY);
      doc.line(headerValueX, startY + 1, headerValueX + 25, startY + 1);

      // Job Order #
      doc.setFont('helvetica', 'bold');
      doc.text('JOB ORDER #:', labelX, startY + lineGap);
      doc.setFont('helvetica', 'normal');
      doc.text(jobOrderNo.toString().padStart(4, '0'), headerValueX, startY + lineGap);
      doc.line(headerValueX, startY + lineGap + 1, headerValueX + 25, startY + lineGap + 1);

      // Concern (with two underlined lines)
      const concernValueX = 28;
      const concernY = startY + lineGap * 2;
      doc.setFont('helvetica', 'bold');
      doc.text('CONCERN:', labelX, concernY);
      doc.setFont('helvetica', 'normal');
      const concernText = report.description || '';

      // Split text: first line is shorter to account for label
      const firstLineText = doc.splitTextToSize(concernText, pageWidth - concernValueX - 10)[0] || '';
      doc.text(firstLineText, concernValueX, concernY);
      doc.line(concernValueX, concernY + 1, pageWidth - 10, concernY + 1);

      // Second line text and underline (starts from labelX)
      const remainingTextAfterFirst = concernText.substring(firstLineText.length).trim();
      let secondLineText = '';
      if (remainingTextAfterFirst) {
        secondLineText = doc.splitTextToSize(remainingTextAfterFirst, pageWidth - labelX - 10)[0] || '';
        doc.text(secondLineText, labelX, concernY + 6);
      }
      doc.line(labelX, concernY + 7, pageWidth - 10, concernY + 7);

      // Details Section (Location, Reported By, Contact, Plumber)
      const detailsStartY = concernY + 14;

      const drawField = (label: string, value: string, y: number) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, labelX, y);
        doc.setFont('helvetica', 'normal');
        doc.text(value, valueX, y);
        doc.line(valueX, y + 1, valueX + commonWidth, y + 1);
      };

      drawField('LOCATION:', `${report.barangay}${report.address ? `, ${report.address}` : ''}`, detailsStartY);
      drawField('REPORTED BY:', report.reporter_name || report.name || '', detailsStartY + lineGap);
      drawField('CONTACT #:', report.contact_number || report.contact || '', detailsStartY + lineGap * 2);
      drawField('PLUMBER ASSIGNED:', '', detailsStartY + lineGap * 3);

      // Remarks & Signature (Leveled)
      const remarksY = detailsStartY + lineGap * 5;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Remarks:', labelX, remarksY);
      doc.line(28, remarksY + 1, 28 + commonWidth, remarksY + 1);

      const sigName = 'ENGR. JEFFREY DELOS SANTOS JR.';
      const sigTitle = 'Waterworks Supervisor';
      const sigX = pageWidth - 10;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(sigName, sigX, remarksY, { align: 'right' });
      const nameWidth = doc.getTextWidth(sigName);
      doc.line(sigX - nameWidth, remarksY + 1, sigX, remarksY + 1);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(sigTitle, sigX, remarksY + 4, { align: 'right' });

      // Save
      doc.save(`JobOrder_${jobOrderNo}_${report.barangay}.pdf`);

    } catch (error) {
      console.error('Error generating Job Order PDF:', error);
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      // Map UI actions to DB status
      // valid actions: 'approved' -> DB 'pending'
      // 'rejected' -> DB 'rejected'

      let dbStatus = newStatus;
      if (newStatus === 'approved') dbStatus = 'pending';

      const { error } = await supabase
        .from('reports')
        .update({ status: dbStatus })
        .eq('id', id);

      if (error) throw error;

      // Send SMS notification if approved
      if (newStatus === 'approved') {
        const report = interruptions.find(r => r.id === id);
        if (report) {
          // Send SMS to reporter
          await sendApprovalSMS(report);

          // Generate PDF
          await generateJobOrderPDF(report);
        }
      }

      // Refresh list
      setSuccessMessage(
        newStatus === 'approved' ? 'Report has been successfully approved.' :
          newStatus === 'rejected' ? 'Report has been successfully rejected.' :
            'Report details have been successfully updated.'
      );
      setShowSuccessModal(true);
      fetchInterruptions();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const sendApprovalSMS = async (report: any) => {
    try {
      const contactNumber = report.contact_number || report.contact;

      // Validate contact number exists and is in correct format
      if (!contactNumber) {
        console.warn('No contact number found for report:', report.id);
        return;
      }

      // Validate phone number format (should be 11 digits starting with 09)
      const phoneRegex = /^09\d{9}$/;
      if (!phoneRegex.test(contactNumber)) {
        console.warn('Invalid phone number format:', contactNumber);
        return;
      }

      // Get session for authentication
      const { data: { session } } = await supabase.auth.getSession();

      console.log('--- SMS DEBUG ---');
      console.log('Session exists:', !!session);
      console.log('User ID:', session?.user?.id);
      console.log('Token exists:', !!session?.access_token);
      console.log('Supabase URL:', SUPABASE_URL);
      console.log('Anon Key exists:', !!SUPABASE_ANON_KEY);

      if (!session) {
        console.error('No active session for SMS sending');
        return;
      }

      // Prepare SMS message
      const smsMessage = `Thank you for reporting the water interruption. We have received your report and are currently reviewing it.`;

      // Call the IPROG SMS Edge Function using Supabase Client (handles Auth automatically)
      const { data, error } = await supabase.functions.invoke('send-sms-iprog', {
        body: {
          phoneNumber: contactNumber,
          message: smsMessage
        }
      });

      if (error) {
        console.error('Failed to send approval SMS (Invoke Error):', error);
        // Attempt to parse if it's a JSON error body
        if (error instanceof Error && error.message) {
          try {
            const parsed = JSON.parse(error.message);
            console.error('Parsed Error Details:', parsed);
          } catch (e) {
            // Not JSON
          }
        }
      } else {
        console.log('SMS Response Data:', data);
        if (data && data.success) {
          console.log('✓ Approval SMS sent successfully to:', contactNumber);
        } else {
          console.error('Failed to send approval SMS (API Error):', data?.error || 'Unknown error');
        }
      }
    } catch (error) {
      // Log error but don't block the approval process
      console.error('Error sending approval SMS:', error);
    }
  };

  const confirmReject = async () => {
    if (selectedInterruptionId) {
      await updateStatus(selectedInterruptionId, 'rejected');
      setShowRejectModal(false);
      setShowEditModal(false); // Close details modal too
      setSelectedInterruptionId(null);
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
          urgency: editFormData.urgency
        })
        .eq('id', editFormData.id);

      if (error) throw error;

      setShowEditModal(false);
      setIsEditing(false);
      setSuccessMessage('Report details have been successfully updated.');
      setShowSuccessModal(true);
      fetchInterruptions();
    } catch (error) {
      console.error('Error updating report:', error);
      alert('Failed to update report');
    }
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
      fetchInterruptions();
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Failed to delete report');
    }
  };
  const handleEditFormChange = (field: string, value: string) => {
    if (field === 'contact') {
      const numericValue = value.replace(/\D/g, '').slice(0, 11);
      setEditFormData({ ...editFormData, [field]: numericValue });
    } else {
      setEditFormData({ ...editFormData, [field]: value });
    }
  };

  const handleEditClick = (item: any) => {
    setEditFormData({
      id: item.id,
      type: item.incident_type || item.type, // Handle DB vs Mock field names
      barangay: item.barangay,
      address: item.address || '',
      description: item.description,
      name: item.reporter_name || item.name || '',
      contact: item.contact_number || item.contact || '',
      urgency: item.urgency || 'medium',
      status: item.status || '',
      image_url: item.image_url || '',
    });
    setIsEditing(false);
    setShowEditModal(true);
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
      fetchInterruptions();
    } catch (error) {
      console.error('Error updating urgency:', error);
      alert('Failed to update urgency');
    }
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="w-full max-w-[98%] mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-ocean mb-2">Interruptions Evaluation</h1>
              <p className="text-gray-600">Review and approve user-submitted reports</p>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-6">
            {['all', 'pending'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-6 py-2 rounded-full font-medium transition-all duration-300 capitalize whitespace-nowrap cursor-pointer ${filterStatus === status
                  ? 'bg-aqua text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
              >
                {status}
              </button>
            ))}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {currentInterruptions.map((item) => (
              <div
                key={item.id}
                onClick={() => handleEditClick(item)}
                className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-4 flex-nowrap overflow-x-auto pb-1 scrollbar-hide">
                      <span className={`px-4 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${item.status === 'pending'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-orange-100 text-orange-700'
                        }`}>
                        {item.status === 'pending_review' ? 'Pending Review' : item.status}
                      </span>
                      <span className="px-4 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold whitespace-nowrap">
                        {item.incident_type}
                      </span>
                      <span className="px-4 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold whitespace-nowrap">
                        Report
                      </span>
                      <select
                        value={item.urgency}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleInlineUrgencyChange(item.id, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className={`px-3 py-1 rounded-full text-sm font-bold capitalize cursor-pointer transition-all focus:outline-none border-2 whitespace-nowrap ${item.urgency === 'high'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : item.urgency === 'medium'
                            ? 'bg-orange-50 border-orange-200 text-orange-700'
                            : 'bg-green-50 border-green-200 text-green-700'
                          }`}
                      >
                        <option value="low" className="bg-white text-green-700">Low</option>
                        <option value="medium" className="bg-white text-orange-700">Medium</option>
                        <option value="high" className="bg-white text-red-700">High</option>
                      </select>
                    </div>
                    <h3 className="font-bold text-ocean text-xl mb-2">{item.barangay}</h3>
                    {item.address && (
                      <p className="text-sm text-gray-600 mb-2">
                        <i className="ri-map-pin-line text-aqua mr-1"></i>
                        {item.address}
                      </p>
                    )}
                    {item.reporter_name && (
                      <p className="text-sm text-gray-600 mb-2">
                        <i className="ri-user-line text-aqua mr-1"></i>
                        {item.reporter_name} {item.contact_number && `(${item.contact_number})`}
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-gray-700 mb-4">{item.description}</p>

                {item.image_url && (
                  <div className="mb-4">
                    <img
                      src={item.image_url}
                      alt="Report"
                      className="w-full h-48 object-cover rounded-lg"
                    />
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

      {/* Edit Interruption Modal */}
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
                  onClick={() => {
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
                      onClick={() => setShowEditModal(false)}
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
                )}

                {!isEditing && editFormData.status === 'pending_review' && (
                  <div className="flex gap-4 pt-4 sticky bottom-0 bg-white pb-2 mt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRejectClick(editFormData.id);
                      }}
                      className="flex-1 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateStatus(editFormData.id, 'approved');
                        setShowEditModal(false);
                      }}
                      className="flex-1 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all duration-300 shadow-lg whitespace-nowrap cursor-pointer"
                    >
                      Accept
                    </button>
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
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Confirmation Modal */}
      {showRejectModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 cursor-pointer"
          onClick={() => {
            setShowRejectModal(false);
            setSelectedInterruptionId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl p-8 max-w-md w-full cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 flex items-center justify-center bg-red-100 rounded-full mx-auto mb-4">
                <i className="ri-error-warning-line text-3xl text-red-600"></i>
              </div>
              <h2 className="font-bold text-ocean text-2xl mb-2">Reject Report?</h2>
              <p className="text-gray-600">Are you sure you want to reject this report? This action cannot be undone.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedInterruptionId(null);
                }}
                className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmReject}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all duration-300 whitespace-nowrap cursor-pointer"
              >
                Yes, Reject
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
                successMessage.includes('rejected') ? 'Report Rejected!' :
                  successMessage.includes('approved') ? 'Report Approved!' : 'Report Updated Successfully!'}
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

export default AdminInterruptionsPage;
