import { useState } from 'react';
import { Link } from 'react-router-dom';
import GuestLayout from '../../components/feature/GuestLayout';

const FAQsPage = () => {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  const faqs = [
    {
      question: 'What is the process for registration?',
      answer: 'Registration typically involves completing an application form, submitting the required documents, and waiting for verification and approval. Some registrations may require additional steps such as attending an orientation, confirming contact details, or paying a registration fee. Once approved, you will receive confirmation and further instructions on how to proceed.'
    },
    {
      question: 'What brands of meters do you recommend?',
      answer: 'Recommended meter brands may vary depending on availability, budget, and specific usage needs. However, well-known and trusted brands are often preferred for accuracy, durability, and long-term reliability. If you need assistance choosing a meter, consider comparing features such as warranty, accuracy level, ease of installation, and after-sales support.'
    }
  ];

  return (
    <GuestLayout>
      {/* Hero Section */}
      <section className="relative pt-32 pb-24 bg-gradient-to-br from-ocean to-aqua overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }}></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-6 text-center">
          <h1 className="font-serif font-bold text-white text-5xl md:text-6xl mb-6">Frequently Asked Questions</h1>
          <p className="text-white/90 text-xl max-w-3xl mx-auto">
            Find answers to common questions about our services
          </p>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg border border-transparent hover:border-aqua/10"
              >
                <button
                  onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
                  className="w-full px-8 py-6 flex items-center justify-between text-left cursor-pointer"
                >
                  <h3 className="font-bold text-ocean text-lg pr-4">{faq.question}</h3>
                  <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                    <i
                      className={`ri-arrow-down-s-line text-aqua text-2xl transition-transform duration-300 ${openFAQ === index ? 'rotate-180' : ''
                        }`}
                    ></i>
                  </div>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${openFAQ === index ? 'max-h-96' : 'max-h-0'
                    }`}
                >
                  <div className="px-8 pb-6">
                    <p className="text-gray-700 leading-relaxed text-sm">{faq.answer}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA Section */}
      <section className="py-20 bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="w-20 h-20 flex items-center justify-center bg-aqua rounded-3xl mx-auto mb-6 shadow-xl shadow-aqua/20">
            <i className="ri-question-answer-line text-white text-4xl"></i>
          </div>
          <h2 className="font-serif font-bold text-ocean text-4xl mb-4">Still Have Questions?</h2>
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
            Can't find the answer you're looking for? Our customer support team is ready to help you with any inquiries.
          </p>
          <Link
            to="/1nf04b0ut"
            className="inline-block px-10 py-4 bg-aqua text-white font-bold rounded-full hover:bg-ocean transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-1 whitespace-nowrap cursor-pointer"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </GuestLayout>
  );
};

export default FAQsPage;
