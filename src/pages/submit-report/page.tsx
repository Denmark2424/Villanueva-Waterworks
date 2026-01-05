import { useState } from 'react';
import GuestLayout from '../../components/feature/GuestLayout';
import { supabase } from '../../lib/supabase';

const SubmitReportPage = () => {
  const [formData, setFormData] = useState({
    incidentType: '',
    address: '',
    barangay: '',
    description: '',
    name: '',
    contact: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { error } = await supabase
        .from('reports')
        .insert([
          {
            incident_type: formData.incidentType,
            barangay: formData.barangay,
            address: formData.address,
            description: formData.description,
            reporter_name: formData.name,
            contact_number: formData.contact,
            status: 'pending_review',
            urgency: 'medium', // Default urgency
            image_url: imagePreview, // For now storing base64/url directly, ideally upload to storage
          }
        ]);

      if (error) throw error;

      setShowSuccessModal(true);
    } catch (error) {
      console.error('Error submitting report:', error);
      alert('Failed to submit report. Please try again.');
    }
  };

  const closeSuccessModal = () => {
    setShowSuccessModal(false);
    setFormData({
      incidentType: '',
      address: '',
      barangay: '',
      description: '',
      name: '',
      contact: '',
    });
    setImageFile(null);
    setImagePreview('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // For contact field, only allow numbers and limit to 11 digits
    if (name === 'contact') {
      const numericValue = value.replace(/\D/g, '').slice(0, 11);
      setFormData({ ...formData, [name]: numericValue });
    }
    // For name field, only allow letters and spaces (no numbers or special symbols usually, but user asked for "no numbers")
    else if (name === 'name') {
      const textOnlyValue = value.replace(/[0-9]/g, '');
      setFormData({ ...formData, [name]: textOnlyValue });
    }
    // For description field, remove numbers (as requested by user "text only no numbers")
    else if (name === 'description') {
      const textOnlyValue = value.replace(/[0-9]/g, '');
      setFormData({ ...formData, [name]: textOnlyValue });
    }
    else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
  };

  return (
    <GuestLayout>
      <div className="bg-gray-50 flex-1">
        {/* Header Section */}
        <section className="relative pt-32 pb-20 bg-gradient-to-br from-ocean to-aqua">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <i className="ri-drop-line text-white text-3xl"></i>
              <span className="text-white/90 font-semibold text-sm uppercase tracking-wider">Quick Report</span>
            </div>
            <h1 className="font-serif font-bold text-white text-5xl md:text-6xl mb-4">
              Report an Incident
            </h1>
            <p className="text-white/90 text-lg max-w-2xl mx-auto">
              Help us serve you better by reporting water-related issues in your area
            </p>
          </div>
        </section>

        {/* Form Section */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-6">
            <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-gray-100">
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Incident Type</label>
                    <select
                      name="incidentType"
                      value={formData.incidentType}
                      onChange={handleChange}
                      required
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300"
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

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Barangay</label>
                    <select
                      name="barangay"
                      value={formData.barangay}
                      onChange={handleChange}
                      required
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300"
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

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Address</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      placeholder="Enter complete address"
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Contact Number</label>
                    <input
                      type="tel"
                      name="contact"
                      value={formData.contact}
                      onChange={handleChange}
                      required
                      placeholder="09XX XXX XXXX"
                      maxLength={11}
                      pattern="[0-9]{11}"
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Your Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      placeholder="Enter your full name"
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Upload Picture</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        id="image-upload"
                      />
                      <label
                        htmlFor="image-upload"
                        className="w-full px-5 py-4 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center gap-2 cursor-pointer hover:border-aqua hover:bg-aqua/5 transition-all duration-300 group"
                      >
                        <i className="ri-image-add-line text-gray-400 text-2xl group-hover:text-aqua transition-colors"></i>
                        <span className="text-sm text-gray-500 font-medium">
                          {imageFile ? imageFile.name : 'Choose an image'}
                        </span>
                      </label>
                    </div>
                    {imagePreview && (
                      <div className="mt-3 relative">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-full h-40 object-cover rounded-2xl shadow-md"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-2 right-2 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-all shadow-lg cursor-pointer hover:scale-110"
                        >
                          <i className="ri-close-line text-xl font-bold"></i>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-ocean uppercase tracking-wider">Detailed Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="Please provide detailed information about the incident"
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-aqua focus:border-transparent transition-all duration-300 resize-none"
                  ></textarea>
                </div>

                <div className="flex gap-4 justify-end pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        incidentType: '',
                        address: '',
                        barangay: '',
                        description: '',
                        name: '',
                        contact: '',
                      });
                      setImageFile(null);
                      setImagePreview('');
                    }}
                    className="px-10 py-4 border-2 border-gray-200 text-gray-500 rounded-full font-bold hover:bg-gray-50 hover:text-ocean hover:border-ocean transition-all duration-300 whitespace-nowrap cursor-pointer"
                  >
                    Clear Form
                  </button>
                  <button
                    type="submit"
                    className="px-10 py-4 bg-aqua text-white rounded-full font-bold hover:bg-ocean transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-1 whitespace-nowrap cursor-pointer"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Success Modal */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-ocean/20 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-3xl p-10 max-w-md w-full shadow-2xl animate-in zoom-in duration-300">
              <div className="text-center">
                <div className="w-24 h-24 flex items-center justify-center bg-green-50 rounded-full mx-auto mb-8 shadow-lg shadow-green-100">
                  <i className="ri-checkbox-circle-fill text-green-500 text-6xl"></i>
                </div>
                <h2 className="font-serif font-bold text-ocean text-3xl mb-4">Report Submitted!</h2>
                <p className="text-gray-600 mb-8 leading-relaxed">
                  Thank you for reporting. We'll review your submission and take appropriate action shortly.
                </p>
                <button
                  onClick={closeSuccessModal}
                  className="w-full py-4 bg-aqua text-white rounded-2xl font-bold hover:bg-ocean transition-all duration-300 shadow-xl whitespace-nowrap cursor-pointer"
                >
                  Got it, thank you!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </GuestLayout>
  );
};

export default SubmitReportPage;
