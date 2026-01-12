import { useState, useEffect } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../../../lib/supabase';
import type { SMSNotification } from '../../../lib/supabase';
import { useAuth } from '../../../contexts/AuthContext';

const AdminSMSPage = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<SMSNotification[]>([]);
  const [barangays, setBarangays] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingNotification, setEditingNotification] = useState<SMSNotification | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    targetBarangays: [] as string[],
  });

  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [contactFormData, setContactFormData] = useState({
    barangayId: '',
    mobileNumber: '',
  });
  const [selectedBarangayFilter, setSelectedBarangayFilter] = useState<string>('all');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [contactsCurrentPage, setContactsCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const approvedTemplates = [
    {
      id: 'ka-prets-v1',
      title: 'Water Service Interruption',
      header: 'Ka Prets',
      message: 'Water service is temporarily unavailable due to ongoing repairs.'
    }
  ];

  const applyTemplate = (template: typeof approvedTemplates[0]) => {
    setFormData({
      ...formData,
      title: template.title,
      message: template.message
    });
  };

  const [dialog, setDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'alert' | 'confirm';
    onConfirm?: () => void;
    isError?: boolean;
    isDanger?: boolean;
    confirmText?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'alert'
  });

  const openAlert = (title: string, message: string, isError = false) => {
    setDialog({ isOpen: true, title, message, type: 'alert', isError });
  };

  const openConfirm = (title: string, message: string, onConfirm: () => void, isDanger = false, confirmText = 'Confirm') => {
    setDialog({ isOpen: true, title, message, type: 'confirm', onConfirm, isDanger, confirmText });
  };

  useEffect(() => {
    loadData();
    loadContacts();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel('sms-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sms_notifications' }, () => {
        loadNotifications();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'barangay_contacts' }, () => {
        loadContacts();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadData = async () => {
    await Promise.all([loadBarangays(), loadNotifications()]);
  };

  const loadContacts = async () => {
    try {
      const { data, error } = await supabase
        .from('barangay_contacts')
        .select(`
          id,
          barangay_id,
          phone_number,
          created_at,
          barangay:barangays(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  };

  const validateMobileNumber = (number: string) => {
    const regex = /^09\d{9}$/;
    return regex.test(number);
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!contactFormData.barangayId || !contactFormData.mobileNumber) {
      openAlert('Validation Error', 'Please select a barangay and enter a mobile number.', true);
      return;
    }

    if (!validateMobileNumber(contactFormData.mobileNumber)) {
      openAlert('Validation Error', 'Invalid mobile number format. Must be 11 digits and start with 09.', true);
      return;
    }

    try {
      // Check for duplicates
      const { data: existing } = await supabase
        .from('barangay_contacts')
        .select('id')
        .eq('barangay_id', contactFormData.barangayId)
        .eq('phone_number', contactFormData.mobileNumber)
        .single();

      if (existing) {
        openAlert('Duplicate Entry', 'This contact number is already registered for the selected barangay.', true);
        return;
      }

      const { error } = await supabase.from('barangay_contacts').insert({
        barangay_id: contactFormData.barangayId,
        phone_number: contactFormData.mobileNumber,
      });

      if (error) throw error;

      setShowAddContactModal(false);
      setContactFormData({ barangayId: '', mobileNumber: '' });
      await loadContacts();
      openAlert('Success', 'Contact number has been successfully added.');
    } catch (error: any) {
      console.error('Error adding contact:', error);
      openAlert('Error', `Failed to add contact: ${error.message}`, true);
    }
  };

  const handleDeleteContact = async (id: string) => {
    openConfirm(
      'Delete Contact?',
      'Are you sure you want to remove this contact number?',
      async () => {
        try {
          const { error } = await supabase.from('barangay_contacts').delete().eq('id', id);
          if (error) throw error;
          await loadContacts();
          openAlert('Success', 'Contact number removed.');
        } catch (error: any) {
          console.error('Error deleting contact:', error);
          openAlert('Error', 'Failed to delete contact.', true);
        }
      },
      true,
      'Remove'
    );
  };

  // Keep existing loadBarangays, loadNotifications, handleSubmit, handleEdit, handleUpdate, sendSMS, etc...
  // ... (Assuming these are unchanged, I will reference the original functions or keep them if they were inside the replaced block. 
  // Wait, I am replacing a chunk. I need to be careful not to overwrite the other functions if I replace a large block.
  // The StartLine/EndLine strategy is safer if I target specific areas.
  // Logic above replaces `useEffect` through `loadData`. 
  // I will inject the new state and functions at the top, and then inject the UI components in the return.)

  // Actually, to make this cleaner, I will do multiple smaller edits.
  // 1. Add State and Load Logic.
  // 2. Add UI Components.

  // Step 1: Add State and Logic at the beginning of the component.


  const loadBarangays = async () => {
    const fallbackBarangays = [
      { id: 'balacanas', name: 'Balacanas' },
      { id: 'dayawan', name: 'Dayawan' },
      { id: 'imelda', name: 'Imelda' },
      { id: 'katipunan', name: 'Katipunan' },
      { id: 'kimaya', name: 'Kimaya' },
      { id: 'looc', name: 'Looc' },
      { id: 'poblacion-1', name: 'Poblacion 1' },
      { id: 'poblacion-2', name: 'Poblacion 2' },
      { id: 'poblacion-3', name: 'Poblacion 3' },
      { id: 'san-martin', name: 'San Martin' },
      { id: 'tambobong', name: 'Tambobong' }
    ];

    try {
      const { data, error } = await supabase
        .from('barangays')
        .select('id, name')
        .order('name');

      if (error || !data || data.length === 0) {
        console.warn('Using fallback barangays due to database error or empty table');
        setBarangays(fallbackBarangays);
      } else {
        setBarangays(data);
      }
    } catch (error) {
      console.error('Error loading barangays, using fallback:', error);
      setBarangays(fallbackBarangays);
    }
  };

  const loadNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('sms_notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      openAlert('Authentication Required', 'You must be logged in to create notifications', true);
      return;
    }

    try {
      const { error } = await supabase.from('sms_notifications').insert({
        title: formData.title,
        message: formData.message,
        target_barangays: formData.targetBarangays,
        status: 'draft',
        recipient_count: 0,
        created_by: user.id,
      });

      if (error) {
        console.error('Supabase error:', error);
        openAlert('Submission Failed', `Failed to create notification: ${error.message}`, true);
        return;
      }

      setShowCreateModal(false);
      setFormData({ title: '', message: '', targetBarangays: [] });
      await loadNotifications();
      openAlert('Success', 'Notification draft saved successfully!');
    } catch (error: any) {
      console.error('Error creating notification:', error);
      openAlert('Error', `An unexpected error occurred: ${error.message || 'Unknown error'}`, true);
    }
  };

  const handleEdit = (notification: SMSNotification) => {
    setEditingNotification(notification);
    setFormData({
      title: notification.title,
      message: notification.message,
      targetBarangays: notification.target_barangays,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingNotification) return;

    try {
      const { error } = await supabase
        .from('sms_notifications')
        .update({
          title: formData.title,
          message: formData.message,
          target_barangays: formData.targetBarangays,
        })
        .eq('id', editingNotification.id);

      if (error) {
        console.error('Supabase error:', error);
        openAlert('Update Failed', `Failed to update notification: ${error.message}`, true);
        return;
      }

      setShowEditModal(false);
      setEditingNotification(null);
      setFormData({ title: '', message: '', targetBarangays: [] });
      await loadNotifications();
      openAlert('Success', 'Notification updated successfully!');
    } catch (error: any) {
      console.error('Error updating notification:', error);
      openAlert('Error', `An unexpected error occurred: ${error.message || 'Unknown error'}`, true);
    }
  };


  const sendSMS = async (notificationId: string) => {
    openConfirm(
      'Send SMS Notification',
      'Are you sure you want to send this SMS? This will send messages to all users in the selected barangays.',
      async () => {
        setSendingId(notificationId);

        try {
          // @ts-ignore - access_token exists on session
          const { data: { session } } = await supabase.auth.getSession();

          if (!session) {
            openAlert('Authentication Required', 'You must be logged in to send SMS', true);
            return;
          }

          console.log('--- SMS SEND DIAGNOSTICS ---');
          console.log('Project URL:', SUPABASE_URL);
          console.log('Access Token Presence:', !!session?.access_token);
          console.log('Access Token (first 15):', session?.access_token?.substring(0, 15));
          console.log('Anon Key Presence:', !!SUPABASE_ANON_KEY);
          console.log('Anon Key (first 15):', SUPABASE_ANON_KEY?.substring(0, 15));

          const response = await fetch(`${SUPABASE_URL}/functions/v1/send-sms-iprog`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': SUPABASE_ANON_KEY || '',
              'Authorization': `Bearer ${session?.access_token}`
            },
            body: JSON.stringify({ notificationId })
          });

          console.log('Fetch Response Status:', response.status);
          const result = await response.json().catch(() => ({ success: false, error: 'Failed to parse response JSON' }));

          if (!response.ok) {
            console.error('Edge Function Error Response:', result);
            throw new Error(`Edge Function Failed (Status: ${response.status}): ${result.error || result.message || 'Unknown error'}`);
          }

          if (result.success) {
            let message = `SMS Campaign Finished.\n\nTotal Recipients: ${result.totalRecipients}\nSent: ${result.successCount}`;

            if (result.errors && result.errors.length > 0) {
              message += `\n\nNotes:\n${result.errors.join('\n')}`;
            }

            openAlert('SMS Campaign Results', message);
            await loadNotifications();
          } else {
            console.error('SMS Logical Error:', result);
            let errorMessage = result.error || 'Unknown error';

            if (result.isSample) {
              errorMessage = "⚠️ SANBOX MODE DETECTED\n" + errorMessage;
            }

            if (errorMessage.includes('not authorized') || errorMessage.includes('api_token')) {
              errorMessage = 'IPROG API Error: The API Token configured is invalid or not authorized.\n' + errorMessage;
            }

            openAlert('Transmission Failed', errorMessage, true);
          }
        } catch (error: any) {
          console.error('SMS Send Error:', error);
          openAlert('Transmission Failed', error.message || 'Failed to send SMS.', true);
        } finally {
          setSendingId(null);
        }
      }
    );
  };

  const toggleBarangay = (barangayId: string) => {
    setFormData((prev) => ({
      ...prev,
      targetBarangays: prev.targetBarangays.includes(barangayId)
        ? prev.targetBarangays.filter((id) => id !== barangayId)
        : [...prev.targetBarangays, barangayId],
    }));
  };

  const selectAllBarangays = () => {
    setFormData((prev) => ({
      ...prev,
      targetBarangays: barangays.map((b) => b.id),
    }));
  };


  const deselectAllBarangays = () => {
    setFormData((prev) => ({
      ...prev,
      targetBarangays: [],
    }));
  };

  const deleteNotification = async (notificationId: string) => {
    openConfirm(
      'Delete Notification?',
      'Are you sure you want to permanently delete this notification log? This action cannot be undone.',
      async () => {
        try {
          const { error } = await supabase.from('sms_notifications').delete().eq('id', notificationId);
          if (error) throw error;
          await loadNotifications();
          openAlert('Deleted', 'Notification has been removed.');
        } catch (error) {
          console.error('Error deleting notification:', error);
          openAlert('Error', 'Failed to delete notification', true);
        }
      },
      true,
      'Yes, Delete'
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-700';
      case 'sent':
        return 'bg-green-100 text-green-700';
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getBarangayNames = (barangayIds: string[]) => {
    if (!barangayIds || barangayIds.length === 0) return 'All Users';
    return barangayIds
      .map((id) => barangays.find((b) => b.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentNotifications = notifications.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(notifications.length / itemsPerPage);

  const getPageNumbers = () => {
    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  // Contacts Pagination Logic
  const filteredContacts = selectedBarangayFilter === 'all'
    ? contacts
    : contacts.filter(contact => contact.barangay_id === selectedBarangayFilter);

  const indexOfLastContact = contactsCurrentPage * itemsPerPage;
  const indexOfFirstContact = indexOfLastContact - itemsPerPage;
  const currentContacts = filteredContacts.slice(indexOfFirstContact, indexOfLastContact);
  const totalContactPages = Math.ceil(filteredContacts.length / itemsPerPage);

  const getContactPageNumbers = () => {
    const pageNumbers = [];
    for (let i = 1; i <= totalContactPages; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex-1 flex items-center justify-center h-[calc(100vh-100px)]">
          <div className="text-center">
            <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-white rounded-2xl shadow-lg">
              <i className="ri-loader-4-line text-3xl text-aqua animate-spin"></i>
            </div>
            <p className="text-sm font-medium text-gray-600">Loading...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-8 w-full max-w-[98%] mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-ocean mb-2">SMS Notifications</h1>
            <p className="text-sm text-gray-600">Send bulk SMS messages</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-aqua text-white rounded-xl font-semibold hover:bg-aqua-light transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer flex items-center gap-2"
            >
              <i className="ri-add-line text-xl"></i>
              Create Notification
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-ocean">SMS History & Drafts</h2>
                <p className="text-xs text-gray-500 mt-1">
                  {notifications.length} {notifications.length === 1 ? 'notification' : 'notifications'} logged
                </p>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Title</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Message</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Target Barangays</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Recipients</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Created</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {currentNotifications.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <div className="w-16 h-16 flex items-center justify-center bg-gray-100 rounded-full mb-4">
                          <i className="ri-inbox-line text-3xl"></i>
                        </div>
                        <p className="text-sm font-medium text-gray-900 mb-1">No notifications yet</p>
                        <p className="text-xs">Create your first notification to get started</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentNotifications.map((notification) => (
                    <tr key={notification.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="text-sm font-semibold text-ocean">{notification.title}</span>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <span className="text-sm text-gray-600 line-clamp-2">{notification.message}</span>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <span className="text-sm text-gray-600 line-clamp-2">
                          {getBarangayNames(notification.target_barangays)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-ocean">
                          {notification.recipient_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusColor(notification.status)}`}>
                          {notification.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600">{formatDate(notification.created_at)}</span>
                        {notification.sent_at && (
                          <div className="text-xs text-green-600 mt-1 font-medium">
                            Sent: {formatDate(notification.sent_at)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                          {notification.status === 'draft' ? (
                            <>
                              <button
                                onClick={() => handleEdit(notification)}
                                className="text-ocean hover:text-ocean-light font-bold text-sm cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1"
                              >
                                <i className="ri-edit-line"></i>
                                Edit
                              </button>
                              <button
                                onClick={() => sendSMS(notification.id)}
                                disabled={sendingId === notification.id}
                                className="text-aqua hover:text-aqua-light font-bold text-sm cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                              >
                                {sendingId === notification.id ? (
                                  <>
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Sending...
                                  </>
                                ) : (
                                  <>
                                    <i className="ri-send-plane-fill"></i>
                                    Send SMS
                                  </>
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => deleteNotification(notification.id)}
                              className="text-rose-500 hover:text-rose-600 font-bold text-sm cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1"
                            >
                              <i className="ri-delete-bin-line"></i>
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-center items-center gap-3">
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

        {/* Barangay Contacts Section */}
        <div className="mt-8 bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-ocean">Barangay Contacts</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Manage mobile numbers for SMS alerts
                </p>
              </div>
              <button
                onClick={() => setShowAddContactModal(true)}
                className="px-4 py-2 bg-white border-2 border-aqua text-aqua rounded-xl font-bold hover:bg-aqua hover:text-white transition-all duration-300 shadow-sm hover:shadow-md flex items-center gap-2 text-sm"
              >
                <i className="ri-add-line text-lg"></i>
                Add Number
              </button>
            </div>

            {/* Filter Dropdown */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-ocean">Filter by Barangay:</label>
              <select
                value={selectedBarangayFilter}
                onChange={(e) => {
                  setSelectedBarangayFilter(e.target.value);
                  setContactsCurrentPage(1); // Reset to first page when filter changes
                }}
                className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all text-sm shadow-sm bg-white"
              >
                <option value="all">All Barangays</option>
                {barangays.map((barangay) => (
                  <option key={barangay.id} value={barangay.id}>
                    {barangay.name}
                  </option>
                ))}
              </select>
              {selectedBarangayFilter !== 'all' && (
                <button
                  onClick={() => {
                    setSelectedBarangayFilter('all');
                    setContactsCurrentPage(1);
                  }}
                  className="text-xs text-aqua hover:text-aqua-light font-bold transition-colors flex items-center gap-1"
                >
                  <i className="ri-close-circle-line"></i>
                  Clear Filter
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Barangay</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Mobile Number</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Date Added</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-ocean uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {currentContacts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                      No contacts added yet.
                    </td>
                  </tr>
                ) : (
                  currentContacts.map((contact) => (
                    <tr key={contact.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="text-sm font-semibold text-ocean">{contact.barangay?.name || 'Unknown'}</span>
                      </td>
                      <td className="px-6 py-4 font-mono text-sm text-gray-600">
                        {contact.phone_number}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(contact.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDeleteContact(contact.id)}
                          className="text-rose-500 hover:text-rose-600 font-bold text-sm transition-colors flex items-center gap-1"
                        >
                          <i className="ri-delete-bin-line"></i>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalContactPages > 1 && (
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-center items-center gap-3">
              <button
                onClick={() => setContactsCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={contactsCurrentPage === 1}
                className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${contactsCurrentPage === 1
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-ocean hover:bg-ocean/10 hover:pr-6'
                  }`}
              >
                <i className="ri-arrow-left-line"></i>
                Prev
              </button>

              <div className="flex items-center gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                {getContactPageNumbers().slice(Math.max(0, contactsCurrentPage - 3), Math.min(totalContactPages, contactsCurrentPage + 2)).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setContactsCurrentPage(pageNum)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm transition-all ${contactsCurrentPage === pageNum
                      ? 'bg-gradient-to-br from-ocean to-aqua text-white shadow-md scale-105'
                      : 'text-gray-500 hover:bg-gray-50 hover:text-ocean'
                      }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setContactsCurrentPage(prev => Math.min(prev + 1, totalContactPages))}
                disabled={contactsCurrentPage === totalContactPages}
                className={`px-6 py-2 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${contactsCurrentPage === totalContactPages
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

      {/* Add Contact Modal */}
      {
        showAddContactModal && (
          <div className="fixed inset-0 bg-ocean/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddContactModal(false)}>
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <h2 className="text-xl font-bold text-ocean">Add Mobile Number</h2>
                <button
                  onClick={() => setShowAddContactModal(false)}
                  className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-ocean hover:bg-gray-100 rounded-lg transition-all"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>

              <form onSubmit={handleAddContact} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Select Barangay</label>
                  <select
                    value={contactFormData.barangayId}
                    onChange={(e) => setContactFormData({ ...contactFormData, barangayId: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all text-sm shadow-sm bg-white"
                    required
                  >
                    <option value="">-- Select Barangay --</option>
                    {barangays.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Mobile Number</label>
                  <input
                    type="text"
                    value={contactFormData.mobileNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      if (val.length <= 11) {
                        setContactFormData({ ...contactFormData, mobileNumber: val });
                      }
                    }}
                    placeholder="09XXXXXXXXX"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all text-sm shadow-sm font-mono tracking-wide"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Format: 11 digits starting with 09
                  </p>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddContactModal(false)}
                    className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-aqua text-white rounded-xl font-bold hover:bg-aqua-light transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                  >
                    <i className="ri-save-line text-lg"></i>
                    Save Number
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      }

      {/* Create Modal */}
      {
        showCreateModal && (
          <div className="fixed inset-0 bg-ocean/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowCreateModal(false)}>
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
                <div>
                  <h2 className="text-2xl font-bold text-ocean">Create SMS Notification</h2>
                  <p className="text-xs text-gray-500 mt-1">Send a message to residents in selected barangays</p>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-ocean hover:bg-gray-100 rounded-xl transition-all cursor-pointer"
                >
                  <i className="ri-close-line text-2xl"></i>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Notification Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="e.g. Emergency Water Interruption"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all text-sm shadow-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-ocean">Message</label>
                    <span className={`text-xs font-medium ${formData.message.length > 160 ? 'text-rose-500' : 'text-gray-500'}`}>
                      {formData.message.length}/160 characters
                    </span>
                  </div>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={4}
                    placeholder="Type your message here..."
                    maxLength={160}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent resize-none transition-all text-sm shadow-sm"
                  ></textarea>

                  {/* Template Presets */}
                  <div className="mt-4 p-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                    <div className="flex items-center gap-2 mb-3 text-ocean">
                      <i className="ri-layout-grid-line"></i>
                      <span className="text-xs font-bold uppercase tracking-wider">Approved Templates (IPROG)</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {approvedTemplates.map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => applyTemplate(t)}
                          className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-semibold text-ocean hover:border-aqua hover:text-aqua transition-all cursor-pointer shadow-sm hover:shadow-md"
                        >
                          {t.header}: {t.title}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3 leading-relaxed">
                      <i className="ri-information-line mr-1"></i>
                      Your message <strong>must</strong> exactly match an approved template in your IPROG dashboard to be delivered.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-semibold text-ocean">Target Barangays</label>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={selectAllBarangays}
                        className="text-xs text-aqua hover:text-aqua-light font-bold cursor-pointer transition-colors"
                      >
                        Select All
                      </button>

                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={deselectAllBarangays}
                        className="text-xs text-gray-400 hover:text-ocean font-bold cursor-pointer transition-colors"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto p-1 custom-scrollbar">
                    {barangays.map((barangay) => (
                      <label
                        key={barangay.id}
                        className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all ${formData.targetBarangays.includes(barangay.id)
                          ? 'bg-aqua/5 border-aqua text-aqua shadow-sm'
                          : 'bg-white border-gray-100 hover:border-gray-300 text-gray-600'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.targetBarangays.includes(barangay.id)}
                          onChange={() => toggleBarangay(barangay.id)}
                          className="w-4 h-4 text-aqua focus:ring-aqua cursor-pointer rounded border-gray-300"
                        />
                        <span className="text-sm font-medium">{barangay.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3 font-medium">
                    {formData.targetBarangays.length} barangay(s) selected
                  </p>
                </div>

                <div className="flex gap-4 justify-end pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-6 py-3 border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 hover:border-gray-300 transition-all duration-300 whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-aqua text-white rounded-xl font-bold hover:bg-aqua-light transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer flex items-center gap-2"
                  >
                    <i className="ri-save-line text-lg"></i>
                    Save as Draft
                  </button>
                </div>
              </form>
            </div >
          </div >
        )
      }

      {/* Edit Modal */}
      {
        showEditModal && editingNotification && (
          <div className="fixed inset-0 bg-ocean/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => {
            setShowEditModal(false);
            setEditingNotification(null);
            setFormData({ title: '', message: '', targetBarangays: [] });
          }}>
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
                <div>
                  <h2 className="text-2xl font-bold text-ocean">Edit SMS Notification</h2>
                  <p className="text-xs text-gray-500 mt-1">Modify your draft notification</p>
                </div>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingNotification(null);
                    setFormData({ title: '', message: '', targetBarangays: [] });
                  }}
                  className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-ocean hover:bg-gray-100 rounded-xl transition-all cursor-pointer"
                >
                  <i className="ri-close-line text-2xl"></i>
                </button>
              </div>

              <form onSubmit={handleUpdate} className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-ocean mb-2">Notification Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="e.g. Emergency Water Interruption"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all text-sm shadow-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-ocean">Message</label>
                    <span className={`text-xs font-medium ${formData.message.length > 160 ? 'text-rose-500' : 'text-gray-500'}`}>
                      {formData.message.length}/160 characters
                    </span>
                  </div>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={4}
                    placeholder="Type your message here..."
                    maxLength={160}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent resize-none transition-all text-sm shadow-sm"
                  ></textarea>
                  <p className="text-[11px] text-gray-500 mt-2 italic">
                    Note: Standard SMS limit is 160 characters.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-semibold text-ocean">Target Barangays</label>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={selectAllBarangays}
                        className="text-xs text-aqua hover:text-aqua-light font-bold cursor-pointer transition-colors"
                      >
                        Select All
                      </button>

                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={deselectAllBarangays}
                        className="text-xs text-gray-400 hover:text-ocean font-bold cursor-pointer transition-colors"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto p-1 custom-scrollbar">
                    {barangays.map((barangay) => (
                      <label
                        key={barangay.id}
                        className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all ${formData.targetBarangays.includes(barangay.id)
                          ? 'bg-aqua/5 border-aqua text-aqua shadow-sm'
                          : 'bg-white border-gray-100 hover:border-gray-300 text-gray-600'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.targetBarangays.includes(barangay.id)}
                          onChange={() => toggleBarangay(barangay.id)}
                          className="w-4 h-4 text-aqua focus:ring-aqua cursor-pointer rounded border-gray-300"
                        />
                        <span className="text-sm font-medium">{barangay.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3 font-medium">
                    {formData.targetBarangays.length} barangay(s) selected
                  </p>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingNotification(null);
                      setFormData({ title: '', message: '', targetBarangays: [] });
                      if (editingNotification) {
                        deleteNotification(editingNotification.id);
                      }
                    }}
                    className="px-6 py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer flex items-center gap-2"
                  >
                    <i className="ri-delete-bin-line"></i>
                    Delete
                  </button>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditingNotification(null);
                        setFormData({ title: '', message: '', targetBarangays: [] });
                      }}
                      className="px-6 py-3 border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 hover:border-gray-300 transition-all duration-300 whitespace-nowrap cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-8 py-3 bg-ocean text-white rounded-xl font-bold hover:bg-ocean-light transition-all duration-300 shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer flex items-center gap-2"
                    >
                      <i className="ri-save-line text-lg"></i>
                      Update Draft
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )
      }

      {/* Dialog Modal (Alert/Confirm) */}
      {
        dialog.isOpen && (
          <div className="fixed inset-0 bg-ocean/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] max-w-sm w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-8 text-center">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${dialog.isError || dialog.isDanger ? 'bg-rose-50' : 'bg-aqua/10'
                  }`}>
                  {dialog.isError || dialog.isDanger ? (
                    <i className={`text-4xl text-rose-500 ${dialog.isDanger ? 'ri-delete-bin-line' : 'ri-error-warning-line'}`}></i>
                  ) : dialog.type === 'confirm' ? (
                    <i className="ri-question-line text-4xl text-aqua"></i>
                  ) : (
                    <i className="ri-checkbox-circle-line text-4xl text-aqua"></i>
                  )}
                </div>
                <h3 className="text-2xl font-bold text-ocean mb-3">{dialog.title}</h3>
                <p className="text-gray-500 text-sm whitespace-pre-wrap leading-relaxed px-4">
                  {dialog.message}
                </p>
              </div>

              <div className="p-6 flex gap-3">
                {dialog.type === 'confirm' ? (
                  <>
                    <button
                      onClick={() => setDialog({ ...dialog, isOpen: false })}
                      className="flex-1 py-4 px-4 border-2 border-gray-100 text-ocean font-bold rounded-2xl hover:bg-gray-50 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        setDialog({ ...dialog, isOpen: false });
                        dialog.onConfirm?.();
                      }}
                      className={`flex-1 py-4 px-4 text-white rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl cursor-pointer ${dialog.isDanger ? 'bg-rose-500 hover:bg-rose-600' : 'bg-ocean hover:bg-ocean-light'
                        }`}
                    >
                      {dialog.confirmText || 'Confirm'}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setDialog({ ...dialog, isOpen: false })}
                    className={`w-full py-4 px-4 text-white rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl cursor-pointer ${dialog.isError ? 'bg-rose-500 hover:bg-rose-600' : 'bg-aqua hover:bg-aqua-light'
                      }`}
                  >
                    Okay
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      }
    </AdminLayout >
  );
};

export default AdminSMSPage;
